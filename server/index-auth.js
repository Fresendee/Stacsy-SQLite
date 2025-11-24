import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';

// Importações do banco de dados
import {
  initDb,
  getAllProducts,
  getProductById,
  getProductsByCategory,
  searchProducts,
  getCategories,
  getCartItems,
  addToCart,
  removeFromCart,
  clearCart,
  getOrderById,
  getOrderItems,
  updateOrderStatus,
  closeDb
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
  updateUser
} from './db-auth.js';

// Importações de middleware de autenticação
import { authenticateToken } from './auth-middleware.js';

// Importações dos gateways de pagamento
import {
  initStripe,
  createStripeCheckoutSession,
  getStripePaymentStatus,
  processStripeWebhook
} from './payment-stripe.js';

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
const JWT_SECRET = process.env.JWT_SECRET;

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
    
    res.json({ success: true, user: { id: user.id, email: user.email, fullName: user.full_name } });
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

// ==================== ROTAS DE PRODUTOS ====================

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
    const { email, fullName, address, city, zipCode } = req.body;
    
    if (!email || !fullName) {
      return res.status(400).json({ error: 'Email e nome completo são obrigatórios' });
    }
    
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Criar pedido
    const orderId = await createOrderWithPayment(
      req.sessionId,
      items,
      total,
      { email, fullName, address, city, zipCode },
      { method: 'credit_card', provider: 'stripe' }
    );
    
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
    const { email, fullName, address, city, zipCode } = req.body;
    
    if (!email || !fullName) {
      return res.status(400).json({ error: 'Email e nome completo são obrigatórios' });
    }
    
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    
    // Criar pedido
    const orderId = await createOrderWithPayment(
      req.sessionId,
      items,
      total,
      { email, fullName, address, city, zipCode },
      { method: 'mercadopago', provider: 'mercadopago' }
    );
    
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
  res.sendFile(join(__dirname, '..', 'public', 'index.html'));
});

app.get('/success', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'success.html'));
});

app.get('/cancel', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'cancel.html'));
});

app.get('/pending', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'pending.html'));
});

// ==================== INICIALIZAÇÃO ====================

async function start() {
  try {
    await initDb();
    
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
