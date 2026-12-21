#!/bin/sh
set -e
mkdir -p "$(dirname "$DB_FILE")"
chown -R node:node "$(dirname "$DB_FILE")"
exec su-exec node "$@"
