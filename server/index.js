import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';

// Importações do banco de dados
import { migrateDbAuth } from './migrate-db-auth.js';
import {
  getAllProducts,
  getProductById,
  getProductsByCategory,
  searchProducts,
  createProduct,

  getCategories,
  getCartItems,
  addToCart,
  removeFromCart,
  clearCart,
  getOrderById,
  getOrderItems,
  updateOrderStatus,

  closeDb,
  initDb
} from './db.js';

// Importações de funções de pagamento do banco
import {
  createOrderWithPayment,
  updatePaymentStatus,
  createPaymentTransaction,
  updatePaymentTransaction,
  getPaymentTransactions,
  getOrdersByEmail
} from './db-payment.js';

// Importações de funções de autenticação
import {
  createUser,
  findUserByEmail,
  findUserById,
  comparePassword,
  updateUser,
  setPasswordResetToken,
  findUserByResetToken,
  resetPassword
} from './db-auth.js';

// Importações de middleware de autenticação
import { authenticateToken } from './auth-middleware.js';
import { requireAdmin } from './admin-middleware.js';
import { requireActiveSubscription } from './subscription-middleware.js';

// Importações de funções de cupons
import {
  createCoupon,
  getCouponByCode,
  getCouponById,
  getAllCoupons,
  updateCoupon,
  deleteCoupon,
  validateCoupon,
  recordCouponUsage,
  getCouponUsageHistory,
  getCouponStats
} from './db-coupons.js';

// Importações de funções de assinaturas
import { migrateDbSubscriptions } from './migrate-db-subscriptions.js';
import { migrateDbPasswordReset } from './migrate-db-password-reset.js';
import {
  createSubscription,
  getActiveSubscription,
  getUserSubscriptions,
  getAllSubscriptions,
  renewSubscription,
  cancelSubscription,
  checkExpiredSubscriptions,
  hasActiveSubscription,
  getSubscriptionHistory,
  getAllUsersWithSubscriptions,
  countUsers,
  countSubscriptions
} from './db-subscriptions.js';

// Importações dos gateways de pagamento
import {
  initStripe,
  createStripeCheckoutSession,
  getStripePaymentStatus,
  processStripeWebhook
} from './payment-stripe.js';

// Importações das rotas de assinatura
import { setupSubscriptionRoutes } from './subscription-routes.js';

import {
  initMercadoPago,
  createMercadoPagoPreference,
  getMercadoPagoPaymentStatus,
  processMercadoPagoNotification
} from './payment-mercadopago.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET || 'stacsy_jwt_secret_key_2024_secure_production_key';

if (!process.env.JWT_SECRET) {
  console.warn('⚠️  JWT_SECRET não configurada. Usando chave padrão. Para produção, defina a variável de ambiente JWT_SECRET.');
}

// Middleware
app.use(cors());
app.use(cookieParser());

// Middleware especial para webhooks do Stripe (precisa do body raw)
app.post('/api/webhooks/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const signature = req.headers['stripe-signature'];
  
  try {
    const event = processStripeWebhook(req.body, signature);
    
    // Processar evento
    switch (event.type) {
      case 'checkout.session.completed':
        const session = event.data.object;
        const orderId = session.client_reference_id;
        
        await updatePaymentStatus(orderId, 'paid', session.id, 'processing');
        await createPaymentTransaction({
          orderId,
          provider: 'stripe',
          transactionId: session.id,
          status: 'paid',
          amount: session.amount_total / 100,
          currency: session.currency,
          paymentMethod: 'card',
          metadata: { sessionId: session.id }
        });
        
        console.log(`✅ Pagamento confirmado para pedido #${orderId}`);
        break;
        
      case 'checkout.session.expired':
        const expiredSession = event.data.object;
        const expiredOrderId = expiredSession.client_reference_id;
        
        await updatePaymentStatus(expiredOrderId, 'expired', null, 'cancelled');
        console.log(`⏰ Sessão expirada para pedido #${expiredOrderId}`);
        break;
    }
    
    res.json({ received: true });
  } catch (err) {
    console.error('Erro no webhook Stripe:', err);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

// Middleware para determinar o idioma
app.use((req, res, next) => {
  const defaultLang = 'pt';
  let lang = req.cookies?.lang || defaultLang;

  // Verifica se o idioma é suportado
  if (lang !== 'pt' && lang !== 'en') {
    lang = defaultLang;
  }

  req.lang = lang;
  next();
});

// Middleware JSON para outras rotas
app.use(express.json());
app.use(express.static(join(__dirname, '..', 'public')));

// Middleware para session ID
app.use((req, res, next) => {
  if (!req.cookies?.sessionId) {
    req.sessionId = uuidv4();
    res.cookie('sessionId', req.sessionId, { httpOnly: false, maxAge: 7 * 24 * 60 * 60 * 1000 });
  } else {
    req.sessionId = req.cookies.sessionId;
  }
  next();
});

// ==================== ROTAS DE AUTENTICAÇÃO ====================

// Rota de Registro
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, fullName } = req.body;
    if (!email || !password || !fullName) {
      return res.status(400).json({ error: 'Email, senha e nome completo são obrigatórios.' });
    }

    const user = await createUser(email, password, fullName);
    
    // Gerar JWT
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Enviar token no cookie
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    
    res.status(201).json({ success: true, user: { id: user.id, email: user.email, fullName: user.full_name } });
  } catch (err) {
    console.error('Erro no registro:', err);
    res.status(400).json({ error: err.message });
  }
});

// Rota de Login
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email e senha são obrigatórios.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    const isMatch = await comparePassword(password, user.password_hash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Credenciais inválidas.' });
    }

    // Gerar JWT
    const token = jwt.sign({ userId: user.id }, JWT_SECRET, { expiresIn: '7d' });
    
    // Enviar token no cookie
    res.cookie('token', token, { httpOnly: true, maxAge: 7 * 24 * 60 * 60 * 1000 });
    
    // Adicionar a URL de redirecionamento para a página inicial
    res.json({ success: true, user: { id: user.id, email: user.email, fullName: user.full_name }, redirect: '/' });
  } catch (err) {
    console.error('Erro no login:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

// Rota de Logout
app.post('/api/auth/logout', (req, res) => {
  res.clearCookie('token');
  res.json({ success: true, message: 'Logout realizado com sucesso.' });
});

// Rota para solicitar recuperação de senha
app.post('/api/auth/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ error: 'Email é obrigatório.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      // Retorna sucesso mesmo que o usuário não exista para evitar enumeração de usuários
      return res.json({ success: true, message: 'Se o email estiver cadastrado, um link de recuperação foi enviado.' });
    }

    // 1. Gerar token e expiração (2 horas)
    const token = uuidv4();
    const expires = Date.now() + 7200000; // 2 horas em milissegundos

    // 2. Armazenar token e expiração no banco
    await setPasswordResetToken(email, token, expires);

    // 3. Simular envio de email (Como não temos um serviço de email, retornamos o token para o frontend)
    // Em um ambiente real, o código aqui enviaria um email com um link:
    // const resetUrl = \`\${req.protocol}://\${req.get('host')}/reset-password?token=\${token}\`;
    // await sendEmail(user.email, 'Recuperação de Senha', \`Clique no link para redefinir sua senha: \${resetUrl}\`);

    console.log('[DEBUG] Token de recuperação gerado para ' + email + ': ' + token);

    res.json({ success: true, message: 'Se o email estiver cadastrado, um link de recuperação foi enviado.', debug_token: token });
  } catch (err) {
    console.error('Erro ao solicitar recuperação de senha:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

// Rota para redefinir a senha
app.post('/api/auth/reset-password', async (req, res) => {
  try {
    const { token, newPassword } = req.body;
    if (!token || !newPassword) {
      return res.status(400).json({ error: 'Token e nova senha são obrigatórios.' });
    }

    // 1. Buscar usuário pelo token e verificar expiração
    const user = await findUserByResetToken(token);
    if (!user) {
      return res.status(400).json({ error: 'Token inválido ou expirado.' });
    }

    // 2. Redefinir a senha
    await resetPassword(user.id, newPassword);

    res.json({ success: true, message: 'Senha redefinida com sucesso. Você pode fazer login agora.' });
  } catch (err) {
    console.error('Erro ao redefinir senha:', err);
    res.status(500).json({ error: 'Erro interno do servidor.' });
  }
});

// Rota para obter o usuário logado (protegida)
app.get('/api/auth/me', authenticateToken, (req, res) => {
  // req.user é definido pelo middleware authenticateToken
  res.json({ success: true, user: req.user });
});

// Rota para atualizar dados do usuário (protegida)
app.put('/api/auth/update', authenticateToken, async (req, res) => {
  try {
    const { fullName, newPassword } = req.body;
    
    if (!fullName) {
      return res.status(400).json({ error: 'Nome completo é obrigatório.' });
    }

    await updateUser(req.user.id, fullName, newPassword);
    
    // Buscar usuário atualizado para retornar
    const updatedUser = await findUserById(req.user.id);

    res.json({ success: true, user: updatedUser, message: 'Dados atualizados com sucesso.' });
  } catch (err) {
    console.error('Erro ao atualizar usuário:', err);
    res.status(500).json({ error: err.message || 'Erro ao atualizar dados.' });
  }
});

// ==================== ROTAS DE CUPONS ====================

// Criar cupom (apenas admin)
app.post('/api/coupons', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const result = await createCoupon(req.body);
    res.status(201).json({ success: true, coupon: result });
  } catch (err) {
    console.error('Erro ao criar cupom:', err);
    res.status(400).json({ error: err.message });
  }
});

// Listar todos os cupons (apenas admin)
app.get('/api/coupons', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const coupons = await getAllCoupons();
    res.json({ success: true, coupons });
  } catch (err) {
    console.error('Erro ao listar cupons:', err);
    res.status(500).json({ error: err.message });
  }
});

// Buscar cupom por ID (apenas admin)
app.get('/api/coupons/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const coupon = await getCouponById(req.params.id);
    if (!coupon) {
      return res.status(404).json({ error: 'Cupom não encontrado' });
    }
    res.json({ success: true, coupon });
  } catch (err) {
    console.error('Erro ao buscar cupom:', err);
    res.status(500).json({ error: err.message });
  }
});

// Validar cupom (público)
app.post('/api/coupons/validate', async (req, res) => {
  try {
    const { code, orderTotal } = req.body;
    
    if (!code || orderTotal === undefined) {
      return res.status(400).json({ error: 'Código e valor do pedido são obrigatórios' });
    }
    
    const validation = await validateCoupon(code, orderTotal);
    
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }
    
    res.json({
      success: true,
      valid: true,
      discountAmount: validation.discountAmount,
      finalTotal: validation.finalTotal,
      coupon: {
        code: validation.coupon.code,
        description: validation.coupon.description,
        discount_type: validation.coupon.discount_type,
        discount_value: validation.coupon.discount_value
      }
    });
  } catch (err) {
    console.error('Erro ao validar cupom:', err);
    res.status(500).json({ error: err.message });
  }
});

// Atualizar cupom (apenas admin)
app.put('/api/coupons/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await updateCoupon(req.params.id, req.body);
    const coupon = await getCouponById(req.params.id);
    res.json({ success: true, coupon });
  } catch (err) {
    console.error('Erro ao atualizar cupom:', err);
    res.status(400).json({ error: err.message });
  }
});

// Deletar cupom (apenas admin)
app.delete('/api/coupons/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await deleteCoupon(req.params.id);
    res.json({ success: true, message: 'Cupom deletado com sucesso' });
  } catch (err) {
    console.error('Erro ao deletar cupom:', err);
    res.status(400).json({ error: err.message });
  }
});

// Obter histórico de uso de cupom (apenas admin)
app.get('/api/coupons/:id/usage', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const usage = await getCouponUsageHistory(req.params.id);
    res.json({ success: true, usage });
  } catch (err) {
    console.error('Erro ao buscar histórico:', err);
    res.status(500).json({ error: err.message });
  }
});

// Obter estatísticas de cupons (apenas admin)
app.get('/api/coupons-stats', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const stats = await getCouponStats();
    res.json({ success: true, stats });
  } catch (err) {
    console.error('Erro ao buscar estatísticas:', err);
    res.status(500).json({ error: err.message });
  }
});

// ==================== ROTAS DE ASSINATURAS ====================

// Configurar rotas de assinatura
setupSubscriptionRoutes(app, authenticateToken, requireAdmin);

// ==================== ROTAS DE PRODUTOS ====================

// Rota para criar novo produto (protegida - apenas para administradores)
app.post('/api/products', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, price, category, description, features, image_url, image_url_2, image_url_3 } = req.body;

    if (!name || !price || !category || !description || !features || !image_url || !image_url_2 || !image_url_3) {
      return res.status(400).json({ error: 'Nome, preço, categoria, descrição, lista de recursos e 3 URLs de imagem são obrigatórios.' });
    }
    
    if (isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      return res.status(400).json({ error: 'Preço inválido.' });
    }

    // features deve ser um array de strings, vamos garantir que seja JSON string
    const featuresJson = JSON.stringify(features);

    const newProduct = await createProduct(name, parseFloat(price), category, description, featuresJson, image_url, image_url_2, image_url_3);
    
    res.status(201).json({ success: true, product: newProduct, message: 'Produto criado com sucesso.' });
  } catch (err) {
    console.error('Erro ao criar produto:', err);
    res.status(500).json({ error: err.message || 'Erro ao criar produto.' });
  }
});

// Rota para atualizar produto (protegida - apenas para administradores)
app.put('/api/products/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, price, category, description, features, image_url, image_url_2, image_url_3 } = req.body;
    const productId = req.params.id;

    if (!name || !price || !category || !description || !features || !image_url || !image_url_2 || !image_url_3) {
      return res.status(400).json({ error: 'Nome, preço, categoria, descrição, lista de recursos e 3 URLs de imagem são obrigatórios.' });
    }
    
    if (isNaN(parseFloat(price)) || parseFloat(price) <= 0) {
      return res.status(400).json({ error: 'Preço inválido.' });
    }

    // features deve ser um array de strings, vamos garantir que seja JSON string
    const featuresJson = JSON.stringify(features);

    await updateProduct(productId, name, parseFloat(price), category, description, featuresJson, image_url, image_url_2, image_url_3);
    
    const updatedProduct = await getProductById(productId);

    res.json({ success: true, product: updatedProduct, message: 'Produto atualizado com sucesso.' });
  } catch (err) {
    console.error('Erro ao atualizar produto:', err);
    res.status(500).json({ error: err.message || 'Erro ao atualizar produto.' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const products = await getAllProducts();
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar produtos:', err);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

app.get('/api/products/:id', async (req, res) => {
  try {
    const product = await getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Produto não encontrado' });
    }
    res.json(product);
  } catch (err) {
    console.error('Erro ao buscar produto:', err);
    res.status(500).json({ error: 'Erro ao buscar produto' });
  }
});

app.get('/api/products/category/:category', async (req, res) => {
  try {
    const products = await getProductsByCategory(req.params.category);
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar produtos por categoria:', err);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

app.get('/api/search', async (req, res) => {
  try {
    const query = req.query.q || '';
    if (!query) {
      const products = await getAllProducts();
      return res.json(products);
    }
    const products = await searchProducts(query);
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar produtos:', err);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

app.get('/api/categories', async (req, res) => {
  try {
    const categories = await getCategories();
    res.json(categories);
  } catch (err) {
    console.error('Erro ao buscar categorias:', err);
    res.status(500).json({ error: 'Erro ao buscar categorias' });
  }
});

// ==================== ROTAS DE CARRINHO ====================

app.get('/api/cart', async (req, res) => {
  try {
    const items = await getCartItems(req.sessionId);
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    res.json({ items, total });
  } catch (err) {
    console.error('Erro ao buscar carrinho:', err);
    res.status(500).json({ error: 'Erro ao buscar carrinho' });
  }
});

app.post('/api/cart/add', async (req, res) => {
  try {
    const { productId, quantity = 1 } = req.body;
    if (!productId) {
      return res.status(400).json({ error: 'Product ID é obrigatório' });
    }
    await addToCart(req.sessionId, productId, quantity);
    const items = await getCartItems(req.sessionId);
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    res.json({ items, total });
  } catch (err) {
    console.error('Erro ao adicionar ao carrinho:', err);
    res.status(500).json({ error: 'Erro ao adicionar ao carrinho' });
  }
});

app.post('/api/cart/remove', async (req, res) => {
  try {
    const { productId } = req.body;
    if (!productId) {
      return res.status(400).json({ error: 'Product ID é obrigatório' });
    }
    await removeFromCart(req.sessionId, productId);
    const items = await getCartItems(req.sessionId);
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    res.json({ items, total });
  } catch (err) {
    console.error('Erro ao remover do carrinho:', err);
    res.status(500).json({ error: 'Erro ao remover do carrinho' });
  }
});

app.post('/api/cart/clear', async (req, res) => {
  try {
    await clearCart(req.sessionId);
    res.json({ items: [], total: 0 });
  } catch (err) {
    console.error('Erro ao limpar carrinho:', err);
    res.status(500).json({ error: 'Erro ao limpar carrinho' });
  }
});

// ==================== ROTAS DE CHECKOUT E PAGAMENTO ====================

// Obter configurações de pagamento disponíveis
app.get('/api/payment/config', (req, res) => {
  res.json({
    stripe: {
      enabled: !!process.env.STRIPE_SECRET_KEY,
      publicKey: process.env.STRIPE_PUBLISHABLE_KEY || null
    },
    mercadopago: {
      enabled: !!process.env.MERCADOPAGO_ACCESS_TOKEN,
      publicKey: process.env.MERCADOPAGO_PUBLIC_KEY || null
    }
  });
});

// Criar checkout com Stripe
app.post('/api/checkout/stripe', async (req, res) => {
  try {
    const { email, fullName, address, city, zipCode, couponCode } = req.body;
    
    if (!email || !fullName) {
      return res.status(400).json({ error: 'Email e nome completo são obrigatórios' });
    }
    
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    
    let total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let couponData = null;
    
    // Validar e aplicar cupom se fornecido
    if (couponCode) {
      const validation = await validateCoupon(couponCode, total);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }
      
      couponData = {
        code: validation.coupon.code,
        couponId: validation.coupon.id,
        discountAmount: validation.discountAmount
      };
      
      total = validation.finalTotal;
    }
    
    // Criar pedido
    const orderId = await createOrderWithPayment(
      req.sessionId,
      items,
      total,
      { email, fullName, address, city, zipCode },
      { method: 'credit_card', provider: 'stripe' },
      couponData
    );
    
    // Registrar uso do cupom
    if (couponData) {
      await recordCouponUsage(couponData.couponId, orderId, req.user?.id || null, couponData.discountAmount);
    }
    
    // Criar sessão de checkout do Stripe
    const session = await createStripeCheckoutSession(
      items,
      { email, fullName, address, city, zipCode },
      orderId
    );
    
    // Limpar carrinho
    await clearCart(req.sessionId);
    
    res.json({
      success: true,
      orderId,
      checkoutUrl: session.url,
      sessionId: session.id
    });
  } catch (err) {
    console.error('Erro ao criar checkout Stripe:', err);
    res.status(500).json({ error: err.message || 'Erro ao processar checkout' });
  }
});

// Criar checkout com Mercado Pago
app.post('/api/checkout/mercadopago', async (req, res) => {
  try {
    const { email, fullName, address, city, zipCode, couponCode } = req.body;
    
    if (!email || !fullName) {
      return res.status(400).json({ error: 'Email e nome completo são obrigatórios' });
    }
    
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    
    let total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    let couponData = null;
    
    // Validar e aplicar cupom se fornecido
    if (couponCode) {
      const validation = await validateCoupon(couponCode, total);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }
      
      couponData = {
        code: validation.coupon.code,
        couponId: validation.coupon.id,
        discountAmount: validation.discountAmount
      };
      
      total = validation.finalTotal;
    }
    
    // Criar pedido
    const orderId = await createOrderWithPayment(
      req.sessionId,
      items,
      total,
      { email, fullName, address, city, zipCode },
      { method: 'mercadopago', provider: 'mercadopago' },
      couponData
    );
    
    // Registrar uso do cupom
    if (couponData) {
      await recordCouponUsage(couponData.couponId, orderId, req.user?.id || null, couponData.discountAmount);
    }
    
    // Criar preferência do Mercado Pago
    const preference = await createMercadoPagoPreference(
      items,
      { email, fullName, address, city, zipCode },
      orderId
    );
    
    // Limpar carrinho
    await clearCart(req.sessionId);
    
    res.json({
      success: true,
      orderId,
      checkoutUrl: preference.init_point,
      preferenceId: preference.id
    });
  } catch (err) {
    console.error('Erro ao criar checkout Mercado Pago:', err);
    res.status(500).json({ error: err.message || 'Erro ao processar checkout' });
  }
});

// Webhook do Mercado Pago
app.post('/api/webhooks/mercadopago', async (req, res) => {
  try {
    const notification = req.body;
    
    const paymentInfo = await processMercadoPagoNotification(notification);
    
    if (paymentInfo) {
      const orderId = paymentInfo.orderId;
      
      let paymentStatus = 'pending';
      let orderStatus = 'pending';
      
      if (paymentInfo.status === 'approved') {
        paymentStatus = 'paid';
        orderStatus = 'processing';
      } else if (paymentInfo.status === 'rejected') {
        paymentStatus = 'failed';
        orderStatus = 'cancelled';
      }
      
      await updatePaymentStatus(orderId, paymentStatus, notification.data?.id, orderStatus);
      await createPaymentTransaction({
        orderId,
        provider: 'mercadopago',
        transactionId: notification.data?.id,
        status: paymentStatus,
        amount: paymentInfo.amount,
        currency: paymentInfo.currency,
        paymentMethod: paymentInfo.paymentMethod,
        metadata: { notification }
      });
      
      console.log(`✅ Pagamento ${paymentStatus} para pedido #${orderId}`);
    }
    
    res.status(200).send('OK');
  } catch (err) {
    console.error('Erro no webhook Mercado Pago:', err);
    res.status(200).send('OK'); // Mercado Pago requer 200 mesmo com erro
  }
});

// ==================== ROTAS DE PEDIDOS ====================

app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const order = await getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado' });
    }
    const items = await getOrderItems(req.params.orderId);
    const transactions = await getPaymentTransactions(req.params.orderId);
    res.json({ ...order, items, transactions });
  } catch (err) {
    console.error('Erro ao buscar pedido:', err);
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
});

app.get('/api/orders/email/:email', async (req, res) => {
  try {
    const orders = await getOrdersByEmail(req.params.email);
    res.json(orders);
  } catch (err) {
    console.error('Erro ao buscar pedidos:', err);
    res.status(500).json({ error: 'Erro ao buscar pedidos' });
  }
});

app.patch('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status é obrigatório' });
    }
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Status inválido' });
    }
    await updateOrderStatus(req.params.orderId, status);
    const order = await getOrderById(req.params.orderId);
    res.json({ success: true, order });
  } catch (err) {
    console.error('Erro ao atualizar status:', err);
    res.status(500).json({ error: 'Erro ao atualizar status' });
  }
});

// ==================== ROTAS DE PÁGINAS ====================

app.get('/', (req, res) => {
  const filename = req.lang === 'en' ? 'index.en.html' : 'index.html';
  res.sendFile(join(__dirname, '..', 'public', filename));
});

app.get('/success', (req, res) => {
  const filename = req.lang === 'en' ? 'success.en.html' : 'success.html';
  res.sendFile(join(__dirname, '..', 'public', filename));
});

app.get('/cancel', (req, res) => {
  const filename = req.lang === 'en' ? 'cancel.en.html' : 'cancel.html';
  res.sendFile(join(__dirname, '..', 'public', filename));
});

app.get('/pending', (req, res) => {
  const filename = req.lang === 'en' ? 'pending.en.html' : 'pending.html';
  res.sendFile(join(__dirname, '..', 'public', filename));
});

// ==================== INICIALIZAÇÃO ====================

async function start() {
  try {
    await initDb();
    await migrateDbAuth();
    await migrateDbSubscriptions();
  await migrateDbPasswordReset();
    
    // Verificar assinaturas expiradas ao iniciar
    const expiredCount = await checkExpiredSubscriptions();
    if (expiredCount > 0) {
      console.log(`⏰ ${expiredCount} assinatura(s) expirada(s) atualizada(s)`);
    }
    
    // Inicializar gateways de pagamento
    initStripe();
    initMercadoPago();
    
    app.listen(PORT, () => {
      console.log(`🚀 Servidor rodando em http://localhost:${PORT}`);
      console.log(`💳 Stripe: ${process.env.STRIPE_SECRET_KEY ? '✅ Configurado' : '❌ Não configurado'}`);
      console.log(`💳 Mercado Pago: ${process.env.MERCADOPAGO_ACCESS_TOKEN ? '✅ Configurado' : '❌ Não configurado'}`);
      console.log(`🔑 JWT Auth: ${process.env.JWT_SECRET ? '✅ Configurado' : '❌ Não configurado'}`);
    });
  } catch (err) {
    console.error('Erro ao iniciar servidor:', err);
    process.exit(1);
  }
}

// Tratamento de sinais
process.on('SIGINT', async () => {
  console.log('Encerrando servidor...');
  await closeDb();
  process.exit(0);
});

start();
