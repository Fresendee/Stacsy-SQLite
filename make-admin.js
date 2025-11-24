import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, 'data', 'stacsy.db');

const db = new sqlite3.Database(dbPath);

const email = process.argv[2] || 'admin@test.com';

db.run('UPDATE users SET is_admin = 1 WHERE email = ?', [email], function(err) {
  if (err) {
    console.error('Erro:', err);
  } else {
    console.log(`✅ Usuário ${email} agora é admin (${this.changes} registro(s) atualizado(s))`);
  }
  
  db.get('SELECT email, is_admin FROM users WHERE email = ?', [email], (err, row) => {
    if (row) {
      console.log('Verificação:', row);
    }
    db.close();
  });
});
