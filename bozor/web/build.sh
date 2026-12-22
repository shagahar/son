#!/bin/sh
# Адрес базы и открытый ключ берём из настроек хостинга, в репозитории их нет.
printf "window.BOZOR = { url: '%s', key: '%s' }\n" "$BOZOR_URL" "$BOZOR_KEY" > config.js
