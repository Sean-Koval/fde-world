# Team server image: the built game page, the round API, the leaderboard and the model gateway.
#   docker build -t fde-world .
#   docker run -p 8080:8080 -p 8081:8081 -e DATA_FILE=/data/board.json -v fde-data:/data fde-world
FROM node:22-slim AS build
WORKDIR /app
ENV PUPPETEER_SKIP_DOWNLOAD=1
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY game ./game
# The public build: brief, cast and company list only. Facts and answer keys stay on the server.
RUN FDE_PUBLIC=1 npx vite build game --logLevel warn

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PUPPETEER_SKIP_DOWNLOAD=1 PORT=8080 UPLOAD_PORT=8081 AUTH=iap
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY server ./server
COPY game/src/core ./game/src/core
COPY game/src/data ./game/src/data
COPY --from=build /app/game/dist-public ./game/dist-public
USER node
EXPOSE 8080 8081
HEALTHCHECK --interval=30s --timeout=3s CMD node -e "fetch('http://127.0.0.1:'+process.env.PORT+'/healthz').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server/serve.mjs"]
