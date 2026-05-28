FROM node:22-alpine AS builder
WORKDIR /app
# Copy root workspace config
COPY package.json tsconfig.base.json ./
# Copy package.json for all workspaces (needed for workspace dependency resolution)
COPY packages/shared/package.json packages/shared/
COPY packages/ad-report-service/package.json packages/ad-report-service/
RUN npm install --legacy-peer-deps
# Copy source code
COPY packages/shared/ packages/shared/
COPY packages/ad-report-service/ packages/ad-report-service/
RUN npm run build -w packages/ad-report-service

FROM node:22-alpine
WORKDIR /app
COPY --from=builder /app/packages/ad-report-service/dist ./dist
COPY --from=builder /app/packages/ad-report-service/package.json ./
COPY --from=builder /app/node_modules ./node_modules
EXPOSE 4001
CMD ["node", "dist/index.js"]
