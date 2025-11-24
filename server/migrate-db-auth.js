import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

export async function migrateDbAuth() {
  return new Promise((resolve, reject) => {
    const db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erro ao conectar ao banco de dados para migração de autenticação:', err);
        return reject(err);
      }
      console.log('Conectado ao banco de dados SQLite para migração de autenticação');

      db.serialize(() => {
        // Tabela de Usuários
        db.run(`
          CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            full_name TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
          )
        `, (err) => {
          if (err) {
            console.error('Erro ao criar tabela users:', err);
            db.close(() => reject(err));
            return;
          }
          console.log('✅ Tabela users criada/verificada');

          // Adicionar coluna user_id à tabela orders (para vincular pedidos a usuários)
          db.run(`
            ALTER TABLE orders ADD COLUMN user_id INTEGER
          `, (err) => {
            if (err && !err.message.includes('duplicate column name')) {
              console.error('Erro ao adicionar coluna user_id à tabela orders:', err);
              db.close(() => reject(err));
              return;
            }
            console.log('✅ Coluna user_id na tabela orders verificada/adicionada');

            db.close(() => {
              console.log('Banco de dados fechado após migração de autenticação');
              resolve();
            });
          });
        });
      });
    });
  });
}
