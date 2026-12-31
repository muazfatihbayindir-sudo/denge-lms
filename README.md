# Denge Akademi (LMS)

Şirket içi eğitim sistemi. Eğitimler video, slayt ve PDF derslerinden oluşur; derslerin içine ve sonuna çoktan seçmeli sorular konur, eğitim sonunda barajlı sınav yapılır. Personel yalnız kendisine ya da departmanına atanan eğitimleri görür.

## Çalıştırma

```bash
npm install
npm run build     # arayüzü derler (web/dist)
npm start         # http://localhost:3100
```

İlk açılışta sistem ilk yönetici hesabını oluşturmanızı ister. Giriş kullanıcı adı ve şifreyledir. Personel ve departmanlar yönetim panelinden tek tek ya da Personel > Excel’den ekle ile toplu eklenir (şablon: `web/public/sablon/`, üreten betik: `scripts/kullanici-sablonu.py`).

- `PORT`: sunucu portu (varsayılan 3100)
- `LMS_VERI`: veritabanı ve yüklenen dosyaların klasörü (varsayılan `./veri`). Yedeklenecek tek yer burasıdır.
- `NODE_ENV=production`: oturum çerezi yalnız HTTPS üzerinden gönderilir. Canlıda HTTPS arkasında çalıştırın.

Denemek için: `npm run ornek` ayrı bir klasörde (`veri-ornek`) örnek eğitimle 3111 portunda açılır; giriş bilgileri `veri-ornek/GIRIS.txt` içindedir.

Geliştirme: `npm start` ile birlikte `npm run dev` (Vite, 5173). Testler: `npm test` (geçici klasörde çalışır, gerçek veriye dokunmaz).

## Sunucuya kurulum

[deploy/KURULUM.md](deploy/KURULUM.md): Docker, Caddy, yedekleme ve güncelleme. Paketi `deploy/paket-uret.sh` üretir (`--veri` ilk kurulum içindir).

## Kurallar

- **Video**: MP4 ya da WebM, en çok 2 GB. İzlenen süre 5 saniyelik dilimlerle ölçülür; ilk izleyişte ileri sarılamaz ve hızlandırılamaz, sekme gizlenince durur. %90'ı izlenince içerik tamamlanır.
- **Slayt / PDF**: sayfa sayfa gösterilir; her sayfa, üzerindeki metne göre 10-90 saniye açık kalmadan geçilemez; bütün sayfalar görülünce tamamlanır. PowerPoint dosyası, sunucuda LibreOffice kuruluysa kendiliğinden PDF'e çevrilir; değilse sunum PDF olarak dışa aktarılıp yüklenir.
- **Ders soruları**: belirli bir saniyeye ya da sayfaya bağlanabilir; içerik o noktada durur, doğru yanıt verilmeden devam etmez. Konumsuz sorular içeriğin altında durur. Ders, içerik bitip bütün soruları doğru yanıtlanınca tamamlanır.
- **Etkileşimli ders**: adımlardan oluşur (anlatım, karar, çoklu seçim, sıralama, eşleştirme, hesap, yazılı yanıt). Her adımın en az süresi vardır; sorulu adım çözülmeden sonraki açılmaz. Yanlış yanıtta o seçimin geri bildirimi gösterilir. Bu dersler `akademi/paket` betikleriyle yüklenir; adımları panelden düzenlenmez.
- **Süre**: sunucu ölçer. Sayfa açık ve kişi etkinken 10 saniyede bir bildirim gelir; iki bildirim arası en çok 20 saniye sayılır, sekme gizlenince ya da 90 saniye hareketsizlikte durur. Birimler ancak ölçülen süre yettiği kadar kabul edilir, yani ilerleme toplu gönderilerek atlanamaz. Raporda başlangıç, bitiş, içerik süresi, sınav süresi, ders ders ayrıntı ve CSV indirme vardır.
- **Sınav**: bütün dersler bitince açılır; baraj, sorulacak soru sayısı ve hak sayısı eğitim ayarındadır (varsayılan %70, bütün sorular, sınırsız). Sorular havuzdan kazanımlara dağıtılarak çekilir, şıklar karışıktır, sonuç kazanım kazanım gösterilir. Haklar biterse eğitim baştan alınır; geçen süre kayıtta kalır. Kritik işaretli bir soru yanlışsa, puan barajı geçse de sınav geçilmez.
- **Eğitim yüzdesi**: derslerin yüzdeleri ile sınavın (geçildiyse 100) ortalaması.

## Yapı

- `server/` Express + SQLite (`node:sqlite`, Node 24 gerekir). `app.js` yollar, `ilerleme.js` yüzde hesabı, `db.js` şema.
- `web/` React + Vite arayüz. PDF ve slaytlar pdf.js ile çizilir.
- `test/` API testleri.

## Eğitim paketleri (`akademi/paket/`)

`akademi/mufredat/egitimler.txt` 146 eğitimlik müfredattır. Yazılan her eğitim `akademi/paket/icerik/KOD.mjs` dosyasıdır; yazım ve soru kuralları `YAZIM.md` içindedir.

```bash
cd akademi/paket
node derle.mjs KOD                        # kuralları denetler
../.ses/ortam/bin/python ses.py KOD       # seslendirir (yerel, ücretsiz)
node video.mjs KOD                        # video, ders sesleri ve föy PDF'i
node yukle.mjs KOD [--yenile]             # siteye ekler; başlayan varsa dokunmaz
```

## Denge Akademi içeriği (`akademi/`)

13 modüllük teknik eğitim paketinin videoları ve materyalleri koddan üretilir; `kaynak/` paketin kendisidir.

- `sahne/` Three.js sahneleri. `parca.js` 3B parçalar, `dNN.js` dosyalarında ders başına bir sahne ve altyazı, `oynat.js` oynatıcı.
- `npm run akademi:video` modül videolarını üretir (tek modül: `node akademi/uret.mjs 5`). Playwright'ın Chromium'u ve `ffmpeg` gerekir.
- `npm run akademi:materyal` ders slaytlarını ve uygulama föylerini PDF olarak üretir.
- `npm run akademi:ekle` 13 eğitimi siteye ekler; aynı başlıklı eğitim varsa atlar. Başka bir site için `LMS_ADRES`, `LMS_KULLANICI`, `LMS_SIFRE`, `LMS_DEPARTMAN` ortam değişkenlerini verin.
- `node akademi/onizle.mjs pano.jpg 01.05 03.02@0.4` sahnelerden denetim karesi çıkarır.

### Seslendirme

Modül 5 seslidir; diğerleri şimdilik sessizdir. Ses, bilgisayarda çalışan ücretsiz Supertonic 3 modeliyle üretilir (OpenRAIL-M; ticari kullanıma izin verir, makine üretimi olduğunun belirtilmesini ister, videonun açılışında yazar).

1. `akademi/seslendirme.json` içine modülün okunacak metnini ekleyin (altyazıyla aynı cümle sayısı; kısaltmalar okunduğu gibi).
2. `cd akademi && .ses/ortam/bin/python ses.py 5`
3. `node uret.mjs 5` videoyu sese göre zamanlar (`SESSIZ=1` sessiz üretir).
4. `node ekle.mjs --video 5` sitedeki videoyu yerinde değiştirir; ilerleme kalır.

Ortamı yeniden kurmak için: `uv venv --python 3.12 .ses/ortam`, `uv pip install --python .ses/ortam/bin/python supertonic==1.3.1`, model `Supertone/supertonic-3` deposundan `.ses/model` klasörüne.

Üretilen dosyalar `akademi/cikti/` altındadır, git'e girmez. `kaynak/erp-import/sadece-sunucu/` sınav cevaplarını içerir; öğrenciye açılmaz.
