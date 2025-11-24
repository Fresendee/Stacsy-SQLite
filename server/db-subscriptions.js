import { runAsync, getAsync, allAsync } from './db.js';

/**
 * Cria uma nova assinatura para um usuário.
 * @param {number} userId - O ID do usuário.
 * @param {number} durationDays - Duração da assinatura em dias (padrão: 30).
 * @param {boolean} autoRenew - Se a assinatura deve ser renovada automaticamente.
 * @returns {Promise<object>} O objeto da assinatura criada.
 */
export async function createSubscription(userId, durationDays = 30, autoRenew = false) {
  try {
    const startDate = new Date();
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + durationDays);

    const sql = `
      INSERT INTO subscriptions (user_id, status, start_date, end_date, auto_renew)
      VALUES (?, 'active', ?, ?, ?)
    `;
    
    const result = await runAsync(sql, [
      userId,
      startDate.toISOString(),
      endDate.toISOString(),
      autoRenew ? 1 : 0
    ]);

    // Registrar no histórico
    await logSubscriptionHistory(result.lastID, userId, 'created', null, 'active', null, endDate.toISOString());

    return {
      id: result.lastID,
      userId,
      status: 'active',
      startDate: startDate.toISOString(),
      endDate: endDate.toISOString(),
      autoRenew
    };
  } catch (err) {
    throw new Error('Erro ao criar assinatura: ' + err.message);
  }
}

/**
 * Busca a assinatura ativa de um usuário.
 * @param {number} userId - O ID do usuário.
 * @returns {Promise<object|null>} O objeto da assinatura ou null.
 */
export async function getActiveSubscription(userId) {
  const sql = `
    SELECT id, user_id, status, start_date, end_date, auto_renew, created_at, updated_at
    FROM subscriptions
    WHERE user_id = ? AND status = 'active'
    ORDER BY end_date DESC
    LIMIT 1
  `;
  return getAsync(sql, [userId]);
}

/**
 * Busca todas as assinaturas de um usuário.
 * @param {number} userId - O ID do usuário.
 * @returns {Promise<Array>} Array de assinaturas.
 */
export async function getUserSubscriptions(userId) {
  const sql = `
    SELECT id, user_id, status, start_date, end_date, auto_renew, created_at, updated_at
    FROM subscriptions
    WHERE user_id = ?
    ORDER BY created_at DESC
  `;
  return allAsync(sql, [userId]);
}

/**
 * Busca todas as assinaturas (para administração).
 * @param {string} status - Filtro de status (opcional).
 * @param {number} limit - Limite de resultados.
 * @param {number} offset - Offset para paginação.
 * @returns {Promise<Array>} Array de assinaturas com dados do usuário.
 */
export async function getAllSubscriptions(status = null, limit = 100, offset = 0) {
  let sql = `
    SELECT 
      s.id, 
      s.user_id, 
      s.status, 
      s.start_date, 
      s.end_date, 
      s.auto_renew,
      s.created_at,
      s.updated_at,
      u.email,
      u.full_name
    FROM subscriptions s
    JOIN users u ON s.user_id = u.id
  `;
  
  const params = [];
  
  if (status) {
    sql += ' WHERE s.status = ?';
    params.push(status);
  }
  
  sql += ' ORDER BY s.created_at DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);
  
  return allAsync(sql, params);
}

/**
 * Renova uma assinatura existente.
 * @param {number} subscriptionId - O ID da assinatura.
 * @param {number} durationDays - Duração adicional em dias (padrão: 30).
 * @param {number} adminId - ID do administrador que realizou a ação (opcional).
 * @returns {Promise<object>} A assinatura atualizada.
 */
export async function renewSubscription(subscriptionId, durationDays = 30, adminId = null) {
  try {
    // Buscar assinatura atual
    const subscription = await getAsync(
      'SELECT * FROM subscriptions WHERE id = ?',
      [subscriptionId]
    );

    if (!subscription) {
      throw new Error('Assinatura não encontrada.');
    }

    const currentEndDate = new Date(subscription.end_date);
    const now = new Date();
    
    // Se a assinatura já expirou, começar da data atual
    const baseDate = currentEndDate > now ? currentEndDate : now;
    
    const newEndDate = new Date(baseDate);
    newEndDate.setDate(newEndDate.getDate() + durationDays);

    const sql = `
      UPDATE subscriptions 
      SET end_date = ?, status = 'active', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await runAsync(sql, [newEndDate.toISOString(), subscriptionId]);

    // Registrar no histórico
    await logSubscriptionHistory(
      subscriptionId,
      subscription.user_id,
      'renewed',
      subscription.status,
      'active',
      subscription.end_date,
      newEndDate.toISOString(),
      adminId
    );

    return {
      ...subscription,
      status: 'active',
      endDate: newEndDate.toISOString()
    };
  } catch (err) {
    throw new Error('Erro ao renovar assinatura: ' + err.message);
  }
}

/**
 * Cancela uma assinatura.
 * @param {number} subscriptionId - O ID da assinatura.
 * @param {number} adminId - ID do administrador que realizou a ação (opcional).
 * @param {string} notes - Notas sobre o cancelamento (opcional).
 * @returns {Promise<void>}
 */
export async function cancelSubscription(subscriptionId, adminId = null, notes = null) {
  try {
    const subscription = await getAsync(
      'SELECT * FROM subscriptions WHERE id = ?',
      [subscriptionId]
    );

    if (!subscription) {
      throw new Error('Assinatura não encontrada.');
    }

    const sql = `
      UPDATE subscriptions 
      SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;
    
    await runAsync(sql, [subscriptionId]);

    // Registrar no histórico
    await logSubscriptionHistory(
      subscriptionId,
      subscription.user_id,
      'cancelled',
      subscription.status,
      'cancelled',
      subscription.end_date,
      subscription.end_date,
      adminId,
      notes
    );
  } catch (err) {
    throw new Error('Erro ao cancelar assinatura: ' + err.message);
  }
}

/**
 * Verifica e atualiza assinaturas expiradas.
 * @returns {Promise<number>} Número de assinaturas expiradas.
 */
export async function checkExpiredSubscriptions() {
  try {
    const now = new Date().toISOString();
    
    // Buscar assinaturas ativas que já expiraram
    const expiredSubs = await allAsync(
      `SELECT id, user_id, end_date FROM subscriptions 
       WHERE status = 'active' AND end_date < ?`,
      [now]
    );

    for (const sub of expiredSubs) {
      await runAsync(
        `UPDATE subscriptions SET status = 'expired', updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
        [sub.id]
      );

      await logSubscriptionHistory(
        sub.id,
        sub.user_id,
        'expired',
        'active',
        'expired',
        sub.end_date,
        sub.end_date
      );
    }

    return expiredSubs.length;
  } catch (err) {
    throw new Error('Erro ao verificar assinaturas expiradas: ' + err.message);
  }
}

/**
 * Verifica se um usuário tem assinatura ativa.
 * @param {number} userId - O ID do usuário.
 * @returns {Promise<boolean>} True se tem assinatura ativa, False caso contrário.
 */
export async function hasActiveSubscription(userId) {
  const subscription = await getActiveSubscription(userId);
  
  if (!subscription) {
    return false;
  }

  const now = new Date();
  const endDate = new Date(subscription.end_date);

  return endDate > now;
}

/**
 * Registra uma ação no histórico de assinaturas.
 * @param {number} subscriptionId - O ID da assinatura.
 * @param {number} userId - O ID do usuário.
 * @param {string} action - A ação realizada.
 * @param {string} previousStatus - Status anterior.
 * @param {string} newStatus - Novo status.
 * @param {string} previousEndDate - Data de término anterior.
 * @param {string} newEndDate - Nova data de término.
 * @param {number} adminId - ID do administrador (opcional).
 * @param {string} notes - Notas adicionais (opcional).
 * @returns {Promise<void>}
 */
async function logSubscriptionHistory(
  subscriptionId,
  userId,
  action,
  previousStatus,
  newStatus,
  previousEndDate,
  newEndDate,
  adminId = null,
  notes = null
) {
  const sql = `
    INSERT INTO subscription_history 
    (subscription_id, user_id, action, previous_status, new_status, 
     previous_end_date, new_end_date, admin_id, notes)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  await runAsync(sql, [
    subscriptionId,
    userId,
    action,
    previousStatus,
    newStatus,
    previousEndDate,
    newEndDate,
    adminId,
    notes
  ]);
}

/**
 * Busca o histórico de uma assinatura.
 * @param {number} subscriptionId - O ID da assinatura.
 * @returns {Promise<Array>} Array de registros do histórico.
 */
export async function getSubscriptionHistory(subscriptionId) {
  const sql = `
    SELECT 
      sh.*,
      u.email as admin_email,
      u.full_name as admin_name
    FROM subscription_history sh
    LEFT JOIN users u ON sh.admin_id = u.id
    WHERE sh.subscription_id = ?
    ORDER BY sh.created_at DESC
  `;
  return allAsync(sql, [subscriptionId]);
}

/**
 * Busca todos os usuários com informações de assinatura.
 * @param {number} limit - Limite de resultados.
 * @param {number} offset - Offset para paginação.
 * @returns {Promise<Array>} Array de usuários com dados de assinatura.
 */
export async function getAllUsersWithSubscriptions(limit = 100, offset = 0) {
  const sql = `
    SELECT 
      u.id,
      u.email,
      u.full_name,
      u.is_admin,
      u.created_at,
      s.id as subscription_id,
      s.status as subscription_status,
      s.start_date,
      s.end_date,
      s.auto_renew
    FROM users u
    LEFT JOIN (
      SELECT user_id, id, status, start_date, end_date, auto_renew,
             ROW_NUMBER() OVER (PARTITION BY user_id ORDER BY end_date DESC) as rn
      FROM subscriptions
    ) s ON u.id = s.user_id AND s.rn = 1
    ORDER BY u.created_at DESC
    LIMIT ? OFFSET ?
  `;
  return allAsync(sql, [limit, offset]);
}

/**
 * Conta o total de usuários.
 * @returns {Promise<number>} Total de usuários.
 */
export async function countUsers() {
  const result = await getAsync('SELECT COUNT(*) as count FROM users');
  return result.count;
}

/**
 * Conta o total de assinaturas por status.
 * @param {string} status - Status da assinatura (opcional).
 * @returns {Promise<number>} Total de assinaturas.
 */
export async function countSubscriptions(status = null) {
  let sql = 'SELECT COUNT(*) as count FROM subscriptions';
  const params = [];
  
  if (status) {
    sql += ' WHERE status = ?';
    params.push(status);
  }
  
  const result = await getAsync(sql, params);
  return result.count;
}
