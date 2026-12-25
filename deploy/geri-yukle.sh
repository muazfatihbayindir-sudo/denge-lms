#!/usr/bin/env bash
# Yedeği dener ya da geri yükler.
#   geri-yukle.sh                     : son yedeği açıp denetler, siteye dokunmaz (ayda bir çalıştırın)
#   geri-yukle.sh YEDEK.db.gz.gpg     : o yedeği dener
#   geri-yukle.sh --gercek YEDEK...   : siteyi o yedeğe döndürür; şimdiki veri veri-onceki-TARİH adıyla kalır
. "$(dirname "$0")/ortak.sh"
gercek=0; [ "${1:-}" = --gercek ] && { gercek=1; shift; [ -n "${1:-}" ] || dur "Hangi yedek? Dosya adını verin."; }
if [ -n "${1:-}" ]; then yedek="$YEDEK_DIZIN/$(basename "$1")"
else yedek=$(ls "$YEDEK_DIZIN"/lms-*.db.gz.gpg 2>/dev/null | tail -1); fi
[ -f "$yedek" ] || dur "Yedek bulunamadı."
ozet=${yedek##*-}; ozet=${ozet%.db.gz.gpg}
arsiv="$YEDEK_DIZIN/dosyalar-$ozet.tar.gpg"; [ -f "$arsiv" ] || dur "Dosya arşivi yok: $arsiv"

yeni="$LMS_DIZIN/.geri-yukleme"; rm -rf "$yeni"; mkdir "$yeni"; trap 'rm -rf "$yeni"' EXIT
coz "$yedek" | gunzip > "$yeni/lms.db"
coz "$arsiv" | tar -x -C "$yeni"
chown -R 1000:1000 "$yeni"
docker run --rm --network none -v "$yeni:/veri" denge-lms:latest node -e '
const fs = require("fs"), { DatabaseSync } = require("node:sqlite"); const d = new DatabaseSync("/veri/lms.db");
const n = (t) => d.prepare(`SELECT COUNT(*) n FROM ${t}`).get().n;
const eksik = d.prepare("SELECT file FROM lessons WHERE file IS NOT NULL").all().filter((x) => !fs.existsSync("/veri/dosyalar/" + x.file)).length;
const saglam = d.prepare("PRAGMA integrity_check").get().integrity_check;
console.log(`Bütünlük: ${saglam} · eğitim ${n("courses")} · kişi ${n("users")} · eksik dosya ${eksik}`);
d.close(); process.exit(saglam === "ok" && !eksik ? 0 : 1);' </dev/null || dur "Yedek sağlam değil."
[ $gercek = 1 ] || { echo "Deneme başarılı: $(basename "$yedek"). Siteye dokunulmadı."; exit 0; }

read -rp "Site bu yedeğe döndürülecek. Sonrasındaki ilerlemeler görünmez olur. Onay için EVET yazın: " o
[ "$o" = EVET ] || dur "Vazgeçildi."
docker compose stop lms
eski="veri-onceki-$(date +%Y%m%d-%H%M%S)"
mv veri "$eski"; mv "$yeni" veri; trap - EXIT
docker compose up -d --force-recreate
saglikli_mi || dur "Uygulama açılmadı. Önceki veri: $LMS_DIZIN/$eski"
echo "Geri yüklendi. Önceki veri: $LMS_DIZIN/$eski (emin olunca silin)"
