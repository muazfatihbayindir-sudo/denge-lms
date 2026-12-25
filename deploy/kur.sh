#!/usr/bin/env bash
# İlk kurulum: imajı derler, uygulamayı başlatır, ilk yönetici hesabını açar. Caddy'ye dokunmaz.
#   sudo /opt/denge-lms/deploy/kur.sh
. "$(dirname "$0")/ortak.sh"
[ "$(id -u)" = 0 ] || dur "sudo ile çalıştırın."
for k in docker gpg; do command -v $k >/dev/null || dur "$k kurulu değil."; done
docker compose version >/dev/null 2>&1 || dur "docker compose eklentisi yok."
[ -f veri/lms.db ] || dur "$LMS_DIZIN/veri/lms.db yok. Önce veri paketini açın."
bos=$(df -Pm . | awk 'NR==2{print $4}')
[ "$bos" -ge 5000 ] || dur "Diskte en az 5 GB boş yer olmalı (şu an ${bos} MB)."

if [ ! -f "$GPG_PAROLA_DOSYASI" ]; then
  head -c 32 /dev/urandom | base64 > "$GPG_PAROLA_DOSYASI"
  echo "Yedek parolası üretildi: $GPG_PAROLA_DOSYASI"
fi
chown -R 1000:1000 veri
docker compose build
docker compose up -d
saglikli_mi || { docker compose logs --tail 30 lms; dur "Uygulama açılmadı."; }
"$(dirname "$0")/yonetici.sh"
echo "Kurulum tamam. Sıradaki adım: KURULUM.md, 4. adım (alan adı ve HTTPS)."
