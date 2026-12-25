# 1) Arayüzü derle
FROM node:24-slim AS derleme
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY vite.config.js ./
COPY web ./web
RUN npm run build

# 2) Çalışan imaj
FROM node:24-slim
# ffmpeg: video süresini okur. LibreOffice: PowerPoint'i PDF'e çevirir.
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg libreoffice-impress fonts-liberation fonts-dejavu-core \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --no-audit --no-fund && npm cache clean --force
COPY --chown=node:node server ./server
COPY --chown=node:node --from=derleme /app/web/dist ./web/dist
ENV NODE_ENV=production PORT=3100 LMS_VERI=/veri HOME=/tmp
RUN mkdir /veri && chown node:node /veri
USER node
EXPOSE 3100
CMD ["node", "server/index.js"]
