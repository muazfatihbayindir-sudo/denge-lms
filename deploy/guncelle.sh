#!/usr/bin/env bash
# Yeni sürümü kurar: önce yedek alır, açılmazsa eski imaja döner. veri/ ve .env'e dokunmaz.
#   sudo /opt/denge-lms/deploy/guncelle.sh /yol/denge-lms-kod-TARIH.tar.gz
# Çalışırken kendi dosyası değişeceği için bütün iş tek işlevde durur.
ana() {
  . "$(dirname "$0")/ortak.sh"
  [ "$(id -u)" = 0 ] || dur "sudo ile çalıştırın."
  local paket=${1:-}; [ -f "$paket" ] || dur "Paket dosyasını tam yoluyla verin."
  tar -tzf "$paket" server/app.js >/dev/null 2>&1 || dur "Bu bir Denge LMS kod paketi değil."
  "$LMS_DIZIN/deploy/yedekle.sh"
  docker tag denge-lms:latest denge-lms:onceki
  rm -rf server web
  tar -xzf "$paket" --no-same-owner -C "$LMS_DIZIN"
  if docker compose build && docker compose up -d && saglikli_mi; then
    echo "Güncelleme tamam."
  else
    docker compose logs --tail 30 lms || true
    docker tag denge-lms:onceki denge-lms:latest
    docker compose up -d --no-build --force-recreate
    saglikli_mi && dur "Yeni sürüm açılmadı; önceki sürüm çalışıyor."
    dur "Yeni sürüm açılmadı, önceki sürüm de açılamadı. 'docker compose logs lms' çıktısına bakın."
  fi
}
ana "$@"; exit
