# API del chat del portfolio (carpeta api/). Sirve para Render, Railway o cualquier plataforma con Docker.
#
# 1) Se construye la web para generar dist/knowledge/es.json y en.json: el contenido publicado que el
#    chat recupera. PUBLIC_PORTFOLIO_PUBLISHED=true hace que los enlaces de las fuentes lleven la base
#    de GitHub Pages (/Portfolio-Web---JulioUQ/...), igual que la web pública.
# 2) La imagen final solo lleva la API, sus dependencias de producción y ese contenido.
#
# Las claves no entran en la imagen: se configuran como variables privadas en la plataforma.

FROM node:24-slim AS knowledge
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
ENV PUBLIC_PORTFOLIO_PUBLISHED=true
RUN npx astro build && test -s dist/knowledge/es.json && test -s dist/knowledge/en.json

FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    KNOWLEDGE_DIR=../dist/knowledge
COPY api/package.json api/package-lock.json api/
RUN npm --prefix api ci --omit=dev --no-audit --no-fund
COPY api/src api/src
COPY --from=knowledge /app/dist/knowledge dist/knowledge
USER node
EXPOSE 8787
# La plataforma fija PORT; la API escucha en HOST=0.0.0.0.
CMD ["node", "api/src/server.ts"]
