FROM node:latest
WORKDIR /app
COPY . .
RUN npm install
RUN npm run build
EXPOSE 3000
ENV NODE_ENV=production
CMD ["node", "dist/index.js"]

