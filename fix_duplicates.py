import re
import os

# Páginas a corrigir
pages = [
    'sobre.html', 'sobre.en.html',
    'revendedor.html', 'revendedor.en.html',
    'contact.html', 'contact.en.html'
]

public_dir = '/home/ubuntu/stacsy_project_updated/public'

for page in pages:
    filepath = os.path.join(public_dir, page)
    if not os.path.exists(filepath):
        print(f"Arquivo não encontrado: {filepath}")
        continue
    
    with open(filepath, 'r', encoding='utf-8') as f:
        content = f.read()
    
    # Remover o segundo language-selector (o antigo com links estáticos)
    # Padrão: <div class="language-selector"> ... </div> (segundo)
    pattern = r'(<div class="language-selector">[\s\S]*?</div>)\s*(<div class="language-selector">[\s\S]*?</div>)'
    
    def replace_func(match):
        # Manter apenas o primeiro seletor
        return match.group(1)
    
    content_fixed = re.sub(pattern, replace_func, content)
    
    with open(filepath, 'w', encoding='utf-8') as f:
        f.write(content_fixed)
    
    print(f"✓ Corrigido: {page}")

print("\nDuplicatas removidas com sucesso!")
