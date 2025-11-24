# Sistema de Cupons - Stacsy

## Visão Geral

O sistema de cupons foi implementado com sucesso no projeto Stacsy, permitindo a criação, gerenciamento e aplicação de cupons de desconto durante o processo de checkout.

## Funcionalidades Implementadas

### 1. Banco de Dados

#### Tabela `coupons`
Armazena informações sobre os cupons criados:
- `id`: Identificador único
- `code`: Código do cupom (único, em maiúsculas)
- `description`: Descrição do cupom
- `discount_type`: Tipo de desconto (`percentage` ou `fixed`)
- `discount_value`: Valor do desconto
- `min_purchase_amount`: Valor mínimo de compra para aplicar o cupom
- `max_discount_amount`: Desconto máximo (para cupons percentuais)
- `usage_limit`: Limite de usos do cupom
- `usage_count`: Contador de usos
- `valid_from`: Data de início da validade
- `valid_until`: Data de término da validade
- `is_active`: Status do cupom (ativo/inativo)
- `created_at`: Data de criação
- `updated_at`: Data de atualização

#### Tabela `coupon_usage`
Registra o histórico de uso dos cupons:
- `id`: Identificador único
- `coupon_id`: Referência ao cupom usado
- `order_id`: Referência ao pedido
- `user_id`: Referência ao usuário (opcional)
- `discount_amount`: Valor do desconto aplicado
- `created_at`: Data do uso

#### Alterações na tabela `orders`
- `coupon_code`: Código do cupom aplicado
- `discount_amount`: Valor do desconto aplicado

### 2. API Endpoints

#### Endpoints Administrativos (requerem autenticação de admin)

**POST /api/coupons**
Criar novo cupom
```json
{
  "code": "DESCONTO10",
  "description": "10% de desconto",
  "discountType": "percentage",
  "discountValue": 10,
  "minPurchaseAmount": 50,
  "maxDiscountAmount": null,
  "usageLimit": 100,
  "validFrom": null,
  "validUntil": null,
  "isActive": 1
}
```

**GET /api/coupons**
Listar todos os cupons

**GET /api/coupons/:id**
Buscar cupom por ID

**PUT /api/coupons/:id**
Atualizar cupom existente

**DELETE /api/coupons/:id**
Deletar cupom

**GET /api/coupons/:id/usage**
Obter histórico de uso de um cupom

**GET /api/coupons-stats**
Obter estatísticas gerais de cupons

#### Endpoint Público

**POST /api/coupons/validate**
Validar cupom antes da compra
```json
{
  "code": "DESCONTO10",
  "orderTotal": 100
}
```

Resposta de sucesso:
```json
{
  "success": true,
  "valid": true,
  "discountAmount": 10,
  "finalTotal": 90,
  "coupon": {
    "code": "DESCONTO10",
    "description": "10% de desconto",
    "discount_type": "percentage",
    "discount_value": 10
  }
}
```

### 3. Interface Administrativa

**Página: `/admin-coupons.html`**

Funcionalidades:
- Dashboard com estatísticas de cupons
- Listagem de todos os cupons com filtros visuais de status
- Criação de novos cupons através de modal
- Edição de cupons existentes
- Visualização de histórico de uso
- Exclusão de cupons

Estatísticas exibidas:
- Total de cupons
- Cupons ativos
- Total de usos
- Cupons esgotados

### 4. Integração no Checkout

A interface de checkout foi atualizada para incluir:
- Campo de entrada para código do cupom
- Botão "Aplicar" para validar o cupom
- Mensagens de erro em caso de cupom inválido
- Exibição do desconto aplicado
- Cálculo automático do total com desconto
- Envio do código do cupom junto com os dados de checkout

O cupom é validado em tempo real e o desconto é aplicado antes do redirecionamento para o gateway de pagamento.

### 5. Validações Implementadas

O sistema valida:
- ✅ Existência do cupom
- ✅ Status ativo do cupom
- ✅ Data de validade (início e fim)
- ✅ Valor mínimo de compra
- ✅ Limite de uso do cupom
- ✅ Cálculo correto do desconto (percentual ou fixo)
- ✅ Desconto máximo (para cupons percentuais)
- ✅ Desconto não pode exceder o valor total

### 6. Tipos de Desconto

#### Desconto Percentual
- Define uma porcentagem de desconto (ex: 10%)
- Pode ter um valor máximo de desconto
- Exemplo: 10% de desconto com máximo de R$ 50

#### Desconto Fixo
- Define um valor fixo de desconto (ex: R$ 20)
- Aplicado diretamente no total
- Exemplo: R$ 20 de desconto

## Arquivos Criados/Modificados

### Novos Arquivos
1. `server/migrate-db-coupons.js` - Migração do banco de dados
2. `server/db-coupons.js` - Funções de banco de dados para cupons
3. `public/admin-coupons.html` - Interface administrativa
4. `test-coupons.sh` - Script de testes
5. `make-admin.js` - Utilitário para tornar usuário admin
6. `SISTEMA_CUPONS.md` - Esta documentação

### Arquivos Modificados
1. `server/index.js` - Adicionadas rotas de cupons
2. `server/db-payment.js` - Suporte a cupons em pedidos
3. `public/index.html` - Interface de checkout com cupons

## Como Usar

### Para Administradores

1. **Acessar o painel administrativo**
   - Fazer login como administrador
   - Acessar `/admin-coupons.html`

2. **Criar um cupom**
   - Clicar em "Criar Novo Cupom"
   - Preencher os dados:
     - Código (será convertido para maiúsculas)
     - Tipo de desconto (percentual ou fixo)
     - Valor do desconto
     - Valor mínimo de compra (opcional)
     - Desconto máximo (opcional, para percentuais)
     - Limite de uso (opcional)
     - Datas de validade (opcional)
     - Status ativo/inativo
   - Salvar

3. **Gerenciar cupons**
   - Visualizar lista de cupons com status
   - Editar cupons existentes
   - Ver histórico de uso
   - Deletar cupons não utilizados

### Para Clientes

1. **Aplicar cupom no checkout**
   - Adicionar produtos ao carrinho
   - Ir para o checkout
   - Inserir o código do cupom no campo "Cupom de Desconto"
   - Clicar em "Aplicar"
   - Verificar o desconto aplicado
   - Finalizar a compra

## Exemplos de Cupons

### Cupom Percentual Simples
```json
{
  "code": "DESCONTO10",
  "description": "10% de desconto",
  "discountType": "percentage",
  "discountValue": 10,
  "minPurchaseAmount": 0,
  "isActive": 1
}
```

### Cupom Percentual com Limite
```json
{
  "code": "PRIMEIRACOMPRA",
  "description": "15% de desconto na primeira compra (máx R$ 50)",
  "discountType": "percentage",
  "discountValue": 15,
  "minPurchaseAmount": 100,
  "maxDiscountAmount": 50,
  "usageLimit": 1,
  "isActive": 1
}
```

### Cupom de Valor Fixo
```json
{
  "code": "GANHE20",
  "description": "R$ 20 de desconto",
  "discountType": "fixed",
  "discountValue": 20,
  "minPurchaseAmount": 50,
  "usageLimit": 100,
  "isActive": 1
}
```

### Cupom com Data de Validade
```json
{
  "code": "BLACKFRIDAY",
  "description": "Black Friday - 30% de desconto",
  "discountType": "percentage",
  "discountValue": 30,
  "minPurchaseAmount": 0,
  "validFrom": "2024-11-24T00:00:00",
  "validUntil": "2024-11-30T23:59:59",
  "isActive": 1
}
```

## Testes

Execute o script de testes para verificar o funcionamento:

```bash
./test-coupons.sh
```

O script testa:
- Criação de cupons
- Listagem de cupons
- Validação com valor suficiente
- Validação com valor insuficiente
- Estatísticas

## Segurança

- Endpoints administrativos protegidos por autenticação e verificação de permissão de admin
- Validação de cupom é feita no servidor, não no cliente
- Códigos de cupom são convertidos para maiúsculas automaticamente
- Registro de uso de cupons para auditoria
- Prevenção de uso múltiplo através de contadores

## Melhorias Futuras Sugeridas

1. **Cupons por usuário**: Limitar uso de cupom por usuário
2. **Cupons por categoria**: Aplicar desconto apenas em categorias específicas
3. **Cupons por produto**: Aplicar desconto apenas em produtos específicos
4. **Cupons cumulativos**: Permitir uso de múltiplos cupons
5. **Geração automática**: Gerar códigos de cupom automaticamente
6. **Exportação de relatórios**: Exportar dados de uso em CSV/Excel
7. **Notificações**: Alertas quando cupons estão próximos do limite
8. **Cupons de primeira compra**: Detectar automaticamente primeira compra do usuário

## Suporte

Para dúvidas ou problemas com o sistema de cupons, consulte os logs do servidor ou entre em contato com o administrador do sistema.
