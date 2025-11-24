import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

export async function migrateDbSubscriptions() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erro ao conectar ao banco de dados para migração de assinaturas:', err);
        return reject(err);
      }
      console.log('Conectado ao banco de dados SQLite para migração de assinaturas');

      db.serialize(() => {
        // Tabela de Assinaturas
        db.run(`
          CREATE TABLE IF NOT EXISTS subscriptions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'active',
            start_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            end_date DATETIME NOT NULL,
            auto_renew INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
          )
        `, (err) => {
          if (err) {
            console.error('Erro ao criar tabela subscriptions:', err);
            db.close(() => reject(err));
            return;
          }
          console.log('✅ Tabela subscriptions criada/verificada');

          // Tabela de Histórico de Assinaturas
          db.run(`
            CREATE TABLE IF NOT EXISTS subscription_history (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              subscription_id INTEGER NOT NULL,
              user_id INTEGER NOT NULL,
              action TEXT NOT NULL,
              previous_status TEXT,
              new_status TEXT,
              previous_end_date DATETIME,
              new_end_date DATETIME,
              admin_id INTEGER,
              notes TEXT,
              created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
              FOREIGN KEY (subscription_id) REFERENCES subscriptions(id) ON DELETE CASCADE,
              FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
              FOREIGN KEY (admin_id) REFERENCES users(id) ON DELETE SET NULL
            )
          `, (err) => {
            if (err) {
              console.error('Erro ao criar tabela subscription_history:', err);
              db.close(() => reject(err));
              return;
            }
            console.log('✅ Tabela subscription_history criada/verificada');

            // Adicionar coluna is_admin à tabela users
            db.run(`
              ALTER TABLE users ADD COLUMN is_admin INTEGER DEFAULT 0
            `, (err) => {
              if (err && !err.message.includes('duplicate column name')) {
                console.error('Erro ao adicionar coluna is_admin à tabela users:', err);
                db.close(() => reject(err));
                return;
              }
              console.log('✅ Coluna is_admin na tabela users verificada/adicionada');

              // Criar índices para melhor performance
              db.run(`
                CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id ON subscriptions(user_id)
              `, (err) => {
                if (err) {
                  console.error('Erro ao criar índice idx_subscriptions_user_id:', err);
                }
                console.log('✅ Índice idx_subscriptions_user_id criado/verificado');

                db.run(`
                  CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status)
                `, (err) => {
                  if (err) {
                    console.error('Erro ao criar índice idx_subscriptions_status:', err);
                  }
                  console.log('✅ Índice idx_subscriptions_status criado/verificado');

                  db.run(`
                    CREATE INDEX IF NOT EXISTS idx_subscription_history_user_id ON subscription_history(user_id)
                  `, (err) => {
                    if (err) {
                      console.error('Erro ao criar índice idx_subscription_history_user_id:', err);
                    }
                    console.log('✅ Índice idx_subscription_history_user_id criado/verificado');

                    db.close(() => {
                      console.log('Banco de dados fechado após migração de assinaturas');
                      resolve();
                    });
                  });
                });
              });
            });
          });
        });
      });
    });
  });
}
