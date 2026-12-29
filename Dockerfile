FROM node:22-alpine
WORKDIR /app
ENV PORT=8080 DATA_DIR=/data
COPY server.cjs game.cjs telegram.cjs ./
COPY public/ ./public/
EXPOSE 8080
CMD ["node", "server.cjs"]
