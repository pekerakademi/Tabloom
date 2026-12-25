// Yayın biçimleri. build.js hangisinin kullanılacağını CT_PROFILE ile seçer.
//  web   : herkese açık site ve claude.ai sayfası (sonuç WhatsApp’la ya da başka uygulamayla kişinin seçtiği birine gider)
//  store : Play Store / App Store uygulaması (öğretmen numarası yok; cihazın paylaşma ekranı)
// Büyükler için kapı (4.12.2026) kaldırıldı: uygulama App Store’da Eğitim kategorisinde, Google Play’de hedef kitlesi doğru beyan edilerek yayımlanır.
var CT_PROFILES = {
  web: {
    brand: 'Tabloom', brandSplit: 2, // mağazadaki tam ad: Times Tabloom (2.12.2026); başlıkta Ta + bloom iki renk
    fullName: 'Times Tabloom',
    publisher: 'Peker Academy', contact: 'pekeracademy@gmail.com', // geliştirici adı ve iletişim (4.12.2026)
    privacyUrl: 'https://pekerakademi.github.io/Tabloom/gizlilik.html',
    // mesajlardaki bağlantılar herkese açık web sürümüne gider (GitHub Pages); uygulaması olmayan da tarayıcıda açar
    pageUrl: 'https://pekerakademi.github.io/Tabloom/', // davet, ödev ve sonuç bağlantısının başı; boşsa mesajda yalnız kod gider
    downloadUrl: 'https://pekerakademi.github.io/Tabloom/indir.html', // mesajların sonundaki indirme bağlantısı (Play Store açılınca bu sayfa güncellenir)
    showGet: true, // alt bilgide “Uygulamayı indir”
    // herkese açık sitede bağlantıyı açanın tarayıcı dili seçilir (Türkçe tarayıcıda Türkçe, diğerlerinde İngilizce)
    langs: ['tr', 'en'], defaultLang: 'en', autoLang: true,
    // tek başına program (1.12.2026): sabit öğretmen numarası yok, tanı uygulamasına ve okul programına bağ yok
    share: 'whatsapp', // 'whatsapp': wa.me bağlantısı (kişiyi kullanıcı seçer) · 'native': cihazın paylaşma ekranı
    storageKey: 'pk-carpim-v1'
  },
  store: {
    brand: 'Tabloom', brandSplit: 2,
    fullName: 'Times Tabloom',
    publisher: 'Peker Academy', contact: 'pekeracademy@gmail.com',
    privacyUrl: 'https://pekerakademi.github.io/Tabloom/gizlilik.html',
    pageUrl: 'https://pekerakademi.github.io/Tabloom/',
    downloadUrl: 'https://pekerakademi.github.io/Tabloom/indir.html',
    showGet: false,
    // değerlendirme ve güncelleme bağlantısı (26.12.2026): Android’de Play Store sayfası açılır; App Store’a çıkınca iosUrl doldurulur
    playUrl: 'https://play.google.com/store/apps/details?id=com.pekerakademi.tabloom', iosUrl: '',
    langs: ['tr', 'en'], defaultLang: 'en', autoLang: true,
    share: 'native',
    storageKey: 'pk-carpim-v1'
  }
};
