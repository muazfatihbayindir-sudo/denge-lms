#!/usr/bin/env bash
# Geliştirme bilgisayarında çalışır; sunucuya kopyalanacak dosyaları paket-cikti/ içine üretir.
#   deploy/paket-uret.sh          : yalnız kod (güncellemeler için)
#   deploy/paket-uret.sh --veri   : kod + eğitimlerin olduğu kişisiz başlangıç verisi (yalnız ilk kurulum)
set -euo pipefail
export COPYFILE_DISABLE=1
cd "$(dirname "$0")/.."; mkdir -p paket-cikti
ek=(); [ "$(uname)" = Darwin ] && ek=(--no-xattrs --no-mac-metadata)
t=$(date +%Y%m%d-%H%M)
tar -czf "paket-cikti/denge-lms-kod-$t.tar.gz" ${ek[@]+"${ek[@]}"} --exclude .DS_Store --exclude web/dist \
  package.json package-lock.json vite.config.js Dockerfile .dockerignore docker-compose.yml server web deploy
if [ "${1:-}" = --veri ]; then
  g=$(mktemp -d paket-cikti/.veri-XXXX); trap 'rm -rf "$g"' EXIT
  node deploy/temiz-veri.mjs "$g/veri"
  tar -cf "paket-cikti/denge-lms-veri-$t.tar" ${ek[@]+"${ek[@]}"} -C "$g" veri
fi
ls -lh paket-cikti
