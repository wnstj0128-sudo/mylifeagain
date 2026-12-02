FROM node:22-alpine AS build
WORKDIR /app

COPY package*.json ./
COPY apps/web/package.json apps/web/package.json
COPY apps/server/package.json apps/server/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/game-data/package.json packages/game-data/package.json
COPY packages/ai-core/package.json packages/ai-core/package.json
RUN npm ci

COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=4100
ENV STATIC_DIR=/app/apps/web/dist

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/server/package.json ./apps/server/package.json
COPY --from=build /app/apps/server/dist ./apps/server/dist
COPY --from=build /app/apps/server/prisma ./apps/server/prisma
COPY --from=build /app/apps/web/dist ./apps/web/dist
COPY --from=build /app/packages/shared/package.json ./packages/shared/package.json
COPY --from=build /app/packages/shared/dist ./packages/shared/dist
COPY --from=build /app/packages/game-data/package.json ./packages/game-data/package.json
COPY --from=build /app/packages/game-data/dist ./packages/game-data/dist
COPY --from=build /app/packages/ai-core/package.json ./packages/ai-core/package.json
COPY --from=build /app/packages/ai-core/dist ./packages/ai-core/dist

EXPOSE 4100
HEALTHCHECK --interval=20s --timeout=3s --start-period=15s --retries=3 CMD wget -qO- http://127.0.0.1:4100/api/health || exit 1
CMD ["node", "apps/server/dist/index.js"]
