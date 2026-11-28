FROM node:24-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY lib/profile-data.mjs lib/delivery.mjs ./lib/
COPY public ./public
RUN mkdir -p /app/data && chown -R node:node /app
USER node
ENV HOST=0.0.0.0 PORT=3000 DATA_DIR=/app/data
VOLUME ["/app/data"]
EXPOSE 3000
CMD ["node","server.mjs"]
