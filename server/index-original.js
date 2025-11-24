import express from 'express';
import cors from 'cors';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { v4 as uuidv4 } from 'uuid';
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
  createOrder,
  getOrderById,
  getOrdersBySessionId,
  getOrderItems,
  createOrderWithItems,
  updateOrderStatus,
  closeDb
} from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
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

// Rotas de API

// Obter todos os produtos
app.get('/api/products', async (req, res) => {
  try {
    const products = await getAllProducts();
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar produtos:', err);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

// Obter produto por ID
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

// Buscar produtos por categoria
app.get('/api/products/category/:category', async (req, res) => {
  try {
    const products = await getProductsByCategory(req.params.category);
    res.json(products);
  } catch (err) {
    console.error('Erro ao buscar produtos por categoria:', err);
    res.status(500).json({ error: 'Erro ao buscar produtos' });
  }
});

// Buscar produtos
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

// Obter categorias
app.get('/api/categories', async (req, res) => {
  try {
    const categories = await getCategories();
    res.json(categories);
  } catch (err) {
    console.error('Erro ao buscar categorias:', err);
    res.status(500).json({ error: 'Erro ao buscar categorias' });
  }
});

// Obter carrinho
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

// Adicionar ao carrinho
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

// Remover do carrinho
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

// Limpar carrinho
app.post('/api/cart/clear', async (req, res) => {
  try {
    await clearCart(req.sessionId);
    res.json({ items: [], total: 0 });
  } catch (err) {
    console.error('Erro ao limpar carrinho:', err);
    res.status(500).json({ error: 'Erro ao limpar carrinho' });
  }
});

// Criar pedido
app.post('/api/orders', async (req, res) => {
  try {
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const order = await createOrder(req.sessionId, total);
    await clearCart(req.sessionId);
    res.json({ orderId: order.lastID, total });
  } catch (err) {
    console.error('Erro ao criar pedido:', err);
    res.status(500).json({ error: 'Erro ao criar pedido' });
  }
});

// Endpoint de Checkout Completo
app.post('/api/checkout', async (req, res) => {
  try {
    const { email, fullName, address, city, zipCode, paymentMethod } = req.body;
    
    if (!email || !fullName || !address || !city || !zipCode) {
      return res.status(400).json({ error: 'Dados de entrega incompletos' });
    }
    
    const items = await getCartItems(req.sessionId);
    if (items.length === 0) {
      return res.status(400).json({ error: 'Carrinho vazio' });
    }
    
    const total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const orderId = await createOrderWithItems(req.sessionId, items, total);
    await clearCart(req.sessionId);
    
    const order = await getOrderById(orderId);
    const orderItems = await getOrderItems(orderId);
    
    res.json({
      success: true,
      order: {
        id: orderId,
        status: order.status,
        total: order.total_price,
        createdAt: order.created_at,
        items: orderItems,
        customer: {
          email,
          fullName,
          address,
          city,
          zipCode
        },
        paymentMethod: paymentMethod || 'credit_card'
      }
    });
  } catch (err) {
    console.error('Erro ao processar checkout:', err);
    res.status(500).json({ error: 'Erro ao processar checkout' });
  }
});

// Obter detalhes do pedido
app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const order = await getOrderById(req.params.orderId);
    if (!order) {
      return res.status(404).json({ error: 'Pedido nao encontrado' });
    }
    const items = await getOrderItems(req.params.orderId);
    res.json({ ...order, items });
  } catch (err) {
    console.error('Erro ao buscar pedido:', err);
    res.status(500).json({ error: 'Erro ao buscar pedido' });
  }
});

// Atualizar status do pedido
app.patch('/api/orders/:orderId/status', async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: 'Status e obrigatorio' });
    }
    const validStatuses = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ error: 'Status invalido' });
    }
    await updateOrderStatus(req.params.orderId, status);
    const order = await getOrderById(req.params.orderId);
    res.json({ success: true, order });
  } catch (err) {
    console.error('Erro ao atualizar status:', err);
    res.status(500).json({ error: 'Erro ao atualizar status' });
  }
});

// Servir HTML principal
app.get('/', (req, res) => {
  res.sendFile(join(__dirname, '..', 'public', 'index.html'));
});

// Inicializar servidor
async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Servidor rodando em http://localhost:${PORT}`);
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
