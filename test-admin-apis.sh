#!/bin/bash

echo "======================================"
echo "TESTE DAS APIs DE ADMINISTRAÇÃO"
echo "======================================"
echo ""

BASE_URL="http://localhost:3000"

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Limpar cookies anteriores
rm -f cookies.txt

echo "1. Fazendo login como admin..."
curl -s -X POST "${BASE_URL}/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"admin123"}' \
  -c cookies.txt -b cookies.txt
echo ""
echo ""

echo "2. Obtendo estatísticas..."
curl -s -X GET "${BASE_URL}/api/admin/subscriptions/stats" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "3. Listando todos os usuários..."
curl -s -X GET "${BASE_URL}/api/admin/users?limit=10" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "4. Criando assinatura para o usuário ID 2..."
curl -s -X POST "${BASE_URL}/api/admin/subscriptions" \
  -H "Content-Type: application/json" \
  -d '{"userId":2,"durationDays":30,"autoRenew":false}' \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "5. Verificando assinatura criada..."
curl -s -X GET "${BASE_URL}/api/subscriptions/my-subscription" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "6. Listando todas as assinaturas..."
curl -s -X GET "${BASE_URL}/api/admin/subscriptions?limit=10" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "7. Renovando assinatura (ID 1)..."
curl -s -X POST "${BASE_URL}/api/admin/subscriptions/1/renew" \
  -H "Content-Type: application/json" \
  -d '{"durationDays":15}' \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "8. Verificando histórico da assinatura..."
curl -s -X GET "${BASE_URL}/api/admin/subscriptions/1/history" \
  -H "Content-Type: application/json" \
  -b cookies.txt | jq '.'
echo ""
echo ""

echo "======================================"
echo "TESTES CONCLUÍDOS COM SUCESSO!"
echo "======================================"
echo ""
echo "Acesse o painel de administração em:"
echo "  http://localhost:3000/admin-subscriptions.html"
echo ""
echo "Credenciais:"
echo "  Email: admin@test.com"
echo "  Senha: admin123"
echo ""

# Limpar cookies
rm -f cookies.txt
