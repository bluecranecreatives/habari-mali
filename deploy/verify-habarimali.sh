#!/bin/bash
set -e
if ! crontab -l 2>/dev/null | grep -q '127.0.0.1:3012/api/cron/ingest'; then
  CRON=$(grep '^CRON_SECRET=' /var/www/habarimali.com/.env | cut -d= -f2- | tr -d '"')
  tmp=$(mktemp)
  crontab -l 2>/dev/null > "$tmp" || true
  echo "*/30 * * * * curl -fsS -X POST -H \"Authorization: Bearer ${CRON}\" http://127.0.0.1:3012/api/cron/ingest >> /tmp/habari-ingest.log 2>&1" >> "$tmp"
  echo "*/15 * * * * curl -fsS -X POST -H \"Authorization: Bearer ${CRON}\" http://127.0.0.1:3012/api/cron/autopublish >> /tmp/habari-auto.log 2>&1" >> "$tmp"
  crontab "$tmp"
  rm -f "$tmp"
fi
echo CRON_OK
sleep 2
echo '=== local http host ==='
curl -sI -H 'Host: habarimali.com' --max-time 10 http://127.0.0.1/ | head -15
echo '=== local https resolve ==='
curl -skI --resolve habarimali.com:443:127.0.0.1 --max-time 15 https://habarimali.com/ | head -20
echo '=== body brand ==='
curl -sk --resolve habarimali.com:443:127.0.0.1 --max-time 20 https://habarimali.com/ | grep -oE 'Habari Mali|Akiliwire|MedInsight|themorningwell' | sort | uniq
echo '=== health ==='
curl -sk --resolve habarimali.com:443:127.0.0.1 --max-time 15 https://habarimali.com/api/health
echo
pm2 list
