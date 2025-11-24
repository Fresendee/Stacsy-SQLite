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
  console.log('🔄 Iniciando migração do banco de dados...');

  // Adicionar colunas de pagamento na tabela orders
  const alterations = [
    'ALTER TABLE orders ADD COLUMN payment_method TEXT',
    'ALTER TABLE orders ADD COLUMN payment_status TEXT DEFAULT "pending"',
    'ALTER TABLE orders ADD COLUMN payment_provider TEXT',
    'ALTER TABLE orders ADD COLUMN payment_id TEXT',
    'ALTER TABLE orders ADD COLUMN customer_email TEXT',
    'ALTER TABLE orders ADD COLUMN customer_name TEXT',
    'ALTER TABLE orders ADD COLUMN customer_address TEXT',
    'ALTER TABLE orders ADD COLUMN customer_city TEXT',
    'ALTER TABLE orders ADD COLUMN customer_zipcode TEXT',
    'ALTER TABLE orders ADD COLUMN updated_at DATETIME DEFAULT CURRENT_TIMESTAMP'
  ];

  let completed = 0;
  alterations.forEach((sql, index) => {
    db.run(sql, (err) => {
      if (err && !err.message.includes('duplicate column name')) {
        console.error(`❌ Erro na alteração ${index + 1}:`, err.message);
      } else if (err) {
        console.log(`⚠️  Coluna ${index + 1} já existe, pulando...`);
      } else {
        console.log(`✅ Alteração ${index + 1} aplicada com sucesso`);
      }
      
      completed++;
      if (completed === alterations.length) {
        createTables();
      }
    });
  });
});

function createTables() {
  console.log('🔄 Criando novas tabelas...');

  // Criar tabela de itens do pedido se não existir
  db.run(`
    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      price REAL NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `, (err) => {
    if (err) {
      console.error('❌ Erro ao criar tabela order_items:', err);
    } else {
      console.log('✅ Tabela order_items criada/verificada');
    }
  });

  // Criar tabela de transações de pagamento
  db.run(`
    CREATE TABLE IF NOT EXISTS payment_transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      provider TEXT NOT NULL,
      transaction_id TEXT,
      status TEXT NOT NULL,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'BRL',
      payment_method TEXT,
      metadata TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (order_id) REFERENCES orders(id)
    )
  `, (err) => {
    if (err) {
      console.error('❌ Erro ao criar tabela payment_transactions:', err);
    } else {
      console.log('✅ Tabela payment_transactions criada/verificada');
    }
    
    // Fechar conexão
    db.close((err) => {
      if (err) {
        console.error('❌ Erro ao fechar banco de dados:', err);
      } else {
        console.log('✅ Migração concluída com sucesso!');
      }
    });
  });
}
