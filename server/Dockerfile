FROM node:22-alpine
WORKDIR /app
COPY server ./server
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DB_FILE=/data/bookings.sqlite OUTBOX_FILE=/data/outbox.jsonl
VOLUME /data
USER node
EXPOSE 8787
CMD ["node", "--disable-warning=ExperimentalWarning", "server/server.mjs"]
