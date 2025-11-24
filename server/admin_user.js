import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import bcrypt from 'bcrypt';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');
const saltRounds = 10;

// Funções de banco de dados (versões simplificadas para este script)
let db;

function connectDb() {
  return new Promise((resolve, reject) => {
    db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Erro ao conectar ao banco de dados:', err);
        reject(err);
      } else {
        console.log('Banco de dados conectado para criação de admin.');
        resolve();
      }
    });
  });
}

function runAsync(sql, params = []) {
  return new Promise((resolve, reject) => {
    if (!db) return reject(new Error("Database not connected"));
    db.run(sql, params, function(err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function closeDb() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else {
          console.log("Conexão com banco de dados fechada.");
          resolve();
        }
      });
    } else {
      resolve();
    }
  });
}

// Função para criar usuário (adaptada de db-auth.js)
async function createUser(email, password, fullName) {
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

// Função principal
async function createAdminUser() {
  try {
    await connectDb();
    
    const email = 'admin@stacsy.com';
    const password = 'adminpassword'; // Senha temporária
    const fullName = 'Administrador Stacsy';

    console.log(`Tentando criar usuário administrador: ${email}`);
    
    const user = await createUser(email, password, fullName);
    console.log(`✅ Usuário administrador criado com sucesso: ${user.email}`);
    console.log('Por favor, altere a senha imediatamente após o primeiro login.');

  } catch (error) {
    if (error.message.includes('Este email já está cadastrado')) {
      console.log(`⚠️ Usuário administrador (admin@stacsy.com) já existe. Pulando criação.`);
    } else {
      console.error('❌ Erro ao criar usuário administrador:', error.message);
    }
  } finally {
    await closeDb();
  }
}

createAdminUser();
