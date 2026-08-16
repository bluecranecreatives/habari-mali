# Habari Mali — Contabo deploy notes

## Production

| Item | Value |
|------|-------|
| Domain | `habarimali.com` / `www.habarimali.com` |
| App folder | `/var/www/habarimali.com` |
| Process | PM2 name `habarimali` |
| Port | `127.0.0.1:3012` |
| Nginx site | `/etc/nginx/sites-available/habarimali.com` |
| SSL | Origin self-signed at `/etc/nginx/ssl/habarimali.com.{crt,key}` (Cloudflare **Full**, not Full Strict) |
| Stack | Next.js 15 production (`next start`) |
| DB | SQLite `prisma/prod.db` (local disk) |

Do **not** touch other `/var/www/*` sites or PM2 apps (`akiliwire` on `:3011`, `themorningwell` on `:3010`).

## Build / start

```bash
cd /var/www/habarimali.com
npm ci
npx prisma generate
npx prisma db push
npm run build
pm2 start ecosystem.config.cjs   # or: pm2 restart habarimali
pm2 save
```

## Redeploy (from your PC)

```powershell
# from project root, after local changes
tar -czf $env:TEMP\habarimali-release.tar.gz --exclude=node_modules --exclude=.next --exclude=.git --exclude=prisma/*.db --exclude=.env .
scp $env:TEMP\habarimali-release.tar.gz contabo-media:/tmp/
ssh contabo-media "cd /var/www/habarimali.com && tar -xzf /tmp/habarimali-release.tar.gz && npm ci && npx prisma generate && npm run build && pm2 restart habarimali"
```

Preserve server `.env` (do not overwrite with a blank local `.env`).

## Nginx reload

```bash
nginx -t && systemctl reload nginx
```

## Cloudflare

1. A `@` and `www` → `169.58.51.217` (proxied / orange cloud).
2. Nameservers at Truehost: `collins.ns.cloudflare.com` and `donald.ns.cloudflare.com`.
3. SSL/TLS mode: **Full** (works with current origin cert).
4. For **Full (Strict)** later: Cloudflare → SSL → Origin Server → Create Certificate, install on this vhost only, replace `/etc/nginx/ssl/habarimali.com.*`.

## Admin

- URL: `https://habarimali.com/admin`
- Email / password: values of `ADMIN_EMAIL` / `ADMIN_PASSWORD` in `/var/www/habarimali.com/.env` (rotate after first login)

## Health checks

```bash
curl -I -H "Host: habarimali.com" http://127.0.0.1/
curl -skI --resolve habarimali.com:443:127.0.0.1 https://habarimali.com/
pm2 list
```
