import { runAsync, getAsync, allAsync } from './db.js';

/**
 * Cria um pedido com informações de pagamento
 */
export async function createOrderWithPayment(sessionId, items, totalPrice, customerInfo, paymentInfo, couponData = null) {
  const orderResult = await runAsync(
    `INSERT INTO orders (
      session_id, total_price, status, payment_status, payment_method, payment_provider,
      customer_email, customer_name, customer_address, customer_city, customer_zipcode,
      coupon_code, discount_amount
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      sessionId,
      totalPrice,
      'pending',
      'pending',
      paymentInfo.method || 'credit_card',
      paymentInfo.provider || null,
      customerInfo.email,
      customerInfo.fullName,
      customerInfo.address,
      customerInfo.city,
      customerInfo.zipCode,
      couponData?.code || null,
      couponData?.discountAmount || 0
    ]
  );
  
  const orderId = orderResult.lastID;

  // Inserir itens do pedido
  for (const item of items) {
    await runAsync(
      'INSERT INTO order_items (order_id, product_id, quantity, price) VALUES (?, ?, ?, ?)',
      [orderId, item.id, item.quantity, item.price]
    );
  }

  return orderId;
}

/**
 * Atualiza o status de pagamento de um pedido
 */
export async function updatePaymentStatus(orderId, paymentStatus, paymentId = null, orderStatus = null) {
  const updates = ['payment_status = ?', 'updated_at = CURRENT_TIMESTAMP'];
  const params = [paymentStatus];

  if (paymentId) {
    updates.push('payment_id = ?');
    params.push(paymentId);
  }

  if (orderStatus) {
    updates.push('status = ?');
    params.push(orderStatus);
  }

  params.push(orderId);

  return runAsync(
    `UPDATE orders SET ${updates.join(', ')} WHERE id = ?`,
    params
  );
}

/**
 * Registra uma transação de pagamento
 */
export async function createPaymentTransaction(orderData) {
  return runAsync(
    `INSERT INTO payment_transactions (
      order_id, provider, transaction_id, status, amount, currency, payment_method, metadata
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      orderData.orderId,
      orderData.provider,
      orderData.transactionId || null,
      orderData.status,
      orderData.amount,
      orderData.currency || 'BRL',
      orderData.paymentMethod || null,
      orderData.metadata ? JSON.stringify(orderData.metadata) : null
    ]
  );
}

/**
 * Atualiza uma transação de pagamento
 */
export async function updatePaymentTransaction(transactionId, status, metadata = null) {
  const updates = ['status = ?', 'updated_at = CURRENT_TIMESTAMP'];
  const params = [status];

  if (metadata) {
    updates.push('metadata = ?');
    params.push(JSON.stringify(metadata));
  }

  params.push(transactionId);

  return runAsync(
    `UPDATE payment_transactions SET ${updates.join(', ')} WHERE transaction_id = ?`,
    params
  );
}

/**
 * Busca transações de um pedido
 */
export async function getPaymentTransactions(orderId) {
  return allAsync(
    'SELECT * FROM payment_transactions WHERE order_id = ? ORDER BY created_at DESC',
    [orderId]
  );
}

/**
 * Busca uma transação específica
 */
export async function getPaymentTransactionByTxId(transactionId) {
  return getAsync(
    'SELECT * FROM payment_transactions WHERE transaction_id = ?',
    [transactionId]
  );
}

/**
 * Busca pedidos por email do cliente
 */
export async function getOrdersByEmail(email) {
  return allAsync(
    'SELECT * FROM orders WHERE customer_email = ? ORDER BY created_at DESC',
    [email]
  );
}

/**
 * Busca pedidos pendentes de pagamento
 */
export async function getPendingPaymentOrders() {
  return allAsync(
    `SELECT * FROM orders 
     WHERE payment_status = 'pending' 
     AND created_at > datetime('now', '-24 hours')
     ORDER BY created_at DESC`
  );
}
