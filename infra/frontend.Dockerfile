FROM node:18-alpine
WORKDIR /app
COPY frontend-web/package.json frontend-web/package-lock.json* /app/
RUN npm install --production
COPY frontend-web /app
EXPOSE 3000
CMD ["npx", "nuxi", "preview"]
