# Eğitim yazım kılavuzu

Her eğitim `icerik/KOD.mjs` dosyasıdır. Kalıp: `icerik/SAT-03.mjs`; önce onu baştan sona oku, alan adlarını aynen kullan.
Denetim: `node derle.mjs KOD` hiçbir sorun yazmayana kadar düzelt. Görsel denetim: `KARE=1 node video.mjs KOD` komutu
`../cikti/paket/KOD/kare-NN.png` örnek karelerini üretir; hepsine bak (yazı taşması, küçük yazı, anlamsız çizim).

## Ölçüler (denetim zorlar)
- 4-6 ölçülebilir kazanım (gözlenebilir fiil; "bilir, anlar" değil).
- Video: 9-12 sahne, en az 430, hedef 470-560 kelime anlatım. Her satır en çok 230 karakter. Video içinde 3-4 soru; `sahne`, sorunun hangi sahneden sonra geleceğidir ve soru o âna kadar anlatılanla çözülebilmelidir.
- 3 etkileşimli ders, toplam en az 7 anlatım kartı ve en az 15 (hedef 18-20) sorulu adım; en az 4 tür. Teknik ve satış konularında en az 2 `hesap`; her eğitimde en az 1 `yaz`.
- Sınav havuzu 20-22 soru; her kazanıma en az 3-4 soru. Dersteki soruların kopyası olmaz: yeni durum, yeni sayı.

## Soru niteliği
- Doğru şık hep ilk yazılır (site karıştırır). Doğru şık soruların en çok %35'inde en uzun olabilir; şıklar benzer uzunluk ve biçimdedir.
- Çeldirici, gerçekte yapılan bir hata ya da yarım doğru bilgidir. Komik, bariz, "her zaman/asla" diyen ya da kötü niyetli şık yazma. Konuyu bilmeyen biri sağduyuyla eleyememeli.
- Soruların en az yarısı bir durumda ne yapılacağını sorar; tanım ezberi sormaz. Tek doğru savunulabilir olmalı; tartışmalıysa durumu netleştir.
- `tek` adımında her şıkkın geri bildirimi o seçimin sonucunu anlatır. `hesap` sonucunu elle iki kez doğrula, işlem adımlarını `a` içinde göster.
- Etkileşimli derslerde adımlar bir vaka boyunca ilerlesin (aynı kişi, aynı iş); soyut soru listesi olmasın.

## Dil
- Doğal, düzgün Türkçe; "siz" hitabı, kısa cümle. Çeviri kokan kalıp, süs, tekrar yok. Uzun çizgi (— –) kullanma. Terimi ilk geçtiği yerde açıkla.
- Anlatım seslendirilir: `k` satırları ve `anlat` kartlarının `m` metinleri yüksek sesle okununca anlaşılmalı. Sayı ve sık kısaltmaları ses betiği okur; `ses.py` içindeki KISA listesinde olmayan kısaltmayı açık yaz.
- Konuşmalı sahnede satır `['M1', 'söz']` biçimindedir; sesler F1 (anlatıcı) dışında F2-F5, M1-M5. Bir kişi hep aynı sesle konuşur. `konusma` görselinde en çok 6 kısa söz.

## Görsel
- `web/src/gorsel.js` içindeki türler. Sahneler arasında tür değiştir; aynı türü art arda iki kereden çok kullanma.
- Teknik konuda en az 4 sahne ve 2 anlatım kartı `svg` olmalı: viewBox "0 0 1150 392", kendi içinde boyutlu yazı (en az 22), renkler #17408b #17734b #b3401a #f2a33a #5d6878 #e8eefa. `width/height` verme. Hareket için yalnız SMIL (`animate`, `animateMotion`, `animateTransform`, `repeatCount="indefinite"`, `dur` 2-6 sn); betik ve CSS animasyonu yok. Çizim gerçek düzeneği doğru göstermeli.
- Görselin k. parçası (data-p) anlatımın k. satırında açılır; satırlar parçaların sırasını izlesin.

## Doğruluk
- Mevzuat ve teknik bilgi için birincil kaynağı aç ve oku; okuduğunu `kaynaklar` içine adresiyle yaz. Okumadığın kitabı okumuş gibi yazma; yalnız "yaklaşım ... tanımlanmıştır" de.
- Doğrulayamadığın sayı, süre, madde numarası yazma. Şirkete özgü süreç, ürün, yetki uydurma; "şirketinizdeki yetkili kişi/prosedür" de. Kişi, firma ve olaylar kurgudur ve kaynaklarda böyle belirtilir.
- Kaynak cümlesi kopyalama; kendi cümlelerinle yaz.
