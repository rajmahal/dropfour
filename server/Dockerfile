FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
COPY shared/ ./shared/
COPY server/ ./server/
RUN npm install --workspace=server
RUN npm run build -w server

FROM node:20-alpine
WORKDIR /app
COPY --from=builder /app/shared ./shared
COPY --from=builder /app/server/dist ./server/dist
COPY --from=builder /app/server/package*.json ./server/
RUN cd server && npm install --omit=dev
ENV NODE_ENV=production
CMD ["node", "server/dist/index.js"]
