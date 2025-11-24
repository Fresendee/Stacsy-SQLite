import { runAsync, getAsync } from './db.js';
import bcrypt from 'bcrypt';

const saltRounds = 10;

/**
 * Cria um novo usuário no banco de dados.
 * @param {string} email - O email do usuário.
 * @param {string} password - A senha do usuário (será hasheada).
 * @param {string} fullName - O nome completo do usuário.
 * @returns {Promise<object>} O objeto do usuário criado (id, email, fullName).
 */
export async function createUser(email, password, fullName) {
  try {
    const hash = await bcrypt.hash(password, saltRounds);
    const sql = `INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)`;
    const result = await runAsync(sql, [email, hash, fullName]);
    return { id: result.lastID, email, full_name: fullName };
  } catch (err) {
    if (err.message.includes('UNIQUE constraint failed')) {
      throw new Error('Este email já está cadastrado.');
    }
    throw new Error('Erro ao criar usuário: ' + err.message);
  }
}

/**
 * Busca um usuário pelo email.
 * @param {string} email - O email do usuário.
 * @returns {Promise<object|null>} O objeto do usuário (incluindo password_hash) ou null.
 */
export async function findUserByEmail(email) {
  const sql = `SELECT id, email, password_hash, full_name, reset_password_token, reset_password_expires FROM users WHERE email = ?`;
  return getAsync(sql, [email]);
}

/**
 * Busca um usuário pelo ID.
 * @param {number} id - O ID do usuário.
 * @returns {Promise<object|null>} O objeto do usuário (sem password_hash) ou null.
 */
export async function findUserById(id) {
  const sql = `SELECT id, email, full_name, is_admin FROM users WHERE id = ?`;
  return getAsync(sql, [id]);
}

/**
 * Gera e armazena um token de recuperação de senha para um usuário.
 * @param {string} email - O email do usuário.
 * @param {string} token - O token de recuperação de senha.
 * @param {number} expires - O timestamp de expiração do token.
 * @returns {Promise<void>}
 */
export async function setPasswordResetToken(email, token, expires) {
  const sql = `
    UPDATE users 
    SET reset_password_token = ?, reset_password_expires = ? 
    WHERE email = ?
  `;
  await runAsync(sql, [token, expires, email]);
}

/**
 * Busca um usuário pelo token de recuperação de senha.
 * @param {string} token - O token de recuperação de senha.
 * @returns {Promise<object|null>} O objeto do usuário ou null.
 */
export async function findUserByResetToken(token) {
  const sql = `
    SELECT id, email, full_name, is_admin, reset_password_expires 
    FROM users 
    WHERE reset_password_token = ? AND reset_password_expires > ?
  `;
  // Verifica se o token não expirou (timestamp atual em milissegundos)
  return getAsync(sql, [token, Date.now()]);
}

/**
 * Redefine a senha do usuário e limpa o token de recuperação.
 * @param {number} id - O ID do usuário.
 * @param {string} newPassword - A nova senha.
 * @returns {Promise<void>}
 */
export async function resetPassword(id, newPassword) {
  const hash = await bcrypt.hash(newPassword, saltRounds);
  const sql = `
    UPDATE users 
    SET password_hash = ?, reset_password_token = NULL, reset_password_expires = NULL, updated_at = CURRENT_TIMESTAMP 
    WHERE id = ?
  `;
  const result = await runAsync(sql, [hash, id]);
  if (result.changes === 0) {
    throw new Error('Usuário não encontrado.');
  }
}



/**
 * Compara a senha fornecida com o hash armazenado.
 * @param {string} password - A senha em texto puro.
 * @param {string} hash - O hash da senha armazenado.
 * @returns {Promise<boolean>} True se as senhas coincidirem, False caso contrário.
 */
export function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

/**
 * Atualiza o nome completo e/ou a senha de um usuário.
 * @param {number} id - O ID do usuário.
 * @param {string} fullName - O novo nome completo.
 * @param {string} newPassword - A nova senha (opcional).
 * @returns {Promise<void>}
 */
export async function updateUser(id, fullName, newPassword = null) {
  let sql = `UPDATE users SET full_name = ?, updated_at = CURRENT_TIMESTAMP`;
  const params = [fullName];

  if (newPassword) {
    const hash = await bcrypt.hash(newPassword, saltRounds);
    sql += `, password_hash = ?`;
    params.push(hash);
  }

  sql += ` WHERE id = ?`;
  params.push(id);

  const result = await runAsync(sql, params);
  if (result.changes === 0) {
    throw new Error('Usuário não encontrado.');
  }
}

/**
 * Exclui um usuário pelo ID.
 * @param {number} id - O ID do usuário.
 * @returns {Promise<void>}
 */
export async function deleteUser(id) {
  try {
    // 1. Excluir histórico de assinaturas
    await runAsync(`DELETE FROM subscription_history WHERE user_id = ?`, [id]);

    // 2. Excluir assinaturas
    await runAsync(`DELETE FROM subscriptions WHERE user_id = ?`, [id]);

    // 3. Excluir o usuário
    const sql = `DELETE FROM users WHERE id = ?`;
    const result = await runAsync(sql, [id]);
    
    if (result.changes === 0) {
      throw new Error('Usuário não encontrado.');
    }
  } catch (err) {
    throw new Error('Erro ao excluir usuário: ' + err.message);
  }
}
