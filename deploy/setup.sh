#!/usr/bin/env bash
set -e
SRC="$(cd "$(dirname "$0")/.." && pwd)"
APP=/opt/koster
DOMAIN="$1"

if [ "$(id -u)" != "0" ]; then echo "Запусти от root: sudo bash $0 $*"; exit 1; fi

IP=$(curl -4 -fs --max-time 5 https://api.ipify.org || hostname -I | awk '{print $1}')
if [ -z "$DOMAIN" ]; then DOMAIN="${IP//./-}.sslip.io"; fi
echo ">>> Внешний IP: $IP   Адрес сайта: $DOMAIN"

echo ">>> Обновляю пакеты"
apt-get update -y
apt-get install -y curl ca-certificates gnupg debian-keyring debian-archive-keyring apt-transport-https

if ! node -v 2>/dev/null | grep -q "^v2[4-9]"; then
  echo ">>> Ставлю Node.js 24"
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y nodejs
fi

if ! command -v caddy >/dev/null; then
  echo ">>> Ставлю Caddy (веб-сервер с автоматическим HTTPS)"
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor --yes -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -y && apt-get install -y caddy
fi

echo ">>> Копирую игру в $APP (база данных, если уже есть, сохраняется)"
mkdir -p "$APP/data"
cp -r "$SRC/server.js" "$SRC/db.js" "$SRC/package.json" "$SRC/public" "$APP/"
[ -f "$SRC/package-lock.json" ] && cp "$SRC/package-lock.json" "$APP/"
if [ -f "$SRC/data/camp.db" ] && [ ! -f "$APP/data/camp.db" ]; then cp "$SRC/data/camp.db" "$APP/data/"; fi
cd "$APP" && npm install --omit=dev --no-audit --no-fund

echo ">>> Создаю службу koster (автозапуск и перезапуск при сбое)"
cat > /etc/systemd/system/koster.service <<UNIT
[Unit]
Description=Последний костёр
After=network.target

[Service]
WorkingDirectory=$APP
ExecStart=/usr/bin/node --no-warnings server.js
Environment=NODE_ENV=production
Environment=PORT=3000
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable koster >/dev/null 2>&1
systemctl restart koster

echo ">>> Настраиваю Caddy для $DOMAIN"
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
	encode gzip
	reverse_proxy 127.0.0.1:3000
}
http://$IP {
	reverse_proxy 127.0.0.1:3000
}
CADDY
systemctl restart caddy

if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then ufw allow 80/tcp; ufw allow 443/tcp; fi

sleep 3
if curl -fs http://127.0.0.1:3000/api/stats >/dev/null; then
  echo
  echo "=============================================="
  echo "  Готово! Сайт:  https://$DOMAIN"
  echo "  Запасной адрес: http://$IP"
  echo "  (HTTPS-сертификат выпускается до минуты)"
  echo "=============================================="
else
  echo "!!! Игра не запустилась. Логи: journalctl -u koster -n 50"
fi
