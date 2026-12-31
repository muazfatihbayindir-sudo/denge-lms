# Denge Akademi: sunucuya kurulum

ERP'nin çalıştığı Linux sunucusuna, ondan ayrı bir klasöre ve ayrı bir adrese kurulur. ERP'nin dosyalarına ve verisine dokunulmaz.
Sitenin adresi `akademi.dengeelektronik.com.tr`. Komutlardaki `KULLANICI` ve `SUNUCU` yerine kendi bağlantı bilginizi yazın.

## Başlamadan önce

- Sunucuda `docker`, `docker compose`, `gpg` ve Caddy kurulu olmalı (ERP kurulumunda kuruldu).
- En az 5 GB boş disk ve 2 GB boş bellek olmalı. Bakmak için: `df -h /opt` ve `free -h`
- 3100 numaralı kapı boş olmalı: `sudo ss -ltnp | grep 3100` hiçbir şey yazmamalı. Doluysa 3. adımdan önce `/opt/denge-lms/.env` dosyasına `LMS_PORT=3200` yazın ve Caddy bloğundaki numarayı da değiştirin.
- Sunucu internete çıkabilmeli (imaj derlenirken paket iner).

## 1. Paketi kopyalayın

`paket-cikti` klasöründeki iki dosyayı sunucuya gönderin:

```bash
scp denge-lms-kod-*.tar.gz denge-lms-veri-*.tar KULLANICI@SUNUCU:/tmp/
```

## 2. Sunucuda açın

```bash
sudo mkdir -p /opt/denge-lms
sudo tar -xzf /tmp/denge-lms-kod-*.tar.gz --no-same-owner -C /opt/denge-lms
sudo tar -xf /tmp/denge-lms-veri-*.tar --no-same-owner -C /opt/denge-lms
```

Veri paketi yalnız ilk kurulumda açılır. Sonradan açarsanız personelin kayıtlarının üzerine yazar.

## 3. Kurun

```bash
sudo /opt/denge-lms/deploy/kur.sh
```

İmajı derler (ilk seferde birkaç dakika sürer), uygulamayı başlatır ve ilk yönetici hesabının adını, kullanıcı adını ve şifresini sorar. Site bu sırada dışarıya kapalıdır.

Yedek parolası `/root/.denge_lms_yedek_parolasi` dosyasına yazılır. **Bu parolayı şirketin parola kasasına da kaydedin;** sunucu bozulursa onsuz yedek açılamaz.

## 4. Alan adı ve HTTPS

1. Adres ERP ile aynı sunucuya yönlenmeli. 25 Aralık 2026'da yönleniyordu (176.235.131.202); bakmak için:

```bash
dig +short akademi.dengeelektronik.com.tr
```

2. Mevcut ayarın kopyasını alın ve Akademi bloğunu ayarın sonuna ekleyin. İkinci komutu **yalnız bir kez** çalıştırın:

```bash
sudo cp /etc/caddy/Caddyfile /etc/caddy/Caddyfile.yedek
sudo tee -a /etc/caddy/Caddyfile < /opt/denge-lms/deploy/Caddyfile
```

Sertifikayı Caddy kendisi alır; bunun için sunucunun 80 ve 443 numaralı kapıları internete açık olmalı. ERP bloğunda Cloudflare'li bir `tls { ... }` bölümü varsa buraya kopyalamayın: `dengeelektronik.com.tr` Cloudflare'de değil, Turhost'ta yönetiliyor.

3. Denetleyin ve yükleyin. Denetim hata verirse yüklemeyin, ERP eski ayarla çalışmayı sürdürür:

```bash
sudo caddy validate --config /etc/caddy/Caddyfile
sudo systemctl reload caddy
```

Sertifika bir dakika içinde gelir. Gelmezse nedeni burada yazar: `sudo journalctl -u caddy -n 50 --no-pager`

4. `https://akademi.dengeelektronik.com.tr` adresini açıp giriş yapın. ERP'nin de açıldığını kontrol edin.

Site telefonun mobil verisinden açılıyor ama ofisten açılmıyorsa, şirketin iç DNS sunucusunda `akademi.dengeelektronik.com.tr` için sunucunun iç IP'sini gösteren bir kayıt açılmalı.

## 5. Yedekleme

```bash
sudo /opt/denge-lms/deploy/yedekle.sh
sudo /opt/denge-lms/deploy/geri-yukle.sh
```

İkinci komut yedeği açıp denetler, siteye dokunmaz. "Deneme başarılı" yazmalı. Sonra `sudo crontab -e` ile her gece çalıştırın:

```
30 3 * * * UZAK_HEDEF=/mnt/yedek/denge-lms /opt/denge-lms/deploy/yedekle.sh >> /var/log/denge-lms-yedek.log 2>&1
```

`UZAK_HEDEF` başka bir makinedeki ya da ağ diskindeki klasördür. Vermezseniz yedek yalnız bu sunucuda kalır. Yedekler sunucuda 30 gün saklanır; uzak kopyadan hiçbir şey silinmez, orayı ara sıra siz temizleyin. Denemeyi ayda bir yineleyin.

## 6. Kullanıma açma

1. Departmanları ve personeli ekleyin.
2. Eğitimlerin hepsi **taslak** gelir, personel göremez. Uzmanı onayladıkça eğitimi yayına alın ve atayın.

## Güncelleme

Yeni kod paketi geldiğinde:

```bash
sudo /opt/denge-lms/deploy/guncelle.sh /tmp/denge-lms-kod-TARIH.tar.gz
```

Paketi GitHub'daki son koddan sunucuda üretmek için:

```bash
rm -rf /tmp/lms-yeni && git clone --depth 1 https://github.com/muazfatihbayindir-sudo/denge-lms.git /tmp/lms-yeni
git -C /tmp/lms-yeni archive --format=tar.gz -o /tmp/denge-lms-kod.tar.gz HEAD
sudo /opt/denge-lms/deploy/guncelle.sh /tmp/denge-lms-kod.tar.gz
```

Önce yedek alır; yeni sürüm açılmazsa kendiliğinden eskisine döner. Personel kayıtları kalır.

## Sorun olursa

| Durum | Komut |
|---|---|
| Çalışıyor mu? | `cd /opt/denge-lms && sudo docker compose ps` |
| Hata kayıtları | `cd /opt/denge-lms && sudo docker compose logs --tail 50 lms` |
| Yeniden başlatma | `cd /opt/denge-lms && sudo docker compose restart` |
| Yedeğe dönme | `sudo ls /var/backups/denge-lms`, sonra `sudo /opt/denge-lms/deploy/geri-yukle.sh --gercek DOSYA_ADI` |
| 502 hatası | Uygulama kapalıdır; ilk iki satıra bakın |

Sunucu yeniden başlayınca uygulama kendiliğinden açılır.
