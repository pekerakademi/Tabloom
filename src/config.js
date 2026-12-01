// Yayın biçimleri. build.js hangisinin kullanılacağını CT_PROFILE ile seçer.
//  web   : claude.ai sayfası (sonuç WhatsApp’la ya da başka uygulamayla kişinin seçtiği birine gider)
//  store : Play Store / App Store uygulaması (öğretmen numarası yok; cihazın paylaşma ekranı; büyükler için kapı)
var CT_PROFILES = {
  web: {
    brand: 'Tabloom', brandSplit: 2, // mağazadaki tam ad: Times Tabloom (2.12.2026); başlıkta Ta + bloom iki renk
    pageUrl: 'https://claude.ai/artifact/JkgTiLofySAUK9ap6yhQPE', // davet bağlantısının başı; boşsa mesajda yalnız kod gider
    langs: ['tr', 'en'], defaultLang: 'tr', autoLang: false,
    // tek başına program (1.12.2026): sabit öğretmen numarası yok, tanı uygulamasına ve okul programına bağ yok
    share: 'whatsapp', // 'whatsapp': wa.me bağlantısı (kişiyi kullanıcı seçer) · 'native': cihazın paylaşma ekranı
    parentalGate: false,
    storageKey: 'pk-carpim-v1'
  },
  store: {
    brand: 'Tabloom', brandSplit: 2, // mağazadaki tam ad: Times Tabloom (2.12.2026); başlıkta Ta + bloom iki renk
    pageUrl: '',
    langs: ['tr', 'en'], defaultLang: 'en', autoLang: true,
    share: 'native',
    parentalGate: true,
    storageKey: 'pk-carpim-v1'
  }
};
