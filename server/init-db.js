import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { mkdir } from 'fs/promises';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const dbPath = join(__dirname, '..', 'data', 'stacsy.db');

async function initDatabase() {
  // Criar diretório data se não existir
  await mkdir(join(__dirname, '..', 'data'), { recursive: true });

  const db = new sqlite3.Database(dbPath);

  db.serialize(() => {
    // Tabela de produtos
    db.run(`
      CREATE TABLE IF NOT EXISTS products (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        description TEXT,
        price REAL NOT NULL,
        category TEXT NOT NULL,
        image_url TEXT,
        image_url_2 TEXT,
        image_url_3 TEXT,
        sold_count INTEGER DEFAULT 0,
        features TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabela de carrinho
    db.run(`
      CREATE TABLE IF NOT EXISTS cart_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        product_id INTEGER NOT NULL,
        quantity INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (product_id) REFERENCES products(id)
      )
    `);

    // Tabela de pedidos (atualizada com campos de pagamento)
    db.run(`
      CREATE TABLE IF NOT EXISTS orders (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        total_price REAL NOT NULL,
        status TEXT DEFAULT 'pending',
        payment_method TEXT,
        payment_status TEXT DEFAULT 'pending',
        payment_provider TEXT,
        payment_id TEXT,
        customer_email TEXT,
        customer_name TEXT,
        customer_address TEXT,
        customer_city TEXT,
        customer_zipcode TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Tabela de itens do pedido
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
    `);

    // Tabela de transações de pagamento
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
    `);

    // Verificar se já existem produtos
    db.get('SELECT COUNT(*) as count FROM products', (err, row) => {
      if (err) {
        console.error('Erro ao verificar produtos:', err);
        db.close();
        return;
      }

      const count = row ? row.count : 0;

      if (count === 0) {
        const baseProducts = [
          {
            name: 'Netflix Premium',
            image_url: '/assets/images/netflix1.jpg',
            image_url_2: '/assets/images/netflix2.jpg',
            image_url_3: '/assets/images/netflix3.jpg',
            description: 'Acesso completo ao catálogo Netflix com 4 telas simultâneas em 4K',
            price: 24.99,
            category: 'Streaming',
            sold_count: 1250,
            features: JSON.stringify(['4 telas simultâneas', 'Qualidade 4K', 'Sem anúncios'])
          },
          {
            name: 'Spotify Premium',
            image_url: '/assets/images/spotify1.jpg',
            image_url_2: '/assets/images/spotify2.jpg',
            image_url_3: '/assets/images/spotify3.jpg',
            description: 'Música sem anúncios, downloads offline e qualidade superior',
            price: 2.99,
            category: 'Music',
            sold_count: 980,
            features: JSON.stringify(['Sem anúncios', 'Downloads offline', 'Qualidade superior'])
          },
          {
            name: 'ChatGPT Plus',
            image_url: '/assets/images/chatgpt1.jpg',
            image_url_2: '/assets/images/chatgpt2.jpg',
            image_url_3: '/assets/images/chatgpt3.jpg',
            description: 'Acesso ao GPT-4, respostas mais rápidas e prioridade em novos recursos',
            price: 9.99,
            category: 'AI',
            sold_count: 750,
            features: JSON.stringify(['GPT-4 Turbo', 'Respostas rápidas', 'Prioridade'])
          },
          {
            name: 'Adobe Creative Cloud',
            image_url: '/assets/images/default.png',
            image_url_2: '/assets/images/default.png',
            image_url_3: '/assets/images/default.png',
            description: 'Suite completa de ferramentas criativas da Adobe',
            price: 14.99,
            category: 'Software',
            sold_count: 520,
            features: JSON.stringify(['Photoshop', 'Illustrator', 'Premiere Pro'])
          },
          {
            name: 'Disney+',
            image_url: '/assets/images/disney1.jpg',
            image_url_2: '/assets/images/disney2.jpg',
            image_url_3: '/assets/images/disney3.jpg',
            description: 'Streaming de filmes e séries Disney, Pixar, Marvel, Star Wars e National Geographic',
            price: 3.99,
            category: 'Streaming',
            sold_count: 890,
            features: JSON.stringify(['Catálogo completo', '4 telas simultâneas', 'Sem anúncios'])
          },
          {
            name: 'YouTube Premium',
            image_url: '/assets/images/youtube1.jpg',
            image_url_2: '/assets/images/youtube2.jpg',
            image_url_3: '/assets/images/youtube3.jpg',
            description: 'YouTube sem anúncios, música e vídeos offline',
            price: 3.49,
            category: 'Streaming',
            sold_count: 1100,
            features: JSON.stringify(['Sem anúncios', 'YouTube Music', 'Downloads offline'])
          },
          {
            name: 'Midjourney',
            image_url: '/assets/images/Midjourney1.jpg',
            image_url_2: '/assets/images/midjourney2.jpg',
            image_url_3: '/assets/images/midjourney3.jpg',
            description: 'Geração de imagens com IA de alta qualidade',
            price: 12.99,
            category: 'AI',
            sold_count: 420,
            features: JSON.stringify(['200 gerações/mês', 'Modo rápido', 'Qualidade alta'])
          },
          {
            name: 'Microsoft 365',
            image_url: '/assets/images/default.png',
            image_url_2: '/assets/images/default.png',
            image_url_3: '/assets/images/default.png',
            description: 'Office completo com Word, Excel, PowerPoint e 1TB OneDrive',
            price: 5.99,
            category: 'Software',
            sold_count: 680,
            features: JSON.stringify(['Office completo', '1TB OneDrive', 'Suporte prioritário'])
          },
          {
            name: 'Kindle Unlimited',
            image_url: '/assets/images/default.png',
            image_url_2: '/assets/images/default.png',
            image_url_3: '/assets/images/default.png',
            description: 'Acesso ilimitado a milhões de livros, revistas e audiobooks',
            price: 4.49,
            category: 'Reading',
            sold_count: 340,
            features: JSON.stringify(['Milhões de livros', 'Audiobooks', 'Revistas'])
          },
          {
            name: 'Coursera Plus',
            image_url: '/assets/images/coursera1.jpg',
            image_url_2: '/assets/images/coursera2.jpg',
            image_url_3: '/assets/images/coursera3.jpg',
            description: 'Acesso ilimitado a mais de 7.000 cursos e certificados',
            price: 19.99,
            category: 'Learning',
            sold_count: 290,
            features: JSON.stringify(['7000+ cursos', 'Certificados', 'Acesso vitalício'])
          },
          {
            name: 'Duolingo Plus',
            image_url: '/assets/images/duolingo1.jpg',
            image_url_2: '/assets/images/duolingo2.jpg',
            image_url_3: '/assets/images/duolingo3.jpg',
            description: 'Aprenda idiomas sem anúncios e com recursos premium',
            price: 2.49,
            category: 'Learning',
            sold_count: 560,
            features: JSON.stringify(['Sem anúncios', 'Downloads offline', 'Modo offline'])
          },
          {
            name: 'Audible',
            image_url: '/assets/images/default.png',
            image_url_2: '/assets/images/default.png',
            image_url_3: '/assets/images/default.png',
            description: 'Audiobooks ilimitados e podcasts exclusivos',
            price: 6.99,
            category: 'Reading',
            sold_count: 410,
            features: JSON.stringify(['Audiobooks ilimitados', 'Podcasts exclusivos', 'Sincronização'])
          }
        ];

        // Duplicar produtos para ter mais conteúdo para paginação
        let productsToInsert = [];
        for (let i = 0; i < 3; i++) { // 3x os produtos base = 36 produtos
          productsToInsert = productsToInsert.concat(baseProducts.map(p => ({
            ...p,
            name: `${p.name} (Opção ${i + 1})`,
            description: `${p.description} - Opção ${i + 1} com detalhes extras.`,
            price: p.price + (i * 0.5), // Pequena variação de preço
            sold_count: p.sold_count + (i * 100)
          })));
        }
        
        // Inserir produtos
        const stmt = db.prepare(`
          INSERT INTO products (name, description, price, category, image_url, image_url_2, image_url_3, sold_count, features)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `);

        let inserted = 0;
        productsToInsert.forEach((product) => {
          stmt.run(
            product.name,
            product.description,
            product.price,
            product.category,
            product.image_url,
            product.image_url_2,
            product.image_url_3,
            product.sold_count,
            product.features,
            (err) => {
              if (err) {
                console.error('Erro ao inserir produto:', err);
              }
              inserted++;
              if (inserted === productsToInsert.length) {
                stmt.finalize(() => {
                  console.log(`✅ Banco de dados inicializado com sucesso!`);
                  console.log(`📊 ${productsToInsert.length} produtos inseridos`);
                  db.close();
                });
              }
            }
          );
        });
      } else {
        console.log(`⚠️ Banco de dados já contém ${count} produtos. Pulando inserção inicial.`);
        db.close();
      }
    });
  });

  db.on('error', (err) => {
    console.error('Erro do banco de dados:', err);
  });
}

initDatabase().catch(console.error);
