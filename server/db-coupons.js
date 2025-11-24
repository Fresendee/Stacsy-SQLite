import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

let db = null;

function getDb() {
  if (!db) {
    db = new sqlite3.Database(dbPath);
  }
  return db;
}

// ==================== FUNÇÕES DE CUPONS ====================

/**
 * Criar um novo cupom
 */
export function createCoupon(couponData) {
  return new Promise((resolve, reject) => {
    const {
      code,
      description,
      discountType,
      discountValue,
      minPurchaseAmount = 0,
      maxDiscountAmount = null,
      usageLimit = null,
      validFrom = null,
      validUntil = null,
      isActive = 1
    } = couponData;

    const sql = `
      INSERT INTO coupons (
        code, description, discount_type, discount_value,
        min_purchase_amount, max_discount_amount, usage_limit,
        valid_from, valid_until, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    getDb().run(
      sql,
      [
        code.toUpperCase(),
        description,
        discountType,
        discountValue,
        minPurchaseAmount,
        maxDiscountAmount,
        usageLimit,
        validFrom,
        validUntil,
        isActive
      ],
      function (err) {
        if (err) {
          if (err.message.includes('UNIQUE constraint failed')) {
            reject(new Error('Código de cupom já existe'));
          } else {
            reject(err);
          }
        } else {
          resolve({ id: this.lastID, code: code.toUpperCase() });
        }
      }
    );
  });
}

/**
 * Buscar cupom por código
 */
export function getCouponByCode(code) {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM coupons WHERE code = ?';
    getDb().get(sql, [code.toUpperCase()], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * Buscar cupom por ID
 */
export function getCouponById(id) {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM coupons WHERE id = ?';
    getDb().get(sql, [id], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * Listar todos os cupons
 */
export function getAllCoupons() {
  return new Promise((resolve, reject) => {
    const sql = 'SELECT * FROM coupons ORDER BY created_at DESC';
    getDb().all(sql, [], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

/**
 * Atualizar cupom
 */
export function updateCoupon(id, couponData) {
  return new Promise((resolve, reject) => {
    const {
      description,
      discountType,
      discountValue,
      minPurchaseAmount,
      maxDiscountAmount,
      usageLimit,
      validFrom,
      validUntil,
      isActive
    } = couponData;

    const sql = `
      UPDATE coupons SET
        description = ?,
        discount_type = ?,
        discount_value = ?,
        min_purchase_amount = ?,
        max_discount_amount = ?,
        usage_limit = ?,
        valid_from = ?,
        valid_until = ?,
        is_active = ?,
        updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `;

    getDb().run(
      sql,
      [
        description,
        discountType,
        discountValue,
        minPurchaseAmount,
        maxDiscountAmount,
        usageLimit,
        validFrom,
        validUntil,
        isActive,
        id
      ],
      function (err) {
        if (err) reject(err);
        else if (this.changes === 0) reject(new Error('Cupom não encontrado'));
        else resolve({ id, changes: this.changes });
      }
    );
  });
}

/**
 * Deletar cupom
 */
export function deleteCoupon(id) {
  return new Promise((resolve, reject) => {
    const sql = 'DELETE FROM coupons WHERE id = ?';
    getDb().run(sql, [id], function (err) {
      if (err) reject(err);
      else if (this.changes === 0) reject(new Error('Cupom não encontrado'));
      else resolve({ id, changes: this.changes });
    });
  });
}

/**
 * Validar cupom
 */
export async function validateCoupon(code, orderTotal, userId = null) {
  try {
    const coupon = await getCouponByCode(code);
    
    if (!coupon) {
      return { valid: false, error: 'Cupom não encontrado' };
    }

    // Verificar se está ativo
    if (!coupon.is_active) {
      return { valid: false, error: 'Cupom inativo' };
    }

    // Verificar data de validade
    const now = new Date();
    if (coupon.valid_from && new Date(coupon.valid_from) > now) {
      return { valid: false, error: 'Cupom ainda não está válido' };
    }
    if (coupon.valid_until && new Date(coupon.valid_until) < now) {
      return { valid: false, error: 'Cupom expirado' };
    }

    // Verificar valor mínimo de compra
    if (orderTotal < coupon.min_purchase_amount) {
      return {
        valid: false,
        error: `Valor mínimo de compra: R$ ${coupon.min_purchase_amount.toFixed(2)}`
      };
    }

    // Verificar limite de uso
    if (coupon.usage_limit && coupon.usage_count >= coupon.usage_limit) {
      return { valid: false, error: 'Cupom atingiu o limite de uso' };
    }

    // Calcular desconto
    let discountAmount = 0;
    if (coupon.discount_type === 'percentage') {
      discountAmount = (orderTotal * coupon.discount_value) / 100;
      if (coupon.max_discount_amount && discountAmount > coupon.max_discount_amount) {
        discountAmount = coupon.max_discount_amount;
      }
    } else if (coupon.discount_type === 'fixed') {
      discountAmount = coupon.discount_value;
    }

    // Garantir que o desconto não seja maior que o total
    discountAmount = Math.min(discountAmount, orderTotal);

    return {
      valid: true,
      coupon,
      discountAmount,
      finalTotal: orderTotal - discountAmount
    };
  } catch (err) {
    return { valid: false, error: err.message };
  }
}

/**
 * Registrar uso de cupom
 */
export function recordCouponUsage(couponId, orderId, userId, discountAmount) {
  return new Promise((resolve, reject) => {
    const db = getDb();
    
    db.serialize(() => {
      // Inserir registro de uso
      const insertSql = `
        INSERT INTO coupon_usage (coupon_id, order_id, user_id, discount_amount)
        VALUES (?, ?, ?, ?)
      `;
      
      db.run(insertSql, [couponId, orderId, userId, discountAmount], function (err) {
        if (err) {
          reject(err);
          return;
        }

        // Incrementar contador de uso
        const updateSql = `
          UPDATE coupons SET usage_count = usage_count + 1
          WHERE id = ?
        `;
        
        db.run(updateSql, [couponId], function (err) {
          if (err) reject(err);
          else resolve({ usageId: this.lastID });
        });
      });
    });
  });
}

/**
 * Obter histórico de uso de um cupom
 */
export function getCouponUsageHistory(couponId) {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT cu.*, o.total, o.created_at as order_date, u.email as user_email
      FROM coupon_usage cu
      LEFT JOIN orders o ON cu.order_id = o.id
      LEFT JOIN users u ON cu.user_id = u.id
      WHERE cu.coupon_id = ?
      ORDER BY cu.created_at DESC
    `;
    
    getDb().all(sql, [couponId], (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

/**
 * Obter estatísticas de cupons
 */
export function getCouponStats() {
  return new Promise((resolve, reject) => {
    const sql = `
      SELECT 
        COUNT(*) as total_coupons,
        SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_coupons,
        SUM(usage_count) as total_usage,
        SUM(CASE WHEN usage_limit IS NOT NULL AND usage_count >= usage_limit THEN 1 ELSE 0 END) as exhausted_coupons
      FROM coupons
    `;
    
    getDb().get(sql, [], (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * Fechar conexão com o banco de dados
 */
export function closeCouponDb() {
  if (db) {
    db.close();
    db = null;
  }
}
