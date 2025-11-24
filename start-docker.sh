#!/bin/bash

# Script de inicialização completa do Stacsy com Docker
# Uso: ./start-docker.sh

set -e

echo "======================================"
echo "STACSY - INICIALIZAÇÃO DOCKER"
echo "======================================"
echo ""

# Verificar se o Docker está instalado
if ! command -v docker &> /dev/null; then
    echo "❌ Docker não está instalado."
    echo ""
    echo "Para instalar no Linux Mint/Ubuntu:"
    echo "  sudo apt update"
    echo "  sudo apt install -y docker.io docker-compose-plugin"
    echo "  sudo usermod -aG docker \$USER"
    echo "  newgrp docker"
    exit 1
fi

# Verificar se o Docker está rodando
if ! docker info > /dev/null 2>&1; then
    echo "❌ Docker não está rodando."
    echo ""
    echo "Para iniciar o Docker:"
    echo "  sudo systemctl start docker"
    echo "  sudo systemctl enable docker"
    exit 1
fi

echo "✅ Docker está instalado e rodando"
echo ""

# Verificar se docker-compose.yml existe
if [ ! -f "docker-compose.yml" ]; then
    echo "❌ Arquivo docker-compose.yml não encontrado"
    echo "Execute este script no diretório do projeto"
    exit 1
fi

echo "✅ Arquivo docker-compose.yml encontrado"
echo ""

# Verificar se já existe container rodando
if docker compose ps | grep -q "stacsy-app.*Up"; then
    echo "⚠️  Container já está rodando"
    read -p "Deseja reiniciar? (s/n): " RESTART
    if [ "$RESTART" = "s" ] || [ "$RESTART" = "S" ]; then
        echo "Reiniciando container..."
        docker compose restart
        echo "✅ Container reiniciado"
    fi
else
    echo "Iniciando containers..."
    echo ""
    
    # Construir e iniciar
    docker compose up -d --build
    
    if [ $? -eq 0 ]; then
        echo ""
        echo "✅ Containers iniciados com sucesso"
    else
        echo ""
        echo "❌ Erro ao iniciar containers"
        echo "Verifique os logs: docker compose logs"
        exit 1
    fi
fi

echo ""
echo "Aguardando servidor inicializar..."
sleep 5

# Verificar se o servidor está respondendo
MAX_ATTEMPTS=12
ATTEMPT=0

while [ $ATTEMPT -lt $MAX_ATTEMPTS ]; do
    if curl -s http://localhost:3000/api/products > /dev/null 2>&1; then
        echo "✅ Servidor está respondendo"
        break
    fi
    
    ATTEMPT=$((ATTEMPT + 1))
    if [ $ATTEMPT -lt $MAX_ATTEMPTS ]; then
        echo "Aguardando... ($ATTEMPT/$MAX_ATTEMPTS)"
        sleep 5
    else
        echo "⚠️  Servidor demorou para responder"
        echo "Verifique os logs: docker compose logs -f"
    fi
done

echo ""
echo "======================================"
echo "STATUS DOS CONTAINERS"
echo "======================================"
docker compose ps
echo ""

echo "======================================"
echo "INFORMAÇÕES DE ACESSO"
echo "======================================"
echo ""
echo "URLs disponíveis:"
echo "  🌐 Página Principal: http://localhost:3000"
echo "  🔐 Login: http://localhost:3000/login.html"
echo "  👤 Minha Assinatura: http://localhost:3000/my-subscription.html"
echo "  🛡️  Painel Admin: http://localhost:3000/admin-subscriptions.html"
echo ""

# Verificar se existe usuário admin
HAS_ADMIN=$(docker compose exec -T app sh -c "apk add sqlite > /dev/null 2>&1; sqlite3 data/stacsy.db 'SELECT COUNT(*) FROM users WHERE is_admin = 1;'" 2>/dev/null || echo "0")

if [ "$HAS_ADMIN" = "0" ] || [ -z "$HAS_ADMIN" ]; then
    echo "⚠️  Nenhum administrador encontrado"
    echo ""
    read -p "Deseja criar um administrador agora? (s/n): " CREATE_ADMIN
    
    if [ "$CREATE_ADMIN" = "s" ] || [ "$CREATE_ADMIN" = "S" ]; then
        echo ""
        if [ -f "create-admin-docker.sh" ]; then
            chmod +x create-admin-docker.sh
            ./create-admin-docker.sh
        else
            echo "Executando script de criação de admin..."
            docker compose exec app node server/create-admin.js
        fi
    else
        echo ""
        echo "Para criar um administrador depois, execute:"
        echo "  ./create-admin-docker.sh"
        echo "ou"
        echo "  docker compose exec app node server/create-admin.js"
    fi
else
    echo "✅ Administrador(es) já existe(m) no sistema"
fi

echo ""
echo "======================================"
echo "COMANDOS ÚTEIS"
echo "======================================"
echo ""
echo "Ver logs:"
echo "  docker compose logs -f"
echo ""
echo "Parar containers:"
echo "  docker compose down"
echo ""
echo "Reiniciar:"
echo "  docker compose restart"
echo ""
echo "Criar admin:"
echo "  ./create-admin-docker.sh"
echo ""
echo "Backup do banco:"
echo "  docker compose exec app cat data/stacsy.db > backup_\$(date +%Y%m%d).db"
echo ""
echo "======================================"
echo "✅ SISTEMA PRONTO PARA USO!"
echo "======================================"
