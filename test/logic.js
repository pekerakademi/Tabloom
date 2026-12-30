// Çarpım tablosu oyunu — mantık testleri (sayfadaki <script id="logic"> aynen yüklenir)
const fs = require('fs'), path = require('path');
const CT = require('../src/logic.js');
let bad = 0; const fail = (...a) => { bad++; if (bad < 15) console.log('HATA', ...a); };

// bağımsız çözücü: soru metninden cevabı yeniden hesapla
function solve(t) {
  let m;
  if ((m = t.match(/^(\d+) x (\d+) = \?$/))) return { ans: +m[1] * +m[2], f: [+m[1], +m[2]], cell: [+m[1], +m[2]] };
  if ((m = t.match(/^\? x (\d+) = (\d+)$/))) return { ans: +m[2] / +m[1], f: [+m[2] / +m[1], +m[1]], given: +m[1] };
  if ((m = t.match(/^(\d+) x \? = (\d+)$/))) return { ans: +m[2] / +m[1], f: [+m[1], +m[2] / +m[1]], given: +m[1] };
  if ((m = t.match(/^(\d+) d (\d+) = \?$/))) return { ans: +m[1] / +m[2], f: [+m[2], +m[1] / +m[2]], given: +m[2] };
  return null;
}
const opOf = (t) => (t.includes(' d ') ? 'd' : t.includes('?') && !t.endsWith('?') ? 'e' : 'x');
const inRegion = (r, c, g) => { const [r0, c0] = CT.REG[g]; return r >= r0 && r < r0 + 10 && c >= c0 && c < c0 + 10; };
const limRule = (a, b, op) => { const big = (a > 10) + (b > 10), x = op === 'x' ? 0 : 10; return { e: [30, 40, 50][big] + x, h: [100, 200, 300][big] + x }; };
let R = 1; const rand = () => ((R = (R * 1103515245 + 12345) >>> 0) / 4294967296);

// 1) soru setleri: tablolar × “10’a / 20’ye kadar” (yeni) ve her bölge birleşimi (eski kodlar) × tablo seçimleri × soru biçimleri
const regionSets = []; for (let m = 1; m < 16; m++) regionSets.push(CT.REGIONS.filter((g, i) => m & (1 << i)));
const selBases = CT.UPTO.map((u) => ({ upTo: u })).concat(regionSets.map((regions) => ({ regions })));
const inSel = (r, c, sb, T) => (sb.upTo ? (T.has(r) && c <= sb.upTo) || (T.has(c) && r <= sb.upTo) : sb.regions.some((g) => inRegion(r, c, g)));
const opsets = [['x'], ['e'], ['d'], ['x', 'e'], ['x', 'd'], ['e', 'd'], ['x', 'e', 'd']];
const tableSets = [CT.TABLES.slice()]; CT.TABLES.forEach((t) => tableSets.push([t]));
for (let i = 0; i < 40; i++) tableSets.push(CT.TABLES.filter(() => rand() < 0.3).concat([2 + Math.floor(rand() * 19)]).filter((v, j, a) => a.indexOf(v) === j));
let sets = 0, qn = 0, dupOk = 0, empty = 0; const perReg = {};
for (const sb of selBases) for (const tables of tableSets) for (const ops of opsets) for (const n of [20, 15]) {
  const sel = Object.assign({}, sb, { tables, ops }), regions = sb.regions || ['M' + sb.upTo];
  const pool = CT.cellsFor(sel);
  const seed = ((sb.upTo || regions.join('')) * 7919 + tables.join('').length * 104729 + ops.length * 31 + n + tables[0] * 999983) >>> 0;
  const qs = CT.makeSet(seed, sel, n);
  if (!pool.length) { empty++; if (qs.length) fail('boş havuzda soru'); continue; }
  sets++;
  if (JSON.stringify(qs) !== JSON.stringify(CT.makeSet(seed, sel, n))) fail('tohum', regions, tables, ops);
  if (qs.length !== n) fail('sayı', regions, tables, qs.length);
  const T = new Set(tables), keys = new Set(pool.map((c) => c.k));
  const cap = new Set(); pool.forEach((c) => {
    if (ops.includes('x')) cap.add(c.r + ' x ' + c.c + ' = ?');
    [[c.r, true], [c.c, false]].forEach(([t, row]) => { if (!T.has(t)) return; const k = row ? c.c : c.r, p = c.r * c.c;
      if (ops.includes('e')) cap.add(row ? t + ' x ? = ' + p : '? x ' + t + ' = ' + p);
      if (ops.includes('d')) cap.add(p + ' d ' + t + ' = ?'); });
  });
  const seen = new Map(), opc = {};
  qs.forEach((q, i) => {
    qn++; const t = CT.txt(q), s = solve(t);
    if (!s) return fail('biçim', t);
    if (s.ans !== q.ans || !Number.isInteger(s.ans)) fail('cevap', t, q.ans, s.ans);
    if (!s.f.every((v) => Number.isInteger(v) && v >= 1 && v <= 20)) fail('çarpan', t);
    if (!keys.has(CT.key(s.f[0], s.f[1])) || CT.key(s.f[0], s.f[1]) !== q.key) fail('seçim dışı işlem', t, regions, tables);
    if (s.cell && !inSel(s.cell[0], s.cell[1], sb, T)) fail('çarpma seçim dışı', t, regions);
    if (!inSel(s.f[0], s.f[1], sb, T) && !inSel(s.f[1], s.f[0], sb, T)) fail('işlem seçim dışı', t, regions, tables);
    if (s.cell && !T.has(s.cell[0]) && !T.has(s.cell[1])) fail('çarpma tablo dışı', t, tables);
    if (s.given && !T.has(s.given)) fail('verilen çarpan tablo dışı', t, tables);
    if (opOf(t) !== q.op || !ops.includes(q.op)) fail('işlem', t, q.op, ops);
    const L = limRule(s.f[0], s.f[1], q.op); if (q.e !== L.e || q.h !== L.h) fail('süre sınırı', t, q.e, q.h);
    if (CT.targetOf(q.key) !== ((s.f[0] <= 10 && s.f[1] <= 10) ? 'g' : 'h')) fail('hedef', t);
    if (q.ans > 400) fail('cevap 3 basamaktan uzun', t);
    if (seen.has(t)) { if (cap.size > n) fail('tekrar eden soru (kapasite ' + cap.size + ')', t, regions, tables, ops); else { dupOk++; if (i - seen.get(t) < 2) fail('art arda aynı soru', t); } }
    seen.set(t, i);
    if (i && qs[i - 1].key === q.key && keys.size > 1) fail('art arda aynı işlem', t, regions, tables);
    opc[q.op] = (opc[q.op] || 0) + 1;
    if (tables.length === 19 && ops.length === 3 && sb.regions) { const g = regions.length === 1 ? regions[0] : 0; if (g) perReg[g] = (perReg[g] || 0) + 1; }
  });
  // tür dağılımı: her tür kendi başına en az n farklı soru verebiliyorsa dengeli olmalı
  const capOf = (o) => [...cap].filter((t) => opOf(t) === o).length;
  ops.forEach((o) => { if (ops.every((x) => capOf(x) >= n) && (opc[o] || 0) < Math.floor(n / ops.length) - 3) fail('tür dağılımı', regions, tables, ops, JSON.stringify(opc)); });
}
console.log('soru setleri', sets, '· soru', qn, '· boş seçim', empty, '· küçük havuzda kaçınılmaz tekrar', dupOk);

// 2) bölge sınırları: 20 × 20 tablo dört eşit bölge
const all = CT.cellsOf(CT.REGIONS, CT.TABLES.concat([1]));
if (all.length !== 400 || new Set(all.map((c) => c.r + ',' + c.c)).size !== 400) fail('20 × 20 tablo eksik', all.length);
CT.REGIONS.forEach((g) => { const c = CT.cellsOf([g], CT.TABLES.concat([1])); if (c.length !== 100 || !c.every((x) => inRegion(x.r, x.c, g))) fail('bölge', g); });
if (CT.cellsOf([4], [2, 3, 4, 5, 6, 7, 8, 9, 10]).length !== 0) fail('4. bölgede 2–10 tabloları olmamalı');
if (CT.cellsOf([2], [5]).length !== 10 || CT.cellsOf([2], [13]).length !== 10) fail('2. bölgede tek tablo 10 işlem');
// tablolar × 10’a / 20’ye kadar
{
  const ks = (T, M) => [...new Set(CT.cellsTM(T, M).map((c) => c.k))].sort();
  const want = (T, M) => [...new Set(T.flatMap((t) => Array.from({ length: M }, (x, i) => CT.key(t, i + 1))))].sort();
  for (const T of [[7], [2], [10], [15], [20], [3, 15], [6, 7, 8, 9], CT.TABLES.slice()]) for (const M of CT.UPTO) if (JSON.stringify(ks(T, M)) !== JSON.stringify(want(T, M))) fail('tablo havuzu', T, M);
  if (ks([7], 10).length !== 10 || ks([7], 20).length !== 20 || !ks([15], 10).includes('3x15') || ks([3], 10).includes('3x15')) fail('tek tablo havuzu');
  if (ks(CT.TABLES, 20).length !== CT.KEYS.length - 1) fail('bütün tablolar 20’ye kadar: 1 × 1 dışında hepsi');
  const c7 = CT.cellsTM([7], 10); if (c7.length !== 19 || new Set(c7.map((c) => c.r + ',' + c.c)).size !== 19) fail('iki yön, tekrar yok', c7.length);
}

// 3) çalışma sorusu (1–20 bütün işlemler)
for (let lo = 1; lo <= 20; lo++) for (let hi = lo; hi <= 20; hi++) for (let r = 1; r < 12; r++) {
  const q = CT.makeOne(r * 7 + lo * 1000 + hi, lo + 'x' + hi, ['x', 'e', 'd']), s = solve(CT.txt(q));
  const L = limRule(lo, hi, q.op); if (!s || s.ans !== q.ans || q.key !== lo + 'x' + hi || q.e !== L.e || q.h !== L.h) fail('çalışma', CT.txt(q));
}

// 4) kademe, puan ve kazanan
const qa = { e: 30, h: 100 }, qb = { e: 50, h: 300 }, qd = { e: 40, h: 110 };
[[1, 1, qa, 'g', 15], [1, 30, qa, 'g', 15], [1, 31, qa, 'h', 10], [1, 100, qa, 'h', 10], [1, 101, qa, 'y', 5], [1, 900, qa, 'y', 5],
 [1, 50, qb, 'g', 15], [1, 51, qb, 'h', 10], [1, 300, qb, 'h', 10], [1, 301, qb, 'y', 5], [1, 40, qd, 'g', 15], [1, 110, qd, 'h', 10],
 [0, 5, qa, 'r', 0], [2, 5, qa, 'r', 0]].forEach(([res, ds, q, t, p]) => { if (CT.tierOf(res, ds, q) !== t || CT.pts(res, ds, q) !== p) fail('kademe/puan', res, ds, JSON.stringify(q)); });
if (!CT.meets('g', '7x8') || CT.meets('h', '7x8') || !CT.meets('h', '7x13') || !CT.meets('g', '13x17') || CT.meets('y', '7x13') || CT.meets('r', '7x8') || CT.meets('', '7x8')) fail('hedef karşılama');
const A = (s) => s.map(([res, ds]) => ({ res, ds }));
const Q2 = [qa, qb];
if (CT.total(A([[1, 50], [1, 90]]), Q2) !== 10 + 10 || CT.total(A([[1, 20], [1, 400]]), Q2) !== 15 + 5) fail('toplam');
if (CT.winner(A([[1, 20], [0, 9]]), A([[1, 40], [1, 70]]), Q2) !== 1) fail('kazanan 1'); // 15 / 10+15
if (CT.winner(A([[1, 20], [1, 60]]), A([[1, 25], [1, 55]]), Q2) !== null) fail('eşit puan ve eşit süre');
if (CT.winner(A([[1, 20], [1, 60]]), A([[1, 25], [1, 54]]), Q2) !== 1) fail('eşit puan, kısa süre');

// 4b) yazma payı: süreden düşülür
if (CT.tierOf(1, 45, qa, 20) !== 'g' || CT.tierOf(1, 45, qa, 0) !== 'h' || CT.tierOf(1, 115, qa, 15) !== 'h' || CT.tierOf(1, 5, qa, 20) !== 'g') fail('yazma payı');
if (CT.winner(A([[1, 45]]), A([[1, 35]]), [qa], [20, 0]) !== 0) fail('payla kazanan'); // 25 etkin (15 puan) / 35 etkin (10 puan)
if (CT.total(A([[1, 45], [1, 45]]), [qa, qa], 20) !== 30) fail('payla toplam');
// ısınma
if (CT.warmAllow([{ v: 7, ds: 11 }, { v: 47, ds: 14 }, { v: 470, ds: 17 }]) !== 0) fail('ısınma 0');
if (CT.warmAllow([{ v: 7, ds: 21 }, { v: 47, ds: 30 }, { v: 470, ds: 40 }]) !== 16) fail('ısınma ortanca'); // farklar 10, 16, 23 → 16
if (CT.warmAllow([{ v: 7, ds: 90 }, { v: 47, ds: 90 }, { v: 470, ds: 90 }]) !== 20) fail('ısınma üst sınır');
for (let r = 1; r < 300; r++) { const w = CT.warmTasks(r); if (String(w[0]).length !== 1 || String(w[1]).length !== 2 || String(w[2]).length !== 3) fail('ısınma sayıları', w); }
// ipucu: her işlemde, her biçimde aritmetik doğru ve sonuç işlemin sonucu
const checkMul = (x, y, h) => {
  const v = h.v, p = x * y; if (v.p !== p) return 'sonuç';
  switch (h.t) {
    case 'h1': return v.m === p ? '' : 'h1';
    case 'h10': return v.m * 10 === p && [x, y].includes(10) ? '' : 'h10';
    case 'h2': return v.m + v.m === p && [x, y].includes(2) ? '' : 'h2';
    case 'h5': return v.a === v.m * 10 && v.a / 2 === p && [x, y].includes(5) ? '' : 'h5';
    case 'h9': return v.a === v.m * 10 && v.a - v.m === p && [x, y].includes(9) ? '' : 'h9';
    case 'h4': return v.a === v.m * 2 && v.a * 2 === p && [x, y].includes(4) ? '' : 'h4';
    case 'h3': return v.a === v.m * 2 && v.a + v.m === p && [x, y].includes(3) ? '' : 'h3';
    case 'h6': return v.a === v.m * 5 && v.a + v.m === p && [x, y].includes(6) ? '' : 'h6';
    case 'h8': return v.a === v.m * 4 && v.a * 2 === p && [x, y].includes(8) ? '' : 'h8';
    case 'h7': return v.a === v.m * 5 && v.b === v.m * 2 && v.a + v.b === p && [x, y].includes(7) ? '' : 'h7';
    case 'h11': return v.a === v.m * 10 && v.a + v.m === p && [x, y].includes(11) ? '' : 'h11';
    case 'h20': return v.a === v.m * 2 && v.a * 10 === p && [x, y].includes(20) ? '' : 'h20';
    case 'hs': return v.s === 10 + v.o && v.a === 10 * v.m && v.b === v.o * v.m && v.a + v.b === p && v.s * v.m === p && v.o >= 2 && v.o <= 9 ? '' : 'hs';
    default: return 'tür';
  }
};
const tmpl = {}; require('fs').readdirSync(__dirname + '/../src/i18n').filter((f) => f.endsWith('.json')).forEach((f) => { tmpl[f.replace('.json', '')] = require('../src/i18n/' + f); });
const used = {}; let hn = 0;
for (let x = 1; x <= 20; x++) for (let y = 1; y <= 20; y++) {
  const h = CT.hintMul(x, y), e = checkMul(x, y, h); hn++; used[h.t] = 1; if (e) fail('ipucu', x, y, e, JSON.stringify(h));
  if (x <= 10 && y <= 10 && h.t.startsWith('hs')) fail('küçük tabloda ayırma', x, y);
  Object.keys(tmpl).forEach((l) => { const s1 = tmpl[l].hint[h.t].replace(/\{(\w+)\}/g, (m, k) => (h.v[k] !== undefined ? h.v[k] : '#')); if (s1.includes('#') || s1.includes('{')) fail('ipucu şablonu', l, h.t); });
}
for (const op of ['x', 'e', 'd']) for (let r = 1; r < 400; r++) { const q = CT.makeOne(r * 31 + 7, CT.KEYS[r % CT.KEYS.length], [op]), h = CT.hintOf(q); hn++;
  const xy = op === 'x' ? [q.parts[0], q.parts[2]] : [q.t, q.k]; const e = checkMul(xy[0], xy[1], h.main); if (e) fail('ipucu soru', CT.txt(q), e);
  if (op !== 'x' && (!h.pre || h.pre.v.t !== q.t || h.pre.v.p !== q.t * q.k || h.pre.t !== (op === 'e' ? 'he' : 'hd'))) fail('ipucu ön cümle', CT.txt(q)); }
console.log('ipucu', hn, '· kullanılan türler', Object.keys(used).sort().join(' '));
// kolaylık sırası: 2’ler 7’lerden önce, Bölge 1 Bölge 2’den önce
if (!(CT.easeOf('2x3') < CT.easeOf('7x8') && CT.easeOf('9x10') < CT.easeOf('3x13') && CT.easeOf('5x14') < CT.easeOf('12x13'))) fail('kolaylık sırası');
// ilerleme kodu gidiş-dönüş
for (let r = 0; r < 500; r++) {
  const sum = {}, today = 20000 + r; CT.KEYS.forEach((k, i) => { if ((i * 7 + r) % 3) sum[k] = { s: 'ryhng'[(i + r) % 5], z: (i + r) % 3, d: today - ((i * r) % 400) }; });
  const code = CT.encodeProgress(sum, today); if (!/^T1-[0-9a-z]+-[0-9a-z]*$/.test(code)) fail('ilerleme kodu biçimi');
  const back = CT.decodeProgress('mesaj: ' + code + ' son'); if (back.day !== today || JSON.stringify(back.sum) !== JSON.stringify(Object.fromEntries(CT.KEYS.filter((k) => sum[k]).map((k) => [k, sum[k]])))) fail('ilerleme gidiş-dönüş', r);
}
['T1-abc-12345', 'T1-x-zz0000', 'T2-a-'].forEach((c) => { try { CT.decodeProgress(c); fail('geçersiz ilerleme kodu kabul edildi', c); } catch (e) { /* beklenen */ } });

// 5) cevap kodu gidiş-dönüş
for (let r = 0; r < 2000; r++) {
  const ans = []; for (let i = 0; i < 15; i++) ans.push({ res: r % 3 === 0 ? 2 : rand() < 0.7 ? 1 : 0, ds: Math.floor(rand() * 1400) });
  const back = CT.ansDec(CT.ansEnc(ans));
  if (back.length !== 15 || back.some((b, i) => b.res !== ans[i].res || b.ds !== Math.min(ans[i].ds, 1295))) fail('cevap kodu');
}

// 6) davet kodu gidiş-dönüş (Türkçe ve özel karakterli adlar dâhil)
const NAMES = ['Ali', 'Ayşe', 'Çağrı', 'İpek Şule', 'Ömer|Ğ', 'Kartal🦅', '  boşluk  çok ', 'x'.repeat(30), 'Ünal-İÖÜĞŞÇ', 'ı'];
let maxLen = 0, codes = 0;
for (let r = 0; r < 4000; r++) {
  const regions = regionSets[r % 15], tables = tableSets[(r * 7) % tableSets.length], ops = opsets[r % 7], n = r % 2 ? 15 : 20, sb = r % 3 ? { upTo: CT.UPTO[r % 2] } : { regions };
  if (!CT.cellsFor(Object.assign({ tables, ops }, sb)).length) continue;
  const mk = () => CT.ansEnc(Array.from({ length: n }, () => ({ res: Math.floor(rand() * 3), ds: Math.floor(rand() * 1300) })));
  const D = { ...sb, tables, ops, n, names: [NAMES[r % NAMES.length], r % 4 ? NAMES[(r * 3 + 1) % NAMES.length] : ''], wins: [r % 5, r % 3], al: [r % 21, (r * 7) % 21],
    last: r % 3 ? { seed: (r * 2654435761) >>> 0, a: [mk(), mk()] } : null, cur: r % 2 ? { seed: (r * 40503 + 7) >>> 0, by: r % 4 > 1 ? 1 : 0, ans: mk() } : null };
  if (!D.last && !D.cur) D.cur = { seed: 12345, by: 0, ans: mk() };
  const c = CT.encode(D); codes++; maxLen = Math.max(maxLen, c.length);
  if (!/^[0-9A-Za-z]+$/.test(c)) fail('kodda harf ve rakam dışı karakter');
  let E; try { E = CT.decode(c); } catch (e) { fail('çözülemedi', r, e.message); continue; }
  const exp = Object.assign({}, D, { names: D.names.map(CT.cleanName), tables: tables.slice().sort((a, b) => a - b) });
  if (JSON.stringify(E) !== JSON.stringify(exp)) fail('gidiş-dönüş', r, JSON.stringify(E).slice(0, 140), JSON.stringify(exp).slice(0, 140));
  const pos = r % c.length, ch = c[pos] === 'A' ? 'B' : 'A', broken = c.slice(0, pos) + ch + c.slice(pos + 1);
  try { const X = CT.decode(broken); if (!X.tables.length || !X.ops.length || !(X.regions ? X.regions.length : CT.UPTO.includes(X.upTo))) fail('bozuk kod boş ayar verdi'); } catch (e) { if (e.message !== 'kod' && !(e instanceof TypeError)) fail('bozuk kod beklenmeyen hata', e.message); }
}
console.log('davet kodu', codes, '· en uzun', maxLen, 'karakter');
// eski sürüm kodları (bölgeli: davet 3, ödev h1, sonuç r1) hâlâ okunur
{
  const D3 = CT.decode(CT.encode({ regions: [1], tables: [7], ops: ['x'], n: 15, names: ['Ali', ''], wins: [0, 0], al: [0, 0], last: null, cur: { seed: 7, by: 0, ans: CT.ansEnc(Array.from({ length: 15 }, () => ({ res: 1, ds: 20 }))) } }));
  const D4 = CT.decode(CT.encode({ upTo: 10, tables: [7], ops: ['x'], n: 15, names: ['Ali', ''], wins: [0, 0], al: [0, 0], last: null, cur: { seed: 7, by: 0, ans: CT.ansEnc(Array.from({ length: 15 }, () => ({ res: 1, ds: 20 }))) } }));
  if (!D3.regions || D3.upTo || D4.regions || D4.upTo !== 10) fail('davet sürümleri');
  ['upTo: 30'].forEach(() => { try { CT.decode(CT.encode({ upTo: 30, tables: [7], ops: ['x'], n: 15, names: ['Ali', ''], wins: [0, 0], al: [0, 0], last: null, cur: null })); fail('20’den büyük sınır kabul edildi'); } catch (e) { /* beklenen */ } });
}
['', '!!!', 'abc', '0'].forEach((s) => { try { CT.decode(s); fail('geçersiz kod kabul edildi', s); } catch (e) { /* beklenen */ } });

// ödev ve sonuç kodları (1.12.2026)
{
  const TITLES = ['4-B · 6–9 tabloları', 'Class 4B', 'Ödev | bölme', 'Çarpım ödevi ğüşiöç'], TEACH = ['Ayşe Öğretmen', 'Ms Smith', 'Peker Hoca'];
  let hw = 0, hr = 0, maxH = 0, maxR = 0, tamperCaught = 0, tamperTried = 0, textOnly = 0;
  for (let r = 0; r < 600; r++) {
    const regions = [[1], [2, 3], [4], [1, 4], [1, 2, 3, 4]][r % 5], tables = CT.TABLES.filter((x, i) => (r >> (i % 5)) & 1 || x === 2 + (r % 19)), ops = [['x'], ['x', 'e', 'd'], ['d'], ['e', 'd']][r % 4];
    const sb = r % 4 === 3 ? { regions } : { upTo: CT.UPTO[(r >> 1) % 2] };
    if (!CT.cellsFor(Object.assign({ tables, ops }, sb)).length) continue;
    const n = CT.HW_N[r % 3], H = { id: (r * 7919).toString(36).padStart(4, '0').slice(-6), ...sb, tables, ops, n, goal: [0, Math.round(n * 0.6), Math.round(n * 0.8), n][r % 4], due: r % 2 ? 20420 + (r % 9) : 0, made: 20420, title: TITLES[r % 4], teacher: TEACH[r % 3], wa: r % 3 ? '90532' + String(1000000 + r).slice(-7) : '' };
    const c = CT.encodeHW(H); hw++; maxH = Math.max(maxH, c.length);
    let E; try { E = CT.decodeHW(c); } catch (e) { fail('ödev kodu çözülemedi', r, e.message); continue; }
    const exp = Object.assign({}, H, { tables: tables.slice().sort((a, b) => a - b), title: CT.cleanText(H.title, 40) });
    if (JSON.stringify(E) !== JSON.stringify(exp)) fail('ödev gidiş-dönüş', JSON.stringify(E).slice(0, 160), JSON.stringify(exp).slice(0, 160));
    // öğrencinin sonucu
    const seed = (r * 2654435761) >>> 0, qs = CT.makeSet(seed, E, n), rr = CT.rng(r + 5);
    const ans = qs.map((q) => ({ res: rr() < 0.75 ? 1 : rr() < 0.5 ? 0 : 2, ds: 5 + Math.floor(rr() * 300) })), a = CT.ansEnc(ans), al = r % 21;
    const R = { hw: Object.assign({}, E, { wa: '' }), name: ['Ali', 'Zeynep Şahin', 'Ömer'][r % 3], seed, ans: a, al, tries: 1 + (r % 5), day: 20420 + (r % 12) };
    const rc = CT.encodeHR(R); hr++; maxR = Math.max(maxR, rc.length);
    let D; try { D = CT.decodeHR(rc); } catch (e) { fail('sonuç kodu çözülemedi', r, e.message); continue; }
    if (!D.valid) fail('sağlam sonuç kodu değiştirilmiş sayıldı', r);
    if (D.seed !== seed || D.ans !== a || D.al !== al || D.tries !== R.tries || D.day !== R.day || D.name !== R.name || D.hw.id !== H.id || D.hw.goal !== H.goal || D.hw.due !== H.due) fail('sonuç gidiş-dönüş', r);
    const sc = CT.hwScore(D.hw, D.seed, D.ans, D.al);
    if (sc.ok !== ans.filter((x) => x.res === 1).length || sc.pts !== CT.total(ans, qs, al)) fail('ödev puanı', r);
    // değiştirme: koddaki bir karakteri değiştir → okunamamalı ya da “değiştirilmiş” çıkmalı
    for (let k = 0; k < 3; k++) {
      const pos = (r * 13 + k * 31) % rc.length, ch = rc[pos] === 'A' ? 'B' : 'A', broken = rc.slice(0, pos) + ch + rc.slice(pos + 1); tamperTried++;
      try { const X = CT.decodeHR(broken); if (!X.valid) tamperCaught++; else fail('değiştirilmiş kod sağlam sayıldı', r, pos); } catch (e) { tamperCaught++; }
    }
    // değiştirme: aynı alanlarla daha iyi cevaplar yazıp kodu yeniden kurmak (denetim toplamı eski kalırsa)
    const fake = CT.encodeHR(Object.assign({}, R, { ans: CT.ansEnc(ans.map((x) => ({ res: 1, ds: x.ds }))) }));
    const f1 = CT.decodeHR(fake); if (!f1.valid) fail('yeniden kurulan kod sağlam olmalı (uygulama kendi kodunu üretir)');
    textOnly++;
  }
  // daha iyi deneme seçimi
  const A = { ok: 15, pts: 200, time: 300 }, B = { ok: 15, pts: 210, time: 400 }, C = { ok: 16, pts: 150, time: 900 }, E2 = { ok: 15, pts: 200, time: 250 };
  if (!CT.better(B, A) || CT.better(A, B) || !CT.better(C, B) || !CT.better(E2, A) || CT.better(A, E2) || !CT.better(A, null)) fail('en iyi deneme seçimi');
  ['', '!!', 'abc'].forEach((x) => { try { CT.decodeHW(x); fail('geçersiz ödev kodu kabul edildi'); } catch (e) { /* beklenen */ } try { CT.decodeHR(x); fail('geçersiz sonuç kodu kabul edildi'); } catch (e) { /* beklenen */ } });
  if (CT.cleanPhone('+90 532 111 22 33') !== '905321112233' || CT.cleanPhone('12345') !== '') fail('telefon temizleme');
  console.log('ödev kodu', hw, '· en uzun', maxH, '· sonuç kodu', hr, '· en uzun', maxR, '· değiştirme yakalandı', tamperCaught, '/', tamperTried);
}
// seçenekler (“Önce öğren”, Arı oyunu): dört farklı pozitif sayı, doğru cevap içinde, yeri değişiyor
{
  const pos = [0, 0, 0, 0];
  CT.KEYS.forEach((k, n) => { const [a, b] = CT.pair(k); for (let s = 1; s <= 40; s++) { const c = CT.choices((n * 40 + s) * 7919, k), i = c.indexOf(a * b); if (c.length !== 4 || new Set(c).size !== 4 || i < 0 || c.some((v) => !(v > 0) || v !== Math.floor(v))) fail('seçenek', k, c); else pos[i]++; } });
  if (Math.min(...pos) < 0.2 * pos.reduce((x, y) => x + y)) fail('doğru cevabın yeri dengesiz', pos);
  console.log('seçenek', CT.KEYS.length * 40, '· doğru cevabın yeri', pos.join(' / '));
}
console.log('toplam hata', bad); process.exit(bad ? 1 : 0);
