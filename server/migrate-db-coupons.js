import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Erro ao conectar ao banco de dados:', err);
    process.exit(1);
  }
  console.log('✅ Conectado ao banco de dados SQLite');
});

db.serialize(() => {
  console.log('🔄 Iniciando migração para sistema de cupons...');

  // Criar tabela de cupons
  db.run(`
    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT UNIQUE NOT NULL,
      description TEXT,
      discount_type TEXT NOT NULL CHECK(discount_type IN ('percentage', 'fixed')),
      discount_value REAL NOT NULL,
      min_purchase_amount REAL DEFAULT 0,
      max_discount_amount REAL,
      usage_limit INTEGER,
      usage_count INTEGER DEFAULT 0,
      valid_from DATETIME DEFAULT CURRENT_TIMESTAMP,
      valid_until DATETIME,
      is_active INTEGER DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) {
      console.error('❌ Erro ao criar tabela coupons:', err);
    } else {
      console.log('✅ Tabela coupons criada/verificada');
    }
  });

  // Criar tabela de uso de cupons
  db.run(`
    CREATE TABLE IF NOT EXISTS coupon_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coupon_id INTEGER NOT NULL,
      order_id INTEGER NOT NULL,
      user_id INTEGER,
      discount_amount REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (coupon_id) REFERENCES coupons(id),
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `, (err) => {
    if (err) {
      console.error('❌ Erro ao criar tabela coupon_usage:', err);
    } else {
      console.log('✅ Tabela coupon_usage criada/verificada');
    }
  });

  // Adicionar coluna de cupom na tabela orders
  db.run(`ALTER TABLE orders ADD COLUMN coupon_code TEXT`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('❌ Erro ao adicionar coluna coupon_code:', err.message);
    } else if (err) {
      console.log('⚠️  Coluna coupon_code já existe, pulando...');
    } else {
      console.log('✅ Coluna coupon_code adicionada à tabela orders');
    }
  });

  db.run(`ALTER TABLE orders ADD COLUMN discount_amount REAL DEFAULT 0`, (err) => {
    if (err && !err.message.includes('duplicate column name')) {
      console.error('❌ Erro ao adicionar coluna discount_amount:', err.message);
    } else if (err) {
      console.log('⚠️  Coluna discount_amount já existe, pulando...');
    } else {
      console.log('✅ Coluna discount_amount adicionada à tabela orders');
    }

    // Fechar conexão após todas as operações
    setTimeout(() => {
      db.close((err) => {
        if (err) {
          console.error('❌ Erro ao fechar banco de dados:', err);
        } else {
          console.log('✅ Migração de cupons concluída com sucesso!');
        }
      });
    }, 500);
  });
});

export { db };
