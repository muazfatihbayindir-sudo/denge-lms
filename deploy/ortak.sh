# Betiklerin ortak ayarları. Doğrudan çalıştırılmaz.
set -euo pipefail
umask 077
LMS_DIZIN=${LMS_DIZIN:-/opt/denge-lms}
YEDEK_DIZIN=${YEDEK_DIZIN:-/var/backups/denge-lms}
SAKLAMA_GUN=${SAKLAMA_GUN:-30}
GPG_PAROLA_DOSYASI=${GPG_PAROLA_DOSYASI:-/root/.denge_lms_yedek_parolasi}
cd "$LMS_DIZIN"
dur() { echo "HATA: $*" >&2; exit 1; }
sifrele() { gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase-file "$GPG_PAROLA_DOSYASI" -o "$1"; }
coz() { gpg --batch --quiet --decrypt --passphrase-file "$GPG_PAROLA_DOSYASI" "$1"; }
# Uygulama 60 saniye içinde sağlıklı oluyor mu?
saglikli_mi() {
  local i durum
  for i in $(seq 1 30); do
    durum=$(docker inspect -f '{{.State.Health.Status}}' "$(docker compose ps -aq lms)" 2>/dev/null || true)
    [ "$durum" = healthy ] && return 0
    sleep 2
  done
  return 1
}
