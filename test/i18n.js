// Dil dosyaları: anahtarlar ve yer tutucular bütün dillerde aynı mı, arayüzün kullandığı her anahtar var mı,
// arayüz kodunda dil dosyasına taşınmamış görünür metin kaldı mı?
const fs = require('fs'), path = require('path');
const dir = path.join(__dirname, '..', 'src');
const langs = fs.readdirSync(path.join(dir, 'i18n')).filter((f) => f.endsWith('.json')).map((f) => f.replace('.json', ''));
const D = Object.fromEntries(langs.map((l) => [l, JSON.parse(fs.readFileSync(path.join(dir, 'i18n', l + '.json'), 'utf8'))]));
let bad = 0; const fail = (...a) => { bad++; if (bad < 30) console.log('HATA', ...a); };
const flat = (o, pre = '', out = {}) => { Object.keys(o).forEach((k) => { const v = o[k], p = pre ? pre + '.' + k : k; if (v && typeof v === 'object' && !('other' in v)) flat(v, p, out); else out[p] = v; }); return out; };
const F = Object.fromEntries(langs.map((l) => [l, flat(D[l])]));
const vars = (v) => [...new Set(JSON.stringify(v).match(/\{\w+\}/g) || [])].sort().join(',');
const base = F.tr;
langs.forEach((l) => {
  Object.keys(base).forEach((k) => { if (!(k in F[l])) fail(l, 'eksik anahtar', k); else if (!k.startsWith('meta.') && vars(base[k]) !== vars(F[l][k])) fail(l, 'yer tutucu farklı', k, vars(base[k]), '/', vars(F[l][k])); else if (typeof base[k] !== typeof F[l][k]) fail(l, 'tür farklı', k); });
  Object.keys(F[l]).forEach((k) => { if (!(k in base)) fail(l, 'fazla anahtar', k); });
  ['name', 'dir', 'locale', 'ops'].forEach((k) => { if (!D[l].meta || !D[l].meta[k]) fail(l, 'meta eksik', k); });
  try { new Intl.PluralRules(D[l].meta.locale); new Intl.NumberFormat(D[l].meta.locale); } catch (e) { fail(l, 'geçersiz yerel ayar', D[l].meta.locale); }
});
// arayüzün kullandığı anahtarlar
const app = fs.readFileSync(path.join(dir, 'app.js'), 'utf8');
const CT_TABLES = require(path.join(dir, 'logic.js')).TABLES;
const keys = new Set([...app.matchAll(/\bt[h]?\('([a-zA-Z0-9_.]+)'/g)].map((m) => m[1]));
[...app.matchAll(/\bth?\(([a-zA-Z0-9_ .?:'"]+?) \? '([a-zA-Z0-9_.]+)' : '([a-zA-Z0-9_.]+)'/g)].forEach((m) => { keys.add(m[2]); keys.add(m[3]); });
['pick.op.', 'set.opName.'].forEach((p) => ['x', 'e', 'd'].forEach((o) => keys.add(p + o)));
['g', 'n', 'h', 'y', 'r'].forEach((s) => keys.add('status.' + s)); ['g', 'h', 'y', 'r'].forEach((s) => keys.add('tier.' + s));
['h1', 'h10', 'h2', 'h5', 'h9', 'h4', 'h3', 'h6', 'h8', 'h7', 'h11', 'h20', 'hs', 'he', 'hd'].forEach((h) => keys.add('hint.' + h));
['play.fbG', 'play.fbH', 'play.fbY', 'exam.msgHigh', 'exam.msgMid', 'exam.msgLow', 'daily.label', 'practice.label', 'duel.errNames', 'duel.errName', 'duel.sendWa', 'duel.share', 'exam.sendNote', 'exam.shareNote', 'play.fbSkip', 'play.fbWrong', 'look.f', 'look.c', 'tab.play', 'tab.tables', 'tab.user', 'tab.prefs'].forEach((k) => keys.add(k));
CT_TABLES.forEach((n) => { keys.add('tbl.n.' + n); keys.add('tbl.long.' + n); });
keys.forEach((k) => langs.forEach((l) => { if (!k.endsWith('.') && !(k in F[l])) fail(l, 'arayüzün kullandığı anahtar yok', k); }));
// arayüz kodunda görünür metin kalmasın: yorumlar dışında Türkçe harf geçmemeli
const code = app.split('\n').map((ln) => ln.replace(/\/\/.*$/, '')).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
const tr = code.match(/[çğıöşüÇĞİÖŞÜ]/g); if (tr) fail('app.js içinde Türkçe harf', tr.length, code.split('\n').filter((ln) => /[çğıöşüÇĞİÖŞÜ]/.test(ln)).slice(0, 3).map((x) => x.trim().slice(0, 90)));
// yapılandırmadaki öğretmen düğmeleri her dilde
const cfg = new Function(fs.readFileSync(path.join(dir, 'config.js'), 'utf8') + '\nreturn CT_PROFILES;')();
Object.entries(cfg).forEach(([name, p]) => { p.langs.forEach((l) => { if (!D[l]) fail(name, 'dil dosyası yok', l); }); });
console.log('diller', langs.join(', '), '· anahtar', Object.keys(base).length, '· arayüzün kullandığı', keys.size, '· hata', bad);
process.exit(bad ? 1 : 0);
