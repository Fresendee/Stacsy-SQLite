#!/bin/bash

BASE_URL="http://localhost:3000"

# Login como admin
curl -s -X POST "$BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@test.com","password":"admin123"}' \
  -c /tmp/cookies.txt > /dev/null

echo "Criando cupons de exemplo..."

# Cupom de valor fixo
curl -s -X POST "$BASE_URL/api/coupons" \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -d '{
    "code": "GANHE20",
    "description": "R$ 20 de desconto em compras acima de R$ 100",
    "discountType": "fixed",
    "discountValue": 20,
    "minPurchaseAmount": 100,
    "usageLimit": 50,
    "isActive": 1
  }' | jq '.'

# Cupom de primeira compra
curl -s -X POST "$BASE_URL/api/coupons" \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -d '{
    "code": "BEMVINDO",
    "description": "15% de desconto para novos clientes",
    "discountType": "percentage",
    "discountValue": 15,
    "minPurchaseAmount": 50,
    "maxDiscountAmount": 30,
    "isActive": 1
  }' | jq '.'

# Cupom VIP
curl -s -X POST "$BASE_URL/api/coupons" \
  -H "Content-Type: application/json" \
  -b /tmp/cookies.txt \
  -d '{
    "code": "VIP25",
    "description": "25% de desconto exclusivo",
    "discountType": "percentage",
    "discountValue": 25,
    "minPurchaseAmount": 200,
    "maxDiscountAmount": 100,
    "usageLimit": 10,
    "isActive": 1
  }' | jq '.'

echo "Cupons criados com sucesso!"
