FROM node:18-alpine
WORKDIR /app
COPY backend/package.json backend/package-lock.json* /app/
RUN npm install --production
COPY backend /app
EXPOSE 4000
CMD ["node", "dist/index.js"]
