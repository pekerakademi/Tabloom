# Times Tabloom — Mağaza yayın rehberi (Play Store · App Store)

Peker Hoca · 30 Kasım 2026 durumuna göre hazırlandı; ad ve logo 2 Aralık 2026’da eklendi (9. madde); aynı gün GitHub’da Android derlemesi kuruldu (3. madde), Lora yazı tipi uygulamaya gömüldü (6. madde). 4 Aralık 2026: bölgeler yerine tablolar, büyükler kapısı kaldırıldı, uygulama kimliği, yayıncı ve iletişim, ses, titreşim, günlük hatırlatma, gizlilik sayfası (11. madde). Android geri tuşu 2 Aralık’ta eklendi. Mağaza kuralları sık değişir; yayından önce her maddeyi mağazanın güncel sayfasından teyit edin.

## 1. Klasör düzeni

```
carpim/
  src/                kaynak (tek doğruluk kaynağı)
    index.html        sayfa iskeleti (yer tutucular: VIEWPORT, HEAD, FONTS, CSS, CONFIG, I18N, LOGIC, APP)
    style.css         görünüm
    config.js         yayın biçimleri: web (claude.ai) ve store (mağaza)
    logic.js          saf oyun mantığı (soru üretimi, puan, kodlar) — Node testleri bunu doğrudan yükler
    app.js            ekranlar; bütün metinler t('…') ile dil dosyasından gelir
    i18n/tr.json      Türkçe metinler
    i18n/en.json      İngilizce metinler
  build.js            node build.js → dist/web/index.html ve dist/www/
  extract.js          tek dosyadan src/ klasörünü geri kurar (index.html iskeleti hariç)
  capacitor.config.json   Capacitor ayarı (webDir: dist/www)
  package.json        npm komutları ve Capacitor paketleri
  store/
    icon.svg, icon-maskable.svg, icon-foreground.svg   simge kaynakları (make_logo.py üretir)
    logo/             logo dosyaları, öne çıkan görsel ve üretici betik (make_logo.py, textpath.py)
    fonts/            Lora (SIL OFL 1.1) ve lora.css; mağaza sürümü yazı tipini buradan yükler
    icons/            sayfanın kullandığı PNG'ler + 1024'lük App Store simgesi
    assets/           @capacitor/assets için kaynaklar (simge, ön katman, açılış ekranı)
    MAGAZA_REHBERI.md bu belge
    gizlilik-politikasi.tr.md, privacy-policy.en.md   gizlilik metni (site/gizlilik.html bunlardan üretilir)
    privacy_page.py   python3 store/privacy_page.py → site/gizlilik.html
    magaza-metni.tr.md, store-listing.en.md           mağaza sayfası taslakları
  test/               logic.js, i18n.js, e2e.py, e2e_odev.py, e2e_geri.py, e2e_isinma.py, e2e_kullanici.py
  site/               GitHub Pages'e giden ek sayfalar: indir.html, gizlilik.html
  ci/debug.keystore   test sürümlerinin sabit imzası (Play Store sürümü için kullanılmaz)
  ci/res/drawable/ic_stat_tabloom.xml   bildirim simgesi (CI, Android projesine kopyalar)
  .github/workflows/android.yml   GitHub’da Android test sürümü derlemesi
  README.md           depo açıklaması
```

## 2. İki yayın biçimi

| | web (claude.ai) | store (uygulama) |
|---|---|---|
| Sabit öğretmen numarası | yok (1.12.2026’dan beri) | yok |
| Paylaşma | WhatsApp açılır, kişiyi kullanıcı seçer; ayrıca başka uygulama ve kopyalama | cihazın paylaşma ekranı (Capacitor Share) |
| Büyükler kapısı | yok | yok (4.12.2026’da kaldırıldı; App Store’da Kids değil Eğitim kategorisi) |
| Günlük hatırlatma | yok | var, isteğe bağlı, başlangıçta kapalı (Local Notifications) |
| Titreşim | tarayıcı destekliyorsa | Haptics eklentisi |
| Dil | Türkçe (seçici açık) | cihaz dilinden; desteklenmiyorsa İngilizce |
| Dış istek | Google Fonts | hiç yok (Lora için yerel dosya, bkz. 6. madde) |
| Alt bilgi (yalnız ana sayfada) | Times Tabloom · Peker Academy, e-posta, Gizlilik, Uygulamayı indir | aynı, indirme bağlantısı yok |
| Mesajlardaki bağlantı | https://pekerakademi.github.io/Tabloom/ + indirme sayfası | aynı (uygulaması olmayan tarayıcıda açar) |

Değiştirmek için yalnız `src/config.js` düzenlenir; sonra `node build.js`.

## 3. Derleme

**GitHub ile (kurulum gerekmez):** Proje `pekerakademi/Tabloom` deposundadır (herkese açık). En yeni test sürümü: https://github.com/pekerakademi/Tabloom/releases/latest `main` dalına her gönderimde (yalnız `.md` belgeleri değiştiyse çalışmaz) `.github/workflows/android.yml` çalışır: testler → `node build.js` → `npx cap add android` → simge ve açılış ekranları (`store/assets`) → `npx cap sync android` → APK. APK deponun Releases bölümüne `test-N` adıyla eklenir; telefondan indirilip kurulur. Sürüm numarası çalıştırma sayısından gelir (`1.0.N`, versionCode N). Test sürümleri `ci/debug.keystore` ile imzalanır; böylece yeni test sürümü eskisinin üzerine kurulur. Capacitor 8.6.x kullanılır (9.0.0, 30.11.2026’da çıktı; oturunca geçilebilir).

Test imzası kaybolursa yeniden üretilir (yeni imzalı test sürümü eskisinin üzerine kurulmaz; önce eskisi kaldırılır):

```
keytool -genkeypair -keystore ci/debug.keystore -storepass android -alias androiddebugkey -keypass android -keyalg RSA -keysize 2048 -validity 10000 -dname "CN=Android Debug,O=Android,C=US"
```

**Web sitesi ve mesaj bağlantıları (2.12.2026):** `.github/workflows/pages.yml` her gönderimde `dist/site` klasörünü GitHub Pages'te yayımlar: oyunun web sürümü https://pekerakademi.github.io/Tabloom/ ve indirme sayfası https://pekerakademi.github.io/Tabloom/indir.html (kaynağı `site/indir.html`). Bir kez açılması gerekir: depo ayarları → Pages → Build and deployment → Source: GitHub Actions. Uygulamadan ve web sürümünden giden davet, ödev ve sonuç mesajlarında bağlantı bu adrese gider (`src/config.js` → `pageUrl`); uygulaması olmayan bağlantıyı tarayıcıda açıp çözer. Bütün mesajların sonunda indirme sayfasının bağlantısı vardır (`downloadUrl`). Uygulama 31.12.2026'da Google Play'de yayındaydı; `site/indir.html` o gün Play Store sayfasına çevrildi (test APK'sı indirme sayfasından kaldırıldı). Daha önce gönderilmiş mesajlardaki bağlantı değişmez. Eskiden: indirme düğmesi `.../releases/latest/download/tabloom.apk` adresini kullanıyordu (derleme her sürümü bir de bu adla ekler).

**Bilgisayarda bir kez yapılacak kurulum:**

1. Node.js (güncel LTS), Android Studio, Mac'te Xcode kurulur.
2. `carpim` klasöründe: `npm install` (package.json'daki Capacitor 8 paketleri gelir). Kurulumdan sonra `npx cap doctor` ile sürümleri denetleyin; daha yeni bir ana sürüm çıkmışsa yükseltme notlarını okuyup öyle karar verin.
3. `npx cap add android` ve (Mac'te) `npx cap add ios`.
4. Simgeler ve açılış ekranı: `npm run assets` (store/assets klasöründen bütün boyutları üretir).
5. Her değişiklikten sonra: `npm run android` ya da `npm run ios` (derler, eşitler, IDE'yi açar).

Kimlik (4.12.2026 kararı): `capacitor.config.json` içindeki `appId` **`com.pekerakademi.tabloom`**. Sonraki uygulamalar da aynı çatıda olur (`com.pekerakademi.*`). Google Play'e ilk yüklemeden sonra değiştirilemez. Önceki test sürümleri `com.pekerhoca.carpim` kimliğiyleydi; yeni sürüm telefona ayrı bir uygulama olarak kurulur (ilerleme “Tablomu taşı” koduyla aktarılır, eskisi silinebilir).

## 4. Google Play

1. Play Console geliştirici hesabı açılır. Kişisel hesap ile kuruluş hesabı arasında seçim yapılır.
   - 13 Kasım 2023'ten sonra açılan **kişisel** hesaplarda, üretime çıkmadan önce en az 12 test kullanıcısının 14 gün kesintisiz katıldığı kapalı test zorunlu. Kuruluş hesabında bu şart yok ama D-U-N-S numarası istenir.
2. İmzalı paket (`.aab`) GitHub’da derlenir, bkz. 12. madde. Play App Signing açık kalsın (Google uygulamanın asıl imzasını kendisi tutar; bizim anahtarımız yalnız yükleme anahtarıdır).
3. Uygulama içeriği bölümü:
   - Hedef kitle: yaş aralıkları (öneri: 6–8, 9–12 ve 13–15). 13 yaş altı seçildiği için Aileler Politikası geçerli olur.
   - Veri güvenliği: "Veri toplanmıyor", "Veri paylaşılmıyor". (İlerleme yalnız cihazda saklanır; paylaşma kullanıcının kendi başlattığı işletim sistemi paylaşımıdır; hatırlatma bildirimi cihazda kurulur.)
   - Reklam: yok. Uygulama içi satın alma: yok. (İleride “Diğer uygulamalarımız” menüsü reklam sayılmaz; oyun içi tanıtım bandı “Reklam içerir” etiketi getirir.)
   - Ücret: ücretsiz. Google Play'de ücretsiz yayımlanan uygulama sonradan ücretliye çevrilemez; ileride ücret düşünülürse uygulama içi tek seferlik satın alma eklenir.
   - Gizlilik politikası bağlantısı: https://pekerakademi.github.io/Tabloom/gizlilik.html (bkz. 7. madde).
   - İzinler: bildirim (POST_NOTIFICATIONS, yalnız hatırlatma açılınca sorulur), titreşim (VIBRATE), açılışta hatırlatmaları geri kurma (RECEIVE_BOOT_COMPLETED). Tam zamanlı alarm izni (SCHEDULE_EXACT_ALARM) `ci/android_patch.py` ile birleştirilmiş bildirimden çıkarılır; hatırlatma birkaç dakika kayabilir.
   - Geliştirici adı: Peker Academy · iletişim e-postası: pekeracademy@gmail.com.
   - İçerik derecelendirmesi anketi: şiddet, kumar, sohbet yok.
4. Mağaza sayfası (4.12.2026 kararı: **varsayılan dil İngilizce (en-US), Türkçe (tr-TR) çeviri olarak eklenir**; Türkçe ve İngilizce kullanıcılar kendi dillerini görür, başka dildeki kullanıcılar İngilizce sayfanın otomatik çevirisini ve İngilizce görselleri görür, bu da uygulamanın onlara açılan İngilizce arayüzüyle uyuşur): `store/store-listing.en.md` ve `store/magaza-metni.tr.md` taslakları. Simge 512×512 (`store/icons/icon-512.png`), öne çıkan görsel 1024×500 (Türkçe sayfa `store/logo/feature-graphic-tr.png`, İngilizce sayfa `store/logo/feature-graphic.png`), telefon ekran görüntüleri `store/play/tr/` ve `store/play/en/` (01–08, 1080×1920, dosya adındaki sırayla yüklenir), tablet ekran görüntüleri aynı klasörlerde (`tablet-1`–`tablet-4`, 1440×2560; 7 ve 10 inç alanlarının ikisine de aynı dosyalar yüklenir), tanıtım videosu YouTube bağlantısıyla (bkz. 12. madde).
5. Hedef API düzeyi: 31 Ağustos 2026’dan beri yeni uygulamalar ve güncellemeler en az API 36 (Android 16) hedeflemeli. Capacitor 8 projesi `targetSdkVersion = 36` ile geliyor; `play.yml` bunu her derlemede denetler, düşükse durur.

## 5. App Store

1. Apple Developer Program üyeliği; App Store Connect'te uygulama kaydı (paket kimliği = appId).
2. Xcode'da: Signing & Capabilities → ekip seçilir; Product → Archive → Distribute → App Store Connect.
3. Simge: `store/icons/icon-1024.png` (saydamlık yok, köşe yuvarlatma yok — Apple kendisi yuvarlatır).
4. Kategori (4.12.2026 kararı): Eğitim. Kids kategorisi seçilmez, bu yüzden büyükler kapısı gerekmez ve kaldırıldı. Yönerge 5.1.4 yine geçerlidir (çocuklara yönelik uygulamada üçüncü taraf reklam ve analiz olmaz); uygulamada ikisi de yok, cihaz ya da kişisel bilgi üçüncü taraflara gitmez, uygulama kendiliğinden ağ isteği yapmaz.
   Bireysel hesapta mağazada satıcı olarak yasal ad görünür; “Peker Academy” görünmesi için tüzel kişilik ve D-U-N-S numarasıyla kuruluş hesabı gerekir.
5. Gizlilik etiketi (App Privacy): "Data Not Collected".
6. Yönerge 4.2 (asgari işlev) riski: Apple, web sayfasını sarmalayan uygulamaları reddedebilir. Bu uygulama çevrimdışı çalışır, cihazda ilerleme tutar ve paylaşma ekranını kullanır; 4.12.2026’dan beri ayrıca titreşim ve günlük hatırlatma (yerel bildirim) var; incelemede bunlar da belirtilebilir.
7. iOS 27 ile birlikte yeni SDK'yla derlenen uygulamaların "scene" yapısına geçmesi gerekiyor; Capacitor 8.5 ve sonrası bunu karşılar. `npx cap doctor` ile sürümü denetleyin.

## 6. Yazı tipi (Lora)

Mağaza sürümü dışarıya istek atmasın diye Google Fonts bağlantısı kaldırıldı. **2.12.2026’dan beri Lora `store/fonts/` içinde** (Google Fonts deposundaki değişken `Lora[wght].ttf` ve `Lora-Italic[wght].ttf`, OFL.txt ile; dosyalar değiştirilmedi). `lora.css` 400–700 kalınlık aralığını tanımlar. Elle kurmak gerekirse eski yol:

1. Lora yazı tipini (SIL Open Font License) resmî kaynağından indirin: 400, 600, 700 ve 700 italik `.woff2` dosyaları.
2. Dosyaları `store/fonts/` klasörüne koyun ve aynı klasöre `lora.css` yazın:

```css
@font-face{font-family:'Lora';font-style:normal;font-weight:400;font-display:swap;src:url(Lora-Regular.woff2) format('woff2')}
@font-face{font-family:'Lora';font-style:normal;font-weight:600;font-display:swap;src:url(Lora-SemiBold.woff2) format('woff2')}
@font-face{font-family:'Lora';font-style:normal;font-weight:700;font-display:swap;src:url(Lora-Bold.woff2) format('woff2')}
@font-face{font-family:'Lora';font-style:italic;font-weight:700;font-display:swap;src:url(Lora-BoldItalic.woff2) format('woff2')}
```

3. `node build.js` → dosyalar `dist/www/fonts/` altına kopyalanır, sayfa yerel dosyayı kullanır. Klasör yoksa uygulama Georgia/Times ile açılır.
4. Lisans metnini (OFL.txt) de aynı klasöre koyun.

## 7. Gizlilik politikası

Mağazaların ikisi de herkese açık bir bağlantı ister. **4.12.2026’dan beri yayında:** https://pekerakademi.github.io/Tabloom/gizlilik.html (Türkçe/İngilizce; tarayıcı diline göre açılır, `?lang=tr` / `?lang=en` ile seçilebilir).

- Kaynak: `gizlilik-politikasi.tr.md`, `privacy-policy.en.md`. Metin değişince `python3 store/privacy_page.py` çalıştırılır, `site/gizlilik.html` yenilenir ve depoya gönderilir.
- Yayıncı: Peker Academy · İletişim: pekeracademy@gmail.com · Yürürlük: 25 Aralık 2026.
- Metnin bir hukukçuya gösterilmesi önerilir (KVKK, COPPA, GDPR).

## 8. Yeni dil eklemek

1. `src/i18n/en.json` kopyalanır, ör. `src/i18n/de.json`.
2. `meta` bölümü doldurulur: `name` (dilin kendi adıyla), `dir` (`ltr`; Arapça/Farsça için `rtl`), `locale` (ör. `de-DE`), `ops` (çarpma ve bölme işaretleri; çoğu dilde `×` ve `÷`, Almanca'da bölme için `:` yaygındır).
3. Bütün değerler çevrilir. Değişmeyecekler: anahtar adları, `{n}`, `{name}` gibi yer tutucular. Çoğul biçimli metinlerde (`{"one": …, "other": …}`) dilin çoğul kategorileri yazılır; olmayan kategori için `other` kullanılır (ör. Rusça: one, few, many, other).
4. `src/config.js` içinde her iki biçimin `langs` listesine dil kodu eklenir.
5. `node test/i18n.js` → anahtar eşliği, yer tutucular ve kullanılan anahtarlar denetlenir. Sonra `node build.js` ve `python3 test/e2e.py`.
6. İpucu metinleri (`hint.*`) sayıları kendi dilinde anlatır; çeviriden sonra `node test/logic.js` ipucu aritmetiğini her dil için denetler.

## 9. Ad ve logo

| Yer | Ad |
|---|---|
| App Store adı | Times Tabloom |
| App Store alt başlığı | İngilizce: Multiplication Facts to 20 · Türkçe: Çarpım tablosu: 20'ye kadar |
| Google Play başlığı | İngilizce: Times Tabloom: Multiplication · Türkçe: Times Tabloom: Çarpım Tablosu |
| Ana ekranda simgenin altı | Tabloom (`capacitor.config.json` → `appName`) |
| Uygulamanın başlığı, mesajlar | Tabloom (`src/config.js` → `brand`) |

Ad denetimi (2 Aralık 2026, yalnız ön tarama, hukuki görüş değildir):
- ABD (USPTO): "tabloom" sözcüğüyle kayıt ya da başvuru yok.
- AB (EUIPO): Tabloom yok; yalnız başka sınıflarda "-bloom" ile biten adlar var (VitaBloom, Metabloom, LuctaBloom).
- Türkiye (TÜRKPATENT) bakılamadı: TMview o gün yanıt vermedi. Ayrıca bakılmalı.
- Benzer adlar: Google Play'de bu adla uygulama yok. “TabLoom” adlı bir tarayıcı eklentisi (sekme düzenleyici) ve “Tabloo” adlı bir lig tablosu uygulaması var; ikisi de başka türde ürün.
- Alan adları: tabloom.com bir alan adı satıcısında satılık duruyor; tabloom.app 2025'te alınmış, sitesi kapalı. timestabloom.com, timestabloom.app ve tabloomapp.com boştu.
- Tescil düşünülürse başvurudan önce bir marka vekiline 9. ve 41. sınıflarda tam araştırma yaptırılmalı.

Logo: dört yaprak birlikte bir "×" çizer ve çiçek gibi açar. Her yaprak iki köşesi yuvarlatılmış bir karedir; dördü 2 × 2'lik bir tablo gibi dizilir. Renkler oyundaki ezber renkleri. Yazı Lora Bold; "Ta" lacivert, "bloom" yeşil.

Dosyalar `store/logo/` içinde: `tabloom-logo.svg` (açık zemin), `tabloom-logo-dark.svg` (koyu zemin), `tabloom-logo-stacked*.svg`, `tabloom-mark*.svg`, `feature-graphic.png`. `python3 store/logo/make_logo.py` logo dosyalarını, `store/icon*.svg` kaynaklarını, `store/icons/` PNG'lerini ve `store/assets/` içindeki simge ve açılış ekranlarını yeniden üretir (Lora yazı tipi ve `rsvg-convert` gerekir). Simgede işaret, iOS için tuvalin %60'ı, maskeli web simgesinde %52'si, Android ön katmanında %43'ü kadardır (66/108'lik güvenli dairenin içinde kalsın diye).

Ad değişse de kayıt anahtarı (`pk-carpim-v1`) ve ödev kodlarının denetim tuzu değişmedi; eski ilerlemeler ve gönderilmiş ödev kodları geçerli kalır.

## 10. Yayından önce denetim listesi

- [ ] `node test/logic.js`, `node test/i18n.js`, `python3 test/e2e.py` hatasız
- [x] appId kesinleşti: com.pekerakademi.tabloom
- [x] Geliştirici adı (Peker Academy) ve iletişim e-postası (pekeracademy@gmail.com)
- [ ] Ad: TÜRKPATENT taraması yapıldı; tescil düşünülüyorsa marka vekili araştırması alındı
- [ ] Alan adı (gerekmiyor: destek ve gizlilik sayfası GitHub Pages'te)
- [x] Gizlilik politikası herkese açık adreste
- [x] Lora dosyaları `store/fonts/` içinde
- [ ] Telefonda test sürümü denendi (geri tuşu ve çıkış onayı, paylaşma, ödev, yazı tipi, ses, titreşim, hatırlatma bildirimi ve simgesi)
- [x] Play Store sürümü için yükleme anahtarı oluşturuldu (parola GitHub Secrets’ta, şifreli anahtar depoda)
- [x] Ekran görüntüleri (Türkçe ve İngilizce), öne çıkan görsel (iki dil), tanıtım videosu (iki dil)
- [x] Android: imzalı `.aab` (en yeni: play-6, sürüm 1.2.0, kod 6)
- [ ] Tanıtım videosu YouTube’a yüklendi (herkese açık ya da liste dışı, reklamsız, gömülebilir)
- [ ] Android: kapalı test (kişisel hesap: 12 kişi × 14 gün), sonra üretime başvuru
- [ ] iOS: arşiv yüklendi, gizlilik etiketi ve yaş derecelendirmesi dolduruldu

## 11. 4 Aralık 2026 değişiklikleri

- **Bölgeler yerine tablolar.** Ana sayfada “Tablolarım”: 2’ler–10’lar ve (açılır) 11’ler–20’ler; üstte “10’a kadar / 20’ye kadar” seçimi. Bir tabloya dokununca işlemleri renkleriyle görünür, oradan Çalış (hedefte olmayan işlemler, 5’erli turlar) ya da Sınav (o tablo) başlar. “20 × 20 tablonun tamamı” renkli genel görünümdür. Süre sınırları ve hedefler değişmedi.
- **Seçim modeli ve kodlar.** Seçim artık “tablolar × 1–10 ya da 1–20”dir (`logic.js` → `cellsTM`, `cellsFor`). Yeni kod sürümleri: davet 4, ödev h2, sonuç r2. Eski bölgeli kodlar (davet 3, h1, r1) okunmaya devam eder ve aynı soruları üretir (testle denetlendi). Eski kayıtlardaki bölge seçimi “yalnız Bölge 1 → 10’a kadar, değilse 20’ye kadar” diye taşınır.
- **Arayüz.** Ana eylemler (günün tekrarı, Sınav, Rövanş, zorlandıklarım, Kodum var, Öğretmen, paylaş) en üstte; renk ve süre açıklamaları kapalı kutularda; kurulum ekranlarında seçim bir özet satırıdır (“Değiştir” ile açılır), Başla üstte kalır; sınav, rövanş ve ödev turunda Ana sayfa ya da Android geri tuşu önce “Turdan çıkılsın mı?” diye sorar (kutu açıkken geçen süre sayılmaz); alt bilgi yalnız ana sayfada.
- **Büyükler kapısı kaldırıldı** (iki biçimde de).
- **Ses ve titreşim.** Doğru, yanlış ve tur sonunda kısık, kısa sesler (Web Audio; ses dosyası yok); yanlış cevapta kısa, hafif titreşim (`@capacitor/haptics`). İkisi de ana sayfadaki Ayarlar’dan ayrı ayrı kapatılır.
- **Günlük hatırlatma** (yalnız uygulama, `@capacitor/local-notifications`): Ayarlar’dan açılır, saat seçilir (varsayılan 18:00). İzin yalnız açılırken sorulur. Önümüzdeki 14 gün için birer bildirim kurulur; o günün tekrarı yapıldıysa o gün bildirim gelmez; uygulama 14 gün açılmazsa hatırlatma kendiliğinden durur. Bildirim simgesi `ci/res/drawable/ic_stat_tabloom.xml`; CI bunu ve izin düzeltmesini `ci/android_patch.py` ile uygular.
- **Kimlik ve iletişim.** appId `com.pekerakademi.tabloom`; yayıncı Peker Academy; pekeracademy@gmail.com; gizlilik sayfası `site/gizlilik.html`.

## 12. Play Store paketi, görseller ve tanıtım videosu (4 Aralık 2026)

**İmzalı paket (AAB).** `.github/workflows/play.yml` derler. Yeni bir Play sürümü için `ci/play.json` içindeki `versionCode` bir artırılır (gerekirse `versionName` de) ve `main`’e gönderilir; Actions sekmesinden elle de başlatılabilir. Çıktı Releases bölümünde `play-<versionCode>` adlı ön sürümdür (latest değildir, indirme sayfası test APK’sını göstermeye devam eder); ekindeki `tabloom-<versionName>-<versionCode>.aab` Play Console’a yüklenir, telefona doğrudan kurulmaz. Derleme her seferinde şunları denetler: versionCode daha önce kullanılmamış, `targetSdkVersion` ≥ 36, tam zamanlı alarm izni yok, paket debuggable değil, imza doğrulanıyor. İlk paket: play-1 (1.0.0, kod 1), izinler INTERNET, POST_NOTIFICATIONS, RECEIVE_BOOT_COMPLETED, VIBRATE, WAKE_LOCK.

**Yükleme anahtarı.** Parolayı yalnız Peker Hoca bilir; GitHub → Settings → Secrets and variables → Actions → `UPLOAD_KEY_PASSPHRASE` olarak girildi (en az 16 karakter). Anahtar ilk derlemede GitHub’da üretildi, bu parolayla şifrelenip (AES-256, PBKDF2 600000 tur) `ci/keys/upload.tar.enc` olarak depoya eklendi; açık hâli hiçbir yerde durmaz. Anahtar sahibi: CN=Peker Academy, O=Peker Academy, C=TR; geçerlilik 2054’e kadar. Yükleme sertifikası SHA-256:
`02:48:15:E0:77:27:50:DA:C3:DA:EB:3D:15:76:53:99:53:2F:09:82:1D:EC:3E:F5:0B:5D:8D:1D:D7:CA:FC:DD`
Play Console → Uygulama bütünlüğü → Uygulama imzalama sayfasındaki yükleme sertifikası bununla aynı olmalı. Yedek: şifreli dosya depoda; kendi bilgisayarında `openssl enc -d -aes-256-cbc -pbkdf2 -iter 600000 -in ci/keys/upload.tar.enc | tar -xzf -` ile açılır. Parola unutulursa ya da dosya kaybolursa Play Console’dan yükleme anahtarı sıfırlama istenir (Google onaylar, birkaç gün sürebilir); `play.yml`, daha önce Play sürümü çıkmışsa kendiliğinden yeni anahtar üretmez.

**Test APK’sı ile Play sürümü aynı telefonda.** İkisinin uygulama kimliği aynı (`com.pekerakademi.tabloom`) ama imzaları farklı; Play’den kurmadan önce telefondaki test sürümü kaldırılır (ilerleme “Tablomu taşı” koduyla aktarılabilir).

**Ekran görüntüleri (1.1.0’dan beri 14. maddedeki `gorsel.py` ile üretilir; buradaki eski yöntemdir).** `node build.js && python3 store/play/make_shots.py` → `store/play/tr/` ve `store/play/en/`: 01 soru (doğru cevap ve geri bildirim), 02 sınav sonucu, 03 ana sayfa, 04 Tablolarım, 05 7’ler tablosu, 06 20 × 20 tablo, 07 öğretmen: sınıfın ödev sonuçları, 08 Rövanş. Mağaza sürümü açılır, eklentiler taklit edilir, örnek bir öğrencinin ilerlemesi yüklenir; öğretmen ekranındaki sınıf takma adlardan (Ela, Kerem, Defne, Mert, Zeynep / Mia, Leo, Ava, Noah, Emma) oluşur.

**Tanıtım videosu.** 1920×1080, 30 fps, 30 sn, sessiz; Türkçe ve İngilizce iki dosya (`tabloom-tanitim-tr.mp4`, `tabloom-tanitim-en.mp4`, depoya konmaz). Yeniden üretmek için: `python3 store/play/make_shots.py video <klasör>` (soru ekranı kare dizisi) ve `python3 store/play/make_video.py <klasör> <çıktı>`. Sahneler: logo açılışı · soru ve cevap (dokunma izleriyle) · sınav sonucu · Tablolarım ve 7’ler · 20 × 20 tablo · öğretmen sonuçları · kapanış (Ücretsiz · Reklamsız · Kişisel veri toplamaz · Peker Academy). Play Console videoyu dosya olarak değil YouTube bağlantısıyla alır: video herkese açık ya da liste dışı (unlisted), gömülebilir, yaş kısıtlamasız ve reklamsız olmalı; bağlantı `https://www.youtube.com/watch?v=…` biçiminde, oynatma listesi ya da zaman parametresi olmadan girilir. Videonun mağazada görünmesi için öne çıkan görsel de yüklü olmalı.

## 13. 24 Aralık 2026 değişiklikleri (sürüm 1.0.1, kod 3)

- **Isınma ekranı.** Ayrı açıklama ekranı kaldırıldı; kullanıcılar okumadan “Başla”ya basıyor, sonra ne yapacağını anlamıyordu. Yönerge artık yazma ekranında, sayının hemen üstünde durur: “Gördüğün sayıyı yaz, sonra Tamam’a bas.” Sayı tamamlanınca Tamam düğmesi altın çerçeveyle vurgulanır. Bitiş ekranı “Isınma bitti, şimdi asıl sorular başlıyor.” der.
- **Isınma bir kez yapılır** (önce günde birdi; Peker Hoca’nın kararı). Ölçüm cihazda kalır (`S.warm.a`), eski kayıttaki son ölçüm geçerlidir. Yeni cihazda ilk kullanımda yeniden yapılır. Aynı telefonda rövanşta ikinci oyuncu her rövanşta kendi ölçümünü yapar.
- **Tek ölçüm güvenilir olsun diye** ısınma bir deneme sayısıyla başlar (süresi ölçüye girmez), ardından 1, 2 ve 3 basamaklı üç sayı ölçülür; pay, farkların ortancasıdır (0–2 sn). Üç ölçümden en az ikisi doğru yazılmadıysa sonuç kaydedilmez, bir dahaki sefere yeniden yapılır.
- **Ayarlar → “Yazma hızımı yeniden ölç”.** İlk ölçümden sonra görünür; geçerli pay da burada yazar. Çocuk hızlandığında ya da telefonu başka bir çocuk kullanacaksa buradan yenilenir.
- **Sınama:** `python3 test/e2e_isinma.py`.

## 14. Sürüm 1.1.0 (kod 4) — 25.12.2026

**Kural (24.12.2026):** Peker Hoca “yeni sürümü oluştur” demeden sürüm oluşturulmaz: `ci/play.json` artırılmaz, `main`’e gönderilmez (gönderim test APK’sını ve web sitesini de yeniler).

- **Isınma seyrek yapılır** (13. maddedeki “bir kez” kararının yerine): ilk gün, ertesi gün, bir hafta sonra, ardından ayda bir. `S.warm = { day, a, k }`; k kaçıncı ölçüm olduğudur, k yoksa eski kayıttır ve sıradaki ölçüm bir hafta sonra gelir. Yetersiz ölçümde önceki değer geçerli kalır. Ölçümün ilk sayısı denemedir, hesaba katılmaz. Ayarlar’daki “Yazma hızımı yeniden ölç” duruyor.
- **Kullanıcılar (kardeşler için).** Kullanıcı sekmesinde “Kullanıcı ekle”; en çok 6 kullanıcı. Oynayanın adı Oyna ekranının üstünde durur; rövanş, ödev ve davet ekranlarında “Kim oynuyor?” satırı çıkar. Kullanıcıya ait olanlar: tablo, günün tekrarı, yazma hızı, ödev denemeleri, seçilen tablolar, görünüm. Cihaza ait olanlar: dil, ses, titreşim, hatırlatma, öğretmen ödevleri ve sonuçları.
- **Ayrıntılar.** Aynı telefonda rövanşta ikinci rumuz hazır gelir; kayıtlı bir kullanıcıysa kendi yazma hızı kullanılır, ısınma sorulmaz. Davette adı geçen kullanıcı bu cihazda kayıtlıysa ona kendiliğinden geçilir. Hatırlatma, bütün kullanıcılar günün tekrarını yaptıysa o gün gelmez.
- **Yeni arayüz (25.12.2026).** Altta dört düğme: Oyna, Tablolar, Kullanıcı, Ayarlar. Sayfalar 360 × 616 ekrana kadar kaydırmadan sığar; yalnız uzun listeler (sınıf sonuçları, soru soru karşılaştırma) kendi içinde kayar. İki tasarım var: **Çiçekli** (varsayılan; her tablo bir çiçek, her işlem bir yaprak) ve **Klasik** (önceki lacivert-altın görünüm). İkisi de açık, koyu ya da telefona göre olur. Seçim kullanıcıya aittir: `S.look` (`f` ya da `c`), `S.tone` (`l`, `d`, `a`).
- **Tablo seçimi.** Sınav, rövanş ve ödevde ayrı ekrandır (`pickTables`). Hiçbir tablo seçili gelmez; “Geçen seferki” ve “Hepsini seç” düğmeleri vardır. “Kaça kadar” ve soru türleri “Değiştir” ile açılan pencerededir.
- **Yanlış cevap ekranı.** Yazılan cevap kutuda üstü çizili kalır; önceden kutuya doğrusu yazılıyor, çocuk kendi cevabını doğru sanıyordu. Tuşların yerine “Sen yazdın” ve “Doğrusu” yan yana, altında çözüm yolu gelir; “Devam”a basılmadan geçilmez.
- **Yazı tipleri.** Çiçekli görünümde Grandstander ve Andika (ikisi de SIL OFL; dosyalar değiştirilmeden `store/fonts` içinde), Klasik görünümde Lora.
- **Ödev hazırlama** üç adımdır: adlar, tablolar, soru sayısı ile hedef. Son gün ve WhatsApp numarası isteğe bağlı bölümdedir. Sınavda rumuz sorulmaz; rumuz yoksa sonuç gönderilirken bir kez sorulur.
- **Kayıt biçimi.** `S` oynayan kullanıcının kaydıdır; `S.us = [{ id, nm, d }]`, `S.uid` oynayan. Tek kullanıcıda bu alanlar yoktur, eski kayıtlar olduğu gibi çalışır.
- **Sınama:** `npm test` ve `test/` içindeki beş `e2e*.py`.
- **Yeni tanıtım videosu (25.12.2026, müzikli).** 1920×1080, 30 fps, 40 sn; Türkçe ve İngilizce. Müzik ve sesler `store/play/video/ses.py` içinde hesaplanır; hazır kayıt ya da ses kitaplığı yoktur, bu yüzden telif sorunu olmaz. Doğru ve yanlış sesleri uygulamadakilerle aynıdır. Zamanlar `zaman.json` içinde ses ile görüntü için ortaktır (120 vuruş/dk; her nota bir yaprak açar). Üretmek için: `node build.js`, sonra `cek.py <klasör>`, `ses.py <klasör>/ses.wav`, `film.py <klasör> tr` ve `film.py <klasör> en`. Tek sahne değişirse numarası verilir: `film.py <klasör> tr 5`. Video yeni arayüzü gösterir; 1.1.0 yayımlanmadan YouTube’a konmaz. Eski sessiz videonun üreticisi (`make_video.py`) duruyor.
- **Mağaza görselleri (25.12.2026).** `node build.js`, sonra `python3 store/play/video/cek.py <klasör>` ve `python3 store/play/gorsel.py <klasör>`. Çıktı: her dilde 8 telefon ve 4 tablet görseli (`store/play/<dil>/`), iki dilde öne çıkan görsel (`store/logo/feature-graphic*.png`). Başlıklar `gorsel.py` içindeki `TEL` listesindedir. `make_shots.py` eski arayüze göredir, kullanılmaz. Uygulama simgesi değişmedi.
- **Yapay zekâ beyanı.** Play Console, mağaza sayfasına eklenen her görsel ve video için ayrı bir kutu gösterir (support.google.com/googleplay/android-developer/answer/17262077). Bizim görsellerin çizimi, çerçeve ve başlıkları ile video yapay zekâ yardımıyla hazırlandı; bu yüzden kutu işaretlenir, Play’de etiket görünür.
- **Yayımlarken yapılanlar:** `ci/play.json` → 1.1.0 / 4, gizlilik metni 25 Aralık 2026, mağaza metinleri ve görselleri, sürüm notu (`store/magaza-metni.tr.md`), claude.ai sayfası ve projedeki tek dosya.
- **Sonraki sürümlerde:** Peker Hoca “yeni sürümü oluştur” demeden `ci/play.json` artırılmaz ve `main`’e gönderilmez.


## 15. Sürüm 1.1.1 (kod 5) — 26.12.2026

- **Değerlendir ve Güncelle.** Ayarlar → “Paylaş ve değerlendir” sayfasında iki düğme; ikisi de `src/config.js` → `playUrl` adresini (Play Store sayfası) açar. Bağlantı sıradan bir `target="_blank"` bağlantısıdır; Capacitor uygulama dışı adresleri Android’e devreder, Play Store uygulaması açılır. Uygulama kendisi ağ isteği yapmaz, gizlilik metni değişmez. Güncelleme kendiliğinden denetlenmez.
- Web sürümünde bu düğmeler yoktur. iPhone’da `iosUrl` doldurulana kadar görünmez.
- Sürüm numarası (`ci/play.json` → `versionName`) sayfanın altında yazar.
- Kendiliğinden açılan “bizi değerlendirin” penceresi yoktur (çocuklar için uygulama; Google değerlendirme öncesi soru sorulmasını istemez).
- **Üretimdeki ilk sürüm budur.** Play Console üretim erişimini 25.12.2026’da verdi; 1.1.0 (kod 4) incelemeye gönderilmeden 1.1.1 ile değiştirildi. Kapalı test 5.12.2026’dan beri 1.0.0 (kod 2) ile açık. Üretimde ülke seçimi tamamlandı (sayısı Play Console’dan teyit edilmeli).
- **Yayına girince:** `site/indir.html` ve mesajlardaki indirme bağlantısı Play Store sayfasına çevrilir.

## 16. Sürüm 1.2.0 (kod 6) — 2.1.2027

Rakip uygulamalar incelendikten sonra Peker Hoca'nın onayladığı işler. Peker Hoca'nın 2.1.2027 isteğiyle Play paketi hazırlandı (play-6).

- **Ekran yönü.** `ci/android_patch.py` ana etkinliği dikeye kilitler. Android 16'da tablet ve katlanır cihazlar kilidi yok sayabilir; web, tablet ve bölünmüş ekran için `style.css` sonunda yatay düzen var (solda içerik, sağda düğmeler, sekmeler sağ kenarda).
- **Öğren: “Çiçeği büyüt”** (`growPage`). Tablo sayfasındaki Öğren düğmesiyle açılır, isteğe bağlıdır. Her dokunuşta bir yaprak açılır, tablo sayısı kadar nokta eklenir (7, 14, 21…); açık yaprağa dokununca o işleme bakılır. Soru, süre ve kayıt yok. On yaprak açılınca düğme Çalış olur. (İlk taslaktaki resim + dört seçenekli “Önce öğren” adımı Peker Hoca’nın isteğiyle kaldırıldı; Çalış ve Günün tekrarı 1.1.1’deki gibidir.)
- **Yeni sürüm sorusu** (`updCheck`, 31.12.2026). Haftada bir (hafta pazartesi başlar; pazartesi girilmezse o hafta ilk girilen gün) cihazdaki Google Play’e sorulur; yeni sürüm varsa “Güncelle / Sonra” penceresi çıkar. Eklenti: `@capawesome/capacitor-app-update` (MIT). Yalnız Play’den kurulu uygulamada çalışır ve 1.2.0’dan **sonraki** sürümleri haber verir.
- **Değerlendirme sorusu** (`popups`). Art arda 4 gün soru çözülen cihazda, turdan sonra Oyna ekranında bir kez “Times Tabloom’u değerlendirir misiniz?” çıkar (büyüklere seslenir). Değerlendir: Play sayfası açılır, bir daha sorulmaz. Sonra: en erken 30 gün sonra, en çok 3 kez. “Beğendiniz mi?” diye önceden sorulmaz, ödül verilmez (Google kuralı).
- **Yayımlamadan önce:** Play Console → Veri güvenliği formu gözden geçirilsin. Google, güncelleme kitaplığının cihaz bilgisi, uygulama sürümü ve yüklü modül listesini güncelleme var mı diye belirlemek için topladığını yazıyor (https://developer.android.com/guide/playcore/in-app-updates); formu nasıl dolduracağına geliştirici karar verir. Güncelleme penceresi ancak Play’in iç test kanalından kurulan sürümle denenebilir.
- **Tanıtım** (`tourAsk`, `tourStep`, 2.1.2027). İlk açılışta “Tanıtım ister misin?” sorulur; uygulamayı daha önce kullanmış olana sorulmaz. Evet: gerçek ekranların üstünde dört kısa adım (çiçekler, tablo sayfası, sınavda seçim, günün tekrarı). Ayarlar’daki “Tanıtımı göster” ile yeniden açılır.
- **Misafirler** (`welcome`, `S.vis`). Dokuz hayvan (2.1.2027’de kuş, kaplumbağa, kirpi eklendi): 2’ler–10’lar için hepsi ayrı, 11’lerden sonra sıra tekrar eder. Bir tablonun 10'a kadar bütün işlemleri hedefe ulaşınca çiçeğine bir hayvan gelir; işlem gerilese de gitmez. Klasik görünümde yalnız “tamamlandı” yazısı çıkar.
- **Arı oyunu** (`beeGame`, `S.bee`). 60 saniye, dört çiçekten doğrusuna dokunma; ilk denemede bulunan sayılır, yanlışta puan düşmez, tablo kayıtları değişmez.
- **Haftalık özet** (`weekPage`, `S.log`). Kullanıcı sekmesinde; son 7 gün, soru ve doğru sayısı, kalıcı ezbere geçenler, birlikte bakılacak işlemler; istenirse mesajla gönderilir. Sayım bu sürümle başlar.
- **Sınama:** `python3 test/e2e_ogren.py`; ayrıca `npm test` ve öteki `e2e*.py`.
- **Yayımlanırken yapılanlar:** `ci/play.json` → 1.2.0 / 6; gizlilik metni 2 Ocak 2027; mağaza açıklamasından “kendiliğinden internete bağlanmaz” cümlesi çıkarıldı; yeni özellikler eklendi; sürüm notu `store/magaza-metni.tr.md` içinde; yeni görseller `store/play/v120/<dil>/` (1.1.x görselleri `store/play/<dil>/` içinde duruyor). Tanıtım videosu 1.1.0'dan kaldı, yeni özellikleri göstermiyor.
