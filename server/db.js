import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

let db = null;

export function initDb() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erro ao conectar ao banco de dados:', err);
        reject(err);
      } else {
        console.log('Banco de dados conectado');
        resolve(db);
      }
    });
  });
}

export function getDb() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

export function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

export function getAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

export function allAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

// Funções de negócio
export async function getAllProducts() {
  return allAsync('SELECT * FROM products ORDER BY sold_count DESC');
}

export async function getProductById(id) {
  return getAsync('SELECT * FROM products WHERE id = ?', [id]);
}

export async function getProductsByCategory(category) {
  return allAsync('SELECT * FROM products WHERE category = ? ORDER BY sold_count DESC', [category]);
}

export async function searchProducts(query) {
  const searchTerm = `%${query}%`;
  return allAsync(
    'SELECT * FROM products WHERE name LIKE ? OR description LIKE ? ORDER BY sold_count DESC',
    [searchTerm, searchTerm]
  );
}

export async function updateProduct(id, name, price, category, description, features, image_url, image_url_2, image_url_3) {
  return runAsync(
    'UPDATE products SET name = ?, price = ?, category = ?, description = ?, features = ?, image_url = ?, image_url_2 = ?, image_url_3 = ? WHERE id = ?',
    [name, price, category, description, features, image_url, image_url_2, image_url_3, id]
  );
}

export async function createProduct(name, price, category, description, features, image_url, image_url_2, image_url_3) {
  const result = await runAsync(
    'INSERT INTO products (name, price, category, description, features, image_url, image_url_2, image_url_3, sold_count) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)',
    [name, price, category, description, features, image_url, image_url_2, image_url_3]
  );
  return getProductById(result.lastID);
}

export async function getCategories() {
  const rows = await allAsync('SELECT DISTINCT category FROM products ORDER BY category');
  return rows.map(r => r.category);
}

export async function getCartItems(sessionId) {
  return allAsync(`
    SELECT ci.id, ci.quantity, p.* 
    FROM cart_items ci
    JOIN products p ON ci.product_id = p.id
    WHERE ci.session_id = ?
  `, [sessionId]);
}

export async function addToCart(sessionId, productId, quantity = 1) {
  // Verificar se já existe no carrinho
  const existing = await getAsync(
    'SELECT id FROM cart_items WHERE session_id = ? AND product_id = ?',
    [sessionId, productId]
  );

  if (existing) {
    return runAsync(
      'UPDATE cart_items SET quantity = quantity + ? WHERE session_id = ? AND product_id = ?',
      [quantity, sessionId, productId]
    );
  } else {
    return runAsync(
      'INSERT INTO cart_items (session_id, product_id, quantity) VALUES (?, ?, ?)',
      [sessionId, productId, quantity]
    );
  }
}

export async function removeFromCart(sessionId, productId) {
  return runAsync(
    'DELETE FROM cart_items WHERE session_id = ? AND product_id = ?',
    [sessionId, productId]
  );
}

export async function clearCart(sessionId) {
  return runAsync('DELETE FROM cart_items WHERE session_id = ?', [sessionId]);
}

export async function createOrder(sessionId, totalPrice) {
  return runAsync(
    'INSERT INTO orders (session_id, total_price, status) VALUES (?, ?, ?)',
    [sessionId, totalPrice, 'completed']
  );
}

export async function getOrderById(orderId) {
  return getAsync('SELECT * FROM orders WHERE id = ?', [orderId]);
}

export async function getOrdersBySessionId(sessionId) {
  return allAsync('SELECT * FROM orders WHERE session_id = ? ORDER BY created_at DESC', [sessionId]);
}

export async function getOrderItems(orderId) {
  return allAsync('SELECT oi.*, p.name, p.price, p.description FROM order_items oi JOIN products p ON oi.product_id = p.id WHERE oi.order_id = ?', [orderId]);
}

export async function createOrderWithItems(sessionId, items, totalPrice) {
  const orderResult = await runAsync(
    'INSERT INTO orders (session_id, total_price, status) VALUES (?, ?, ?)',
    [sessionId, totalPrice, 'pending']
  );
  const orderId = orderResult.lastID;

  for (const item of items) {
    await runAsync(
      'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
      [orderId, item.id, item.quantity, item.price]
    );
  }

  for (const item of items) {
    await runAsync(
      'UPDATE products SET sold_count = sold_count + ? WHERE id = ?',
      [item.quantity, item.id]
    );
  }

  return orderId;
}

export async function updateOrderStatus(orderId, status) {
  return runAsync(
    'UPDATE orders SET status = ? WHERE id = ?',
    [status, orderId]
  );
}

export async function closeDb() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}
