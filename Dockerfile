FROM node:22-alpine

ENV NODE_ENV=production
WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY index.html style.css main.js server.js ./
COPY branding/ ./branding/

EXPOSE 3000
CMD ["node", "server.js"]
