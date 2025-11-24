FROM node:18-alpine

WORKDIR /app

# Copiar arquivos de dependências
COPY package*.json ./

# Instalar dependências
RUN npm install --production

# Copiar código da aplicação
COPY server ./server
COPY public ./public

# Diretório de dados já vem com o banco pré-criado

# Expor porta
EXPOSE 3000

# Iniciar aplicação
CMD ["npm", "start"]
