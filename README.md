# Times Tabloom

Çarpım tablosu oyunu: 20 × 20 tablo, dört bölge, sınav, rövanş, günün tekrarı, öğretmen ödevi. Türkçe ve İngilizce.
Uygulama internete bağlanmaz; ilerleme yalnız cihazda kalır.

## Android test sürümü

Her gönderimde GitHub Actions uygulamayı derler ve APK dosyasını bu deponun **Releases** bölümüne `test-N` adıyla ekler.

1. Telefonda https://github.com/pekerakademi/Tabloom/releases/latest adresini açın, `tabloom-test-N.apk` dosyasına dokunun.
2. İndirme bitince dosyayı açın. Android, bu kaynaktan uygulama kurmaya izin vermenizi ister; izin verin.
3. Sonraki test sürümleri öncekinin üzerine kurulur, ilerleme silinmez.

Derlemeyi elle başlatmak için: **Actions → Android test sürümü → Run workflow**.

## Klasörler

```
src/            kaynak: sayfa iskeleti, görünüm, ayarlar, oyun mantığı, ekranlar, dil dosyaları
build.js        node build.js → dist/web (claude.ai sayfası) ve dist/www (uygulama)
extract.js      tek dosyalık sayfadan src/ klasörünü geri kurar
store/          simgeler, açılış ekranları, logo, yazı tipi, mağaza metinleri ve gizlilik taslakları
test/           logic.js, i18n.js (Node); e2e*.py (Playwright)
ci/             test imzası (yalnız test sürümleri için)
.github/        derleme akışı
```

## Bilgisayarda derlemek

Node.js 22 ya da üstü, JDK 21 ve Android Studio gerekir.

```
npm install
node build.js
npx cap add android
npm run assets -- --android
npx cap sync android
npx cap open android
```

Ayrıntılı yayın rehberi: `store/MAGAZA_REHBERI.md`.

## Play Store'a giden sürüm

Mağazaya yüklenecek dosya (AAB) test imzasıyla değil, sizin oluşturacağınız bir **yükleme anahtarıyla** imzalanır. Bu anahtar ve parolaları depoya konmaz; GitHub'da depo ayarlarındaki gizli değişkenlere (Secrets) eklenir.

## Lisanslar

Lora yazı tipi SIL Open Font License 1.1 ile dağıtılır (`store/fonts/OFL.txt`).
