#!/bin/sh
# Адрес базы и открытый ключ берём из настроек хостинга, в репозитории их нет.
printf "window.BOZOR = { url: '%s', key: '%s' }\n" "$BOZOR_URL" "$BOZOR_KEY" > config.js
# Telegram показывает картинку под ссылкой, только если её адрес полный.
[ -z "$VERCEL_PROJECT_PRODUCTION_URL" ] || { sed "s|content=\"/og.png\"|content=\"https://$VERCEL_PROJECT_PRODUCTION_URL/og.png\"|" index.html > index.tmp && mv index.tmp index.html; }
