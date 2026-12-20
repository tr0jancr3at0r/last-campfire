#!/usr/bin/env bash
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
cp -r "$SRC/server.js" "$SRC/db.js" "$SRC/package.json" "$SRC/public" /opt/koster/
cd /opt/koster && npm install --omit=dev --no-audit --no-fund
systemctl restart koster && echo "Обновлено и перезапущено"
