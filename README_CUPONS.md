# Sistema de Cupons - Stacsy

## 🎉 Implementação Completa

O sistema de cupons foi adicionado com sucesso ao projeto Stacsy! Este documento fornece instruções de instalação e uso.

## 📦 O que foi implementado

✅ **Banco de Dados**
- Tabela `coupons` para armazenar cupons
- Tabela `coupon_usage` para histórico de uso
- Campos adicionados na tabela `orders` para cupons

✅ **API Backend**
- 8 endpoints para gerenciamento de cupons
- Validação completa de cupons
- Registro automático de uso

✅ **Interface Administrativa**
- Painel de gerenciamento de cupons (`/admin-coupons.html`)
- Dashboard com estatísticas
- CRUD completo de cupons
- Visualização de histórico de uso

✅ **Integração no Checkout**
- Campo de cupom no formulário de checkout
- Validação em tempo real
- Exibição de desconto aplicado
- Cálculo automático do total

## 🚀 Instalação

### 1. Extrair o projeto
```bash
unzip stacsy_with_coupons.zip
cd stacsy_project_updated
```

### 2. Instalar dependências
```bash
npm install
```

### 3. Executar migração do banco de dados
```bash
node server/migrate-db-coupons.js
```

### 4. Criar usuário administrador
```bash
# Primeiro, registre um usuário normalmente através da interface web
# Depois, torne-o admin com o comando:
node make-admin.js seu-email@exemplo.com
```

### 5. Iniciar o servidor
```bash
npm start
# ou
node server/index.js
```

O servidor estará disponível em `http://localhost:3000`

## 📋 Como Usar

### Para Administradores

1. **Acessar o painel de cupons**
   - Faça login como administrador
   - Acesse: `http://localhost:3000/admin-coupons.html`

2. **Criar um cupom**
   - Clique em "Criar Novo Cupom"
   - Preencha os campos:
     - **Código**: Nome do cupom (ex: DESCONTO10)
     - **Tipo de Desconto**: Porcentagem ou Valor Fixo
     - **Valor do Desconto**: 10 (para 10% ou R$ 10)
     - **Valor Mínimo de Compra**: Opcional
     - **Desconto Máximo**: Opcional (para limitar descontos percentuais)
     - **Limite de Uso**: Opcional (quantas vezes pode ser usado)
     - **Válido De/Até**: Opcional (período de validade)
     - **Cupom Ativo**: Marque para ativar
   - Clique em "Salvar Cupom"

3. **Gerenciar cupons**
   - Ver lista de todos os cupons
   - Editar cupons existentes (ícone de lápis)
   - Ver histórico de uso (ícone de gráfico)
   - Deletar cupons (ícone de lixeira)

### Para Clientes

1. **Usar um cupom na compra**
   - Adicione produtos ao carrinho
   - Clique em "Finalizar Compra"
   - No formulário de checkout, localize o campo "Cupom de Desconto"
   - Digite o código do cupom (ex: DESCONTO10)
   - Clique em "Aplicar"
   - Verifique o desconto aplicado
   - Complete o pagamento

## 🧪 Testes

Execute o script de testes para verificar o funcionamento:

```bash
./test-coupons.sh
```

Este script testa:
- ✅ Criação de cupons
- ✅ Listagem de cupons
- ✅ Validação com valor suficiente
- ✅ Validação com valor insuficiente
- ✅ Estatísticas de cupons

## 📊 Tipos de Cupons Suportados

### 1. Cupom Percentual
Desconto baseado em porcentagem do valor total.

**Exemplo:**
- Código: `DESCONTO10`
- Tipo: Porcentagem
- Valor: 10
- Resultado: 10% de desconto

### 2. Cupom de Valor Fixo
Desconto de valor fixo em reais.

**Exemplo:**
- Código: `GANHE20`
- Tipo: Valor Fixo
- Valor: 20
- Resultado: R$ 20 de desconto

### 3. Cupom com Valor Mínimo
Requer valor mínimo de compra.

**Exemplo:**
- Código: `BEMVINDO`
- Tipo: Porcentagem
- Valor: 15
- Valor Mínimo: 50
- Resultado: 15% de desconto em compras acima de R$ 50

### 4. Cupom com Desconto Máximo
Limita o valor máximo do desconto.

**Exemplo:**
- Código: `VIP25`
- Tipo: Porcentagem
- Valor: 25
- Desconto Máximo: 100
- Resultado: 25% de desconto, limitado a R$ 100

### 5. Cupom com Limite de Uso
Limita quantas vezes pode ser usado.

**Exemplo:**
- Código: `LIMITADO`
- Limite de Uso: 50
- Resultado: Pode ser usado apenas 50 vezes

### 6. Cupom com Validade
Define período de validade.

**Exemplo:**
- Código: `BLACKFRIDAY`
- Válido De: 24/11/2024 00:00
- Válido Até: 30/11/2024 23:59
- Resultado: Válido apenas neste período

## 🔐 Segurança

- ✅ Endpoints administrativos protegidos por autenticação
- ✅ Validação de permissões de administrador
- ✅ Validação de cupons no servidor (não no cliente)
- ✅ Registro de uso para auditoria
- ✅ Prevenção de uso excessivo através de contadores

## 📁 Arquivos Importantes

### Novos Arquivos
- `server/migrate-db-coupons.js` - Migração do banco
- `server/db-coupons.js` - Funções de banco de dados
- `public/admin-coupons.html` - Interface administrativa
- `test-coupons.sh` - Script de testes
- `make-admin.js` - Tornar usuário admin
- `SISTEMA_CUPONS.md` - Documentação completa

### Arquivos Modificados
- `server/index.js` - Rotas de cupons adicionadas
- `server/db-payment.js` - Suporte a cupons em pedidos
- `public/index.html` - Interface de checkout atualizada

## 🎯 Exemplos de Uso

### Criar cupom de 10% de desconto
```bash
curl -X POST http://localhost:3000/api/coupons \
  -H "Content-Type: application/json" \
  -b cookies.txt \
  -d '{
    "code": "DESCONTO10",
    "description": "10% de desconto",
    "discountType": "percentage",
    "discountValue": 10,
    "isActive": 1
  }'
```

### Validar cupom
```bash
curl -X POST http://localhost:3000/api/coupons/validate \
  -H "Content-Type: application/json" \
  -d '{
    "code": "DESCONTO10",
    "orderTotal": 100
  }'
```

## 🐛 Solução de Problemas

### Erro: "Acesso negado. Permissões de administrador necessárias."
**Solução:** Torne seu usuário admin:
```bash
node make-admin.js seu-email@exemplo.com
```

### Erro: "Cupom não encontrado"
**Solução:** Verifique se o cupom foi criado corretamente:
```bash
./test-coupons.sh
```

### Erro: "Valor mínimo de compra não atingido"
**Solução:** O cupom tem um valor mínimo de compra. Adicione mais produtos ao carrinho.

## 📞 Suporte

Para mais informações, consulte:
- `SISTEMA_CUPONS.md` - Documentação técnica completa
- Logs do servidor em `/tmp/server.log`

## 🎨 Melhorias Futuras

Sugestões para expandir o sistema:
- [ ] Cupons por usuário (uso único por cliente)
- [ ] Cupons por categoria de produto
- [ ] Cupons por produto específico
- [ ] Cupons cumulativos
- [ ] Geração automática de códigos
- [ ] Exportação de relatórios
- [ ] Notificações de limite de uso
- [ ] Cupons de primeira compra automáticos

## ✅ Checklist de Implementação

- [x] Banco de dados criado
- [x] API endpoints implementados
- [x] Interface administrativa criada
- [x] Integração no checkout
- [x] Validações implementadas
- [x] Testes criados
- [x] Documentação completa
- [x] Exemplos de uso
- [x] Scripts utilitários

---

**Desenvolvido para Stacsy** 🚀
