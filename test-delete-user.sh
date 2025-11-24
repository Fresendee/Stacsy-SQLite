#!/bin/bash

# Script de teste para a API de exclusão de usuário (DELETE /api/admin/users/:id)

# Variáveis
BASE_URL="http://localhost:3000"
ADMIN_EMAIL="admin@test.com"
ADMIN_PASSWORD="admin123"
TEST_EMAIL="user_to_delete@test.com"
TEST_PASSWORD="password123"
COOKIES_FILE="/tmp/cookies_delete_test.txt"

echo "=========================================="
echo "TESTE DE EXCLUSÃO DE USUÁRIO (ADMIN)"
echo "=========================================="

# 1. Limpar cookies
rm -f $COOKIES_FILE

# 2. Criar usuário de teste (se não existir)
echo "2. Criando usuário de teste ($TEST_EMAIL)..."
RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$TEST_EMAIL\",\"password\":\"$TEST_PASSWORD\",\"fullName\":\"User To Delete\"}")

if echo "$RESPONSE" | grep -q "error"; then
    echo "   Usuário já existe ou erro no registro. Prosseguindo..."
fi

# 3. Fazer login como administrador
echo "3. Fazendo login como administrador ($ADMIN_EMAIL)..."
LOGIN_RESPONSE=$(curl -s -X POST $BASE_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -c $COOKIES_FILE -b $COOKIES_FILE \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")

if echo "$LOGIN_RESPONSE" | grep -q "error"; then
    echo "❌ Falha no login do administrador. Verifique as credenciais."
    echo "   Resposta: $LOGIN_RESPONSE"
    exit 1
fi
echo "   Login de administrador bem-sucedido."

# 4. Obter ID do usuário de teste
echo "4. Obtendo ID do usuário de teste..."
USER_ID=$(sqlite3 /home/ubuntu/stacsy_project_updated/data/stacsy.db "SELECT id FROM users WHERE email = '$TEST_EMAIL';")

if [ -z "$USER_ID" ]; then
    echo "❌ Falha ao obter ID do usuário de teste. O usuário não foi criado?"
    exit 1
fi
echo "   ID do usuário de teste: $USER_ID"

# 5. Excluir o usuário de teste
echo "5. Excluindo o usuário de teste (ID: $USER_ID)..."
DELETE_RESPONSE=$(curl -s -X DELETE $BASE_URL/api/admin/users/$USER_ID \
  -c $COOKIES_FILE -b $COOKIES_FILE)

if echo "$DELETE_RESPONSE" | grep -q "success"; then
    echo "✅ Exclusão bem-sucedida."
else
    echo "❌ Falha na exclusão do usuário."
    echo "   Resposta: $DELETE_RESPONSE"
    exit 1
fi

# 6. Verificar se o usuário foi realmente excluído do banco de dados
echo "6. Verificando no banco de dados..."
DB_CHECK=$(sqlite3 /home/ubuntu/stacsy_project_updated/data/stacsy.db "SELECT COUNT(*) FROM users WHERE email = '$TEST_EMAIL';")

if [ "$DB_CHECK" -eq 0 ]; then
    echo "✅ Usuário removido do banco de dados."
else
    echo "❌ Usuário ainda presente no banco de dados. Contagem: $DB_CHECK"
    exit 1
fi

# 7. Tentar excluir o próprio administrador (deve falhar)
echo "7. Tentando excluir o próprio administrador (deve falhar)..."
ADMIN_ID=$(sqlite3 /home/ubuntu/stacsy_project_updated/data/stacsy.db "SELECT id FROM users WHERE email = '$ADMIN_EMAIL';")

DELETE_ADMIN_RESPONSE=$(curl -s -X DELETE $BASE_URL/api/admin/users/$ADMIN_ID \
  -c $COOKIES_FILE -b $COOKIES_FILE)

if echo "$DELETE_ADMIN_RESPONSE" | grep -q "Você não pode excluir sua própria conta de administrador"; then
    echo "✅ Tentativa de auto-exclusão bloqueada com sucesso."
else
    echo "❌ Falha no bloqueio de auto-exclusão."
    echo "   Resposta: $DELETE_ADMIN_RESPONSE"
    exit 1
fi

# 8. Limpar
rm -f $COOKIES_FILE

echo "=========================================="
echo "TESTE DE EXCLUSÃO CONCLUÍDO"
echo "=========================================="
