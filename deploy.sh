#!/usr/bin/env bash
#
# deploy.sh — set up or update the uc_competition_recap dashboard on a VPS.
#
# Usage:
#   sudo ./deploy.sh setup  --domain uccomp.mychaelengeldcs.cloud [options]
#   sudo ./deploy.sh update [options]
#
# "setup" (run once, first time):
#   - installs Node.js, Nginx, Certbot, PM2 if missing
#   - clones (or reuses) the repo, installs deps, builds the client
#   - starts the server under PM2, enabled on boot
#   - writes an Nginx reverse-proxy config for the given domain
#   - requests a free Let's Encrypt certificate (unless --no-ssl)
#
# "update" (every time you want to pull in new changes):
#   - git pull, reinstall deps, rebuild, restart PM2
#
# Options:
#   --domain <domain>     Domain/subdomain to serve (required for setup, unless --no-nginx)
#   --dir <path>          Where the repo lives (default: /var/www/uc_competition_recap)
#   --port <port>         Port the Node server listens on (default: 4000)
#   --auth-code <code>    Sets REPORT_AUTH_CODE for the app (default: leave as-is / app default)
#   --repo-url <url>      Git URL to clone from (default: this project's GitHub repo)
#   --no-nginx            Skip writing/reloading the Nginx config
#   --no-ssl              Skip the Certbot/Let's Encrypt step
#   -h, --help            Show this help and exit
#
# Examples:
#   sudo ./deploy.sh setup --domain uccomp.mychaelengeldcs.cloud
#   sudo ./deploy.sh setup --domain uccomp.mychaelengeldcs.cloud --auth-code "RAHASIA123" --no-ssl
#   sudo ./deploy.sh update

set -euo pipefail

REPO_URL="https://github.com/mychengel/uc_competition_recap.git"
APP_DIR="/var/www/uc_competition_recap"
APP_NAME="uc-recap"
PORT="4000"
DOMAIN=""
AUTH_CODE=""
WRITE_NGINX=1
REQUEST_SSL=1
NODE_MAJOR="22"

log()  { printf '\n\033[1;36m==> %s\033[0m\n' "$1"; }
warn() { printf '\033[1;33m[!] %s\033[0m\n' "$1"; }
die()  { printf '\033[1;31m[x] %s\033[0m\n' "$1"; exit 1; }

usage() { sed -n '2,32p' "$0" | sed 's/^# \{0,1\}//'; }

[ "$#" -eq 0 ] && { usage; exit 1; }
COMMAND="$1"; shift || true

if [ "$COMMAND" = "-h" ] || [ "$COMMAND" = "--help" ]; then
  usage
  exit 0
fi

while [ "$#" -gt 0 ]; do
  case "$1" in
    --domain) DOMAIN="$2"; shift 2 ;;
    --dir) APP_DIR="$2"; shift 2 ;;
    --port) PORT="$2"; shift 2 ;;
    --auth-code) AUTH_CODE="$2"; shift 2 ;;
    --repo-url) REPO_URL="$2"; shift 2 ;;
    --no-nginx) WRITE_NGINX=0; shift ;;
    --no-ssl) REQUEST_SSL=0; shift ;;
    -h|--help) usage; exit 0 ;;
    *) die "Opsi tidak dikenal: $1 (pakai --help untuk daftar opsi)" ;;
  esac
done

if [ "$EUID" -ne 0 ]; then
  die "Jalankan dengan sudo/root, contoh: sudo ./deploy.sh $COMMAND ..."
fi

install_node_if_missing() {
  if command -v node >/dev/null 2>&1; then
    log "Node.js sudah terpasang ($(node -v))"
  else
    log "Memasang Node.js ${NODE_MAJOR}.x"
    curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | bash -
    apt-get install -y nodejs
  fi
}

install_pm2_if_missing() {
  if command -v pm2 >/dev/null 2>&1; then
    log "PM2 sudah terpasang"
  else
    log "Memasang PM2"
    npm install -g pm2
  fi
}

install_nginx_if_missing() {
  if command -v nginx >/dev/null 2>&1; then
    log "Nginx sudah terpasang"
  else
    log "Memasang Nginx"
    apt-get install -y nginx
  fi
}

install_certbot_if_missing() {
  if command -v certbot >/dev/null 2>&1; then
    log "Certbot sudah terpasang"
  else
    log "Memasang Certbot"
    apt-get install -y certbot python3-certbot-nginx
  fi
}

clone_or_update_repo() {
  if [ -d "$APP_DIR/.git" ]; then
    log "Repo sudah ada di $APP_DIR, menarik perubahan terbaru"
    git -C "$APP_DIR" pull --ff-only
  else
    log "Meng-clone repo ke $APP_DIR"
    mkdir -p "$(dirname "$APP_DIR")"
    git clone "$REPO_URL" "$APP_DIR"
  fi
}

build_app() {
  log "Install dependency & build frontend"
  (cd "$APP_DIR" && npm run install:all && npm run build)
}

start_or_restart_pm2() {
  local env_args=(--env PORT="$PORT")
  [ -n "$AUTH_CODE" ] && env_args+=(--env REPORT_AUTH_CODE="$AUTH_CODE")

  if pm2 describe "$APP_NAME" >/dev/null 2>&1; then
    log "Me-restart proses PM2 '$APP_NAME'"
    if [ -n "$AUTH_CODE" ]; then
      PORT="$PORT" REPORT_AUTH_CODE="$AUTH_CODE" pm2 restart "$APP_NAME" --update-env
    else
      PORT="$PORT" pm2 restart "$APP_NAME" --update-env
    fi
  else
    log "Menjalankan '$APP_NAME' dengan PM2 (port $PORT)"
    if [ -n "$AUTH_CODE" ]; then
      PORT="$PORT" REPORT_AUTH_CODE="$AUTH_CODE" pm2 start "$APP_DIR/server/index.js" --name "$APP_NAME"
    else
      PORT="$PORT" pm2 start "$APP_DIR/server/index.js" --name "$APP_NAME"
    fi
  fi
  pm2 save

  if ! pm2 startup -u root --hp /root 2>/dev/null | tail -1 | grep -q '^sudo env'; then
    warn "Tidak bisa otomatis set PM2 agar jalan saat reboot."
    warn "Jalankan manual: pm2 startup   (lalu salin & jalankan perintah yang ditampilkan)"
  fi
}

write_nginx_config() {
  [ -z "$DOMAIN" ] && die "--domain wajib diisi untuk menulis config Nginx (atau pakai --no-nginx)"

  # /etc/nginx/conf.d/*.conf is included by stock nginx.conf on both the
  # Debian/Ubuntu nginx package AND the upstream nginx.org package (which
  # some VPS panels/LEMP installers ship instead) — unlike sites-available/
  # sites-enabled, which only the Debian package wires up. Writing here
  # avoids silently inert configs on hosts that don't use that convention.
  mkdir -p /etc/nginx/conf.d
  local conf_path="/etc/nginx/conf.d/${APP_NAME}.conf"

  # Clean up a config this script may have left under the older
  # sites-available/sites-enabled layout in a previous run.
  rm -f "/etc/nginx/sites-enabled/${APP_NAME}" "/etc/nginx/sites-available/${APP_NAME}"

  log "Menulis config Nginx untuk $DOMAIN -> localhost:$PORT ($conf_path)"
  cat > "$conf_path" <<EOF
server {
    listen 80;
    server_name ${DOMAIN};

    client_max_body_size 20M;

    location / {
        proxy_pass http://localhost:${PORT};
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_cache_bypass \$http_upgrade;
    }
}
EOF
  nginx -t
  systemctl reload nginx

  if ! nginx -T 2>/dev/null | grep -q "server_name ${DOMAIN};"; then
    warn "Nginx tidak memuat config ini (cek 'include' di /etc/nginx/nginx.conf)."
    warn "Config tertulis di $conf_path, tapi belum aktif — periksa manual sebelum lanjut ke SSL."
  fi
}

request_ssl() {
  [ -z "$DOMAIN" ] && { warn "Tidak ada --domain, lewati Let's Encrypt"; return; }

  if [ -d "/etc/letsencrypt/live/${DOMAIN}" ]; then
    log "Sertifikat untuk $DOMAIN sudah ada, memasangnya ke Nginx (tanpa minta sertifikat baru)"
    certbot install --cert-name "$DOMAIN" --nginx --non-interactive || \
      warn "Gagal memasang sertifikat yang sudah ada — jalankan manual: certbot install --cert-name $DOMAIN"
    return
  fi

  log "Meminta sertifikat SSL untuk $DOMAIN"
  certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "admin@${DOMAIN#*.}" --redirect || \
    warn "Certbot gagal — pastikan DNS domain sudah mengarah ke IP VPS ini, lalu jalankan manual: certbot --nginx -d $DOMAIN"
}

print_summary() {
  log "Selesai"
  echo "App dir     : $APP_DIR"
  echo "PM2 process : $APP_NAME (pm2 status / pm2 logs $APP_NAME)"
  echo "Port        : $PORT"
  if [ -n "$DOMAIN" ]; then
    local scheme="http"
    [ "$REQUEST_SSL" -eq 1 ] && scheme="https"
    echo "URL         : ${scheme}://${DOMAIN}"
  else
    echo "URL         : http://<IP-VPS-ANDA>:${PORT}  (tanpa domain/Nginx)"
  fi
}

case "$COMMAND" in
  setup)
    [ "$WRITE_NGINX" -eq 1 ] && [ -z "$DOMAIN" ] && die "--domain wajib diisi (atau pakai --no-nginx untuk lewati Nginx/SSL)"
    apt-get update
    install_node_if_missing
    install_pm2_if_missing
    clone_or_update_repo
    build_app
    start_or_restart_pm2
    if [ "$WRITE_NGINX" -eq 1 ]; then
      install_nginx_if_missing
      write_nginx_config
      if [ "$REQUEST_SSL" -eq 1 ]; then
        install_certbot_if_missing
        request_ssl
      fi
    fi
    print_summary
    ;;
  update)
    [ -d "$APP_DIR/.git" ] || die "Tidak ditemukan repo di $APP_DIR — jalankan 'setup' dulu"
    clone_or_update_repo
    build_app
    start_or_restart_pm2
    print_summary
    ;;
  -h|--help)
    usage
    ;;
  *)
    die "Perintah tidak dikenal: '$COMMAND' (pakai 'setup' atau 'update')"
    ;;
esac
