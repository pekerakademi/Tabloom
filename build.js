// Çarpım tablosu oyunu — derleme
//   node build.js          → dist/web/index.html (claude.ai sayfası) ve dist/www/ (mağaza uygulaması için Capacitor klasörü)
// Kaynaklar src/ altındadır. Derlenen tek dosyada her kaynak /*@@BEGIN …@@*/ … /*@@END …@@*/ işaretleri arasında durur;
// extract.js bu işaretlerden src/ klasörünü yeniden kurar (kaynak kaybolursa projedeki tek dosyadan geri alınır).
const fs = require('fs'), path = require('path');
const R = (...p) => path.join(__dirname, ...p);
const read = (p) => fs.readFileSync(R(p), 'utf8');
const mark = (name, body) => `/*@@BEGIN ${name}@@*/\n${body.replace(/\s+$/, '')}\n/*@@END ${name}@@*/`;

function langs() {
  return fs.readdirSync(R('src/i18n')).filter((f) => f.endsWith('.json')).sort((a, b) => (a === 'tr.json' ? -1 : b === 'tr.json' ? 1 : a.localeCompare(b)))
    .map((f) => { const code = f.replace('.json', ''), data = JSON.parse(read('src/i18n/' + f)); return { code, data }; });
}

function page(profile) {
  const L = langs();
  const head = profile === 'store'
    ? '<link rel="manifest" href="manifest.webmanifest">\n<meta name="theme-color" content="#1A2331">\n<link rel="icon" href="icons/icon-192.png">\n<link rel="apple-touch-icon" href="icons/icon-180.png">'
    : '<link rel="icon" href="data:image/svg+xml,' + encodeURIComponent(read('store/logo/tabloom-mark.svg').trim()) + '">';
  // Yazı tipi: web sürümü Google Fonts'tan alır; mağaza sürümü dışarıya istek atmaz (çocuk uygulaması kuralları) —
  // store/fonts/lora.css varsa yerel dosyayı kullanır, yoksa Georgia/Times yedeğiyle açılır.
  const fonts = profile === 'store'
    ? (fs.existsSync(R('store/fonts/lora.css')) ? '<link rel="stylesheet" href="fonts/lora.css">' : '')
    : '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link href="https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Grandstander:wght@800&family=Lora:wght@400;600;700&display=swap" rel="stylesheet">';
  const viewport = profile === 'store'
    ? '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">'
    : '<meta name="viewport" content="width=device-width, initial-scale=1">';
  const i18n = 'var CT_I18N = {};\n' + L.map((l) => mark('i18n:' + l.code, 'CT_I18N[' + JSON.stringify(l.code) + '] = ' + JSON.stringify(l.data, null, 1) + ';')).join('\n');
  return read('src/index.html')
    .replace('<!--@@VIEWPORT@@-->', viewport)
    .replace('<!--@@HEAD@@-->', head)
    .replace('<!--@@FONTS@@-->', fonts)
    .replace('/*@@CSS@@*/', () => mark('style', read('src/style.css')))
    .replace('/*@@CONFIG@@*/', () => mark('config', read('src/config.js')) + '\nvar CT_PROFILE = ' + JSON.stringify(profile) + ', CT_VERSION = ' + JSON.stringify(JSON.parse(read('ci/play.json')).versionName) + ';')
    .replace('/*@@I18N@@*/', () => i18n)
    .replace('/*@@LOGIC@@*/', () => mark('logic', read('src/logic.js')))
    .replace('/*@@APP@@*/', () => mark('app', read('src/app.js')));
}

function manifest() {
  const tr = JSON.parse(read('src/i18n/tr.json'));
  return JSON.stringify({
    name: 'Times Tabloom', short_name: 'Tabloom', start_url: './index.html', display: 'standalone', orientation: 'portrait',
    background_color: '#FCFAF6', theme_color: '#1A2331', lang: 'en',
    icons: [192, 512].map((s) => ({ src: `icons/icon-${s}.png`, sizes: `${s}x${s}`, type: 'image/png', purpose: 'any' })).concat([{ src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }])
  }, null, 2);
}

fs.mkdirSync(R('dist/web'), { recursive: true });
fs.mkdirSync(R('dist/www/icons'), { recursive: true });
fs.writeFileSync(R('dist/web/index.html'), page('web'));
fs.writeFileSync(R('dist/www/index.html'), page('store'));
fs.writeFileSync(R('dist/www/manifest.webmanifest'), manifest());
// mağaza klasörüne yalnız sayfanın kullandığı simgeler gider (1024'lük App Store simgesi Xcode'a ayrıca verilir)
['icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png'].filter((f) => fs.existsSync(R('store/icons', f))).forEach((f) => fs.copyFileSync(R('store/icons', f), R('dist/www/icons', f)));
if (fs.existsSync(R('store/fonts'))) { fs.mkdirSync(R('dist/www/fonts'), { recursive: true }); fs.readdirSync(R('store/fonts')).forEach((f) => fs.copyFileSync(R('store/fonts', f), R('dist/www/fonts', f))); }
// herkese açık web sitesi (GitHub Pages): oyun (web biçimi), indirme sayfası ve logo
fs.mkdirSync(R('dist/site'), { recursive: true });
fs.copyFileSync(R('dist/web/index.html'), R('dist/site/index.html'));
if (fs.existsSync(R('site'))) fs.readdirSync(R('site')).forEach((f) => fs.copyFileSync(R('site', f), R('dist/site', f)));
['tabloom-logo.svg', 'tabloom-logo-dark.svg', 'tabloom-mark.svg'].forEach((f) => fs.copyFileSync(R('store/logo', f), R('dist/site', f)));
const kb = (p) => Math.round(fs.statSync(R(p)).size / 1024) + ' KB';
console.log('dist/web/index.html', kb('dist/web/index.html'), '· dist/www/index.html', kb('dist/www/index.html'), '· diller:', langs().map((l) => l.code).join(', '));
