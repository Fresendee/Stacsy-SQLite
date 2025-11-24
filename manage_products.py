import sqlite3
import json
from tabulate import tabulate

DB_PATH = './data/stacsy.db'

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def list_products(limit=10):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT id, name, description, price, category, sold_count, image_url FROM products ORDER BY sold_count DESC LIMIT ?', (limit,))
    products = cursor.fetchall()
    conn.close()
    
    if not products:
        print("Nenhum produto encontrado.")
        return

    headers = ["ID", "Nome", "Descrição (Início)", "Preço", "Categoria", "Vendidos", "Imagem Principal"]
    table_data = []
    for p in products:
        desc_short = p['description'][:40] + '...' if p['description'] and len(p['description']) > 40 else p['description']
        img_url_short = p['image_url'][:30] + '...' if p['image_url'] and len(p['image_url']) > 30 else p['image_url']
        table_data.append([
            p['id'],
            p['name'],
            desc_short,
            f"R$ {p['price']:.2f}",
            p['category'],
            p['sold_count'],
            img_url_short
        ])
        
    print(f"\n--- Top {limit} Produtos Atuais ---\n")
    print(tabulate(table_data, headers=headers, tablefmt="fancy_grid"))

def add_product_data(name, description, price, category):
    conn = get_db_connection()
    cursor = conn.cursor()
    try:
        cursor.execute(
            'INSERT INTO products (name, description, price, category, sold_count, image_url, image_url_2, image_url_3) VALUES (?, ?, ?, ?, 0, ?, ?, ?)',
            (name, description, price, category, '/assets/images/default.png', '/assets/images/default.png', '/assets/images/default.png')
        )
        conn.commit()
        new_id = cursor.lastrowid
        print(f"\n✅ Produto '{name}' adicionado com sucesso! ID: {new_id}")
        print(f"Preço: R$ {price:.2f}")
        print(f"Categoria: {category}")
        return new_id
    except Exception as e:
        print(f"\n❌ Erro ao adicionar o produto: {e}")
        conn.rollback()
        return None
    finally:
        conn.close()

def update_product_data(product_id, new_name=None, new_description=None, new_price=None, new_category=None, new_image_url=None, new_image_url_2=None, new_image_url_3=None):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('SELECT * FROM products WHERE id = ?', (product_id,))
    product = cursor.fetchone()
    
    if not product:
        print(f"Erro: Produto com ID {product_id} não encontrado.")
        conn.close()
        return

    name = new_name if new_name is not None else product['name']
    description = new_description if new_description is not None else product['description']
    price = new_price if new_price is not None else product['price']
    category = new_category if new_category is not None else product['category']
    image_url = new_image_url if new_image_url is not None else product['image_url']
    image_url_2 = new_image_url_2 if new_image_url_2 is not None else product['image_url_2']
    image_url_3 = new_image_url_3 if new_image_url_3 is not None else product['image_url_3']
    
    try:
        cursor.execute(
            'UPDATE products SET name = ?, description = ?, price = ?, category = ?, image_url = ?, image_url_2 = ?, image_url_3 = ? WHERE id = ?',
            (name, description, price, category, image_url, image_url_2, image_url_3, product_id)
        )
        conn.commit()
        print(f"\n✅ Produto com ID {product_id} atualizado com sucesso!")
        if new_name: print(f"  - Novo Nome: {name}")
        if new_description: print(f"  - Nova Descrição: {description[:80]}...")
        if new_price: print(f"  - Novo Preço: R$ {price:.2f}")
        if new_category: print(f"  - Nova Categoria: {category}")
        if new_image_url: print(f"  - Nova Imagem 1: {image_url}")
        if new_image_url_2: print(f"  - Nova Imagem 2: {image_url_2}")
        if new_image_url_3: print(f"  - Nova Imagem 3: {image_url_3}")
    except Exception as e:
        print(f"\n❌ Erro ao atualizar o produto: {e}")
        conn.rollback()
    finally:
        conn.close()

if __name__ == '__main__':
    import sys
    
    if len(sys.argv) == 1 or sys.argv[1] == 'list':
        list_products(limit=20)
    
    elif sys.argv[1] == 'add':
        args = {sys.argv[i].lstrip('--'): sys.argv[i+1] for i in range(2, len(sys.argv), 2)}
        if not all(k in args for k in ['name', 'desc', 'price', 'category']):
            print("Uso: python3 manage_products.py add --name 'Nome' --desc 'Descrição' --price 9.99 --category 'Categoria'")
            sys.exit(1)
        add_product_data(args['name'], args['desc'], float(args['price']), args['category'])
        list_products(limit=10)

    elif sys.argv[1] == 'update':
        if len(sys.argv) < 4:
            print("Uso: python3 manage_products.py update <id> [opções]")
            print("Opções: --name, --desc, --price, --category, --image_url, --image_url_2, --image_url_3")
            sys.exit(1)
            
        product_id = int(sys.argv[2])
        args = {sys.argv[i].lstrip('--'): sys.argv[i+1] for i in range(3, len(sys.argv), 2)}
        
        if 'price' in args:
            args['price'] = float(args['price'])

        update_product_data(
            product_id,
            new_name=args.get('name'),
            new_description=args.get('desc'),
            new_price=args.get('price'),
            new_category=args.get('category'),
            new_image_url=args.get('image_url'),
            new_image_url_2=args.get('image_url_2'),
            new_image_url_3=args.get('image_url_3')
        )
        list_products(limit=10)
        
    else:
        print("Comando inválido. Use 'list', 'add' ou 'update'.")
