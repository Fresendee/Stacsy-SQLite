#!/bin/bash

echo "=== Teste do Sistema de Cupons ==="
echo ""

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

BASE_URL="http://localhost:3000"

# Função para fazer login como admin
login_admin() {
  echo -e "${YELLOW}1. Fazendo login como admin...${NC}"
  
  # Primeiro, criar um usuário admin se não existir
  curl -s -X POST "$BASE_URL/api/auth/register" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@test.com","password":"admin123","fullName":"Admin Test"}' \
    -c /tmp/cookies.txt > /dev/null 2>&1
  
  # Fazer login
  RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@test.com","password":"admin123"}' \
    -c /tmp/cookies.txt)
  
  if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Login realizado com sucesso${NC}"
  else
    echo -e "${RED}✗ Erro no login${NC}"
    echo "$RESPONSE"
    exit 1
  fi
  echo ""
}

# Função para criar cupom
create_coupon() {
  echo -e "${YELLOW}2. Criando cupom de desconto...${NC}"
  
  RESPONSE=$(curl -s -X POST "$BASE_URL/api/coupons" \
    -H "Content-Type: application/json" \
    -b /tmp/cookies.txt \
    -d '{
      "code": "DESCONTO10",
      "description": "10% de desconto em qualquer compra",
      "discountType": "percentage",
      "discountValue": 10,
      "minPurchaseAmount": 50,
      "usageLimit": 100,
      "isActive": 1
    }')
  
  if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Cupom criado com sucesso${NC}"
    echo "$RESPONSE" | jq '.'
  else
    echo -e "${RED}✗ Erro ao criar cupom${NC}"
    echo "$RESPONSE" | jq '.'
  fi
  echo ""
}

# Função para listar cupons
list_coupons() {
  echo -e "${YELLOW}3. Listando cupons...${NC}"
  
  RESPONSE=$(curl -s -X GET "$BASE_URL/api/coupons" \
    -b /tmp/cookies.txt)
  
  if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Cupons listados com sucesso${NC}"
    echo "$RESPONSE" | jq '.coupons[] | {code, discount_type, discount_value, usage_count, is_active}'
  else
    echo -e "${RED}✗ Erro ao listar cupons${NC}"
    echo "$RESPONSE"
  fi
  echo ""
}

# Função para validar cupom
validate_coupon() {
  echo -e "${YELLOW}4. Validando cupom DESCONTO10 para compra de R$ 100...${NC}"
  
  RESPONSE=$(curl -s -X POST "$BASE_URL/api/coupons/validate" \
    -H "Content-Type: application/json" \
    -d '{
      "code": "DESCONTO10",
      "orderTotal": 100
    }')
  
  if echo "$RESPONSE" | grep -q "\"valid\":true"; then
    echo -e "${GREEN}✓ Cupom válido${NC}"
    echo "$RESPONSE" | jq '.'
  else
    echo -e "${RED}✗ Cupom inválido${NC}"
    echo "$RESPONSE" | jq '.'
  fi
  echo ""
}

# Função para validar cupom com valor insuficiente
validate_coupon_insufficient() {
  echo -e "${YELLOW}5. Validando cupom DESCONTO10 para compra de R$ 30 (abaixo do mínimo)...${NC}"
  
  RESPONSE=$(curl -s -X POST "$BASE_URL/api/coupons/validate" \
    -H "Content-Type: application/json" \
    -d '{
      "code": "DESCONTO10",
      "orderTotal": 30
    }')
  
  if echo "$RESPONSE" | grep -q "error"; then
    echo -e "${GREEN}✓ Validação correta - valor abaixo do mínimo${NC}"
    echo "$RESPONSE" | jq '.'
  else
    echo -e "${RED}✗ Erro na validação${NC}"
    echo "$RESPONSE" | jq '.'
  fi
  echo ""
}

# Função para obter estatísticas
get_stats() {
  echo -e "${YELLOW}6. Obtendo estatísticas de cupons...${NC}"
  
  RESPONSE=$(curl -s -X GET "$BASE_URL/api/coupons-stats" \
    -b /tmp/cookies.txt)
  
  if echo "$RESPONSE" | grep -q "success"; then
    echo -e "${GREEN}✓ Estatísticas obtidas com sucesso${NC}"
    echo "$RESPONSE" | jq '.stats'
  else
    echo -e "${RED}✗ Erro ao obter estatísticas${NC}"
    echo "$RESPONSE"
  fi
  echo ""
}

# Executar testes
login_admin
create_coupon
list_coupons
validate_coupon
validate_coupon_insufficient
get_stats

echo -e "${GREEN}=== Testes concluídos ===${NC}"
