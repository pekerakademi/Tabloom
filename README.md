# Times Tabloom

Çarpım tablosu oyunu: 2’lerden 20’lere tablolar (10’a ya da 20’ye kadar), sınav, rövanş, günün tekrarı, öğretmen ödevi; kısık sesler, hafif titreşim, isteğe bağlı günlük hatırlatma. Türkçe ve İngilizce.
Uygulama kendiliğinden internete bağlanmaz; ilerleme yalnız cihazda kalır.

Yayıncı: Peker Academy · pekeracademy@gmail.com · Gizlilik: https://pekerakademi.github.io/Tabloom/gizlilik.html
Uygulama kimliği: `com.pekerakademi.tabloom`

**Google Play:** https://play.google.com/store/apps/details?id=com.pekerakademi.tabloom

## Android test sürümü

Her gönderimde GitHub Actions uygulamayı derler ve APK dosyasını bu deponun **Releases** bölümüne `test-N` adıyla ekler.
Google Play için imzalı paket (`.aab`) `ci/play.json` değişince ayrı bir iş akışıyla (`play.yml`) derlenir ve `play-N` adıyla eklenir.

1. Telefonda https://github.com/pekerakademi/Tabloom/releases/latest adresini açın, `tabloom-test-N.apk` dosyasına dokunun.
2. İndirme bitince dosyayı açın. Android, bu kaynaktan uygulama kurmaya izin vermenizi ister; izin verin.
3. Sonraki test sürümleri öncekinin üzerine kurulur, ilerleme silinmez. (4.12.2026’dan önceki test sürümleri eski kimlikle kurulmuştu; yenisi ayrı bir uygulama olarak gelir.)

Derlemeyi elle başlatmak için: **Actions → Android test sürümü → Run workflow**.

## Klasörler

```
src/            kaynak: sayfa iskeleti, görünüm, ayarlar, oyun mantığı, ekranlar, dil dosyaları
build.js        node build.js → dist/web (claude.ai sayfası) ve dist/www (uygulama)
extract.js      tek dosyalık sayfadan src/ klasörünü geri kurar
store/          simgeler, açılış ekranları, logo, yazı tipi, mağaza metinleri ve gizlilik taslakları
test/           logic.js, i18n.js (Node); e2e*.py (Playwright)
site/           GitHub Pages ek sayfaları: indir.html, gizlilik.html (store/privacy_page.py üretir)
ci/             test imzası (yalnız test sürümleri için), bildirim simgesi, Play sürüm numarası (play.json) ve parolayla şifreli yükleme anahtarı (keys/)
store/play/     mağaza ekran görüntüleri (tr, en), ekran görüntüsü ve tanıtım videosu üreticileri
.github/        derleme akışı
```

## Bilgisayarda derlemek

Node.js 22 ya da üstü, JDK 21 ve Android Studio gerekir.

```
npm install
node build.js
npx cap add android
npm run assets -- --android
python3 ci/android_patch.py
npx cap sync android
npx cap open android
```

Ayrıntılı yayın rehberi: `store/MAGAZA_REHBERI.md`.

## Play Store'a giden sürüm

Mağazaya yüklenecek dosya (AAB) test imzasıyla değil, sizin oluşturacağınız bir **yükleme anahtarıyla** imzalanır. Bu anahtar ve parolaları depoya konmaz; GitHub'da depo ayarlarındaki gizli değişkenlere (Secrets) eklenir.

## Lisanslar

Lora yazı tipi SIL Open Font License 1.1 ile dağıtılır (`store/fonts/OFL.txt`).
