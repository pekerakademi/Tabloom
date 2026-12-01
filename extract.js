// Derlenmiş tek dosyadan (dist/web/index.html ya da projedeki claude/carpim_tablosu_oyunu.html) src/ klasörünü yeniden kurar.
//   node extract.js <dosya.html> [hedef-klasör]
// index.html kalıbı dosyada saklanmadığı için src/index.html elle korunur (projedeki rehberde tam metni vardır).
const fs = require('fs'), path = require('path');
const file = process.argv[2], out = process.argv[3] || path.join(__dirname, 'src');
const html = fs.readFileSync(file, 'utf8');
const get = (name) => { const m = html.match(new RegExp('/\\*@@BEGIN ' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '@@\\*/\\n([\\s\\S]*?)\\n/\\*@@END ' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '@@\\*/')); if (!m) throw new Error('işaret yok: ' + name); return m[1]; };
fs.mkdirSync(path.join(out, 'i18n'), { recursive: true });
fs.writeFileSync(path.join(out, 'style.css'), get('style') + '\n');
fs.writeFileSync(path.join(out, 'config.js'), get('config') + '\n');
fs.writeFileSync(path.join(out, 'logic.js'), get('logic') + '\n');
fs.writeFileSync(path.join(out, 'app.js'), get('app') + '\n');
[...html.matchAll(/\/\*@@BEGIN i18n:([a-z-]+)@@\*\//g)].map((m) => m[1]).forEach((code) => {
  const body = get('i18n:' + code).replace(/^CT_I18N\[[^\]]+\] = /, '').replace(/;\s*$/, '');
  fs.writeFileSync(path.join(out, 'i18n', code + '.json'), JSON.stringify(JSON.parse(body), null, 2) + '\n');
});
console.log('kuruldu:', out);
