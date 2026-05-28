FROM node:22-alpine AS builder
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/event-report-service/package.json packages/event-report-service/
RUN npm install --legacy-peer-deps
COPY packages/shared/ packages/shared/
COPY packages/event-report-service/ packages/event-report-service/
RUN npm run build -w packages/event-report-service

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/packages/event-report-service/dist ./dist
COPY --from=builder /app/packages/event-report-service/package.json ./
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4002
CMD ["node", "dist/index.js"]
