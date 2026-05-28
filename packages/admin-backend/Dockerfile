# Build admin-ui
FROM node:22-alpine AS ui-builder
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/admin-backend/admin-ui/package.json packages/admin-backend/admin-ui/
RUN npm install --legacy-peer-deps -w packages/admin-backend/admin-ui
COPY packages/admin-backend/admin-ui/ packages/admin-backend/admin-ui/
RUN npm run build -w packages/admin-backend/admin-ui

# Build admin-api
FROM node:22-alpine AS api-builder
WORKDIR /app
COPY package.json tsconfig.base.json ./
COPY packages/shared/package.json packages/shared/
COPY packages/admin-backend/api/package.json packages/admin-backend/api/
RUN npm install --legacy-peer-deps
COPY packages/shared/ packages/shared/
COPY packages/admin-backend/api/ packages/admin-backend/api/
RUN npm run build -w packages/admin-backend/api

# Production
FROM node:22-alpine
WORKDIR /app
COPY --from=api-builder /app/packages/admin-backend/api/dist ./dist
COPY --from=ui-builder /app/packages/admin-backend/admin-ui/dist ./public
COPY --from=api-builder /app/packages/admin-backend/api/package.json ./
COPY --from=api-builder /app/node_modules ./node_modules
EXPOSE 4003
CMD ["node", "dist/index.js"]
