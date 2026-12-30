// Çarpım tablosu oyunu — saf mantık: soru üretimi, kademeler, puan, ipucu, kodlar.
// DOM'a ve metne dokunmaz; bütün dillerde ve bütün yayın biçimlerinde (claude.ai sayfası, mağaza uygulaması) ortaktır.
var CT = (function () {
  'use strict';
  var rng = function (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  var TABLES = []; for (var tt = 2; tt <= 20; tt++) TABLES.push(tt);
  // 20 × 20 tablonun dört bölgesi: [ilk satır, ilk sütun]; satır sayısı × sütun sayısı
  var REGIONS = [1, 2, 3, 4];
  var REG = { 1: [1, 1], 2: [1, 11], 3: [11, 1], 4: [11, 11] };
  var OPS = ['x', 'e', 'd'];
  // tablo seçimi (4.12.2026): seçilen tablolar, öbür çarpan 1’den 10’a ya da 20’ye kadar
  var UPTO = [10, 20];
  var wOf = function (v) { return v === 1 ? 0.25 : v === 10 || v === 20 ? 0.6 : v === 11 ? 0.8 : 1; };
  var key = function (a, b) { return Math.min(a, b) + 'x' + Math.max(a, b); };
  var pair = function (k) { return k.split('x').map(Number); };
  // 1–20 çarpanlarıyla 210 farklı işlem (küçük × büyük); ilerleme kodunda sıra numarası olarak kullanılır
  var KEYS = []; for (var lo = 1; lo <= 20; lo++) for (var hi = lo; hi <= 20; hi++) KEYS.push(lo + 'x' + hi);

  // ---------- süreye dayalı kademeler ----------
  // e = ezber sınırı, h = hesap sınırı (saniyenin onda biri)
  // iki çarpan da 10 ya da küçük: 3 sn / 10 sn; biri 10’dan büyük: 4 sn / 20 sn; ikisi de büyük: 5 sn / 30 sn
  // eksik çarpan ve bölmede (ters işlem) iki sınıra da 1 sn eklenir
  var BASE = [[30, 100], [40, 200], [50, 300]];
  var bigOf = function (k) { var p = pair(k); return (p[0] > 10 ? 1 : 0) + (p[1] > 10 ? 1 : 0); };
  var limits = function (k, op) { var b = BASE[bigOf(k)], x = op && op !== 'x' ? 10 : 0; return { e: b[0] + x, h: b[1] + x }; };
  // cevap kademesi: g ezberden, h hesaplayarak, y uzun sürdü, r tekrar (yanlış ya da geçti)
  // a: ısınmada ölçülen yazma payı (saniyenin onda biri); süreden düşülür
  var tierOf = function (res, ds, q, a) { if (res !== 1) return 'r'; var e = Math.max(1, ds - (a || 0)); return e <= q.e ? 'g' : e <= q.h ? 'h' : 'y'; };
  var PTS = { g: 15, h: 10, y: 5, r: 0 };
  // hedef: 10’a kadar tabloda ezber; 10’dan büyük çarpanlarda süresi içinde hesap
  var targetOf = function (k) { return bigOf(k) === 0 ? 'g' : 'h'; };
  // tablo durumu: g kalıcı ezber (iki farklı günde), n ezber (henüz bir günde), h, y, r
  var meets = function (st, k) { return st === 'g' || ((st === 'h' || st === 'n') && targetOf(k) === 'h'); };

  // ---------- soru üretimi ----------
  var shuffle = function (r, a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  // seçilen bölgelerde, en az bir çarpanı seçilen tablolardan olan hücreler
  function cellsOf(regions, tables) {
    var T = {}, out = []; tables.forEach(function (t) { T[t] = 1; });
    regions.forEach(function (g) {
      var r0 = REG[g][0], c0 = REG[g][1];
      for (var r = r0; r < r0 + 10; r++) for (var c = c0; c < c0 + 10; c++) if (T[r] || T[c]) out.push({ r: r, c: c, k: key(r, c), w: wOf(r) * wOf(c) });
    });
    return out;
  }
  // seçilen tabloların 1–M katları; iki yön de (7 × 3 ve 3 × 7) havuza girer
  function cellsTM(tables, M) {
    var seen = {}, out = [];
    var add = function (r, c) { var id = r + ',' + c; if (seen[id]) return; seen[id] = 1; out.push({ r: r, c: c, k: key(r, c), w: wOf(r) * wOf(c) }); };
    tables.forEach(function (t) { for (var m = 1; m <= M; m++) { add(t, m); add(m, t); } });
    return out;
  }
  // seçim: { tables, ops, upTo } (yeni) ya da { tables, ops, regions } (eski kodlar; soru üretimi aynen korunur)
  var cellsFor = function (sel) { return sel.upTo ? cellsTM(sel.tables, sel.upTo) : cellsOf(sel.regions || [], sel.tables); };
  function pickW(r, arr) { var s = 0, i; for (i = 0; i < arr.length; i++) s += arr[i].w; var x = r() * s; for (i = 0; i < arr.length; i++) { x -= arr[i].w; if (x < 0) return arr[i]; } return arr[arr.length - 1]; }
  // ağırlıklı, yerine koymadan; havuz biterse yeniden doldurulur, son üç işlem hemen tekrar gelmez
  function sampleCells(r, cells, n) {
    var out = [], bag = cells.slice(), keys = {}; cells.forEach(function (c) { keys[c.k] = 1; });
    var win = Math.min(3, Object.keys(keys).length - 1);
    while (out.length < n) {
      if (!bag.length) bag = cells.slice();
      var recent = {}; out.slice(out.length - win).forEach(function (f) { recent[f.k] = 1; });
      var cand = win > 0 ? bag.filter(function (f) { return !recent[f.k]; }) : bag;
      if (!cand.length) { bag = bag.concat(cells); cand = bag.filter(function (f) { return !recent[f.k]; }); }
      var f = pickW(r, cand.length ? cand : bag);
      bag.splice(bag.indexOf(f), 1); out.push(f);
    }
    return out;
  }
  var txt = function (q) { return q.parts.map(function (p) { return p === null ? '?' : p; }).join(' '); };
  // çarpmada satır × sütun yazılır; eksik çarpanda ve bölmede verilen çarpan (t) seçilen tablolardandır
  function makeQ(r, cell, op, inSet) {
    var R = cell.r, C = cell.c, p = R * C, q;
    var inR = inSet(R), inC = inSet(C), giveRow = inR && inC ? r() < 0.5 : inR;
    var t = giveRow ? R : C, k = giveRow ? C : R;
    if (op === 'x') q = { parts: [R, 'x', C, '=', null], ans: p };
    else if (op === 'e') q = { parts: giveRow ? [R, 'x', null, '=', p] : [null, 'x', C, '=', p], ans: k };
    else q = { parts: [p, 'd', t, '=', null], ans: k };
    q.op = op; q.t = t; q.k = k; q.key = key(R, C); var L = limits(q.key, op); q.e = L.e; q.h = L.h;
    return q;
  }
  // aynı soru metni tekrar etmesin; olmuyorsa yakında olmayan başka bir hücre seçilir
  function build(r, cells, ops, inSet, pool) {
    var seq = [], i; for (i = 0; i < cells.length; i++) seq.push(ops[i % ops.length]); shuffle(r, seq);
    var seen = {}, out = [];
    var variant = function (f, op0) { for (var tr = 0; tr < 10; tr++) { var q = makeQ(r, f, tr ? ops[Math.floor(r() * ops.length)] : op0, inSet); if (!seen[txt(q)]) return q; } return null; };
    for (i = 0; i < cells.length; i++) {
      var q = i && cells[i].k === out[i - 1].key ? null : variant(cells[i], seq[i]), j;
      if (!q) {
        var near = {};
        for (j = Math.max(0, i - 3); j <= Math.min(cells.length - 1, i + 3); j++) near[cells[j].k] = 1;
        for (j = Math.max(0, i - 3); j < i; j++) near[out[j].key] = 1;
        var alt = shuffle(r, pool.filter(function (f) { return !near[f.k]; }));
        for (j = 0; j < alt.length && !q; j++) q = variant(alt[j], seq[i]);
        if (!q) { // son çare: yalnız komşu sorularla aynı işlem olmasın
          var adj = {}; if (i) adj[out[i - 1].key] = 1; if (i + 1 < cells.length) adj[cells[i + 1].k] = 1;
          alt = shuffle(r, pool.filter(function (f) { return !adj[f.k]; }));
          for (j = 0; j < alt.length && !q; j++) q = variant(alt[j], seq[i]);
        }
      }
      if (!q) { // tekrar kaçınılmaz: hiç değilse bir önceki soruyla aynı işlem olmasın
        var base = cells[i], prevK = i ? out[i - 1].key : null;
        if (base.k === prevK) { var other = pool.filter(function (f) { return f.k !== prevK; }); if (other.length) base = other[Math.floor(r() * other.length)]; }
        q = makeQ(r, base, seq[i], inSet);
      }
      seen[txt(q)] = 1; out.push(q);
    }
    return out;
  }
  function makeSet(seed, sel, n) {
    var r = rng(seed), T = {}; sel.tables.forEach(function (t) { T[t] = 1; });
    var pool = cellsFor(sel); if (!pool.length) return [];
    return build(r, sampleCells(r, pool, n), sel.ops, function (v) { return !!T[v]; }, pool);
  }
  // çalışma: bir işlemden tek soru (iki çarpan da “tablo” sayılır)
  function makeOne(seed, k, ops) {
    var r = rng(seed), lh = pair(k), cell = r() < 0.5 ? { r: lh[0], c: lh[1] } : { r: lh[1], c: lh[0] };
    return makeQ(r, cell, ops[Math.floor(r() * ops.length)], function () { return true; });
  }
  // yeni işlemlerin tanıtılma sırası: kolay tablolar önce (2, 10, 5, 3, 4, 9, 6, 7, 8), sonra 10’dan büyükler
  var PRI = [1, 10, 2, 5, 3, 4, 9, 6, 7, 8];
  var easeOf = function (k) { var p = pair(k), ix = function (v) { var i = PRI.indexOf(v); return i < 0 ? 10 + v : i; }; return bigOf(k) * 100 + Math.max(ix(p[0]), ix(p[1])) * 10 + Math.min(ix(p[0]), ix(p[1])); };

  // ---------- puan ----------
  // puan: ezberden 15, hesaplayarak 10, uzun sürdü 5, yanlış ya da geçti 0; a: oyuncunun yazma payı
  var pts = function (res, ds, q, a) { return PTS[tierOf(res, ds, q, a)]; };
  var total = function (ans, qs, a) { return ans.reduce(function (s, x, i) { return s + pts(x.res, x.ds, qs[i], a); }, 0); };
  var okTime = function (ans, a) { return ans.reduce(function (s, x) { return s + (x.res === 1 ? Math.max(1, x.ds - (a || 0)) : 0); }, 0); };
  // 0 ya da 1 kazanır; puan eşitse doğru cevaplardaki toplam süre kısa olan; o da eşitse berabere (null)
  function winner(a0, a1, qs, al) {
    al = al || [0, 0];
    var s0 = total(a0, qs, al[0]), s1 = total(a1, qs, al[1]);
    if (s0 !== s1) return s0 > s1 ? 0 : 1;
    var t0 = okTime(a0, al[0]), t1 = okTime(a1, al[1]);
    if (t0 !== t1) return t0 < t1 ? 0 : 1;
    return null;
  }

  // ---------- ısınma (yazma payı) ----------
  // üç sayı yazılır (1, 2, 3 basamaklı); başvuru süresi 0,8 sn + basamak başına 0,3 sn.
  // yazma payı = ölçülen ile başvuru arasındaki farkların ortancası; 0 ile 2 sn arasında tutulur
  var warmRef = function (n) { return 8 + 3 * n; };
  function warmTasks(seed) { var r = rng(seed); return [2 + Math.floor(r() * 8), 12 + Math.floor(r() * 87), 102 + Math.floor(r() * 886)]; }
  function warmAllow(items) {
    var d = items.map(function (x) { return x.ds - warmRef(String(x.v).length); }).sort(function (a, b) { return a - b; });
    if (!d.length) return 0;
    return Math.max(0, Math.min(20, Math.round(d[Math.floor(d.length / 2)])));
  }

  // ---------- seçenekler (“Önce öğren” ve Arı oyunu) ----------
  // doğru cevap ve üç yakın yanlış: bir sıra eksik ya da fazla, on farkı, sonra yakın sayılar. Hepsi farklı ve pozitiftir.
  function choices(seed, k) {
    var r = rng(seed), p = pair(k), a = p[0], b = p[1], ans = a * b, out = [ans];
    var add = function (list) { shuffle(r, list).forEach(function (v) { if (out.length < 4 && v > 0 && out.indexOf(v) < 0) out.push(v); }); };
    add([(a - 1) * b, (a + 1) * b, a * (b - 1), a * (b + 1)].concat(ans > 20 ? [ans - 10, ans + 10] : []));
    add([ans + 1, ans + 2, ans + 3, ans + 4]);
    return shuffle(r, out);
  }

  // ---------- strateji ipucu (dilden bağımsız; metni dil dosyası yazar) ----------
  // 10’a kadar tabloda kolay tablodan başlanır: 7 × 8 için 8, “dört katının iki katı” olarak.
  var HPRI = [1, 10, 2, 5, 9, 4, 3, 6, 8, 7];
  function hintMul(x, y) {
    var p = x * y, f, m, s, o;
    if (x <= 10 && y <= 10) {
      f = HPRI.indexOf(x) <= HPRI.indexOf(y) ? x : y; m = f === x ? y : x;
      if (f === 1) return { t: 'h1', v: { m: m, p: p } };
      if (f === 10) return { t: 'h10', v: { m: m, p: p } };
      if (f === 2) return { t: 'h2', v: { m: m, p: p } };
      if (f === 5) return { t: 'h5', v: { m: m, a: m * 10, p: p } };
      if (f === 9) return { t: 'h9', v: { m: m, a: m * 10, p: p } };
      if (f === 4) return { t: 'h4', v: { m: m, a: m * 2, p: p } };
      if (f === 3) return { t: 'h3', v: { m: m, a: m * 2, p: p } };
      if (f === 6) return { t: 'h6', v: { m: m, a: m * 5, p: p } };
      if (f === 8) return { t: 'h8', v: { m: m, a: m * 4, p: p } };
      return { t: 'h7', v: { m: m, a: m * 5, b: m * 2, p: p } };
    }
    // en az bir çarpan 10’dan büyük: o çarpan 10 + birler diye ayrılır (ikisi de büyükse birler basamağı küçük olan)
    var big = [x, y].filter(function (v) { return v > 10; });
    s = big.length === 1 ? big[0] : (x % 10 <= y % 10 ? x : y); m = s === x ? y : x; o = s - 10;
    if (s === 20) return { t: 'h20', v: { m: m, a: m * 2, p: p } };
    if (o === 1) return { t: 'h11', v: { m: m, a: m * 10, p: p } };
    return { t: 'hs', v: { s: s, m: m, o: o, a: m * 10, b: m * o, p: p } };
  }
  function hintOf(q) {
    if (q.op === 'x') return { pre: null, main: hintMul(q.parts[0], q.parts[2]) };
    return { pre: { t: q.op === 'e' ? 'he' : 'hd', v: { t: q.t, p: q.t * q.k } }, main: hintMul(q.t, q.k) };
  }

  // ---------- kodlar (yalnız harf ve rakam; bağlantının # kısmında ve mesajda güvenle taşınır) ----------
  var maskOf = function (list, all) { return list.reduce(function (m, v) { return m | (1 << all.indexOf(v)); }, 0); };
  var listOf = function (m, all) { return all.filter(function (v, i) { return m & (1 << i); }); };
  var B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  function conv(d, from, to) {
    var src = d.slice(), out = [];
    while (src.length) { var rem = 0, q = []; for (var i = 0; i < src.length; i++) { var acc = rem * from + src[i], qd = Math.floor(acc / to); rem = acc % to; if (q.length || qd) q.push(qd); } out.unshift(rem); src = q; }
    return out;
  }
  var utf8 = function (s) { return Array.prototype.slice.call(new TextEncoder().encode(s)); };
  var cleanName = function (s) { return String(s || '').replace(/[|\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, 18); };
  var s36 = function (n) { return (n >>> 0).toString(36); };
  var ansEnc = function (ans) { return ans.map(function (a) { return a.res + ('0' + Math.min(Math.max(a.ds, 0), 1295).toString(36)).slice(-2); }).join(''); };
  var ansDec = function (s) { return (s.match(/.{3}/g) || []).map(function (c) { return { res: +c[0], ds: parseInt(c.slice(1), 36) }; }); };
  // koddaki seçim alanı: yeni sürümde “kaça kadar” (10/20), eski sürümde bölge maskesi
  var selField = function (S) { return S.upTo ? S.upTo : maskOf(S.regions, REGIONS); };
  var selFrom = function (isNew, x) { if (isNew) { if (UPTO.indexOf(+x) < 0) throw new Error('kod'); return { upTo: +x }; } return { regions: listOf(+x, REGIONS) }; };
  var selOk = function (S) { return (S.upTo ? UPTO.indexOf(S.upTo) >= 0 : !!(S.regions && S.regions.length)) && S.tables.length && S.ops.length && cellsFor(S).length; };
  var clampAl = function (v) { v = +v || 0; return Math.max(0, Math.min(20, Math.round(v))); };
  // rövanş daveti (sürüm 4; sürüm 3 bölge maskesiyle, okunmaya devam eder):
  // D = { upTo | regions, tables, ops, n, names:[a,b], wins:[a,b], al:[a,b] (yazma payları), last:{seed,a:[s0,s1]}|null, cur:{seed,by,ans}|null }
  function encode(D) {
    var al = D.al || [0, 0];
    var f = [D.upTo ? '4' : '3', selField(D), maskOf(D.tables, TABLES), maskOf(D.ops, OPS), D.n, cleanName(D.names[0]), cleanName(D.names[1]), D.wins[0], D.wins[1], clampAl(al[0]).toString(36), clampAl(al[1]).toString(36),
      D.last ? s36(D.last.seed) : '', D.last ? D.last.a[0] : '', D.last ? D.last.a[1] : '',
      D.cur ? s36(D.cur.seed) : '', D.cur ? D.cur.by : '', D.cur ? D.cur.ans : ''];
    return conv([1].concat(utf8(f.join('|'))), 256, 62).map(function (v) { return B62[v]; }).join('');
  }
  function decode(s) {
    var vals = String(s).split('').map(function (c) { var v = B62.indexOf(c); if (v < 0) throw new Error('kod'); return v; });
    var b = conv(vals, 62, 256); if (b[0] !== 1) throw new Error('kod');
    var f = new TextDecoder().decode(new Uint8Array(b.slice(1))).split('|');
    if (f.length !== 17 || (f[0] !== '3' && f[0] !== '4')) throw new Error('kod');
    var n = +f[4], ok = function (a) { return a.length === n * 3 && /^([012][0-9a-z]{2})+$/.test(a); };
    var D = selFrom(f[0] === '4', f[1]);
    D.tables = listOf(+f[2], TABLES); D.ops = listOf(+f[3], OPS); D.n = n; D.names = [cleanName(f[5]), cleanName(f[6])]; D.wins = [+f[7] || 0, +f[8] || 0]; D.al = [clampAl(parseInt(f[9], 36)), clampAl(parseInt(f[10], 36))]; D.last = null; D.cur = null;
    if (!selOk(D) || !(n >= 5 && n <= 30) || !D.names[0]) throw new Error('kod');
    if (f[11]) { if (!ok(f[12]) || !ok(f[13])) throw new Error('kod'); D.last = { seed: parseInt(f[11], 36), a: [f[12], f[13]] }; }
    if (f[14]) { if (!ok(f[16]) || (f[15] !== '0' && f[15] !== '1')) throw new Error('kod'); D.cur = { seed: parseInt(f[14], 36), by: +f[15], ans: f[16] }; }
    return D;
  }
  // ilerleme kodu: T1-<bugün>-<işlem başına 6 karakter: sıra no (2), durum (1), ezber günü sayısı (1), kaç gün önce (2)>
  var ST = 'ryhng';
  function encodeProgress(sum, today) {
    var out = 'T1-' + s36(today) + '-';
    KEYS.forEach(function (k, i) {
      var x = sum[k]; if (!x || ST.indexOf(x.s) < 0) return;
      out += ('0' + i.toString(36)).slice(-2) + ST.indexOf(x.s) + Math.max(0, Math.min(2, x.z | 0)) + ('0' + Math.max(0, Math.min(1295, today - x.d)).toString(36)).slice(-2);
    });
    return out;
  }
  function decodeProgress(s) {
    var m = String(s).match(/T1-([0-9a-z]{1,8})-([0-9a-z]*)/); if (!m || m[2].length % 6) throw new Error('kod');
    var day = parseInt(m[1], 36), sum = {}, body = m[2];
    for (var i = 0; i < body.length; i += 6) {
      var ix = parseInt(body.slice(i, i + 2), 36), st = +body[i + 2], z = +body[i + 3], age = parseInt(body.slice(i + 4, i + 6), 36);
      if (!(ix >= 0 && ix < KEYS.length) || !(st >= 0 && st < ST.length) || !(z >= 0 && z <= 2) || !(age >= 0)) throw new Error('kod');
      sum[KEYS[ix]] = { s: ST[st], z: z, d: day - age };
    }
    return { day: day, sum: sum };
  }
  // ---------- ödev (1.12.2026) ----------
  // ödev kodu: öğretmenin seçimleri, adı, isteğe bağlı WhatsApp numarası, son gün ve hedef
  // sonuç kodu: öğrencinin en iyi denemesi (tohum + cevaplar) ve deneme sayısı; sonda değişikliği fark etmek için denetim toplamı
  var cleanText = function (s, n) { return String(s || '').replace(/[|\u0000-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); };
  var cleanPhone = function (s) { var d = String(s || '').replace(/\D/g, ''); return d.length >= 10 && d.length <= 15 ? d : ''; };
  var pack = function (f) { return conv([1].concat(utf8(f.join('|'))), 256, 62).map(function (v) { return B62[v]; }).join(''); };
  function unpack(s) {
    var vals = String(s).split('').map(function (c) { var v = B62.indexOf(c); if (v < 0) throw new Error('kod'); return v; });
    var b = conv(vals, 62, 256); if (b[0] !== 1) throw new Error('kod');
    return new TextDecoder().decode(new Uint8Array(b.slice(1))).split('|');
  }
  var SALT = 'pk-carpim-odev-1';
  function check(str) { var h = 0x811c9dc5; str = SALT + str; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return ('000000' + h.toString(36)).slice(-7); }
  var HW_N = [10, 20, 30];
  function hwOk(H) {
    return /^[0-9a-z]{4,8}$/.test(H.id) && selOk(H) && HW_N.indexOf(H.n) >= 0 && H.goal >= 0 && H.goal <= H.n && H.title && H.teacher;
  }
  // ödev ve sonuç kodu: h2 / r2 “kaça kadar” ile (4.12.2026); h1 / r1 bölge maskesiyle okunmaya devam eder
  var hwHead = function (S) { return Object.assign({ id: S.id }, S.upTo ? { upTo: S.upTo } : { regions: S.regions }); };
  function encodeHW(H) {
    return pack([H.upTo ? 'h2' : 'h1', H.id, selField(H), maskOf(H.tables, TABLES), maskOf(H.ops, OPS), H.n, H.goal, H.due ? s36(H.due) : '', s36(H.made || 0), cleanText(H.title, 40), cleanText(H.teacher, 30), cleanPhone(H.wa)]);
  }
  function decodeHW(s) {
    var f = unpack(s); if (f.length !== 12 || (f[0] !== 'h1' && f[0] !== 'h2')) throw new Error('kod');
    var H = hwHead(Object.assign({ id: f[1] }, selFrom(f[0] === 'h2', f[2])));
    Object.assign(H, { tables: listOf(+f[3], TABLES), ops: listOf(+f[4], OPS), n: +f[5], goal: +f[6] || 0, due: f[7] ? parseInt(f[7], 36) : 0, made: parseInt(f[8], 36) || 0, title: cleanText(f[9], 40), teacher: cleanText(f[10], 30), wa: cleanPhone(f[11]) });
    if (!hwOk(H)) throw new Error('kod');
    return H;
  }
  // R = { hw: H (wa olmadan), name, seed, ans, al, tries, day }
  function encodeHR(R) {
    var H = R.hw;
    var f = [H.upTo ? 'r2' : 'r1', H.id, selField(H), maskOf(H.tables, TABLES), maskOf(H.ops, OPS), H.n, H.goal, H.due ? s36(H.due) : '', cleanText(H.title, 40), cleanText(H.teacher, 30),
      cleanName(R.name), s36(R.seed), R.ans, clampAl(R.al).toString(36), Math.max(1, Math.min(99, R.tries | 0)), s36(R.day)];
    return pack(f.concat([check(f.join('|'))]));
  }
  function decodeHR(s) {
    var f = unpack(s); if (f.length !== 17 || (f[0] !== 'r1' && f[0] !== 'r2')) throw new Error('kod');
    var H = hwHead(Object.assign({ id: f[1] }, selFrom(f[0] === 'r2', f[2])));
    Object.assign(H, { tables: listOf(+f[3], TABLES), ops: listOf(+f[4], OPS), n: +f[5], goal: +f[6] || 0, due: f[7] ? parseInt(f[7], 36) : 0, title: cleanText(f[8], 40), teacher: cleanText(f[9], 30), wa: '' });
    if (!hwOk(H)) throw new Error('kod');
    var R = { hw: H, name: cleanName(f[10]), seed: parseInt(f[11], 36), ans: f[12], al: clampAl(parseInt(f[13], 36)), tries: +f[14] || 1, day: parseInt(f[15], 36) || 0 };
    if (!R.name || !(R.ans.length === H.n * 3 && /^([012][0-9a-z]{2})+$/.test(R.ans))) throw new Error('kod');
    R.valid = check(f.slice(0, 16).join('|')) === f[16];
    return R;
  }
  // bir ödev denemesinin özeti: doğru, puan, doğru cevaplardaki süre
  function hwScore(H, seed, ansStr, al) {
    var qs = makeSet(seed, H, H.n), ans = ansDec(ansStr);
    var ok = ans.filter(function (a) { return a.res === 1; }).length;
    return { qs: qs, ans: ans, ok: ok, pts: total(ans, qs, al), time: okTime(ans, al) };
  }
  // daha iyi deneme: önce doğru sayısı, sonra puan, sonra doğru cevaplardaki toplam süre
  var better = function (a, b) { return !b || a.ok > b.ok || (a.ok === b.ok && (a.pts > b.pts || (a.pts === b.pts && a.time < b.time))); };
  return { rng: rng, TABLES: TABLES, REGIONS: REGIONS, REG: REG, OPS: OPS, UPTO: UPTO, KEYS: KEYS, key: key, pair: pair, bigOf: bigOf, limits: limits, tierOf: tierOf, PTS: PTS, targetOf: targetOf, meets: meets,
    cellsOf: cellsOf, cellsTM: cellsTM, cellsFor: cellsFor, makeSet: makeSet, makeOne: makeOne, txt: txt, easeOf: easeOf, pts: pts, total: total, okTime: okTime, winner: winner,
    warmRef: warmRef, warmTasks: warmTasks, warmAllow: warmAllow, hintMul: hintMul, hintOf: hintOf, choices: choices,
    ansEnc: ansEnc, ansDec: ansDec, encode: encode, decode: decode, encodeProgress: encodeProgress, decodeProgress: decodeProgress, cleanName: cleanName,
    cleanText: cleanText, cleanPhone: cleanPhone, HW_N: HW_N, encodeHW: encodeHW, decodeHW: decodeHW, encodeHR: encodeHR, decodeHR: decodeHR, hwScore: hwScore, better: better };
})();
if (typeof module !== 'undefined') module.exports = CT;
