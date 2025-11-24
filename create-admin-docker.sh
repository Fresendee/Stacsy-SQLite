#!/bin/bash

# Script para criar usuário administrador no Stacsy via Docker
# Uso: ./create-admin-docker.sh

set -e

echo "======================================"
echo "CRIAR ADMINISTRADOR - STACSY DOCKER"
echo "======================================"
echo ""

# Verificar se o Docker está rodando
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker não está rodando. Por favor, inicie o Docker primeiro."
    exit 1
fi

# Verificar se o container está rodando
if ! docker compose ps | grep -q "stacsy-app.*Up"; then
    echo "❌ Container stacsy-app não está rodando."
    echo "Execute primeiro: docker compose up -d"
    exit 1
fi

echo "✅ Container está rodando"
echo ""

# Verificar se o servidor está respondendo
if ! curl -s http://localhost:3000/api/products > /dev/null; then
    echo "⚠️  Servidor ainda não está respondendo. Aguardando..."
    sleep 5
    if ! curl -s http://localhost:3000/api/products > /dev/null; then
        echo "❌ Servidor não está respondendo. Verifique os logs: docker compose logs"
        exit 1
    fi
fi

echo "✅ Servidor está respondendo"
echo ""

# Solicitar dados do administrador
read -p "Email do administrador: " EMAIL
if [ -z "$EMAIL" ]; then
    echo "❌ Email é obrigatório"
    exit 1
fi

read -sp "Senha: " PASSWORD
echo ""
if [ -z "$PASSWORD" ]; then
    echo "❌ Senha é obrigatória"
    exit 1
fi

read -p "Nome completo: " FULLNAME
if [ -z "$FULLNAME" ]; then
    echo "❌ Nome completo é obrigatório"
    exit 1
fi

echo ""
read -p "Criar assinatura de 30 dias? (s/n): " CREATE_SUB
echo ""

echo "Criando usuário..."

# Criar usuário via API
RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\",\"fullName\":\"$FULLNAME\"}")

# Verificar se houve erro
if echo "$RESPONSE" | grep -q "error"; then
    echo "❌ Erro ao criar usuário:"
    echo "$RESPONSE" | grep -o '"error":"[^"]*"' | cut -d'"' -f4
    exit 1
fi

# Extrair ID do usuário
USER_ID=$(echo "$RESPONSE" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

if [ -z "$USER_ID" ]; then
    echo "❌ Erro ao obter ID do usuário"
    echo "Resposta: $RESPONSE"
    exit 1
fi

echo "✅ Usuário criado com ID: $USER_ID"

# Tornar administrador
echo "Concedendo permissões de administrador..."

# Instalar sqlite no container se necessário e atualizar usuário
docker compose exec -T app sh -c "
    apk add sqlite > /dev/null 2>&1 || true
    sqlite3 data/stacsy.db \"UPDATE users SET is_admin = 1 WHERE id = $USER_ID;\"
" > /dev/null 2>&1

if [ $? -eq 0 ]; then
    echo "✅ Permissões de administrador concedidas"
else
    echo "❌ Erro ao conceder permissões de administrador"
    exit 1
fi

# Criar assinatura se solicitado
if [ "$CREATE_SUB" = "s" ] || [ "$CREATE_SUB" = "S" ]; then
    echo "Criando assinatura de 30 dias..."
    
    # Fazer login para obter token
    LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
      -H "Content-Type: application/json" \
      -c /tmp/stacsy_cookies.txt \
      -d "{\"email\":\"$EMAIL\",\"password\":\"$PASSWORD\"}")
    
    # Criar assinatura via API
    SUB_RESPONSE=$(curl -s -X POST http://localhost:3000/api/admin/subscriptions \
      -H "Content-Type: application/json" \
      -b /tmp/stacsy_cookies.txt \
      -d "{\"userId\":$USER_ID,\"durationDays\":30,\"autoRenew\":false}")
    
    if echo "$SUB_RESPONSE" | grep -q "success"; then
        echo "✅ Assinatura criada com sucesso"
        
        # Extrair data de término
        END_DATE=$(echo "$SUB_RESPONSE" | grep -o '"endDate":"[^"]*"' | cut -d'"' -f4)
        if [ ! -z "$END_DATE" ]; then
            echo "   Válida até: $END_DATE"
        fi
    else
        echo "⚠️  Aviso: Não foi possível criar assinatura automaticamente"
        echo "   Você pode criar manualmente pelo painel de administração"
    fi
    
    # Limpar cookies
    rm -f /tmp/stacsy_cookies.txt
fi

echo ""
echo "======================================"
echo "✅ ADMINISTRADOR CRIADO COM SUCESSO!"
echo "======================================"
echo ""
echo "Credenciais:"
echo "  Email: $EMAIL"
echo "  Nome: $FULLNAME"
echo "  Admin: Sim"
if [ "$CREATE_SUB" = "s" ] || [ "$CREATE_SUB" = "S" ]; then
    echo "  Assinatura: 30 dias"
fi
echo ""
echo "Acesse o sistema:"
echo "  🌐 Login: http://localhost:3000/login.html"
echo "  🔐 Painel Admin: http://localhost:3000/admin-subscriptions.html"
echo "  👤 Minha Assinatura: http://localhost:3000/my-subscription.html"
echo ""
echo "======================================"
