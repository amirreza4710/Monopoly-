FROM node:22-alpine
WORKDIR /app
COPY server.cjs game.cjs ./
COPY public/ ./public/
ENV DATA_DIR=/data
EXPOSE 8080
CMD ["node","server.cjs"]
