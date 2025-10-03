# Hostinger (Debian 13) deployment guide

This project consists of:

- React frontend (SPA), built to static files
- Admin API (Node.js Express) for login/upload/flags and index regeneration
- Static content: `/data` (JSON manifests) and `/chapters` (images)

## Recommended layout on server

- Nginx serves the SPA (optional) and exposes static folders:
   - `/data/` -> `/srv/manga/runtime/data/`
   - `/chapters/` -> `/srv/manga/runtime/chapters/`
- Admin API runs locally on port 4000 via systemd, proxied at `/api/`

### 1) Install dependencies

```bash
sudo apt update && sudo apt install -y nginx certbot python3-certbot-nginx nodejs npm
```

Optional: PM2 if you prefer it over systemd

```bash
sudo npm i -g pm2
```

### 2) Create directories

```bash
sudo mkdir -p /srv/manga/frontend /srv/manga/runtime/{data,chapters}
sudo chown -R www-data:www-data /srv/manga
```

Upload the repo files to `/srv/manga/frontend` (at least the `frontend` folder). Build the SPA:

```bash
cd /srv/manga/frontend/frontend
npm ci
npm run build
```

Serve the build (optional) by copying to `/var/www/manga`:

```bash
sudo mkdir -p /var/www/manga
sudo rsync -a --delete build/ /var/www/manga/
```

### 3) Configure Admin API

```bash
cd /srv/manga/frontend/api
npm ci
cp .env.example .env
# edit .env
# ADMIN_USER, ADMIN_PASS, JWT_SECRET, PORT=4000
# CHAPTERS_DIR=/srv/manga/runtime/chapters
# DATA_DIR=/srv/manga/runtime/data
```

Create systemd unit:

```bash
sudo cp /srv/manga/frontend/../deploy/systemd/manga-admin.service /etc/systemd/system/manga-admin.service
sudo systemctl daemon-reload
sudo systemctl enable --now manga-admin
sudo systemctl status manga-admin --no-pager
```

### 4) Nginx

Put one of the provided configs in `/etc/nginx/sites-available/manga.conf`, then:

```bash
sudo ln -s /etc/nginx/sites-available/manga.conf /etc/nginx/sites-enabled/manga.conf
sudo nginx -t
sudo systemctl reload nginx
```

Obtain TLS:

```bash
sudo certbot --nginx -d manga-corporation.com -d www.manga-corporation.com
```

### 5) Point frontend to API (prod)

The Admin page uses same-origin `/api` by default. No extra env is required.
If you deploy the SPA on Netlify and API on VPS, set `REACT_APP_ADMIN_API=https://api.yourdomain.tld` when building.

### 6) Update chapters manifests on server

Whenever you add images under `/srv/manga/runtime/chapters/<series>/<chapter>`, the Admin API will run the indexer automatically after upload.
You can also run it manually:

```bash
# one-shot
PUBLIC_DIR=/srv/manga/runtime \
CHAPTERS_DIR=/srv/manga/runtime/chapters \
GLOBAL_DATA_FILE=/srv/manga/runtime/data/chapters-data.json \
node /srv/manga/frontend/scripts/update-chapters.mjs

# or watch loop
PUBLIC_DIR=/srv/manga/runtime \
CHAPTERS_DIR=/srv/manga/runtime/chapters \
GLOBAL_DATA_FILE=/srv/manga/runtime/data/chapters-data.json \
node /srv/manga/frontend/scripts/update-chapters.mjs --watch
```

### 7) File permissions

Ensure the service user can write to runtime dirs (for flags and generated manifests):

```bash
sudo chown -R www-data:www-data /srv/manga/runtime
sudo find /srv/manga/runtime -type d -exec chmod 775 {} +
sudo find /srv/manga/runtime -type f -exec chmod 664 {} +
```

### 8) Troubleshooting

- 404 on images: check Nginx `alias` paths and that files really exist under `/srv/manga/runtime/chapters/...`
- Admin API 502: check `systemctl status manga-admin` and logs in `journalctl -u manga-admin -n 200`
- Admin login fails: verify `.env` values and restart service: `sudo systemctl restart manga-admin`
- Chapters list empty: run the indexer and ensure `chapters.json`/`chapters-data.json` are generated.

## Docker Compose deployment

### Services

- web: React build served by Nginx, proxies /api to admin-api, serves /data and /chapters from volumes.
- admin-api: Node/Express Admin API (port 4000).
- indexer (manual): Runs scripts/update-chapters.mjs to refresh manifests.

### Prerequisites

- Create an env file at frontend/api/.env with:
  - JWT_SECRET=change-this-secret
  - ADMIN_USER=your-user
  - ADMIN_PASS=your-pass
  - PORT=4000

### Run

1) Create host directories for shared content:

   mkdir -p runtime/chapters runtime/data

2) Build and start:

   docker compose up -d --build

3) First index (optional):

   docker compose run --rm indexer

Open http://\<server-ip\>/ and the API health at http://\<server-ip\>/api/health
