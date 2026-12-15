FROM node:24-bookworm-slim AS build
WORKDIR /app
COPY build.mjs content.mjs privacy.mjs offer.mjs journal.mjs tour-sheet.mjs tour-seo.mjs tour-options.mjs tour-catalogue.csv ./
COPY assets ./assets
COPY articles ./articles
RUN node build.mjs

FROM node:24-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts
COPY --from=build /app/dist ./dist
COPY server.mjs lead-api.mjs content.mjs ./
USER node
CMD ["node", "server.mjs"]
