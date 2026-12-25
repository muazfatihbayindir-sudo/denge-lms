#!/usr/bin/env bash
# Şifreli yedek: veritabanı her gün, dosyalar yalnız değiştiğinde (videolar her gün yeniden kopyalanmaz).
# Veritabanı yedeğinin adındaki son parça, hangi dosya arşiviyle eşleştiğini gösterir.
. "$(dirname "$0")/ortak.sh"
[ -s "$GPG_PAROLA_DOSYASI" ] || dur "Yedek parolası yok: $GPG_PAROLA_DOSYASI"
mkdir -p "$YEDEK_DIZIN"
rm -f "$YEDEK_DIZIN"/*.gecici
damga=$(date +%Y%m%d-%H%M%S)

# Uygulama çalışırken tutarlı kopya
docker compose exec -T lms node -e '
const fs = require("fs"), { DatabaseSync } = require("node:sqlite");
fs.rmSync("/tmp/yedek.db", { force: true });
const d = new DatabaseSync("/veri/lms.db"); d.prepare("VACUUM INTO ?").run("/tmp/yedek.db"); d.close();' </dev/null
gecici="$YEDEK_DIZIN/$damga.gecici"
docker compose exec -T lms cat /tmp/yedek.db </dev/null | gzip | sifrele "$gecici"
docker compose exec -T lms rm -f /tmp/yedek.db </dev/null

# Dosya adları rastgele ve değişmez; ad + boyut listesi içeriği temsil eder.
ozet=$(cd veri/dosyalar && find . -type f -exec wc -c {} \; | sort | sha256sum | cut -c1-12)
arsiv="$YEDEK_DIZIN/dosyalar-$ozet.tar.gpg"
if [ -f "$arsiv" ]; then touch "$arsiv"
else tar -c -C veri dosyalar | sifrele "$arsiv.gecici"; mv "$arsiv.gecici" "$arsiv"; fi
mv "$gecici" "$YEDEK_DIZIN/lms-$damga-$ozet.db.gz.gpg"

find "$YEDEK_DIZIN" \( -name 'lms-*.db.gz.gpg' -o -name 'dosyalar-*.tar.gpg' \) -mtime +"$SAKLAMA_GUN" -exec rm -f {} \;
echo "$(date '+%F %T') yedek alındı: lms-$damga-$ozet.db.gz.gpg"
if [ -n "${UZAK_HEDEF:-}" ]; then rsync -a "$YEDEK_DIZIN/" "$UZAK_HEDEF/"; echo "Uzak kopya: $UZAK_HEDEF"
else echo "UYARI: UZAK_HEDEF tanımlı değil, yedek yalnız bu makinede."; fi
