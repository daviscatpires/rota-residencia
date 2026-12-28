FROM node:24-alpine
ENV NODE_ENV=production ROTA_HOST=0.0.0.0 ROTA_DADOS=/dados
WORKDIR /app
COPY package.json server.js provas.js provas.json provas-temas.json ./
COPY web ./web
RUN mkdir /dados && chown node:node /dados
USER node
CMD ["node", "server.js"]
