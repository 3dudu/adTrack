FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/attribution-engine/package.json packages/attribution-engine/
RUN npm install --legacy-peer-deps
COPY packages/shared/ packages/shared/
COPY packages/attribution-engine/ packages/attribution-engine/
RUN npm run build -w packages/attribution-engine

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/packages/attribution-engine/dist ./dist
COPY --from=builder /app/packages/attribution-engine/package.json ./
COPY --from=builder /app/node_modules ./node_modules
CMD ["node", "dist/index.js"]
