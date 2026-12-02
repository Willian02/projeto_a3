# Usa uma imagem oficial do Node super leve
FROM node:20-alpine

# Define a pasta de trabalho dentro do contentor
WORKDIR /usr/src/app

# Copia os ficheiros de dependências primeiro (aproveita o cache do Docker)
COPY package*.json ./

# Instala as dependências
RUN npm install

# Copia o resto do código da API
COPY . .

# Expõe a porta que a API usa internamente
EXPOSE 3000

# Cria/atualiza as tabelas no banco e depois inicia a API
CMD ["sh", "-c", "npx drizzle-kit push --force && npm run dev"]