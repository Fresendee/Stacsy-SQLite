import { fileURLToPath } from 'url';
import { dirname } from 'path';
import readline from 'readline';
import { createUser } from './db-auth.js';
import { createSubscription } from './db-subscriptions.js';
import { runAsync } from './db.js';
import { initDb } from './db.js';
import { migrateDbAuth } from './migrate-db-auth.js';
import { migrateDbSubscriptions } from './migrate-db-subscriptions.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function question(query) {
  return new Promise(resolve => rl.question(query, resolve));
}

async function createAdminUser() {
  try {
    console.log('='.repeat(60));
    console.log('CRIAR USUÁRIO ADMINISTRADOR');
    console.log('='.repeat(60));
    console.log('');

    // Inicializar banco de dados
    await initDb();
    await migrateDbAuth();
    await migrateDbSubscriptions();

    const email = await question('Email do administrador: ');
    const password = await question('Senha: ');
    const fullName = await question('Nome completo: ');

    if (!email || !password || !fullName) {
      console.error('❌ Todos os campos são obrigatórios.');
      process.exit(1);
    }

    // Criar usuário
    console.log('\n📝 Criando usuário...');
    const user = await createUser(email, password, fullName);
    console.log(`✅ Usuário criado com ID: ${user.id}`);

    // Tornar administrador
    console.log('🔑 Concedendo permissões de administrador...');
    await runAsync('UPDATE users SET is_admin = 1 WHERE id = ?', [user.id]);
    console.log('✅ Permissões de administrador concedidas');

    // Criar assinatura
    const createSub = await question('\nDeseja criar uma assinatura para este usuário? (s/n): ');
    
    if (createSub.toLowerCase() === 's') {
      const days = await question('Duração em dias (padrão: 30): ') || '30';
      console.log(`\n📅 Criando assinatura de ${days} dias...`);
      
      const subscription = await createSubscription(user.id, parseInt(days), false);
      console.log(`✅ Assinatura criada (ID: ${subscription.id})`);
      console.log(`   Válida até: ${new Date(subscription.endDate).toLocaleString('pt-BR')}`);
    }

    console.log('\n' + '='.repeat(60));
    console.log('✅ ADMINISTRADOR CRIADO COM SUCESSO!');
    console.log('='.repeat(60));
    console.log(`\nEmail: ${email}`);
    console.log(`Nome: ${fullName}`);
    console.log(`Admin: Sim`);
    console.log('\nVocê pode fazer login em: http://localhost:3000/login.html');
    console.log('E acessar o painel admin em: http://localhost:3000/admin-subscriptions.html');
    console.log('');

  } catch (error) {
    console.error('\n❌ Erro ao criar administrador:', error.message);
    process.exit(1);
  } finally {
    rl.close();
    process.exit(0);
  }
}

createAdminUser();
