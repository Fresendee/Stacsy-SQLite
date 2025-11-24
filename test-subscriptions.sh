#!/bin/bash

echo "======================================"
echo "TESTE DO SISTEMA DE ASSINATURAS"
echo "======================================"
echo ""

BASE_URL="http://localhost:3000"

# Cores para output
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para testar endpoint
test_endpoint() {
    local method=$1
    local endpoint=$2
    local data=$3
    local description=$4
    
    echo -e "${YELLOW}Testando: ${description}${NC}"
    echo "Endpoint: ${method} ${endpoint}"
    
    if [ -z "$data" ]; then
        response=$(curl -s -X ${method} "${BASE_URL}${endpoint}" -H "Content-Type: application/json" -c cookies.txt -b cookies.txt)
    else
        response=$(curl -s -X ${method} "${BASE_URL}${endpoint}" -H "Content-Type: application/json" -d "${data}" -c cookies.txt -b cookies.txt)
    fi
    
    echo "Resposta: ${response}"
    echo ""
    
    if echo "$response" | grep -q "error"; then
        echo -e "${RED}❌ Erro detectado${NC}"
    else
        echo -e "${GREEN}✅ Sucesso${NC}"
    fi
    echo "--------------------------------------"
    echo ""
}

# Limpar cookies anteriores
rm -f cookies.txt

echo "1. Registrando novo usuário..."
test_endpoint "POST" "/api/auth/register" '{"email":"admin@test.com","password":"admin123","fullName":"Admin Teste"}' "Registro de usuário"

echo "2. Fazendo login..."
test_endpoint "POST" "/api/auth/login" '{"email":"admin@test.com","password":"admin123"}' "Login"

echo "3. Verificando dados do usuário..."
test_endpoint "GET" "/api/auth/me" "" "Obter dados do usuário logado"

echo "4. Verificando assinatura do usuário..."
test_endpoint "GET" "/api/subscriptions/my-subscription" "" "Obter assinatura ativa"

echo ""
echo "======================================"
echo "TESTES CONCLUÍDOS"
echo "======================================"
echo ""
echo "Para tornar o usuário administrador, execute:"
echo "  cd /home/ubuntu/stacsy_project_updated"
echo "  sqlite3 data/stacsy.db \"UPDATE users SET is_admin = 1 WHERE email = 'admin@test.com';\""
echo ""
echo "Depois acesse:"
echo "  - Painel Admin: http://localhost:3000/admin-subscriptions.html"
echo "  - Minha Assinatura: http://localhost:3000/my-subscription.html"
echo ""

# Limpar cookies
rm -f cookies.txt
