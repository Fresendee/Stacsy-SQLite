import { runAsync } from './db.js';

export async function migrateDbPasswordReset() {
  console.log('Iniciando migração para recuperação de senha...');
  try {
    await runAsync(`
      ALTER TABLE users ADD COLUMN reset_password_token TEXT;
    `);
    console.log('Coluna reset_password_token adicionada à tabela users.');
  } catch (error) {
    if (error.message.includes('duplicate column name: reset_password_token')) {
      console.log('Coluna reset_password_token já existe. Ignorando.');
    } else {
      console.error('Erro ao adicionar coluna reset_password_token:', error.message);
      throw error;
    }
  }

  try {
    await runAsync(`
      ALTER TABLE users ADD COLUMN reset_password_expires INTEGER;
    `);
    console.log('Coluna reset_password_expires adicionada à tabela users.');
  } catch (error) {
    if (error.message.includes('duplicate column name: reset_password_expires')) {
      console.log('Coluna reset_password_expires já existe. Ignorando.');
    } else {
      console.error('Erro ao adicionar coluna reset_password_expires:', error.message);
      throw error;
    }
  }
  console.log('Migração de recuperação de senha concluída.');
}
