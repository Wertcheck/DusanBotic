# Buchungs-Backend. Build-Kontext = Projektwurzel:  docker build -f server/Dockerfile -t praxis-buchung .
FROM node:22-alpine
RUN apk add --no-cache su-exec
WORKDIR /app
COPY server ./server
COPY server/docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN chmod +x /usr/local/bin/docker-entrypoint.sh
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8787 DB_FILE=/data/bookings.sqlite OUTBOX_FILE=/data/outbox.jsonl TRUST_PROXY=1
VOLUME /data
EXPOSE 8787
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD wget -qO- http://127.0.0.1:${PORT}/api/health || exit 1
# Startet als root NUR, um das (z. B. bei Render/Docker-Volumes root-eigene) Datenverzeichnis freizugeben; die Anwendung läuft als Benutzer "node".
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "--disable-warning=ExperimentalWarning", "server/server.mjs"]
