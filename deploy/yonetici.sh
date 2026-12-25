#!/usr/bin/env bash
# İlk yönetici hesabını sunucunun içinden açar; site dışarıya açılmadan önce çalışmalıdır.
. "$(dirname "$0")/ortak.sh"
if docker compose exec -T lms node -e "fetch('http://127.0.0.1:3100/api/ben').then(r=>r.json()).then(v=>process.exit(v.kurulumGerekli?1:0))" </dev/null; then
  echo "Yönetici hesabı zaten var."; exit 0
fi
read -rp "Yöneticinin adı soyadı: " AD
read -rp "E-posta: " EPOSTA
read -rsp "Şifre (en az 8 karakter): " S1; echo
read -rsp "Şifre (yeniden): " S2; echo
[ "$S1" = "$S2" ] || dur "Şifreler aynı değil. deploy/yonetici.sh ile yeniden deneyin."
# Şifre süreç listesinde görünmesin diye standart girdiden verilir.
printf '%s\n' "$AD" "$EPOSTA" "$S1" | docker compose exec -T lms node -e '
const [ad, eposta, ...s] = require("fs").readFileSync(0, "utf8").replace(/\n$/, "").split("\n");
fetch("http://127.0.0.1:3100/api/kurulum", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ad, eposta, sifre: s.join("\n") }) })
  .then(async (r) => { if (!r.ok) { console.error("HATA:", (await r.json()).hata); process.exit(1); } console.log("Yönetici hesabı açıldı."); });'
