// Çarpım tablosu oyunu — arayüz. Bütün metinler dil dosyalarından (CT_I18N) gelir; burada görünür metin yazılmaz.
{
  'use strict';
  const P = CT_PROFILES[typeof CT_PROFILE !== 'undefined' ? CT_PROFILE : 'web'];
  const N_EXAM = 20, N_DUEL = 15, BATCH = 5;
  const RANK = { r: 0, y: 1, h: 2, n: 3, g: 4 };
  const RANGE = { 1: '1–10 × 1–10', 2: '1–10 × 11–20', 3: '11–20 × 1–10', 4: '11–20 × 11–20' };
  const app = document.getElementById('app'), homeBtn = document.getElementById('homeBtn');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- kayıt (yalnız bu cihazda) ----------
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  let S = {}; try { S = JSON.parse(localStorage.getItem(P.storageKey)) || {}; } catch (e) { S = {}; }
  if (!S || typeof S !== 'object') S = {};
  if (!S.f || typeof S.f !== 'object') S.f = {};
  // uygulamayı daha önce kullanmış kişiye tanıtım sorulmaz (S.tour: soruldu)
  if (S.tour === undefined && (Object.keys(S.f).length || S.name || S.warm || S.us)) S.tour = 1;
  // eski kayıtları yeni biçime taşı: [kademe, süre, gün]
  (() => {
    const T = today(), valid = new Set(CT.KEYS);
    Object.keys(S.f).forEach((k) => {
      const h = (Array.isArray(S.f[k]) ? S.f[k] : []).filter(Array.isArray).map((e) => [typeof e[0] === 'number' ? CT.tierOf(e[0], e[1], CT.limits(k, 'x')) : e[0], +e[1] || 0, typeof e[2] === 'number' ? e[2] : T]).filter((e) => 'ghyr'.includes(e[0]));
      if (valid.has(k) && h.length) S.f[k] = h.slice(-6); else delete S.f[k];
    });
  })();
  const save = () => { try { localStorage.setItem(P.storageKey, JSON.stringify(S)); } catch (e) { /* kayıt yoksa da oyun çalışır */ } };
  // değerlendirme sorusu için cihazın art arda kullanıldığı gün sayısı (kullanıcıya özel değil)
  const used = () => { const T = today(), r = S.rv && typeof S.rv === 'object' ? S.rv : (S.rv = {}); if (r.d !== T) { r.n = r.d === T - 1 ? (r.n || 0) + 1 : 1; r.d = T; } };
  const record = (k, tier, ds) => {
    used();
    const h = S.f[k] || [], was = statusOf(k), T = today(); h.push([tier, ds, T]); S.f[k] = h.slice(-6);
    // haftalık özet için gün gün sayım: { gün: [soru, doğru, o gün kalıcı ezbere geçen işlemler] }, son 28 gün
    const L = S.log && typeof S.log === 'object' ? S.log : (S.log = {}), d = L[T] || (L[T] = [0, 0, []]);
    d[0]++; if (tier !== 'r') d[1]++; if (was !== 'g' && statusOf(k) === 'g' && !d[2].includes(k)) d[2].push(k);
    Object.keys(L).forEach((x) => { if (T - x >= 28) delete L[x]; });
  };
  const recorder = (al) => (q, a) => record(q.key, CT.tierOf(a.res, a.ds, q, al), a.ds);
  const ezDays = (k) => new Set((S.f[k] || []).filter((e) => e[0] === 'g').map((e) => e[2])).size;
  const lastDay = (k) => { const h = S.f[k]; return h && h.length ? h[h.length - 1][2] : -1; };
  // tablo durumu: son cevap; ezber iki farklı günde olduysa kalıcı (g), yoksa n
  const statusOf = (k) => { const h = S.f[k]; if (!h || !h.length) return ''; const l = h[h.length - 1][0]; return l !== 'g' ? l : ezDays(k) >= 2 ? 'g' : 'n'; };
  // hedefe ulaşmamış işlemler: önce tekrar, sonra uzun süren, sonra ezberlenecek
  const weakKeys = () => Object.keys(S.f).filter((k) => { const s = statusOf(k); return s && s !== 'n' && !CT.meets(s, k); }).sort((a, b) => RANK[statusOf(a)] - RANK[statusOf(b)]);

  // ---------- dil ----------
  let LANG = P.defaultLang;
  const pickLang = () => {
    if (S.lang && P.langs.includes(S.lang) && CT_I18N[S.lang]) return S.lang;
    if (P.autoLang) { const nav = (navigator.languages || [navigator.language || '']).map((l) => String(l).slice(0, 2).toLowerCase()); const hit = nav.find((l) => P.langs.includes(l) && CT_I18N[l]); if (hit) return hit; }
    return P.langs.includes(P.defaultLang) ? P.defaultLang : P.langs[0];
  };
  const dig = (o, path) => path.split('.').reduce((x, k) => (x && typeof x === 'object' ? x[k] : undefined), o);
  const loc = () => CT_I18N[LANG].meta.locale;
  // t: düz metin (mesajlar için); th: sayfaya yazılacak, kaçışlı metin
  function t(path, vars) {
    let v = dig(CT_I18N[LANG], path); if (v === undefined) v = dig(CT_I18N[P.langs[0]], path); if (v === undefined) return path;
    if (v && typeof v === 'object') { let cat = 'other'; try { cat = new Intl.PluralRules(loc()).select(vars && vars.n !== undefined ? +vars.n : 0); } catch (e) { /* eski tarayıcı */ } v = v[cat] !== undefined ? v[cat] : v.other; }
    return String(v).replace(/\{(\w+)\}/g, (m, k) => (vars && vars[k] !== undefined ? vars[k] : m));
  }
  const th = (path, vars) => esc(t(path, vars));
  const fmt1 = (x) => { try { return new Intl.NumberFormat(loc(), { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(x); } catch (e) { return x.toFixed(1); } };
  const sec = (ds) => fmt1(ds / 10);
  const dateTxt = (d) => { try { return d.toLocaleString(loc(), { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return d.toISOString(); } };
  const dayTxt = (day) => { const d = new Date(day * 864e5); try { return d.toLocaleDateString(loc(), { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' }); } catch (e) { return d.toISOString().slice(0, 10); } };
  const lower = (s) => { try { return s.toLocaleLowerCase(loc()); } catch (e) { return s.toLowerCase(); } };
  const opSym = (o) => CT_I18N[LANG].meta.ops[o] || (o === 'x' ? '×' : '÷');
  const kTxt = (k) => CT.pair(k).join(' ' + opSym('x') + ' ');
  const partTxt = (p) => (p === 'x' || p === 'd' ? opSym(p) : String(p));
  const qShort = (q) => { const p = q.parts.map((x) => (x === null ? '□' : partTxt(x))); return (q.parts[4] === null ? p.slice(0, 3) : p).join(' '); };
  const hintTxt = (h) => (h.pre ? t('hint.' + h.pre.t, h.pre.v) + ' ' : '') + t('hint.' + h.main.t, h.main.v);
  const tablesTxt = (ts) => { const s = ts.slice().sort((a, b) => a - b), out = []; for (let i = 0; i < s.length;) { let j = i; while (j + 1 < s.length && s[j + 1] === s[j] + 1) j++; out.push(j - i >= 2 ? s[i] + '–' + s[j] : s.slice(i, j + 1).join(', ')); i = j + 1; } return out.join(', '); };
  const opsTxt = (os) => CT.OPS.filter((o) => os.includes(o)).map((o) => t('set.opName.' + o)).join(', ');
  // eski (bölgeli) kodlardan gelen seçimler için
  const regTxt = (rs) => { const s = rs.slice().sort(), out = []; s.forEach((g) => { if (g === 3 && s.includes(2)) return; out.push(g === 2 && s.includes(3) ? '2–3' : String(g)); }); return t('region.list', { list: out.join(', ') }); };
  const upToTxt = (m) => t(m === 20 ? 'set.upTo20' : 'set.upTo10');
  const setTxt = (s) => (s.upTo ? `${t('set.tablesLabel')}: ${tablesTxt(s.tables)} · ${upToTxt(s.upTo)} · ${opsTxt(s.ops)}` : `${regTxt(s.regions)} · ${t('set.tablesLabel')}: ${tablesTxt(s.tables)} · ${opsTxt(s.ops)}`);
  const tName = (n) => t('tbl.n.' + n), tLong = (n) => t('tbl.long.' + n);
  // logo işareti: dört yaprak bir × çizer ve çiçek gibi açar (store/logo/make_logo.py ile aynı geometri)
  const LEAF = 'M3.3,0 L6.5,0 A40,40 0 0 1 46.5,40 L46.5,43.3 A3.3,3.3 0 0 1 43.3,46.5 L40,46.5 A40,40 0 0 1 0,6.5 L0,3.3 A3.3,3.3 0 0 1 3.3,0 Z';
  const MARK = '<svg viewBox="0 0 100 100" aria-hidden="true">' + [0, 1, 2, 3].map((i) => `<path class="l${i + 1}" d="${LEAF}" transform="rotate(${90 * i} 50 50) translate(53.5 53.5)"/>`).join('') + '<circle class="ld" cx="50" cy="50" r="9.3"/></svg>';
  const logoHTML = () => '<span class="logo">' + MARK + '<span>' + esc(P.brand.slice(0, P.brandSplit || 0)) + '<b>' + esc(P.brand.slice(P.brandSplit || 0)) + '</b></span></span>';
  function applyLang() {
    root.lang = LANG; root.dir = CT_I18N[LANG].meta.dir || 'ltr';
    document.title = P.brand + ' · ' + t('app.title'); drawTabs();
  }

  // ---------- görünüm (25.12.2026): Çiçekli ya da Klasik; açık, koyu ya da telefona göre. Her kullanıcının seçimi ayrıdır ----------
  const root = document.documentElement, tabsEl = document.getElementById('tabs');
  const lookF = () => S.look !== 'c';
  const darkQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const isDark = () => (S.tone === 'd' ? true : S.tone === 'l' ? false : root.dataset.theme ? root.dataset.theme === 'dark' : !!(darkQ && darkQ.matches));
  function applyLook() {
    const dark = isDark(); root.dataset.look = lookF() ? 'f' : 'c'; root.dataset.tone = dark ? 'dark' : 'light';
    const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = lookF() ? (dark ? '#101C42' : '#BDE9FF') : dark ? '#11151C' : '#FCFAF6';
    try { const B = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.SystemBars; if (B && B.setStyle) Promise.resolve(B.setStyle({ style: dark ? 'DARK' : 'LIGHT' })).catch(() => {}); } catch (e) { /* durum çubuğu telefonun ayarında kalır */ }
  }
  if (darkQ && darkQ.addEventListener) darkQ.addEventListener('change', applyLook);
  // çiçek: her yaprak bir işlem. Uzunluk ve renk durumu anlatır: kalıcı ezber en uzun ve dolu, ezber dolu, hesaplayarak soluk, tekrar kısa, sorulmamış tomurcuk
  const LEN = { g: 1, n: 0.84, h: 0.8, y: 0.54, r: 0.54, '': 0.34 }, WID = { g: 1, n: 1, h: 1, y: 0.8, r: 0.8, '': 0.62 }, CLS = { g: 'pf', n: 'pf', h: 'ps', y: 'ps', r: 'ps', '': 'pb' };
  const r1 = (x) => Math.round(x * 10) / 10;
  function petal(cx, cy, deg, r0, R, w) {
    const a = deg * Math.PI / 180, L = R - r0, p = (r, s) => r1(cx + Math.cos(a) * r - Math.sin(a) * s) + ' ' + r1(cy + Math.sin(a) * r + Math.cos(a) * s);
    return `M${p(r0, 0)} C${p(r0 + L * 0.35, w)} ${p(R - L * 0.02, w * 1.25)} ${p(R, 0)} C${p(R - L * 0.02, -w * 1.25)} ${p(r0 + L * 0.35, -w)} ${p(r0, 0)} Z`;
  }
  const kCls = (n) => 'k' + (n - 2) % 9;
  function flower(cx, cy, R, st, label, fs, r0) {
    const N = st.length, k = 0.24 * Math.min(1, 11 / N), by = { pf: '', ps: '', pb: '' }; r0 = r0 || R * 0.17;
    st.forEach((s, i) => { by[CLS[s]] += petal(cx, cy, i * 360 / N - 90, r0 * 0.8, r0 + (R - r0) * LEN[s], R * k * WID[s]); });
    return ['pb', 'ps', 'pf'].map((c) => (by[c] ? `<path class="${c}" d="${by[c]}"/>` : '')).join('') + `<circle class="pm" cx="${cx}" cy="${cy}" r="${r1(r0 * 1.75)}"/>` + (label ? `<text class="pt" x="${cx}" y="${r1(cy + fs * 0.36)}" font-size="${fs}">${label}</text>` : '');
  }
  // tur ilerlemesi (en çok 5 işlem): doğru bulunan her işlem bir yaprak açar
  const prgFlower = (d, n, cls) => `<svg viewBox="0 0 76 76" class="${cls || ''}" aria-hidden="true">${Array.from({ length: n }, (x, i) => `<path class="${i < d ? 'p1' : 'p0'}" d="${petal(38, 38, i * 360 / n - 90, 8, 37, 75 / Math.max(n, 5))}"/>`).join('')}<circle class="pm" cx="38" cy="38" r="11"/></svg>`;
  const HILL = '<svg class="hill" viewBox="0 0 390 62" preserveAspectRatio="none" aria-hidden="true"><path d="M0 34 C80 -8 180 -8 250 26 S360 34 390 8 V62 H0 Z"/><path d="M0 52 C90 22 200 46 270 42 S360 34 390 46 V62 H0 Z"/></svg>';
  const DECO = '<svg viewBox="0 0 200 150"><circle class="sun" cx="176" cy="22" r="58" fill="#FFD23F"/><path class="moon" d="M152 24 A40 40 0 1 0 190 86 A32 32 0 1 1 152 24 Z" fill="#FFE9A0"/><path class="cloud" d="M104 62 a16 16 0 0 1 8 -30 a24 24 0 0 1 44 -2 a17 17 0 0 1 26 32 z" fill="#FFFFFF"/><g class="stars" fill="#FFE9A0"><circle cx="60" cy="34" r="3"/><circle cx="104" cy="66" r="2"/><circle cx="24" cy="70" r="2"/><circle cx="126" cy="18" r="2"/></g></svg>';
  const ICO = {
    play: '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M9 5 L25 15 L9 25 Z" fill="currentColor" stroke="currentColor" stroke-width="4" stroke-linejoin="round"/></svg>',
    tables: '<svg viewBox="0 0 30 30" aria-hidden="true"><g fill="currentColor"><circle cx="15" cy="7" r="5"/><circle cx="22.500" cy="12.500" r="5"/><circle cx="19.600" cy="21.500" r="5"/><circle cx="10.400" cy="21.500" r="5"/><circle cx="7.500" cy="12.500" r="5"/></g><circle cx="15" cy="15" r="4.500" style="fill:var(--hole)"/></svg>',
    user: '<svg viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="9" r="6.500" fill="currentColor"/><path d="M3 27 a12 11 0 0 1 24 0 z" fill="currentColor"/></svg>',
    prefs: '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 8 H26 M4 22 H26" stroke="currentColor" stroke-width="4" stroke-linecap="round"/><circle cx="19" cy="8" r="5" fill="currentColor"/><circle cx="11" cy="22" r="5" fill="currentColor"/></svg>',
    back: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4 L7 12 L15 20" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5 L19 19 M19 5 L5 19" stroke="currentColor" stroke-width="4" stroke-linecap="round"/></svg>',
    tick: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.500 L6.500 12 L13 4.500" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    go: '<svg viewBox="0 0 60 60" aria-hidden="true"><circle class="d1" cx="30" cy="30" r="30"/><path class="d2" d="M24 18 L43 30 L24 42 Z" stroke-width="5" stroke-linejoin="round"/></svg>',
    exam: '<svg viewBox="0 0 44 44" aria-hidden="true"><rect x="6" y="3" width="32" height="38" rx="7" fill="#1E7BE0"/><path d="M13 15 l3 3 l6 -7 M13 28 l3 3 l6 -7 M28 16 h4 M28 29 h4" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
    duel: '<svg viewBox="0 0 64 44" aria-hidden="true"><path d="M10 4 V40 M54 4 V40" style="stroke:var(--post)" stroke-width="4" stroke-linecap="round"/><path d="M10 6 H30 L24 15 L30 24 H10 Z" fill="#F0463C"/><path d="M54 6 H34 L40 15 L34 24 H54 Z" fill="#7B5CFF"/></svg>',
    plus: '<svg viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="32" style="fill:var(--btn)"/><path d="M32 18 V46 M18 32 H46" stroke="#FFFFFF" stroke-width="7" stroke-linecap="round"/></svg>'
  };
  // kullanıcı resimleri ve misafirler (sırayla): uğur böceği, arı, salyangoz, kelebek, kurbağa, tırtıl, kuş, kaplumbağa, kirpi; Klasik görünümde adın baş harfi
  // dokuz hayvan: bahçedeki 2’ler–10’lar çiçeklerinin her birine ayrı misafir gelir (kullanıcı resimleri ilk altısı)
  const PET = [
    '<circle cx="50" cy="26" r="15" fill="#143B2A"/><path d="M42 14 Q36 4 28 6 M58 14 Q64 4 72 6" stroke="#143B2A" stroke-width="4" stroke-linecap="round" fill="none"/><circle cx="44" cy="24" r="4" fill="#FFFFFF"/><circle cx="56" cy="24" r="4" fill="#FFFFFF"/><ellipse cx="50" cy="60" rx="33" ry="31" fill="#F0463C"/><path d="M50 29 V91" stroke="#143B2A" stroke-width="4"/><g fill="#143B2A"><circle cx="34" cy="50" r="6"/><circle cx="66" cy="50" r="6"/><circle cx="36" cy="71" r="6"/><circle cx="64" cy="71" r="6"/></g>',
    '<ellipse cx="36" cy="30" rx="15" ry="22" transform="rotate(-24 36 30)" fill="#D9F0FF"/><ellipse cx="62" cy="28" rx="15" ry="22" transform="rotate(20 62 28)" fill="#D9F0FF"/><ellipse cx="50" cy="60" rx="36" ry="26" fill="#FFC21A"/><path d="M42 35.500 Q36 60 42 84.500 M58 35.500 Q52 60 58 84.500" stroke="#143B2A" stroke-width="8" fill="none"/><circle cx="74" cy="55" r="4.500" fill="#143B2A"/><path d="M70 67 q5 5 9 0" stroke="#143B2A" stroke-width="3" stroke-linecap="round" fill="none"/>',
    '<path d="M12 84 H78 Q90 84 90 70 V42" stroke="#F2A65A" stroke-width="15" stroke-linecap="round" stroke-linejoin="round" fill="none"/><path d="M86 38 L80 22 M94 38 L98 22" stroke="#F2A65A" stroke-width="4" stroke-linecap="round"/><circle cx="80" cy="21" r="4" fill="#143B2A"/><circle cx="95" cy="21" r="4" fill="#143B2A"/><circle cx="44" cy="52" r="31" fill="#1E7BE0"/><path d="M44 52 q8 -7 12 3 q0 14 -14 13 q-17 -3 -15 -20 q5 -17 23 -14" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" fill="none"/>',
    '<path d="M48 46 C30 8 2 16 8 38 C11 52 30 54 48 50 Z M48 54 C28 54 12 66 20 82 C30 96 46 78 48 58 Z" fill="#C23BC4"/><path d="M52 46 C70 8 98 16 92 38 C89 52 70 54 52 50 Z M52 54 C72 54 88 66 80 82 C70 96 54 78 52 58 Z" fill="#E07BE2"/><circle cx="26" cy="35" r="7" fill="#FFD23F"/><circle cx="74" cy="35" r="7" fill="#FFD23F"/><path d="M50 32 V82" stroke="#143B2A" stroke-width="8" stroke-linecap="round"/><path d="M48 30 Q42 16 34 14 M52 30 Q58 16 66 14" stroke="#143B2A" stroke-width="3.500" stroke-linecap="round" fill="none"/>',
    '<ellipse cx="50" cy="62" rx="40" ry="28" fill="#4DB24A"/><circle cx="30" cy="30" r="16" fill="#4DB24A"/><circle cx="70" cy="30" r="16" fill="#4DB24A"/><circle cx="30" cy="29" r="9" fill="#FFFFFF"/><circle cx="70" cy="29" r="9" fill="#FFFFFF"/><circle cx="31" cy="30" r="4.500" fill="#143B2A"/><circle cx="69" cy="30" r="4.500" fill="#143B2A"/><path d="M28 62 Q50 82 72 62" stroke="#143B2A" stroke-width="4.500" stroke-linecap="round" fill="none"/>',
    '<g fill="#8FD65E"><circle cx="14" cy="72" r="13"/><circle cx="50" cy="72" r="13"/></g><g fill="#2F9E44"><circle cx="32" cy="64" r="13"/><circle cx="68" cy="64" r="13"/></g><circle cx="80" cy="42" r="18" fill="#8FD65E"/><path d="M72 26 L66 10 M86 25 L92 10" stroke="#143B2A" stroke-width="3.500" stroke-linecap="round"/><circle cx="66" cy="9" r="4" fill="#F0463C"/><circle cx="92" cy="9" r="4" fill="#F0463C"/><circle cx="75" cy="40" r="3.500" fill="#143B2A"/><circle cx="88" cy="40" r="3.500" fill="#143B2A"/><path d="M76 50 q5 5 10 0" stroke="#143B2A" stroke-width="3" stroke-linecap="round" fill="none"/>',
    '<path d="M22 52 L3 40 L9 56 L3 70 L22 66 Z" fill="#0C6F66"/><path d="M42 80 V93 M58 80 V93 M36 93 H48 M52 93 H64" stroke="#E07B12" stroke-width="4" stroke-linecap="round" fill="none"/><ellipse cx="46" cy="58" rx="32" ry="27" fill="#14A89A"/><circle cx="68" cy="37" r="21" fill="#14A89A"/><ellipse cx="40" cy="59" rx="20" ry="12" transform="rotate(-22 40 59)" fill="#0C6F66"/><path d="M85 32 L99 40 L85 47 Z" fill="#FF8A1F"/><circle cx="73" cy="32" r="7" fill="#FFFFFF"/><circle cx="74.500" cy="33" r="4" fill="#143B2A"/>',
    '<path d="M14 66 L2 74 L18 74 Z" fill="#8FD65E"/><g fill="#8FD65E"><ellipse cx="23" cy="76" rx="9" ry="12"/><ellipse cx="60" cy="76" rx="9" ry="12"/><circle cx="82" cy="52" r="16"/></g><circle cx="87" cy="47" r="3.500" fill="#143B2A"/><path d="M83 59 q5 4 10 -1" stroke="#143B2A" stroke-width="3" stroke-linecap="round" fill="none"/><path d="M8 68 Q8 22 43 22 Q78 22 78 68 Z" fill="#2F7D46"/><path d="M33 35 H53 L62 49 L53 63 H33 L24 49 Z" fill="#9BD16B"/><path d="M33 35 L26 27 M53 35 L60 27 M24 49 H11 M62 49 H76" stroke="#9BD16B" stroke-width="3.500" stroke-linecap="round" fill="none"/><path d="M9 69 H77" stroke="#F2C14E" stroke-width="9" stroke-linecap="round"/>',
    '<path d="M24 82 v9 M42 82 v9 M62 82 v9" stroke="#C98F5E" stroke-width="7" stroke-linecap="round" fill="none"/><path d="M6 82 L12 66 L3 58 L17 52 L10 38 L27 39 L26 21 L40 31 L49 13 L57 30 L72 22 L69 41 L82 46 L72 58 L78 82 Z" fill="#7A4E2D" stroke="#7A4E2D" stroke-width="4" stroke-linejoin="round"/><path d="M54 46 Q84 46 96 68 Q88 84 58 84 Q46 66 54 46 Z" fill="#F2C79B"/><circle cx="58" cy="47" r="8" fill="#F2C79B"/><circle cx="58" cy="47" r="3.500" fill="#C98F5E"/><circle cx="73" cy="60" r="4.500" fill="#143B2A"/><circle cx="95" cy="68" r="5" fill="#143B2A"/><path d="M76 74 q6 4 11 -1" stroke="#143B2A" stroke-width="3" stroke-linecap="round" fill="none"/>'
  ];
  const avatar = (i, nm) => `<span class="av" aria-hidden="true">${lookF() ? `<svg viewBox="0 0 100 100">${PET[i % PET.length]}</svg>` : esc((nm || '').charAt(0).toUpperCase() || '·')}</span>`;

  // ---------- kullanıcılar (24.12.2026): aynı cihazda oynayan kardeşler ----------
  // S her zaman oynayan kullanıcının kaydıdır. Birden çok kullanıcı varsa S.us = [{ id, nm (rumuz), d (oynamayanın kaydı) }], S.uid oynayan.
  // Dil, ses, titreşim, hatırlatma ve öğretmen kayıtları cihazındır; aşağıdaki alanlar (görünüm dâhil) kullanıcıya aittir.
  const UK = ['f', 'warm', 'name', 'daily', 'hw', 'upTo', 'tables', 'ops', 'regions', 'view', 'bigOpen', 'look', 'tone', 'vis', 'bee', 'log'], U_MAX = 6;
  const multi = () => Array.isArray(S.us) && S.us.length > 1 && S.us.some((u) => u.id === S.uid);
  const curU = () => S.us.find((u) => u.id === S.uid);
  const uName = () => (multi() ? curU().nm : '');
  const uFind = (nm) => (multi() && nm ? S.us.find((u) => lower(u.nm) === lower(nm)) : null);
  function switchUser(id) {
    const to = multi() && S.us.find((u) => u.id === id); if (!to || id === S.uid) return;
    const d = {}; UK.forEach((k) => { if (S[k] !== undefined) d[k] = S[k]; delete S[k]; });
    curU().d = d; Object.assign(S, to.d || {}); delete to.d; S.uid = id;
    if (!S.f || typeof S.f !== 'object') S.f = {};
    if (!S.name) S.name = to.nm;
    save(); applyLook();
  }
  function removeUser(id) {
    if (!multi()) return;
    if (id === S.uid) switchUser(S.us.find((u) => u.id !== id).id);
    S.us = S.us.filter((u) => u.id !== id);
    if (S.us.length < 2) { S.name = S.us[0].nm; delete S.us; delete S.uid; }
    save();
  }
  // “Kim oynuyor?” satırı (davet, ödev ve tablo yükleme ekranlarında): yalnız birden çok kullanıcı varsa
  const ubar = () => (multi() ? `<div class="ubar" id="ubar"><span class="muted" id="uq">${th('usr.who')}</span><div class="chips" role="group" aria-labelledby="uq">${S.us.map((u) => `<button type="button" class="chip${u.id === S.uid ? ' on' : ''}" data-u="${esc(u.id)}" aria-pressed="${u.id === S.uid}">${esc(u.nm)}</button>`).join('')}</div></div>` : '');
  function bindUbar(redraw) {
    if (!$('ubar')) return;
    $('ubar').querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.u !== S.uid) { switchUser(b.dataset.u); redraw(); } }));
  }
  const users = () => (multi() ? S.us : [{ id: '', nm: S.name || '' }]);
  const uIdx = () => (multi() ? S.us.findIndex((u) => u.id === S.uid) : 0);
  // Kullanıcı sekmesi: oynayanı seçme, ekleme; rumuzlar ve tablo taşıma
  function usersPage() {
    const us = users(), cells = us.length + (us.length < U_MAX ? 1 : 0);
    show(`<section class="sky"><h1>${th('usr.who')}</h1><div class="ugrid${cells <= 2 ? ' s' : cells <= 4 ? ' m' : ''}" id="ubar">${us.map((u, i) => { const on = !multi() || u.id === S.uid; return `<button type="button" class="uc${on ? ' on' : ''}" data-u="${esc(u.id)}" aria-pressed="${on}">${avatar(i, u.nm)}<span>${u.nm ? esc(u.nm) : th('usr.me')}</span></button>`; }).join('')}${us.length < U_MAX ? `<button type="button" class="uc add" id="uadd">${ICO.plus}<span>${th('usr.add')}</span></button>` : ''}</div></section>
      <div class="lawn">${HILL}<div class="row2"><button type="button" class="btn" id="uedit">${th(multi() ? 'usr.editNames' : S.name ? 'usr.editName' : 'usr.setName')}</button><button type="button" class="btn" id="week">${th('week.btn')}</button></div><button type="button" class="btn" id="move">${th('map.move')}</button></div>`, { pg: 'tab', tab: 'user' });
    $('ubar').querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { if (multi() && b.dataset.u !== S.uid) { switchUser(b.dataset.u); usersPage(); } }));
    if ($('uadd')) $('uadd').addEventListener('click', addUser);
    $('uedit').addEventListener('click', usersScreen); $('week').addEventListener('click', weekPage); $('move').addEventListener('click', moveScreen);
  }
  function addUser() {
    const one = !multi(), seen = Object.keys(S.f).length;
    doc(th('usr.add'), `<p>${th('usr.addText')}</p>${one ? nameField('u0', S.name, seen ? 'usr.first' : 'usr.firstNew') : ''}${nameField('u1', '', 'usr.second')}
      <p class="note">${th('set.nameNote2')}</p><div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('usr.create')}</button>`, { back: usersPage });
    $('go').addEventListener('click', () => {
      const a = one ? CT.cleanName($('u0').value) : '', b = CT.cleanName($('u1').value);
      if (!b || (one && !a)) return ($('err').textContent = t(one ? 'duel.errNames' : 'usr.errEmpty'));
      if (one ? lower(a) === lower(b) : uFind(b)) return ($('err').textContent = t('usr.errSame'));
      if (one) { S.us = [{ id: newId(), nm: a }]; S.uid = S.us[0].id; S.name = a; }
      const u = { id: newId(), nm: b, d: { f: {}, name: b } };
      S.us.push(u); switchUser(u.id); remSchedule(); usersPage();
    });
  }
  // rumuzları düzenleme; en altta oynayanın tablosunu sıfırlama
  function usersScreen() {
    const seen = Object.keys(S.f).length, m = multi();
    doc(th(m ? 'usr.title' : 'set.name'), `<p>${th(m ? 'usr.text' : 'set.nameNote')}</p>${users().map((u, i) => `<div class="urow"><input type="text" data-n="${esc(u.id)}" maxlength="18" autocomplete="off" value="${esc(u.nm)}" placeholder="${th('set.namePh')}" aria-label="${m ? th('usr.nameN', { n: i + 1 }) : th('set.name')}">${m ? `<button type="button" class="lnk" data-del="${esc(u.id)}">${th('usr.del')}</button>` : ''}</div>`).join('')}
      <div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('usr.save')}</button>${seen ? `<p style="margin:22px 0 0;text-align:center"><button type="button" class="lnk" id="reset">${m ? th('usr.resetOf', { name: uName() }) : th('map.reset')}</button></p>` : ''}`, { back: usersPage });
    $('go').addEventListener('click', () => {
      const v = [...document.querySelectorAll('[data-n]')].map((x) => [x.dataset.n, CT.cleanName(x.value)]);
      if (v.some((x) => !x[1])) return ($('err').textContent = t('usr.errEmpty'));
      if (new Set(v.map((x) => lower(x[1]))).size < v.length) return ($('err').textContent = t('usr.errSame'));
      if (m) v.forEach(([id, nm]) => { const u = S.us.find((x) => x.id === id); u.nm = nm; if (id === S.uid) S.name = nm; else if (u.d) u.d.name = nm; }); else S.name = v[0][1];
      save(); usersPage();
    });
    document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = t('usr.delSure'); return; } removeUser(b.dataset.del); applyLook(); remSchedule(); if (multi()) usersScreen(); else usersPage(); }));
    if ($('reset')) $('reset').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.sure) { S.f = {}; S.daily = null; delete S.vis; delete S.bee; delete S.log; save(); usersPage(); } else { b.dataset.sure = '1'; b.textContent = t('map.resetSure'); } });
  }
  // haftalık özet (aile için): oynayanın son yedi günü; hepsi bu cihazdaki kayıttan hesaplanır
  function weekPage() {
    const T = today(), L = S.log || {}, days = Array.from({ length: 7 }, (x, i) => T - 6 + i), at = (d) => L[d] || [0, 0, []], sum = (j) => days.reduce((s, d) => s + at(d)[j], 0);
    const n = sum(0), ok = sum(1), act = days.filter((d) => at(d)[0]).length, max = Math.max(1, ...days.map((d) => at(d)[0])), fresh = [...new Set(days.flatMap((d) => at(d)[2]))], look = weakKeys().slice(0, 6), nm = S.name || t('usr.me');
    const dn = (d) => { try { return new Date(d * 864e5).toLocaleDateString(loc(), { weekday: 'short', timeZone: 'UTC' }); } catch (e) { return ''; } };
    const tags = (ks) => `<div class="tags">${ks.map((k) => `<span>${esc(kTxt(k))}</span>`).join('')}</div>`, span = dayTxt(days[0]) + ' – ' + dayTxt(T);
    const msg = [P.brand + ' · ' + t('week.title'), t('report.nick', { name: S.name || '—' }), span, t('week.days', { n: act }), t('week.count', { n, ok }), t('week.fresh') + ' ' + (fresh.length ? fresh.map(kTxt).join(', ') : t('report.none')), t('week.look') + ' ' + (look.length ? look.map(kTxt).join(', ') : t('report.none'))].join('\n') + getLine();
    doc(th('week.title'), `<p class="muted">${esc(nm)} · ${esc(span)}</p><div class="wk" role="img" aria-label="${th('week.days', { n: act })}">${days.map((d) => `<span><i><u style="height:${Math.round(at(d)[0] / max * 100)}%"></u></i><b>${at(d)[0] || '·'}</b>${esc(dn(d))}</span>`).join('')}</div>
      ${n ? `<p><b>${th('week.days', { n: act })}</b><br>${th('week.count', { n, ok })}</p>` : `<p>${th('week.empty')}</p>`}
      ${fresh.length ? `<h2>${th('week.fresh')}</h2>${tags(fresh)}` : ''}${look.length ? `<h2>${th('week.look')}</h2>${tags(look)}<p>${th('week.tip')}</p>` : ''}
      ${n ? `<button type="button" class="btn pri" id="wsend">${th('week.send')}</button>` : ''}`, { back: usersPage, tab: 'user' });
    if ($('wsend')) $('wsend').addEventListener('click', () => sendPage(th('week.send'), t('week.send'), sendNote(), msg, weekPage));
  }
  // kurulum ekranlarında ad alanı: birden çok kullanıcı varsa yazmak yerine kullanıcı seçilir
  const whoField = (id, val, label) => (multi() ? ubar() + `<input type="hidden" id="${id}" value="${esc(uName())}">` : nameField(id, val, label));

  // ---------- ekran ----------
  // Sekme ekranları (Oyna, Tablolar, Kullanıcı, Ayarlar) altta düğmelerle açılır ve ekrana sığar. Ötekilerde üstte geri düğmesi ile ekranın adı durur.
  // o: { pg: 'tab' | 'page' | 'play' | 'doc' (kâğıt üstünde uzun içerik), title (kaçışlı), tab (alt düğmeler görünür, seçili olan), back (geri düğmesinin gideceği yer; yoksa Oyna), noBack, sun }
  // guard: sınav, rövanş ve ödev turu sürerken çıkmadan önce sorulur
  let nav = 0, keyH = null, atHome = false, guard = false, pausedMs = 0, backFn = null;
  let touring = false; // tanıtım bir ekranı çizerken true
  function show(html, o) {
    o = o || {}; nav++; keyH = null; atHome = false; guard = false; backFn = o.back || null;
    document.querySelectorAll('.ovl').forEach((x) => x.remove());
    const pg = o.pg || 'doc', B = document.body; B.dataset.pg = pg; if (o.sun) B.dataset.sun = '1'; else delete B.dataset.sun;
    app.className = pg === 'doc' ? 'doc' : ''; app.innerHTML = html; app.scrollTop = 0;
    $('ttl').innerHTML = o.title || ''; homeBtn.hidden = !!o.noBack; homeBtn.innerHTML = pg === 'play' ? ICO.close : ICO.back; homeBtn.setAttribute('aria-label', t(pg === 'play' ? 'leave.go' : backFn ? 'app.back' : 'app.home'));
    tabsEl.hidden = !o.tab; tabsEl.querySelectorAll('button').forEach((b) => { if (b.dataset.tab === o.tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  const doc = (title, html, o) => show(html, Object.assign({ title }, o));
  const TABS = [['play', () => home()], ['tables', () => tablesPage()], ['user', () => usersPage()], ['prefs', () => prefsPage()]];
  const drawTabs = () => { tabsEl.setAttribute('aria-label', t('tab.label')); tabsEl.innerHTML = TABS.map(([k]) => `<button type="button" data-tab="${k}">${ICO[k]}<span>${th('tab.' + k)}</span></button>`).join(''); };
  tabsEl.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) TABS.find((x) => x[0] === b.dataset.tab)[1](); });
  const goBack = () => leave(backFn || home);
  // alttan açılan pencere; geri tuşu ve boşluğa dokunma kapatır
  function sheet(label, html, onClose) {
    const ov = document.createElement('div'); ov.className = 'ovl btm';
    ov.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${label}">${html}<button type="button" class="btn pri" data-cancel>${th('app.ok')}</button></div>`;
    const close = () => { ov.remove(); if (onClose) onClose(); };
    document.body.appendChild(ov); ov.querySelector('[data-cancel]').addEventListener('click', close); ov.addEventListener('click', (e) => { if (e.target === ov) close(); });
    ov.querySelector('[data-cancel]').focus({ preventScroll: true }); return ov;
  }
  // iki ya da üç seçenekli geçiş: items = [[değer, yazı]]
  const seg = (id, items, cur, label) => `<div class="seg" id="${id}" role="group"${label ? ` aria-label="${label}"` : ''}>${items.map(([v, x]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${x}</button>`).join('')}</div>`;
  const bindSeg = (id, onPick) => $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $(id).querySelectorAll('button').forEach((c) => setOn(c, c === b)); onPick(b.dataset.v); });
  document.addEventListener('keydown', (e) => { if (!keyH || (e.target && e.target.closest && e.target.closest('input,textarea,select'))) return; if (/^[0-9]$/.test(e.key)) { keyH(e.key); e.preventDefault(); } else if (e.key === 'Backspace') { keyH('del'); e.preventDefault(); } else if (e.key === 'Enter') { keyH('ok'); e.preventDefault(); } });
  const newSeed = () => (Math.floor(Math.random() * 4294967295) >>> 0) || 1;
  // turdan çıkma onayı; kutu açıkken geçen süre sorunun süresine sayılmaz
  function confirmLeave(go) {
    if (document.querySelector('.ovl')) return;
    const ov = document.createElement('div'), t0 = performance.now(), prevKey = keyH; ov.className = 'ovl'; keyH = null;
    ov.innerHTML = `<div class="card" role="dialog" aria-modal="true" aria-labelledby="lvT"><h2 id="lvT" style="margin-top:2px">${th('leave.title')}</h2><p>${th('leave.text')}</p><button type="button" class="btn" id="lvStay" data-cancel>${th('leave.stay')}</button><button type="button" class="btn ghost" id="lvGo">${th('leave.go')}</button></div>`;
    document.body.appendChild(ov);
    ov.querySelector('#lvStay').addEventListener('click', () => { ov.remove(); pausedMs += performance.now() - t0; keyH = prevKey; });
    ov.querySelector('#lvGo').addEventListener('click', () => { ov.remove(); go(); });
    ov.querySelector('#lvStay').focus();
  }
  const leave = (go) => (guard ? confirmLeave(go) : go());

  // ---------- ses, titreşim, günlük hatırlatma (tercihler yalnız bu cihazda) ----------
  const plug = (n) => { try { return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins[n]) || null; } catch (e) { return null; } };
  const sndOn = () => S.snd !== false, vibOn = () => S.vib !== false;
  const canVib = () => !!plug('Haptics') || typeof navigator.vibrate === 'function';
  // kısık, kısa sesler; dosya yok, tarayıcı üretir: doğru (iki nota yukarı), yanlış (yumuşak iki nota aşağı), tur sonu
  const TONES = { ok: [[660, 0, 0.09], [880, 0.08, 0.14]], no: [[392, 0, 0.14], [330, 0.12, 0.2]], end: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.26]] };
  [262, 294, 330, 349, 392, 440, 494, 523, 587, 659].forEach((f, i) => { TONES['n' + (i + 1)] = [[f, 0, 0.16]]; }); // Öğren: her yaprakta bir üst nota
  let actx = null;
  function beep(kind) {
    if (!sndOn() || !TONES[kind]) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      actx = actx || new AC(); if (actx.state === 'suspended') actx.resume();
      const t0 = actx.currentTime + 0.01, vol = kind === 'no' ? 0.035 : 0.045;
      TONES[kind].forEach(([f, at, d]) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = kind === 'no' ? 'triangle' : 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t0 + at); g.gain.exponentialRampToValueAtTime(vol, t0 + at + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + at + d); o.connect(g); g.connect(actx.destination); o.start(t0 + at); o.stop(t0 + at + d + 0.03); });
    } catch (e) { /* ses yoksa oyun sessiz sürer */ }
  }
  // yanlış cevapta kısa, hafif titreşim
  function buzz() { if (!vibOn()) return; try { const H = plug('Haptics'); if (H) H.vibrate({ duration: 50 }); else if (typeof navigator.vibrate === 'function') navigator.vibrate(40); } catch (e) { /* titreşim yok */ } }
  // günlük hatırlatma (yalnız mağaza uygulaması): önümüzdeki 14 gün için o saatte birer bildirim; o günün tekrarı yapıldıysa o gün gelmez.
  // Uygulama 14 gün açılmazsa hatırlatma kendiliğinden durur. Bildirim telefonda kurulur; hiçbir yere veri gitmez.
  const LN = () => plug('LocalNotifications');
  const REM_IDS = Array.from({ length: 14 }, (x, i) => 4100 + i);
  const remTime = () => (/^\d{2}:\d{2}$/.test(S.remT || '') ? S.remT : '18:00');
  async function remSchedule() {
    const L = LN(); if (!L) return;
    try {
      await L.cancel({ notifications: REM_IDS.map((id) => ({ id })) });
      if (!S.rem) return;
      const [hh, mm] = remTime().split(':').map(Number), now = new Date(), done = [S.daily].concat(multi() ? S.us.filter((u) => u.id !== S.uid).map((u) => u.d && u.d.daily) : []).every((d) => d && d.day === today()), list = [];
      REM_IDS.forEach((id, d) => { const at = new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, hh, mm, 0, 0); if (at > now && !(d === 0 && done)) list.push({ id, title: P.fullName, body: t('rem.body'), schedule: { at: at.toISOString(), allowWhileIdle: true }, smallIcon: 'ic_stat_tabloom', iconColor: '#2F6B4F' }); });
      if (list.length) await L.schedule({ notifications: list });
    } catch (e) { /* hatırlatma kurulamazsa oyun yine çalışır */ }
  }
  async function remEnable() {
    const L = LN(); if (!L) return false;
    try { let p = await L.checkPermissions(); if (p.display !== 'granted') p = await L.requestPermissions(); if (p.display !== 'granted') return false; } catch (e) { return false; }
    S.rem = true; save(); await remSchedule(); return true;
  }

  // ---------- dışarı açılan yollar ----------
  const openExt = (url) => { try { const B = plug('Browser'); if (B) { B.open({ url }); return; } } catch (e) { /* tarayıcıda açılır */ } window.open(url, '_blank', 'noopener'); };
  // uygulamada gizlilik gibi dış sayfalar uygulama içi tarayıcıda açılır
  document.addEventListener('click', (e) => { const a = e.target.closest && e.target.closest('a[data-ext]'); if (a && plug('Browser')) { e.preventDefault(); openExt(a.href); } });
  function copyText(text, btn, box) {
    const done = () => { if (btn) btn.textContent = t('duel.copied'); };
    const sel = () => { if (!box) return; const r = document.createRange(); r.selectNodeContents(box); const s = window.getSelection(); s.removeAllRanges(); s.addRange(r); if (btn) btn.textContent = t('duel.selected'); };
    try { navigator.clipboard.writeText(text).then(done, sel); } catch (e) { sel(); }
  }
  async function nativeShare(text, btn, box) {
    try { if (window.Capacitor && Capacitor.Plugins && Capacitor.Plugins.Share) { await Capacitor.Plugins.Share.share({ text }); return; } if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { /* vazgeçildi ya da desteklenmiyor */ }
    copyText(text, btn, box);
  }
  const waLink = (msg, no) => 'https://wa.me/' + (no || '') + '?text=' + encodeURIComponent(msg);
  // mesaj gönderme düğmesi: web’de WhatsApp bağlantısı, mağazada paylaşma ekranı
  function sendBtn(id, label, msg, no) {
    if (P.share === 'whatsapp') return `<a class="btn wa" id="${id}" href="${waLink(msg, no)}" target="_blank" rel="noopener">${esc(label)}</a>`;
    return `<button type="button" class="btn wa" id="${id}">${esc(label)}</button>`;
  }
  function bindSend(id, msg, no, box) {
    const b = $(id); if (!b || b.tagName === 'A') return;
    b.addEventListener('click', () => (no ? openExt(waLink(msg, no)) : nativeShare(msg, b, box)));
  }
  // sonucu herkese gönderme (öğretmen, arkadaş, aile): web’de WhatsApp’ta kişiyi kullanıcı seçer; ayrıca başka uygulama ve kopyalama
  const webShare = () => P.share === 'whatsapp' && !!navigator.share;
  function sendBlock(label, note, msg, no) {
    return `${sendBtn('wa', label, msg, no || '')}<p class="note">${esc(note)}</p>
      <div class="row2">${webShare() ? `<button type="button" class="btn ghost" id="oth">${th('share.app')}</button>` : ''}<button type="button" class="btn ghost" id="cpm"${webShare() ? '' : ' style="grid-column:1/-1"'}>${th('share.copy')}</button></div>
      <details><summary>${th('share.show')}</summary><div class="codebox" id="mb">${esc(msg)}</div></details>`;
  }
  function bindBlock(msg, no) {
    bindSend('wa', msg, no || '', $('mb'));
    if ($('oth')) $('oth').addEventListener('click', () => nativeShare(msg, $('oth'), $('mb')));
    $('cpm').addEventListener('click', () => { const d = $('mb').closest('details'); if (d) d.open = true; copyText(msg, $('cpm'), $('mb')); });
  }

  // ---------- tablo çizimleri ----------
  // seçilen tablolar × 1–M: satırda tablo, sütunda öbür çarpan (20’ye kadarsa 1–10 ve 11–20 iki parça)
  function tgrid(T, M, stat) {
    const rows = T.slice().sort((a, b) => a - b); let out = '';
    for (let c0 = 1; c0 <= M; c0 += 10) {
      let h = `<div class="tbl"><div class="c">${esc(opSym('x'))}</div>`;
      for (let j = c0; j < c0 + 10; j++) h += `<div class="h">${j}</div>`;
      rows.forEach((i) => { h += `<div class="h">${i}</div>`; for (let j = c0; j < c0 + 10; j++) { const s = stat(CT.key(i, j)) || ''; h += `<div class="${s ? 't-' + s : ''}">${i * j}</div>`; } });
      out += h + '</div>';
    }
    return out;
  }
  // misafirler: 10’a kadar bütün işlemleri hedefe ulaşan çiçeğe bir hayvan gelir ve kalır (sonradan bir işlem gerilese de gitmez).
  // S.vis = { tablo: geldiği gün }. welcome() yeni gelenleri kaydeder ve döndürür.
  const guests = () => S.vis || {};
  const petIx = (n) => (n - 2) % PET.length;
  const petAt = (n, x, y, s) => `<svg class="pet" x="${r1(x)}" y="${r1(y)}" width="${s}" height="${s}" viewBox="0 0 100 100">${PET[petIx(n)]}</svg>`;
  function welcome() { const nw = CT.TABLES.filter((n) => !guests()[n] && tMet(n, 10, statusOf) === 10); if (nw.length) { S.vis = Object.assign({}, S.vis); nw.forEach((n) => { S.vis[n] = today(); }); save(); } return nw; }
  const welcomeHTML = (nw) => `<div class="guest">${lookF() ? `<div class="gs">${nw.slice(0, 6).map((n) => `<svg viewBox="0 0 100 100" aria-hidden="true">${PET[petIx(n)]}</svg>`).join('')}</div>` : ''}${nw.map((n) => `<p><b>${th('guest.done', { t: tLong(n) })}</b>${lookF() ? ' ' + th('guest.pet.' + petIx(n)) : ''}</p>`).join('')}</div>`;
  // Tablolar sekmesinde her tablo bir düğme: Çiçekli görünümde çiçek, Klasik görünümde renk şeridi; yanında hedefteki işlem sayısı
  const tkeys = (n, M) => Array.from({ length: M }, (x, i) => CT.key(n, i + 1));
  const tMet = (n, M, stat) => tkeys(n, M).filter((k) => CT.meets(stat(k), k)).length;
  const strip = (n, M, stat) => '<span class="strip' + (M > 10 ? ' x' : '') + '" aria-hidden="true">' + tkeys(n, M).map((k) => { const s = stat(k); return `<i class="${s ? 't-' + s : ''}"></i>`; }).join('') + '</span>';
  const tile = (n, M, stat) => { const met = tMet(n, M, stat), lb = `${esc(tLong(n))}, ${th('tbl.onTarget', { n: met, m: M })}`;
    return lookF() ? `<button type="button" class="tt ${kCls(n)}" data-t="${n}" aria-label="${lb}"><svg viewBox="0 0 120 120" aria-hidden="true">${flower(60, 60, 58, tkeys(n, M).map(stat), n, 30, 11)}${stat === statusOf && guests()[n] ? petAt(n, 78, 0, 40) : ''}</svg><span class="cnt">${met}/${M}</span></button>`
      : `<button type="button" class="tt" data-t="${n}" aria-label="${lb}"><span class="tl"><b>${esc(tName(n))}</b><span class="cnt">${met}/${M}</span></span>${strip(n, M, stat)}</button>`; };
  // 20 × 20 tablonun tamamı: yalnız renkler; tap ise satır başındaki sayı o tablonun sayfasını açar
  function fullGrid(stat, tap) {
    let h = `<div class="fg"><b class="c">${esc(opSym('x'))}</b>`;
    for (let j = 1; j <= 20; j++) h += `<b>${j}</b>`;
    for (let i = 1; i <= 20; i++) { h += tap && i >= 2 ? `<button type="button" class="rh" data-t="${i}" aria-label="${esc(tLong(i))}">${i}</button>` : `<b>${i}</b>`; for (let j = 1; j <= 20; j++) { const s = stat(CT.key(i, j)); h += `<i class="${s ? 't-' + s : ''}"></i>`; } }
    return h + '</div>';
  }
  // eski (bölgeli) kodların sonuç tabloları
  function grid(g, stat, dim) {
    const [r0, c0] = CT.REG[g];
    let h = `<div class="tbl" role="img" aria-label="${th('region.name', { g })}"><div class="c">${esc(opSym('x'))}</div>`;
    for (let j = c0; j < c0 + 10; j++) h += `<div class="h">${j}</div>`;
    for (let i = r0; i < r0 + 10; i++) { h += `<div class="h">${i}</div>`; for (let j = c0; j < c0 + 10; j++) { const s = stat(CT.key(i, j)) || ''; h += `<div class="${s ? 't-' + s : ''}${!s && dim && dim(i, j) ? ' f' : ''}">${i * j}</div>`; } }
    return h + '</div>';
  }
  // kind 'status': tablo durumları (kalıcı ezber dâhil) · 'tier': bu oturumdaki cevap kademeleri
  const legendRow = (kind) => { const ks = kind === 'tier' ? ['g', 'h', 'y', 'r'] : ['g', 'n', 'h', 'y', 'r'];
    return `<div class="legend">${ks.map((s) => `<span><i class="t-${s}" style="${s === 'n' ? '' : 'background:var(' + { g: '--ok', h: '--calc', y: '--slow', r: '--bad' }[s] + ')'}"></i>${th((kind === 'tier' ? 'tier.' : 'status.') + s)}</span>`).join('')}</div>`; };
  const rulesNote = () => `<p class="note">${th('rules.times')} ${th('rules.target')}</p>`;
  // renkler her zaman görünür; süre ve hedef açıklaması kapalı kutuda
  const legend = (kind) => legendRow(kind) + `<details><summary>${th('rules.timesSummary')}</summary>${rulesNote()}</details>`;
  const rulesBox = () => `<details><summary>${th('rules.summary')}</summary><p class="note">${th('rules.points')} ${th('rules.times')} ${th('rules.tie')}</p></details>`;

  // ---------- tablo seçimi (25.12.2026) ----------
  // Sınav, rövanş ve ödevde ilk soru “Hangi tabloları çalışalım?”. Hiçbir tablo seçili gelmez; dokunulan tablo renklenir ve tik alır.
  // “Kaça kadar” ile soru türleri ayrı pencerede durur. o: { title, sel (hazır seçim), set ({ upTo, ops }), go (düğme yazısı), back, onGo(s) }
  const setOn = (el, on) => { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); };
  const chipsHTML = (id, items, on) => `<div class="chips" id="${id}">` + items.map(([v, txt]) => `<button type="button" class="chip${on.includes(v) ? ' on' : ''}" data-v="${v}" aria-pressed="${on.includes(v)}">${esc(txt)}</button>`).join('') + '</div>';
  const chipVals = (id) => [...document.querySelectorAll('#' + id + ' .chip.on:not([hidden])')].map((b) => b.dataset.v);
  const rangeSeg = (big) => seg('sz', [['2', th('tbl.small')], ['11', th('tbl.big')]], big ? '11' : '2', th('set.tables'));
  const optTxt = (s) => upToTxt(s.upTo) + ', ' + (s.ops.length === CT.OPS.length ? t('pick.mixed') : opsTxt(s.ops));
  function pickTables(o) {
    const base = o.set || lastSettings(), st = { upTo: base.upTo, ops: base.ops.slice() }, sel = new Set(o.sel || []);
    const last = valid(S.tables, CT.TABLES) ? S.tables : null; let big = sel.size ? [...sel].every((n) => n > 10) : false;
    show(`<section class="sky">${rangeSeg(big)}<div class="pgrid" id="tb"></div><div class="row2 quick"><button type="button" class="btn${last ? '' : ' one'}" id="all"></button>${last ? `<button type="button" class="btn" id="prev">${th('pick.last', { list: tablesTxt(last) })}</button>` : ''}</div></section>
      <div class="lawn">${HILL}<p class="err" id="err" role="status"></p><button type="button" class="optrow" id="schg"><span id="sset"></span><b>${th('set.change')}</b></button><button type="button" class="btn pri" id="go"></button></div>`, { pg: 'page', title: o.title, back: o.back });
    const range = () => CT.TABLES.filter((n) => (big ? n > 10 : n <= 10));
    const upd = () => {
      $('tb').querySelectorAll('.pk').forEach((b) => setOn(b, sel.has(+b.dataset.v)));
      $('all').textContent = t(range().every((n) => sel.has(n)) ? 'pick.none' : 'pick.all');
      $('sset').textContent = optTxt(st); $('err').textContent = '';
      $('go').classList.toggle('off', !sel.size);
      $('go').innerHTML = sel.size ? `${o.go}<small id="ssum">${th('pick.sel', { list: tablesTxt([...sel]) })}</small>` : `${th('pick.first')}<small id="ssum">${th('pick.firstSub')}</small>`;
    };
    const grid = () => {
      $('tb').className = 'pgrid' + (big ? ' b' : '');
      $('tb').innerHTML = range().map((n) => `<button type="button" class="pk ${kCls(n)}" data-v="${n}" aria-label="${esc(tLong(n))}">${lookF() ? `<svg viewBox="0 0 108 108" aria-hidden="true">${flower(54, 54, 52, Array(10).fill('g'), n, 29, 9.5)}</svg>` : n}<span class="ck">${ICO.tick}</span></button>`).join('');
      upd();
    };
    grid();
    bindSeg('sz', (v) => { big = v === '11'; grid(); });
    $('tb').addEventListener('click', (e) => { const b = e.target.closest('.pk'); if (!b) return; const n = +b.dataset.v; if (sel.has(n)) sel.delete(n); else sel.add(n); upd(); });
    $('all').addEventListener('click', () => { const r = range(), full = r.every((n) => sel.has(n)); r.forEach((n) => (full ? sel.delete(n) : sel.add(n))); upd(); });
    if (last) $('prev').addEventListener('click', () => { sel.clear(); last.forEach((n) => sel.add(n)); big = last.every((n) => n > 10); document.querySelectorAll('#sz button').forEach((b) => setOn(b, (b.dataset.v === '11') === big)); grid(); });
    $('schg').addEventListener('click', () => {
      const ex = { x: '7 ' + opSym('x') + ' 8 = ?', e: '7 ' + opSym('x') + ' ? = 56', d: '56 ' + opSym('d') + ' 7 = ?' };
      sheet(th('set.ops'), `<h2>${th('set.upToLabel')}</h2>${seg('ut', CT.UPTO.map((m) => [m, esc(upToTxt(m))]), st.upTo)}<h2>${th('pick.ops')}</h2><div id="op">${CT.OPS.map((k) => `<button type="button" class="opt${st.ops.includes(k) ? ' on' : ''}" data-v="${k}" aria-pressed="${st.ops.includes(k)}"><span>${th('pick.op.' + k)}</span><span>${esc(ex[k])}</span></button>`).join('')}</div>${rulesBox()}`, upd);
      bindSeg('ut', (v) => { st.upTo = +v; });
      $('op').addEventListener('click', (e) => { const b = e.target.closest('.opt'); if (!b) return; const k = b.dataset.v, has = st.ops.includes(k); if (has && st.ops.length === 1) return; st.ops = CT.OPS.filter((x) => (x === k ? !has : st.ops.includes(x))); setOn(b, !has); });
    });
    $('go').addEventListener('click', () => { if (!sel.size) { $('err').textContent = t('pick.firstSub'); return; } o.onGo({ upTo: st.upTo, tables: [...sel].sort((a, b) => a - b), ops: st.ops.slice() }); });
  }
  const valid = (a, all) => Array.isArray(a) && a.length && a.every((v) => all.includes(v));
  // son seçim; eski kayıtta bölge varsa: yalnız Bölge 1 → 10’a kadar, değilse 20’ye kadar. İlk açılışta 2–10 tabloları, 10’a kadar.
  const lastSettings = () => {
    const upTo = CT.UPTO.includes(S.upTo) ? S.upTo : valid(S.regions, CT.REGIONS) && S.regions.some((g) => g !== 1) ? 20 : 10;
    return { upTo, tables: valid(S.tables, CT.TABLES) ? S.tables : CT.TABLES.filter((n) => n <= 10), ops: valid(S.ops, CT.OPS) ? S.ops : ['x', 'e', 'd'] };
  };
  const keep = (s) => { S.upTo = s.upTo; S.tables = s.tables; S.ops = s.ops; delete S.regions; };
  // ana sayfada ve tablo sayfasında gösterilen “kaça kadar” (sınav seçiminden ayrı)
  const viewM = () => (CT.UPTO.includes(S.view) ? S.view : lastSettings().upTo);
  const nameField = (id, val, label) => `<label class="l" for="${id}">${th(label)}</label><input type="text" id="${id}" maxlength="18" autocomplete="off" value="${esc(val || '')}" placeholder="${th('set.namePh')}">`;

  // ---------- oynatıcı ----------
  // qs: sorular; o: { top, who, al (yazma payı), warm (ısınma: yönerge sayının üstünde durur), why (ısınmada tuşların altındaki not), prog (ilerleme çubuğu), petals ([tamam, toplam]: 5’erli turlarda çiçek), guard (çıkmadan önce sor), onAnswer(q, a), onDone(ans) }
  function play(qs, o) {
    let i = 0, typed = '', t0 = 0, lock = false; const ans = [];
    const draw = () => {
      const q = qs[i], fl = o.petals && lookF();
      show(`<div class="qtop"><span>${esc(o.top ? o.top(i) : t('play.q') + ' ' + (i + 1) + ' / ' + qs.length)}</span>${fl ? prgFlower(o.petals[0], o.petals[1]) : ''}${o.who ? `<b>${esc(o.who)}</b>` : ''}</div>${fl ? '' : `<div class="bar"><i style="width:${(o.petals ? o.petals[0] / o.petals[1] : o.prog === undefined ? i / qs.length : o.prog) * 100}%"></i></div>`}
        <section class="sky">${o.warm ? `<p class="task">${th('warm.task')}</p>` : ''}<div class="q${q.parts.map((p) => (p === null ? '00' : partTxt(p))).join('').length > 7 ? ' long' : ''}" id="q" aria-live="polite">${q.parts.map((p) => (p === null ? '<span class="slot" id="slot">&nbsp;</span>' : `<span>${esc(partTxt(p))}</span>`)).join(' ')}</div><div class="fb" id="fb" role="status"></div></section>
        <div class="lawn">${HILL}<div class="exp" id="exp" hidden><div id="expIn"></div><button type="button" class="btn pri" id="nextBtn" hidden>${th('play.next')}</button></div>
        <div class="keys" id="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button type="button" class="key" data-k="${d}">${d}</button>`).join('')}<button type="button" class="key del" data-k="del" aria-label="${th('play.del')}">${th('play.del')}</button><button type="button" class="key" data-k="0">0</button><button type="button" class="key ok" data-k="ok">${th('play.ok')}</button></div>
        ${o.warm ? `<p class="note why">${esc(o.why)}</p>` : `<button type="button" class="btn skip" id="skip">${th('play.skip')}</button>`}</div>`, { pg: 'play' });
      $('keys').addEventListener('click', (e) => { const b = e.target.closest('.key'); if (b && keyH) keyH(b.dataset.k); });
      if ($('skip')) $('skip').addEventListener('click', () => submit(true));
      keyH = (k) => { if (lock) return; if (k === 'ok') return submit(false); if (k === 'del') typed = typed.slice(0, -1); else if (typed.length < 3) typed = (typed === '0' ? '' : typed) + k; $('slot').innerHTML = typed || '&nbsp;'; if (o.warm) $('keys').querySelector('.ok').classList.toggle('hot', typed.length >= String(q.ans).length); };
      typed = ''; lock = false; t0 = performance.now(); pausedMs = 0; guard = !!o.guard;
    };
    const submit = (skip) => {
      if (lock || (!skip && typed === '')) return;
      lock = true; const q = qs[i], at = nav;
      const ds = Math.max(1, Math.round((performance.now() - t0 - pausedMs) / 100));
      const res = skip ? 2 : +typed === q.ans ? 1 : 0;
      const a = { res, ds, v: skip ? '' : typed }; ans.push(a); o.onAnswer && o.onAnswer(q, a);
      const slot = $('slot'), fb = $('fb');
      let moved = false;
      const advance = () => { if (moved || nav !== at) return; moved = true; i++; if (i < qs.length) draw(); else { keyH = null; o.onDone(ans); } };
      if (o.warm) { // ısınma: puan ve ipucu yok
        if (res === 1) { slot.classList.add('ok'); fb.className = 'fb ok'; fb.textContent = t('play.fbWarmOk'); beep('ok'); }
        else { slot.classList.add('no'); fb.className = 'fb no'; fb.textContent = t('warm.retry', { v: q.ans }); }
        setTimeout(advance, res === 1 ? 450 : 1200); return;
      }
      if (res === 1) beep('ok'); else if (res === 0) { beep('no'); buzz(); }
      const tier = CT.tierOf(res, ds, q, o.al);
      // Yanlışta yazılan cevap kutuda olduğu gibi kalır (üstü çizili); doğrusu kutuya yazılmaz, aşağıda ayrı gösterilir (25.12.2026).
      if (res === 1) { slot.classList.add('ok'); fb.className = 'fb ' + (tier === 'y' ? 'mid' : 'ok'); fb.textContent = t(tier === 'g' ? 'play.fbG' : tier === 'h' ? 'play.fbH' : 'play.fbY') + ' +' + CT.PTS[tier]; }
      else { if (res === 0) slot.classList.add('no'); else slot.textContent = '?'; fb.className = 'fb no'; fb.textContent = t(res === 2 ? 'play.fbSkip' : 'play.fbWrong'); }
      if (res !== 1 || tier === 'y') { // yanlıştan ya da uzun süren cevaptan sonra tuşların yerine açıklama gelir; “Devam”la geçilir
        const full = q.parts.map((p) => (p === null ? q.ans : partTxt(p))).join(' ');
        $('expIn').innerHTML = (res === 1 ? '' : `<div class="two">${res === 0 ? `<div class="you" id="you"><span>${th('play.you')}</span><b>${esc(typed)}</b></div>` : ''}<div class="right" id="right"><span>${th('play.right')}</span><b>${esc(full)}</b></div></div>`) + `<p class="hint" id="hint"><b>${th('play.hintTitle')}</b> ${nb(hintTxt(CT.hintOf(q)))}</p>`; // işlemler satır sonunda bölünmesin
        const lw = $('keys').closest('.lawn'); lw.style.minHeight = lw.offsetHeight + 'px'; // açıklama gelince soru yerinden oynamasın
        $('keys').hidden = true; $('exp').hidden = false; $('nextBtn').hidden = false; $('nextBtn').addEventListener('click', advance);
        if ($('skip')) $('skip').hidden = true;
        keyH = (k) => { if (k === 'ok') advance(); };
      } else setTimeout(advance, 650);
    };
    draw();
  }

  // işlemler satır sonunda bölünmesin
  const nb = (x) => esc(x).replace(/ ([×÷:+−–]) (?=\d)/g, '\u00a0$1\u00a0').replace(/= (?=\d)/g, '=\u00a0');

  // ---------- Öğren: “Çiçeği büyüt” ----------
  // Tablo sayfasından açılır, isteğe bağlıdır; soru sormaz, süre tutmaz, kayda girmez. Her dokunuşta bir yaprak açılır, n noktalık bir sütun ve n eklenir.
  // Açılmış yaprağa dokununca o işleme bakılır. Klasik görünümde çiçek yerine işlem listesi dolar. go: Çalış düğmesi
  function growPage(n, back, go) {
    let open = 0, sel = 0, fresh = false; // fresh: yaprak şimdi açıldı (yalnız o canlandırılır)
    const x = esc(opSym('x')), N = 10;
    const pic = () => {
      if (!lookF()) return `<div class="tfacts" style="grid-template-rows:repeat(5,minmax(0,1fr))">${Array.from({ length: N }, (z, i) => `<button type="button" class="tf${i < open ? ' t-h' : ''}${i + 1 === sel ? ' cur' : ''}" data-i="${i + 1}"><span>${n} ${x} ${i + 1}</span><b>${i < open ? n * (i + 1) : ''}</b></button>`).join('')}</div>`;
      let g = '';
      for (let i = 1; i <= open; i++) { const a = ((i - 1) * 36 - 90) * Math.PI / 180, cx = r1(180 + Math.cos(a) * 126), cy = r1(180 + Math.sin(a) * 126);
        g += `<g data-i="${i}" class="${i === sel ? 'on' : ''}${fresh && i === open ? ' new' : ''}" role="button" tabindex="0" aria-label="${n} ${x} ${i} = ${n * i}"><circle cx="${cx}" cy="${cy}" r="29" fill="transparent"/><text class="pn1" x="${cx}" y="${r1(cy + 10)}" font-size="29" style="fill:var(--ci)">${n * i}</text></g>`; }
      return `<svg class="bloom grow ${kCls(n)}" viewBox="0 0 360 360" role="group" aria-label="${esc(tLong(n))}">${flower(180, 180, 172, Array.from({ length: N }, (z, i) => (i < open ? 'g' : '')), '', 0, 38)}${g}${sel ? `<text class="pt" x="180" y="170" font-size="24">${n} ${x} ${sel}</text><text class="pt" x="180" y="212" font-size="44">${n * sel}</text>` : `<text class="pt" x="180" y="198" font-size="52">${n}</text>`}</svg>`;
    };
    // nokta dizisi: her sütunda n nokta; 5’ten (10’dan büyük tablolarda 10’dan) sonrakiler ikinci renkte
    const dots = () => { const k = n > 10 ? 10 : 5, gap = 1.6, H = n * 4 + (n > k ? gap : 0), W = N * 12; let d = '';
      for (let c = 0; c < open; c++) for (let i = 0; i < n; i++) d += `<circle class="${i < k ? 'da' : 'db'}${c >= sel ? ' dim' : ''}" cx="${c * 12 + 6}" cy="${r1(i * 4 + 2 + (i >= k ? gap : 0))}" r="1.7"/>`;
      return `<svg class="dots" viewBox="0 0 ${W} ${r1(H)}" aria-hidden="true">${d}</svg>`; };
    show(`<section class="sky"><div class="gw" id="gp"></div><div class="gd" id="gd"></div><p class="bstat" id="ge" role="status"></p></section><div class="lawn">${HILL}<button type="button" class="btn pri" id="add"></button><button type="button" class="btn ghost" id="gre">${th('learn.again')}</button></div>`, { pg: 'page', title: esc(tLong(n)), back });
    const draw = () => {
      $('gp').innerHTML = pic(); $('gd').innerHTML = dots();
      $('ge').innerHTML = !open ? th('learn.start', { n }) : sel > 1 ? nb(`${n * (sel - 1)} + ${n} = ${n * sel}`) : nb(`${n} ${opSym('x')} 1 = ${n}`);
      $('add').innerHTML = open < N ? th('learn.add', { n }) : th('tbl.practice'); $('gre').style.visibility = open ? '' : 'hidden';
    };
    const add = () => { if (open >= N) return; open++; sel = open; beep('n' + open); fresh = true; draw(); fresh = false; };
    $('add').addEventListener('click', () => (open < N ? add() : go()));
    $('gre').addEventListener('click', () => { open = 0; sel = 0; draw(); });
    const at = (e) => { const g = e.target.closest('[data-i]'), i = g ? +g.dataset.i : 0; if (i && i <= open) { sel = i; draw(); } else add(); };
    $('gp').addEventListener('click', at); $('gp').addEventListener('keydown', (e) => { if (e.target.closest('g[data-i]') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); at(e); } });
    draw();
  }

  // ---------- Arı oyunu: 60 saniye, isteğe bağlı ----------
  // Doğru çiçeğe dokunulur. İlk denemede bulunan her işlem bir damla bal. Yanlışta puan düşmez; tablo kayıtlarına girmez. En iyi sonuç kullanıcıya aittir (S.bee).
  const BEE_S = 60;
  // havuz: önce çocuğun çalıştığı işlemler; azsa kolay yeni işlemlerle 12’ye tamamlanır. ×1’ler sorulmaz.
  function beePool() { const ok = (k) => CT.pair(k)[0] > 1, s = Object.keys(S.f).filter(ok); return s.length >= 12 ? s : s.concat(CT.KEYS.filter((k) => ok(k) && !S.f[k]).sort((a, b) => CT.easeOf(a) - CT.easeOf(b)).slice(0, 12 - s.length)); }
  function beeGame() {
    doc(th('bee.title'), `${lookF() ? `<svg class="cele" viewBox="0 0 100 100" aria-hidden="true">${PET[1]}</svg>` : ''}<p>${th('bee.text')}</p>${S.bee ? `<p class="muted">${th('bee.best', { n: S.bee })}</p>` : ''}<button type="button" class="btn pri" id="go">${th('set.start')}</button>`);
    $('go').addEventListener('click', beePlay);
  }
  function beePlay() {
    const pool = beePool(); let bag = [], last = '', pts = 0, left = BEE_S * 1000, k = '', first = true, lock = false, prev = performance.now();
    show(`<div class="qtop"><span id="bt"></span><b class="drops" id="bp"></b></div><div class="bar"><i id="bb" style="width:100%"></i></div><section class="sky"><div class="q" id="q" aria-live="polite"></div><div class="fb" id="fb" role="status"></div></section><div class="lawn">${HILL}<div class="bees" id="bo"></div></div>`, { pg: 'play' });
    const at = nav, head = () => { $('bp').textContent = t('bee.pts', { n: pts }); };
    const ask = () => {
      if (!bag.length) bag = pool.slice().sort(() => Math.random() - 0.5);
      k = bag.pop(); if (k === last && bag.length) { bag.unshift(k); k = bag.pop(); } last = k; first = true; lock = false;
      const p = CT.pair(k); if (Math.random() < 0.5) p.reverse();
      $('q').innerHTML = `<span>${p[0]}</span> <span>${esc(opSym('x'))}</span> <span>${p[1]}</span>`; $('fb').textContent = '';
      const c = Math.floor(Math.random() * 9);
      $('bo').innerHTML = CT.choices(newSeed(), k).map((v, i) => `<button type="button" class="bo k${(c + i * 2) % 9}" data-v="${v}" aria-label="${v}">${lookF() ? `<svg viewBox="0 0 120 120" aria-hidden="true">${flower(60, 60, 58, Array(10).fill('g'), v, 27, 15)}</svg>` : v}</button>`).join('');
    };
    $('bo').addEventListener('click', (e) => {
      const o = e.target.closest('.bo'); if (!o || lock || o.disabled) return; const p = CT.pair(k);
      if (+o.dataset.v === p[0] * p[1]) { lock = true; if (first) { pts++; head(); } o.classList.add('hit'); beep('ok'); setTimeout(() => { if (nav === at) ask(); }, 320); return; }
      first = false; o.disabled = true; lock = true; beep('no'); $('fb').textContent = t('bee.miss'); setTimeout(() => { if (nav === at) lock = false; }, 500);
    });
    // uygulama arka plandayken geçen süre sayılmaz: her adımda en çok 0,25 sn düşülür
    const tick = setInterval(() => {
      if (nav !== at) return clearInterval(tick);
      const now = performance.now(); left -= Math.min(250, now - prev); prev = now;
      if (left <= 0) { clearInterval(tick); return beeEnd(pts); }
      $('bt').textContent = t('bee.left', { n: Math.ceil(left / 1000) }); $('bb').style.width = left / BEE_S / 10 + '%';
    }, 100);
    head(); $('bt').textContent = t('bee.left', { n: BEE_S }); ask();
  }
  function beeEnd(pts) {
    const rec = pts > (S.bee || 0), had = !!S.bee; if (rec) S.bee = pts; used(); save(); beep('end');
    doc(th('bee.endTitle'), `${lookF() ? `<svg class="cele" viewBox="0 0 100 100" aria-hidden="true">${PET[1]}</svg>` : ''}<div class="big" style="text-align:center">${pts}</div><p style="text-align:center">${th('bee.end', { n: pts })}</p><p class="muted" style="text-align:center">${rec && had ? th('bee.rec') : S.bee ? th('bee.best', { n: S.bee }) : ''}</p><button type="button" class="btn pri" id="go">${th('bee.again')}</button><button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`);
    $('go').addEventListener('click', beePlay); $('hm').addEventListener('click', home);
  }

  // ---------- ısınma: yazma payı ----------
  // Ayrı bir açıklama ekranı yok: yönerge yazma ekranında, sayının hemen üstünde durur (açıklama ekranı okunmadan geçiliyordu).
  // Önce ölçüye girmeyen bir deneme sayısı, sonra üç ölçüm. done(a): a = yazma payı; ölçüm yetersizse (ikiden az doğru) null.
  function warm(name, done) {
    const tasks = [CT.warmTasks(newSeed())[0]].concat(CT.warmTasks(newSeed())), items = []; let i = 0, tries = 0;
    if (tasks[1] === tasks[0]) tasks[1] = tasks[0] === 9 ? 2 : tasks[0] + 1;
    const step = () => {
      if (i >= tasks.length) return done(items.length > 1 ? CT.warmAllow(items) : null);
      const v = tasks[i], q = { parts: [v, '→', null], ans: v }, trial = i === 0;
      play([q], { warm: true, who: name, prog: i / tasks.length, why: t(trial ? 'warm.whyTrial' : 'warm.why'), top: () => (trial ? t('warm.trial') : t('warm.label') + ' ' + i + ' / ' + (tasks.length - 1)),
        onAnswer: (q2, a) => { if (a.res === 1) { if (!trial) items.push({ v, ds: a.ds }); i++; tries = 0; } else if (++tries >= 2) { i++; tries = 0; } }, onDone: step });
    };
    step();
  }
  // alone: Ayarlar'dan yapılan ölçüm; ardından soru gelmez, Ayarlar'a dönülür
  function warmReady(a, go, alone) {
    doc(th(alone ? 'warm.doneTitle' : 'warm.readyTitle'), `${alone ? '' : `<p>${th('warm.next')}</p>`}<p class="muted">${a === null ? th('warm.notDone') : a ? th('warm.added', { s: sec(a) }) : th('warm.none')}</p><button type="button" class="btn pri" id="go">${th(alone ? 'pref.title' : 'warm.go')}</button>`, alone ? { back: prefsPage } : {});
    $('go').addEventListener('click', go);
  }
  // Isınma seyrek yapılır (24.12.2026; önce günde birdi): ilk gün, ertesi gün, bir hafta sonra, ardından ayda bir. Ayarlar'dan her zaman yenilenir.
  // S.warm = { day: son ölçümün günü, a: yazma payı, k: kaçıncı ölçüm }; k yoksa eski kayıttır, sıradaki ölçüm bir hafta sonra gelir.
  // Yetersiz ölçüm kaydedilmez: önceki değer geçerli kalır, bir dahaki sefere yeniden yapılır.
  const warmSaved = () => !!S.warm && typeof S.warm.a === 'number';
  const warmDue = () => { if (!warmSaved()) return true; const k = S.warm.k || 2; return today() - S.warm.day >= (k < 2 ? 1 : k === 2 ? 7 : 30); };
  const keepWarm = (a) => { if (a !== null) { S.warm = { day: today(), a, k: (warmSaved() ? S.warm.k || 2 : 0) + 1 }; save(); } };
  function ensureWarm(next) {
    if (!warmDue()) return next(S.warm.a);
    warm(uName(), (a) => { keepWarm(a); warmReady(a, () => next(warmSaved() ? S.warm.a : 0)); });
  }
  const rewarm = () => warm(uName(), (a) => { keepWarm(a); warmReady(a, prefsPage, true); });

  // ---------- günün tekrarı ----------
  function dailyKeys() {
    const T = today(), keys = Object.keys(S.f), out = [];
    const add = (arr) => arr.forEach((k) => { if (out.length < BATCH && !out.includes(k)) out.push(k); });
    add(keys.filter((k) => statusOf(k) === 'n' && !(S.f[k] || []).some((e) => e[0] === 'g' && e[2] === T)).sort((a, b) => lastDay(a) - lastDay(b))); // başka bir gün teyit
    add(weakKeys().filter((k) => lastDay(k) < T).concat(weakKeys())); // hedefte olmayanlar (bugün sorulmamışlar önce)
    add(keys.filter((k) => statusOf(k) === 'g' && T - lastDay(k) >= 7).sort((a, b) => lastDay(a) - lastDay(b))); // kalıcı ama uzun süredir sorulmayan
    if (out.length < BATCH) { // yeni işlemler: son seçilen tablolardan, kolaydan zora
      const st = lastSettings(), fresh = [...new Set(CT.cellsFor(st).map((c) => c.k))].filter((k) => !S.f[k]).sort((a, b) => CT.easeOf(a) - CT.easeOf(b));
      add(fresh.length ? fresh : CT.KEYS.filter((k) => !S.f[k]).sort((a, b) => CT.easeOf(a) - CT.easeOf(b)));
    }
    return out;
  }

  // ---------- Oyna sekmesi ----------
  // Üstte Çiçekli görünümde bahçe (2’ler–10’lar; çiçeğe dokununca o tablo açılır), Klasik görünümde küçük tablo; altta günün tekrarı, sınav, rövanş, zorlandıklarım, kod
  const SMALL = CT.TABLES.filter((n) => n <= 10);
  function garden() {
    const ys = [198, 96, 214, 80, 194, 100, 218, 84, 200], X = (i) => 36 + i * 39.75; let a = '', b = '';
    SMALL.forEach((n, i) => { const x = r1(X(i)), y = ys[i], d = i % 2 ? 1 : -1; a += `<path class="st" d="M${x} 300 V${y}"/><path class="lf" transform="translate(${x} ${268 - (i % 3) * 9}) scale(${d * 0.62} .62)" d="M0 0 q24 -26 40 -8 q-16 20 -40 8z"/>`;
      b += `<g class="${kCls(n)}" data-t="${n}" role="button" tabindex="0" aria-label="${esc(tLong(n))}, ${th('tbl.onTarget', { n: tMet(n, 10, statusOf), m: 10 })}"><circle cx="${x}" cy="${y}" r="38" fill="transparent"/>${flower(x, y, 36, tkeys(n, 10).map(statusOf), n, 19, 7.2)}${guests()[n] ? petAt(n, x + 8, y - 38, 26) : ''}</g>`; });
    return `<svg class="garden" viewBox="0 36 390 264" preserveAspectRatio="xMidYMax meet" role="group" aria-label="${th('home.garden')}">${a}${b}</svg>`;
  }
  const miniMap = () => `<button type="button" class="mini" id="mini"><span class="mh">${th('tbl.mine')}<span>${SMALL.reduce((s, n) => s + tMet(n, 10, statusOf), 0)} / ${SMALL.length * 10}</span></span><span class="mg" aria-hidden="true">${SMALL.map((n) => `<b>${n}</b>` + tkeys(n, 10).map((k) => { const s = statusOf(k); return `<i class="${s ? 't-' + s : ''}"></i>`; }).join('')).join('')}</span></button>`;
  function home() {
    const nw = touring ? [] : welcome(); // tanıtım sürerken misafir penceresi açılmaz
    const wk = weakKeys(), seen = Object.keys(S.f).length, dk = dailyKeys(), doneToday = !!S.daily && S.daily.day === today(), nm = S.name || t('usr.me');
    show(`<h1 class="vh">${th('app.title')}</h1><section class="sky"><div class="hrow">${lookF() ? '' : logoHTML()}<button type="button" class="who" id="who" aria-label="${th('home.who', { name: nm })}">${avatar(uIdx(), nm)}<span>${esc(nm)}</span></button></div>${lookF() ? garden() : miniMap()}</section>
      <div class="lawn">${HILL}${seen ? '' : `<p class="tip">${th(lookF() ? 'home.firstF' : 'home.firstC')}</p>`}
      ${dk.length ? `<button type="button" class="btn pri daily" id="daily"><span><b>${th('daily.title')}</b><small>${doneToday ? th('daily.done') : th('home.waiting', { n: dk.length })}</small></span>${ICO.go}</button>` : ''}
      <div class="row3"><button type="button" class="btn tile" id="exam">${ICO.exam}<b>${th('mode.exam')}</b><small>${th('tbl.examSub', { n: N_EXAM })}</small></button><button type="button" class="btn tile" id="duel">${ICO.duel}<b>${th('mode.duel')}</b><small>${th('home.duelSub')}</small></button><button type="button" class="btn tile" id="bee"><svg viewBox="0 0 100 100" aria-hidden="true">${PET[1]}</svg><b>${th('bee.title')}</b><small>${th('bee.sub')}</small></button></div>
      <div class="row2">${wk.length ? `<button type="button" class="btn ghost" id="prac">${th('home.hard')}</button>` : ''}<button type="button" class="btn ghost${wk.length ? '' : ' one'}" id="code">${th('mode.code')}</button></div></div>`, { pg: 'tab', tab: 'play', sun: true });
    atHome = true;
    $('who').addEventListener('click', usersPage);
    if ($('mini')) $('mini').addEventListener('click', () => tablesPage());
    document.querySelectorAll('.garden g[data-t]').forEach((g) => { const go = () => tablePage(+g.dataset.t, 0, home); g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } }); });
    if ($('daily')) $('daily').addEventListener('click', () => practice(dk, lastSettings().ops, 'daily'));
    $('exam').addEventListener('click', () => examSetup()); $('duel').addEventListener('click', duelSetup); $('bee').addEventListener('click', beeGame); $('code').addEventListener('click', () => codeScreen());
    if ($('prac')) $('prac').addEventListener('click', () => practice(wk, lastSettings().ops, 'practice'));
    if (nw.length) { beep('end'); sheet(th(lookF() ? 'guest.title' : 'guest.titleC'), `<h2>${th(lookF() ? 'guest.title' : 'guest.titleC')}</h2>${welcomeHTML(nw)}`); }
    else popups();
  }

  // ---------- Ayarlar sekmesi ----------
  // görünüm (kullanıcıya ait), ses, titreşim (cihaz destekliyorsa), günlük hatırlatma (yalnız mağaza uygulamasında), dil, yazma hızı; öğretmen, paylaşma ve iletişim
  const lookPic = (f) => (f ? `<svg viewBox="0 0 136 92" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="136" height="92" fill="${isDark() ? '#101C42' : '#BDE9FF'}"/><path d="M0 66 Q40 46 80 62 T136 56 V92 H0 Z" fill="${isDark() ? '#1D4A4A' : '#5DB944'}"/><path d="M38 40 V92 M94 36 V92" stroke="#2F7D2B" stroke-width="5"/><g class="k0">${flower(38, 40, 23, Array(10).fill('g'))}</g><g class="k3">${flower(94, 36, 25, Array(10).fill('g'))}</g></svg>`
    : `<svg viewBox="0 0 136 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="136" height="92" fill="${isDark() ? '#11151C' : '#FCFAF6'}"/>${Array.from({ length: 24 }, (x, i) => `<rect x="${r1(18 + (i % 6) * 17.4)}" y="${r1(14 + Math.floor(i / 6) * 16.4)}" width="13" height="12" rx="3" fill="${['#2F6B4F', '#6BA886', '#D9A94E', '#4E9A72'][(i * 7 + Math.floor(i / 6)) % 4]}"/>`).join('')}</svg>`);
  const swRow = (k, label, on) => `<button type="button" class="srow pref" role="switch" aria-checked="${on}" data-k="${k}"><span>${esc(label)}</span><span class="sw" aria-hidden="true"></span></button>`;
  function prefsPage(err) {
    const langs = P.langs.filter((l) => CT_I18N[l]);
    show(`<section class="sky"><h1>${th('pref.title')}</h1>
      <div class="set"><h2>${th('look.title')}</h2><div class="looks" id="lk">${[['f', true], ['c', false]].map(([v, f]) => `<button type="button" data-v="${v}" class="${lookF() === f ? 'on' : ''}" aria-pressed="${lookF() === f}">${lookPic(f)}${th('look.' + v)}</button>`).join('')}</div>
      ${seg('tone', [['l', th('look.light')], ['d', th('look.dark')], ['a', th('look.auto')]], S.tone || 'a', th('look.tone'))}</div>
      <div class="set" id="prefs"><div class="srow2">${swRow('snd', t('pref.snd'), sndOn())}${canVib() ? swRow('vib', t('pref.vib'), vibOn()) : ''}</div>
      ${LN() ? `<div class="srow2">${swRow('rem', t('pref.rem'), !!S.rem)}${S.rem ? `<input type="time" id="remT" value="${esc(remTime())}" aria-label="${th('pref.time')}">` : ''}</div><p class="err" id="remErr">${err ? esc(err) : ''}</p>` : ''}
      ${langs.length > 1 ? `<div class="srow"><label for="langSel">${th('app.lang')}</label><select class="langsel" id="langSel">${langs.map((l) => `<option value="${l}"${l === LANG ? ' selected' : ''}>${esc(CT_I18N[l].meta.name)}</option>`).join('')}</select></div>` : ''}
      ${warmSaved() ? `<button type="button" class="srow" id="rewarm"><span>${th('pref.rewarm')}</span>${S.warm.a ? `<span class="muted">+${esc(sec(S.warm.a))} ${th('play.sec')}</span>` : ''}</button>` : ''}<button type="button" class="srow" id="tourBtn"><span>${th('pref.tour')}</span></button></div></section>
      <div class="lawn">${HILL}<div class="row2"><button type="button" class="btn ghost" id="tch">${th('hw.hubTitle')}</button><button type="button" class="btn ghost" id="abt">${th(storeUrl() ? 'about.btnStore' : 'about.btn')}</button></div></div>`, { pg: 'tab', tab: 'prefs' });
    $('lk').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; S.look = b.dataset.v; save(); applyLook(); prefsPage(); });
    bindSeg('tone', (v) => { S.tone = v; save(); applyLook(); prefsPage(); });
    $('prefs').querySelectorAll('.pref').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.k;
      if (k === 'snd') { S.snd = !sndOn(); save(); beep('ok'); return prefsPage(); }
      if (k === 'vib') { S.vib = !vibOn(); save(); buzz(); return prefsPage(); }
      if (S.rem) { S.rem = false; save(); await remSchedule(); return prefsPage(); }
      prefsPage((await remEnable()) ? '' : t('pref.denied'));
    }));
    if ($('langSel')) $('langSel').addEventListener('change', (e) => { LANG = e.target.value; S.lang = LANG; save(); applyLang(); remSchedule(); prefsPage(); });
    if ($('rewarm')) $('rewarm').addEventListener('click', rewarm);
    if ($('remT')) $('remT').addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) { S.remT = e.target.value; save(); remSchedule(); } });
    $('tourBtn').addEventListener('click', () => tourStep(0));
    $('tch').addEventListener('click', teacherHub); $('abt').addEventListener('click', aboutPage);
  }
  // mağaza sayfası: yalnız uygulamada. Bağlantı WebView’den çıkar, Android onu Play Store uygulamasında açar; uygulama kendisi ağ isteği yapmaz.
  const storeUrl = () => { let os = 'android'; try { os = Capacitor.getPlatform(); } catch (e) { /* tarayıcı ya da sınama */ } return (os === 'ios' ? P.iosUrl : P.playUrl) || ''; };
  // ---------- açılan iki soru: yeni sürüm ve değerlendirme (yalnız mağaza uygulaması, yalnız Oyna ekranında; tur ortasında araya girmez) ----------
  // Yeni sürüm haftada bir sorulur, hafta pazartesi başlar: pazartesi girilmezse o hafta ilk girilen gün bakılır. Bakılamazsa sonraki girişte yeniden denenir.
  // Sorma işi cihazdaki Google Play’e aittir (App Update eklentisi); uygulama kendisi ağ isteği yapmaz.
  const weekNo = (d) => Math.floor((d + 3) / 7); // 1.1.1970 perşembe
  const RATE_DAYS = 4, RATE_GAP = 30, RATE_MAX = 3; // art arda 4 gün; “Sonra” denirse en erken 30 gün sonra, en çok 3 kez
  let updNew = false, updBusy = false;
  // yazılar kaçışlanmış (th) gelir. Google, değerlendirme istemeden önce “beğendiniz mi” diye sorulmamasını ister: soru tarafsız kalır.
  function askBox(title, text, go, onGo) {
    const ov = sheet(title, `<h2>${title}</h2><p>${text}</p><a class="btn pri" id="askGo" href="${esc(storeUrl())}" target="_blank" rel="noopener">${go}</a>`);
    const c = ov.querySelector('[data-cancel]'); c.textContent = t('ask.later'); c.className = 'btn ghost';
    ov.querySelector('#askGo').addEventListener('click', () => { if (onGo) onGo(); setTimeout(() => ov.remove(), 0); }); // bağlantı açılmadan kaldırılmaz
  }
  function popups() {
    if (!atHome || touring || document.querySelector('.ovl')) return;
    if (!S.tour) { S.tour = 1; tourAsk(); return; } // ilk açılış: web sürümünde de sorulur
    if (!storeUrl()) return;
    const T = today(), r = S.rv || {};
    if (updNew) { updNew = false; S.updW = weekNo(T); save(); askBox(th('ask.updTitle'), th('ask.updText'), th('about.update')); return; }
    if (!r.off && r.n >= RATE_DAYS && r.d === T && !(r.next > T)) {
      r.next = T + RATE_GAP; r.c = (r.c || 0) + 1; if (r.c >= RATE_MAX) r.off = 1; save();
      askBox(th('ask.rateTitle'), th('ask.rateText'), th('about.rate'), () => { r.off = 1; save(); });
    }
  }
  function updCheck() {
    const U = plug('AppUpdate'), w = weekNo(today());
    if (!U || !storeUrl() || updBusy || S.updW === w) return;
    updBusy = true;
    Promise.resolve().then(() => U.getAppUpdateInfo()).then((x) => {
      // 2: yeni sürüm var (haftanın işareti pencere gösterilince konur) · 1: yok · 0: öğrenilemedi
      if (x && x.updateAvailability === 2) { updNew = true; popups(); } else if (x && x.updateAvailability) { S.updW = w; save(); }
    }).catch(() => {}).then(() => { updBusy = false; });
  }
  // ---------- tanıtım: ilk açılışta sorulur, Ayarlar’dan yeniden açılır ----------
  // Gerçek ekranların üstünde dört kısa adım: anlatılan yer aydınlık kalır, yanında bir iki cümle çıkar. Hiçbir şey kaydedilmez.
  const TOUR = [
    { go: () => home(), sel: () => (lookF() ? '.garden' : '#mini'), text: () => (lookF() ? th('tour.flowers') : th('tour.tables')) },
    { go: () => tablePage(2, 0, home), sel: () => '.lawn', text: () => th('tour.table') },
    { go: () => examSetup(), sel: () => '#tb', text: () => (lookF() ? th('tour.pick') : th('tour.pickC')) },
    { go: () => home(), sel: () => '#daily', text: () => th('tour.daily') }
  ];
  function tourAsk() {
    // kayda yanıt verilince geçer: yanıtlanmadan uygulama kapanırsa bir dahaki açılışta yine sorulur
    const ov = sheet(th('tour.title'), `<h2>${th('tour.title')}</h2><p>${th('tour.text')}</p><button type="button" class="btn pri" id="tgo">${th('tour.yes')}</button>`, save);
    const no = ov.querySelector('[data-cancel]'); no.textContent = t('tour.no'); no.className = 'btn ghost';
    ov.querySelector('#tgo').addEventListener('click', () => { save(); tourStep(0); });
  }
  function tourStep(i) {
    const step = TOUR[i], last = i === TOUR.length - 1;
    touring = true; step.go(); touring = false; // ekran çizilirken hiçbir pencere açılmasın
    const el = document.querySelector(step.sel()); if (!el) return last ? home() : tourStep(i + 1);
    const ov = document.createElement('div'); ov.className = 'ovl tour';
    ov.innerHTML = `<div class="spot" aria-hidden="true"></div><div class="card" role="dialog" aria-modal="true" aria-label="${th('tour.title')}"><p>${step.text()}</p><div class="tourb"><span class="muted">${i + 1} / ${TOUR.length}</span>${last ? '' : `<button type="button" class="btn ghost" id="tsk" data-cancel>${th('tour.skip')}</button>`}<button type="button" class="btn pri" id="tnx"${last ? ' data-cancel' : ''}>${last ? th('tour.done') : th('tour.next')}</button></div></div>`;
    document.body.appendChild(ov);
    // kutu anlatılan yerin altına, üstüne ya da yanına (yatay ekran) konur
    const place = () => {
      if (!ov.isConnected) return removeEventListener('resize', place);
      const r = el.getBoundingClientRect(), s = ov.firstElementChild, c = ov.lastElementChild, W = innerWidth, H = innerHeight, G = 12;
      const x = Math.max(4, r.left - 6), y = Math.max(4, r.top - 6), x2 = Math.min(W - 4, r.right + 6), y2 = Math.min(H - 4, r.bottom + 6);
      Object.assign(s.style, { left: x + 'px', top: y + 'px', width: x2 - x + 'px', height: y2 - y + 'px' });
      c.style.width = Math.min(340, W - 24) + 'px';
      const fit = (v, max) => Math.min(Math.max(12, v), Math.max(12, max - 12));
      let ch = c.offsetHeight, px = fit((x + x2 - c.offsetWidth) / 2, W - c.offsetWidth), py;
      if (H - y2 - G >= ch) py = y2 + G;
      else if (y - G >= ch) py = y - G - ch;
      else if (Math.max(x, W - x2) >= 224) { // yanda yer var
        const left = x > W - x2; c.style.width = Math.min(340, (left ? x : W - x2) - 2 * G) + 'px'; ch = c.offsetHeight;
        px = left ? x - G - c.offsetWidth : x2 + G; py = fit((y + y2 - ch) / 2, H - ch);
      } else py = H - ch - 12;
      c.style.left = px + 'px'; c.style.top = py + 'px';
    };
    place(); addEventListener('resize', place);
    ov.querySelector('#tnx').addEventListener('click', () => (last ? home() : tourStep(i + 1)));
    if (ov.querySelector('#tsk')) ov.querySelector('#tsk').addEventListener('click', () => home());
    ov.querySelector('#tnx').focus({ preventScroll: true });
  }
  // paylaşma, değerlendirme, güncelleme, iletişim, gizlilik; web sürümünde indirme bağlantısı
  function aboutPage() {
    const st = storeUrl(), stA = (id, k) => `<a class="btn ghost" id="${id}" href="${esc(st)}" target="_blank" rel="noopener">${th(k)}</a>`;
    doc(th(st ? 'about.btnStore' : 'about.btn'), `<p>${logoHTML()}</p>${appLink() ? `<p>${th('shareApp.text')}</p><button type="button" class="btn pri" id="shr">${th('shareApp.btn')}</button>` : ''}
      ${st ? `<div class="row2" id="store">${stA('rate', 'about.rate')}${stA('upd', 'about.update')}</div><p class="muted">${th('about.storeText')}</p>` : ''}
      <div class="card" id="foot"><p>${th('about.contact')} <a href="mailto:${esc(P.contact)}">${esc(P.contact)}</a></p><p><a href="${esc(P.privacyUrl)}" target="_blank" rel="noopener" data-ext>${th('app.privacy')}</a>${P.showGet && P.downloadUrl ? ` · <a href="${esc(P.downloadUrl)}" target="_blank" rel="noopener">${th('app.getApp')}</a>` : ''}</p><p class="muted">${esc(P.fullName)}${st ? ' ' + esc(CT_VERSION) : ''}, ${esc(P.publisher)}</p></div>`, { back: prefsPage, tab: 'prefs' });
    if ($('shr')) $('shr').addEventListener('click', shareApp);
    if ($('rate')) $('rate').addEventListener('click', () => { S.rv = Object.assign({}, S.rv, { off: 1 }); save(); }); // buradan giden bir daha sorulmaz
  }

  // ---------- Tablolar sekmesi ----------
  function legendSheet() {
    const f = lookF(), it = ['g', 'n', 'h', 'y', 'r', ''].filter((s) => !(f && s === 'y'));
    sheet(th(f ? 'tbl.meanF' : 'tbl.meanC'), `<h2>${th(f ? 'tbl.meanF' : 'tbl.meanC')}</h2>${f ? `<p>${th('tbl.meanText')}</p>` : ''}<ul class="lgd">${it.map((s) => `<li>${f ? `<svg class="k2" viewBox="0 0 34 34" aria-hidden="true"><path class="${CLS[s]}" d="${petal(17, 33, -90, 0, 31 * (s ? LEN[s] : 0.3), s ? 9 : 6)}"/></svg>` : `<i class="${s ? 't-' + s : ''}" style="${s ? '' : 'background:var(--none)'}"></i>`}${th(s === '' ? 'tbl.st0' : f && s === 'r' ? 'tbl.stYR' : 'status.' + s)}</li>`).join('')}</ul><details><summary>${th('rules.timesSummary')}</summary><p class="note">${th('rules.times')} ${th('rules.target')}</p></details>`);
  }
  function tablesPage() {
    const M = viewM();
    show(`<section class="sky"><h1>${th('tbl.mine')}</h1><p class="sub">${th(lookF() ? 'tbl.tapF' : 'tbl.tapC')}</p>${rangeSeg(!!S.bigOpen)}<div class="tgrid" id="tblist"></div></section>
      <div class="lawn">${HILL}<div class="row2"><button type="button" class="btn ghost" id="full">${th('tbl.fullTitle')}</button><button type="button" class="btn ghost" id="mean">${th(lookF() ? 'tbl.meanF' : 'tbl.meanC')}</button></div></div>`, { pg: 'tab', tab: 'tables' });
    const draw = () => { $('tblist').className = 'tgrid' + (S.bigOpen ? ' b' : ''); $('tblist').innerHTML = CT.TABLES.filter((n) => (S.bigOpen ? n > 10 : n <= 10)).map((n) => tile(n, M, statusOf)).join(''); $('tblist').querySelectorAll('.tt').forEach((b) => b.addEventListener('click', () => tablePage(+b.dataset.t))); };
    draw(); bindSeg('sz', (v) => { S.bigOpen = v === '11'; save(); draw(); });
    $('full').addEventListener('click', () => fullView()); $('mean').addEventListener('click', legendSheet);
  }

  // ---------- bir tablonun sayfası: işlemler, Çalış, Sınav ----------
  // Çiçekli: her yaprakta çarpan ve sonuç yazar, dokunulan işlem çiçeğin ortasında büyür. Klasik: işlemler iki sütun hâlinde.
  function bloom(n, M, sel) {
    const ks = tkeys(n, M), st = ks.map(statusOf), R = 172, r0 = 38, big = M === 10, ra = big ? 126 : 134; let g = '';
    st.forEach((s, i) => { const a = (i * 360 / M - 90) * Math.PI / 180, x = r1(180 + Math.cos(a) * ra), y = r1(180 + Math.sin(a) * ra), full = s === 'g' || s === 'n', c = full ? 'var(--ci)' : 'var(--ink)';
      g += `<g data-i="${i + 1}" class="${i + 1 === sel ? 'on' : ''}" role="button" tabindex="0" aria-label="${n} ${esc(opSym('x'))} ${i + 1} = ${n * (i + 1)}"><circle cx="${x}" cy="${y}" r="${big ? 29 : 20}" fill="transparent"/><text class="pn1" x="${x}" y="${r1(y - (big ? 5 : 3))}" font-size="${big ? 15 : 11}" style="fill:${c}">${esc(opSym('x'))}${i + 1}</text><text class="pn1" x="${x}" y="${r1(y + (big ? 17 : 12))}" font-size="${big ? 23 : 15}" style="fill:${c}">${n * (i + 1)}</text></g>`; });
    return `<svg class="bloom ${kCls(n)}" id="bloom" viewBox="0 0 360 360" role="group" aria-label="${esc(tLong(n))}">${flower(180, 180, R, st, '', 0, r0)}${g}<text class="pt" x="180" y="170" font-size="24">${n} ${esc(opSym('x'))} ${sel}</text><text class="pt" x="180" y="212" font-size="44">${n * sel}</text></svg>`;
  }
  // back: Oyna’daki bahçeden gelindiyse oraya dönülür
  function tablePage(n, M, back) {
    M = CT.UPTO.includes(M) ? M : viewM(); back = back || tablesPage;
    const ks = tkeys(n, M), byRank = (k) => (statusOf(k) ? RANK[statusOf(k)] : 2.5);
    const todo = ks.filter((k) => !CT.meets(statusOf(k), k)).sort((a, b) => byRank(a) - byRank(b) || CT.easeOf(a) - CT.easeOf(b));
    const facts = () => ks.map((k, i) => { const s = statusOf(k); return `<div class="tf${s ? ' t-' + s : ''}"><span>${n} ${esc(opSym('x'))} ${i + 1}</span><b>${n * (i + 1)}</b></div>`; }).join('');
    const prev = n > 2 ? n - 1 : null, next = n < 20 ? n + 1 : null; let sel = Math.max(1, ks.indexOf(todo[0]) + 1);
    const stTxt = (i) => { const s = statusOf(ks[i - 1]); return th(s === '' ? 'tbl.st0' : 'status.' + s); };
    show(`<section class="sky" style="padding-top:0">${seg('tp10', CT.UPTO.map((m) => [m, esc(upToTxt(m))]), M, th('set.upToLabel'))}
      ${lookF() ? `${bloom(n, M, sel)}<p class="bstat" id="bst" role="status">${stTxt(sel)}</p>` : `<div class="tfacts" style="grid-template-rows:repeat(${M / 2},minmax(0,1fr))">${facts()}</div>`}</section>
      <div class="lawn">${HILL}<div class="row2"><button type="button" class="btn pri" id="tpr">${th('tbl.practice')}<small>${todo.length ? th(lookF() ? 'tbl.leftF' : 'tbl.leftC', { n: todo.length }) : th('tbl.practiceAll')}</small></button><button type="button" class="btn tile" id="tex" style="text-align:center;align-items:center"><b>${th('tbl.exam')}</b><small>${th('tbl.examSub', { n: N_EXAM })}</small></button></div>
      <div class="pnav">${prev ? `<button type="button" class="btn ghost" id="tprev">‹ ${esc(tName(prev))}</button>` : '<span></span>'}<button type="button" class="btn lrnb" id="tlrn">${th('learn.btn')}</button>${next ? `<button type="button" class="btn ghost" id="tnext">${esc(tName(next))} ›</button>` : '<span></span>'}</div></div>`, { pg: 'page', title: esc(tLong(n)), tab: 'tables', back });
    bindSeg('tp10', (m) => { S.view = +m; save(); tablePage(n, +m, back); });
    const bindBloom = () => { if ($('bloom')) $('bloom').querySelectorAll('g[data-i]').forEach((g) => { const go = () => { sel = +g.dataset.i; $('bloom').outerHTML = bloom(n, M, sel); $('bst').innerHTML = stTxt(sel); bindBloom(); }; g.addEventListener('click', go); g.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); $('bloom').querySelector('g.on').focus(); } }); }); };
    bindBloom();
    const again = { label: t('tbl.back') + ' · ' + tName(n), go: () => tablePage(n, M, back) };
    const work = () => practice(todo.length ? todo : ks.slice().sort((a, b) => CT.easeOf(a) - CT.easeOf(b)), lastSettings().ops, 'practice', again);
    $('tpr').addEventListener('click', work); $('tlrn').addEventListener('click', () => growPage(n, () => tablePage(n, M, back), work));
    $('tex').addEventListener('click', () => examSetup({ upTo: M, tables: [n], ops: lastSettings().ops }, () => tablePage(n, M, back)));
    if ($('tprev')) $('tprev').addEventListener('click', () => tablePage(prev, M, back));
    if ($('tnext')) $('tnext').addEventListener('click', () => tablePage(next, M, back));
  }
  // 20 × 20 tablonun tamamı (renkler); satır başına dokununca o tablo açılır
  function fullView() {
    doc(th('tbl.fullTitle'), `<p class="note">${th('tbl.fullNote')}</p>${fullGrid(statusOf, true)}${legendRow('status')}`, { back: tablesPage });
    document.querySelectorAll('.fg .rh').forEach((b) => b.addEventListener('click', () => tablePage(+b.dataset.t, 20, fullView)));
  }

  // ---------- sınav ----------
  // pre: tablo sayfasından gelen hazır seçim (ör. yalnız 7’ler, 10’a kadar)
  function examSetup(pre, back) {
    pickTables({ title: th('pick.title'), sel: pre && pre.tables, set: pre, back, go: th('set.start'), onGo: (s) => {
      const nm = S.name || ''; keep(s); save();
      ensureWarm((al) => { const qs = CT.makeSet(newSeed(), s, N_EXAM); play(qs, { who: uName(), al, guard: true, onAnswer: recorder(al), onDone: (ans) => { save(); examResult(qs, ans, s, nm, al); } }); });
    } });
  }
  // eski (bölgeli) seçimlerin tabloları: bölge başına bir tablo, seçilmeyen tablolar soluk
  const regionGrids = (s, stat, T) => s.regions.slice().sort().filter((g) => !(g === 3 && s.regions.includes(2)))
    .map((g) => `<p class="rgt">${g === 2 && s.regions.includes(3) ? th('region.pairGrid') : th('region.name', { g }) + ' · ' + RANGE[g]}</p>${grid(g, stat, (i, j) => !T.has(i) && !T.has(j))}`).join('');
  // sonuç kartı: sınav, ödev ve öğretmen görünümünde ortak
  function resultCard(qs, ans, s, al) {
    const tiers = qs.map((q, i) => CT.tierOf(ans[i].res, ans[i].ds, q, al)), st = {}, T = new Set(s.tables);
    qs.forEach((q, i) => { const p = st[q.key]; st[q.key] = !p || RANK[tiers[i]] < RANK[p] ? tiers[i] : p; });
    const cnt = { g: 0, h: 0, y: 0, r: 0 }; tiers.forEach((x) => cnt[x]++);
    const ok = qs.length - cnt.r, pts = CT.total(ans, qs, al), maxP = qs.length * CT.PTS.g;
    const red = {}; qs.forEach((q, i) => { if (tiers[i] === 'r') red[q.key] = (red[q.key] || 0) + 1; });
    const redK = Object.keys(red), slowK = Object.keys(st).filter((k) => st[k] === 'y'), memoK = Object.keys(st).filter((k) => st[k] === 'h' && CT.targetOf(k) === 'g'), weak = redK.concat(slowK, memoK);
    const grids = s.upTo ? tgrid(s.tables, s.upTo, (k) => st[k]) : regionGrids(s, (k) => st[k], T);
    const row = (x, c) => `<div class="trow"><span>${th('tier.' + x)}</span><i><u style="width:${cnt[x] / qs.length * 100}%;background:var(${c})"></u></i><b>${cnt[x]}</b></div>`;
    const tag = (k, n) => `<span>${esc(kTxt(k))}${n > 1 ? ' (' + th('exam.times', { n }) + ')' : ''}</span>`;
    // iki parça: Özet (kademeler ve çalışılacak işlemler) ile Tablo; ekrana sığsın diye aynı yerde değişir (bindResult)
    const html = `<div class="big">${ok}<span class="of"> ${th('exam.correct', { n: qs.length })}</span></div><p class="muted" style="margin:2px 0 0">${th('exam.points', { p: pts, max: maxP })}${al ? ' · ' + th('exam.warmNote', { s: sec(al) }) : ''}</p>
      <div class="paper res">${seg('rt', [['s', th('exam.sum')], ['t', th('exam.table')]], 's')}<div class="pane" id="rs">${row('g', '--ok')}${row('h', '--calc')}${row('y', '--slow')}${row('r', '--bad')}
      ${redK.length ? `<p style="margin-top:14px"><b>${th('exam.redo')}</b></p><div class="tags">${redK.map((k) => tag(k, red[k])).join('')}</div>` : ''}
      ${slowK.length ? `<p style="margin-top:12px"><b>${th('exam.faster')}</b></p><div class="tags">${slowK.map((k) => tag(k, 1)).join('')}</div>` : ''}
      ${memoK.length ? `<p style="margin-top:12px"><b>${th('exam.memo')}</b> <span class="muted">${th('exam.memoNote')}</span></p><div class="tags">${memoK.map((k) => tag(k, 1)).join('')}</div>` : ''}
      ${!weak.length ? `<p style="margin-top:12px">${th('exam.allGood')}</p>` : ''}</div><div class="pane" id="rg" hidden>${grids}${legend('tier')}</div></div>`;
    return { html, weak, cnt, ok, pts, maxP, red, redK, slowK, memoK, n: qs.length };
  }
  const bindResult = () => bindSeg('rt', (v) => { $('rs').hidden = v !== 's'; $('rg').hidden = v !== 't'; });
  // sonuç mesajının ortak satırları
  function reportLines(R, al) {
    const list = (ks) => (ks.length ? ks.map(kTxt).join(', ') : t('report.none'));
    const redList = R.redK.length ? R.redK.map((k) => kTxt(k) + (R.red[k] > 1 ? ' (' + t('exam.times', { n: R.red[k] }) + ')' : '')).join(', ') : t('report.none');
    return [t('report.result', { ok: R.ok, n: R.n, p: R.pts, max: R.maxP }), t('report.tiers', R.cnt), t('report.redo', { list: redList }), t('report.slow', { list: list(R.slowK) }), t('report.memo', { list: list(R.memoK) })].concat(al ? [t('report.warm', { s: sec(al) })] : []);
  }
  const moodKey = (ok, n) => (ok >= n * 0.9 ? 'exam.msgHigh' : ok >= n * 0.7 ? 'exam.msgMid' : 'exam.msgLow');
  // gönderme ekranı: düğme, not, kopyalama ve mesajın tamamı
  function sendPage(title, label, note, msg, back, no) { doc(title, sendBlock(label, note, msg, no), { back }); bindBlock(msg, no); }
  const sendNote = () => t(P.share === 'whatsapp' ? 'exam.sendNote' : 'exam.shareNote');
  // rumuz yoksa sonucu göndermeden önce bir kez sorulur; istenirse rumuzsuz gönderilir
  function withName(back, next) {
    if (S.name) return next(S.name);
    doc(th('set.name'), `<p>${th('exam.askName')}</p>${nameField('nm', '', 'set.name')}<p class="note">${th('set.nameNote')}</p><div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('play.next')}</button><button type="button" class="btn ghost" id="nn">${th('exam.noName')}</button>`, { back });
    $('go').addEventListener('click', () => { const nm = CT.cleanName($('nm').value); if (!nm) return ($('err').textContent = t('duel.errName')); S.name = nm; save(); next(nm); });
    $('nn').addEventListener('click', () => next(''));
  }
  function examResult(qs, ans, s, nm, al, again) {
    const R = resultCard(qs, ans, s, al), back = () => examResult(qs, ans, s, nm, al, true), when = dateTxt(new Date());
    const msgOf = (name) => [P.brand + ' · ' + t('report.head'), t('report.nick', { name: name || '—' }), setTxt(s)].concat(reportLines(R, al), [t('report.date', { d: when })]).join('\n') + getLine();
    show(`<section class="sky"><p class="mood">${th(moodKey(R.ok, R.n))}</p>${R.html}</section><div class="lawn">${HILL}${R.weak.length ? `<button type="button" class="btn pri" id="prac">${th('exam.practice')}</button>` : ''}
      <div class="row2"><button type="button" class="btn ghost" id="snd">${th('exam.share')}</button><button type="button" class="btn ghost" id="again">${th('exam.again')}</button></div></div>`, { pg: 'tab', tab: 'play', sun: true });
    bindResult(); if (!again) beep('end');
    if ($('prac')) $('prac').addEventListener('click', () => practice(R.weak, s.ops, 'practice'));
    $('snd').addEventListener('click', () => withName(back, (name) => sendPage(th('exam.share'), t('exam.share'), sendNote(), msgOf(name), back)));
    $('again').addEventListener('click', () => examSetup(s));
  }

  // ---------- çalışma ve günün tekrarı: 5’erli turlar; her işlem hedefine ulaşana kadar ----------
  // doğru ama hedefin altında kalan işlem en çok üç kez sorulur
  const cele = (n) => (lookF() ? prgFlower(n, n, 'cele') : '');
  function practice(keys, ops, kind, back) {
    const rest = keys.slice();
    ensureWarm((al) => {
      const round = () => {
        const batch = rest.splice(0, BATCH), total = batch.length, queue = batch.map((k) => ({ k, n: 0 })).sort(() => Math.random() - 0.5); let done = 0;
        const label = t(kind === 'daily' ? 'daily.label' : 'practice.label');
        const step = () => {
          if (!queue.length) {
            save(); beep('end'); const nw = welcome(), gst = nw.length ? welcomeHTML(nw) : '';
            if (kind === 'daily') { S.daily = { day: today() }; save(); remSchedule(); doc(th('daily.endTitle'), `${gst || cele(total)}<p>${th('daily.endText')}</p><button type="button" class="btn pri" id="hm">${th('app.home')}</button><button type="button" class="btn ghost" id="ex">${th('practice.toExam')}</button>`); }
            else doc(th('practice.endTitle', { n: total }), `${gst || cele(total)}<p>${th('practice.updated')} ${rest.length ? th('practice.more', { n: rest.length }) : th('practice.noMore')}</p>
              ${back ? `<button type="button" class="btn pri" id="bk">${esc(back.label)}</button>` : ''}${rest.length ? `<button type="button" class="btn ${back ? 'ghost' : 'pri'}" id="nx">${th('practice.next', { n: Math.min(BATCH, rest.length) })}</button>` : ''}<button type="button" class="btn ${back || rest.length ? 'ghost' : 'pri'}" id="hm">${th('app.home')}</button>${back ? '' : `<button type="button" class="btn ghost" id="ex">${th('practice.toExam')}</button>`}`);
            if ($('bk')) $('bk').addEventListener('click', back.go); if ($('nx')) $('nx').addEventListener('click', round); $('hm').addEventListener('click', home); if ($('ex')) $('ex').addEventListener('click', () => examSetup()); return;
          }
          const it = queue.shift(), q = CT.makeOne(newSeed(), it.k, ops);
          play([q], { al, who: uName(), petals: [done, total], top: () => t('practice.progress', { label, d: done, n: total }),
            onAnswer: (q2, a) => { const x = CT.tierOf(a.res, a.ds, q2, al); record(it.k, x, a.ds); it.n++; const st = statusOf(it.k); if (CT.meets(st, it.k) || st === 'n' || (a.res === 1 && it.n >= 3)) done++; else queue.splice(Math.min(2, queue.length), 0, it); }, onDone: step });
        };
        step();
      };
      round();
    });
  }

  // ---------- rövanş ----------
  // önce nasıl ve kiminle, sonra tablo seçimi
  function duelSetup(v) {
    v = v && v.how ? v : { how: 'uzak', a: S.name || '', b: multi() ? S.us.find((u) => u.id !== S.uid).nm : '' };
    doc(th('duel.title'), `<span class="l" style="margin-top:0">${th('duel.how')}</span>${seg('wh', [['uzak', th('duel.remote')], ['yakin', th('duel.near')]], v.how)}
      ${whoField('n0', v.a, 'set.name')}<div id="n1box"${v.how === 'yakin' ? '' : ' hidden'}>${nameField('n1', v.b, 'set.name2')}</div>
      ${multi() ? '' : `<p class="note">${th('set.nameNote2')}</p>`}<div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('duel.pick')}</button><p class="note" style="margin-top:14px">${th('duel.desc', { n: N_DUEL })}</p>`);
    bindUbar(() => duelSetup({ how: v.how, a: S.name, b: S.us.find((u) => u.id !== S.uid).nm }));
    bindSeg('wh', (x) => { v.how = x; $('n1box').hidden = x !== 'yakin'; });
    $('go').addEventListener('click', () => {
      const near = v.how === 'yakin', a = v.a = CT.cleanName($('n0').value), b = v.b = CT.cleanName($('n1').value);
      if (!a || (near && !b)) return ($('err').textContent = t(near ? 'duel.errNames' : 'duel.errName'));
      if (near && lower(a) === lower(b)) return ($('err').textContent = t('duel.errSame'));
      S.name = a; save();
      pickTables({ title: th('pick.title'), back: () => duelSetup(v), go: th('set.start'), onGo: (s) => {
        keep(s); save();
        const D = { upTo: s.upTo, tables: s.tables, ops: s.ops, n: N_DUEL, names: [a, near ? b : ''], wins: [0, 0], al: near ? [null, null] : [0, 0], last: null, cur: null };
        if (near) nearRound(D, 0); else playAndInvite(D, 0);
      } });
    });
  }
  const qsOf = (D, seed) => CT.makeSet(seed, D, D.n);
  const alOf = (D) => [D.al && D.al[0] ? D.al[0] : 0, D.al && D.al[1] ? D.al[1] : 0];
  // bu cihazdaki oyuncu yeni bir tur oynar, sonra arkadaşına gönderir
  function playAndInvite(D, me) {
    ensureWarm((al) => {
      const seed = newSeed(), qs = qsOf(D, seed), D1 = Object.assign({}, D, { al: alOf(D) }); D1.al[me] = al;
      play(qs, { who: D.names[me], al, guard: true, top: (i) => t('duel.label') + ' · ' + (i + 1) + ' / ' + qs.length, onAnswer: recorder(al), onDone: (ans) => { save(); share(Object.assign(D1, { cur: { seed, by: me, ans: CT.ansEnc(ans) } }), me, ans, qs); } });
    });
  }
  // mesaj sonu: herkesin tarayıcıda açabileceği bağlantı, uygulaması olanlar için kod yolu ve indirme bağlantısı
  const getLine = () => (P.downloadUrl ? '\n' + t('share.get', { app: P.fullName, url: P.downloadUrl }) : '');
  function codeTail(kind, code, openKey, pasteKey) {
    return (P.pageUrl ? '\n' + t(openKey) + '\n' + P.pageUrl + '#' + kind + '-' + code + '\n' + t('duel.msgPasteLink', { app: P.fullName })
      : '\n' + t(pasteKey || 'duel.msgPasteCode', { app: P.fullName }) + '\n' + kind.toUpperCase() + '-' + code) + getLine();
  }
  function inviteText(D) {
    const code = CT.encode(D);
    return { tail: codeTail('d', code, 'duel.msgOpenLink'), code };
  }
  function share(D, me, myAns, qs) {
    const other = D.names[1 - me], al = alOf(D), inv = inviteText(D);
    let msg, head, title;
    const series = t('duel.msgSeries', { a: D.names[0], w0: D.wins[0], w1: D.wins[1], b: D.names[1] });
    if (D.cur) {
      title = th('duel.invite'); head = `<div class="big">${CT.total(myAns, qs, al[me])}</div><p class="muted">${th('duel.myPoints', { ok: myAns.filter((x) => x.res === 1).length, n: D.n })}</p><p>${th('duel.inviteText')}</p>`;
      msg = t('duel.msgInvite', { name: D.names[me], set: setTxt(D), n: D.n }) + (D.last ? '\n' + series : '') + inv.tail;
    } else {
      const lq = qsOf(D, D.last.seed), a0 = CT.ansDec(D.last.a[0]), a1 = CT.ansDec(D.last.a[1]), w = CT.winner(a0, a1, lq, al);
      title = th('duel.sendResult'); head = `<p>${th('duel.sendResultText', { name: other })}</p>`;
      msg = t('duel.msgResult', { a: D.names[0], s0: CT.total(a0, lq, al[0]), s1: CT.total(a1, lq, al[1]), b: D.names[1] }) + (w === null ? t('duel.msgTie') : t('duel.msgWon', { name: D.names[w] })) + '\n' + series + (P.pageUrl ? '\n' + t('duel.msgResultLink') : '') + inv.tail;
    }
    doc(title, `${head}${sendBtn('wa', t(P.share === 'whatsapp' ? 'duel.sendWa' : 'duel.share'), msg, '')}
      <button type="button" class="btn ghost" id="cp">${th('duel.copy')}</button><div class="codebox" id="cb">${esc(msg)}</div>
      <p class="note">${th('duel.sendNote')}</p>`);
    bindSend('wa', msg, '', $('cb'));
    $('cp').addEventListener('click', () => copyText(msg, $('cp'), $('cb')));
  }
  // davet mesajı (#d- ya da D-) ya da tablo kodu (T1-) yapıştırma
  function codeScreen(err) {
    doc(th('code.title'), `<p>${th('code.text')}</p><textarea id="tx" rows="5" placeholder="${th('code.ph')}"></textarea><div class="err" id="err">${err ? esc(err) : ''}</div><button type="button" class="btn pri" id="go">${th('code.open')}</button>`);
    $('go').addEventListener('click', () => {
      const v = $('tx').value, p = v.match(/T1-[0-9a-z]+-[0-9a-z]*/), m = v.match(/(?:#d-|\bD-)([0-9A-Za-z]+)/), o = v.match(/(?:#o-|\bO-)([0-9A-Za-z]+)/), r = v.match(/(?:#r-|\bR-)([0-9A-Za-z]+)/);
      if (p) return progressOpen(p[0]);
      if (r) { const x = hwImport(v); if (!x.added) return ($('err').textContent = t('code.errBad')); return hwResults(x.lastId, x); }
      if (o) return hwOpen(o[1]);
      if (!m) return ($('err').textContent = t('code.errNone'));
      openCode(m[1]);
    });
  }
  function openCode(c) { let D; try { D = CT.decode(c); } catch (e) { return codeScreen(t('code.errBad')); } receive(D); }
  function lastBlock(D) {
    if (!D.last) return '';
    const al = alOf(D), lq = qsOf(D, D.last.seed), a0 = CT.ansDec(D.last.a[0]), a1 = CT.ansDec(D.last.a[1]), w = CT.winner(a0, a1, lq, al);
    return `<div class="card"><p class="muted" style="margin:0">${th('duel.prev')}</p><div class="vs"><div><div class="big" style="font-size:40px">${CT.total(a0, lq, al[0])}</div><div class="n">${esc(D.names[0])}</div></div><div class="dash">–</div><div><div class="big" style="font-size:40px">${CT.total(a1, lq, al[1])}</div><div class="n">${esc(D.names[1])}</div></div></div>
      <p class="muted" style="text-align:center;margin-bottom:0">${w === null ? th('duel.tie') : th('duel.took', { name: D.names[w] })} · ${th('duel.series', { a: D.names[0], w0: D.wins[0], w1: D.wins[1], b: D.names[1] })}</p></div>`;
  }
  function receive(D) {
    if (!D.cur) return duelResult(D, null);
    const me = 1 - D.cur.by, from = D.names[D.cur.by], mine = uFind(D.names[me]); if (mine) switchUser(mine.id); // rumuzu bu cihazda kayıtlıysa o kullanıcıya geçilir
    doc(th('duel.invited', { name: from }), `<p>${th('duel.invitedText', { set: setTxt(D), n: D.n, name: from })}</p>${lastBlock(D)}
      <div class="card">${D.names[me] ? `<p style="margin:0">${th('duel.you')} <b>${esc(D.names[me])}</b></p>${mine ? '' : ubar()}` : whoField('nm', S.name, 'set.name')}<div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('set.start')}</button>${rulesBox()}</div>`);
    bindUbar(() => receive(D));
    $('go').addEventListener('click', () => {
      const D2 = Object.assign({}, D, { names: D.names.slice(), wins: D.wins.slice(), al: alOf(D) });
      if (!D2.names[me]) { let nm = CT.cleanName($('nm').value); if (!nm) return ($('err').textContent = t('duel.errName')); if (lower(nm) === lower(from)) nm = (nm + ' 2').slice(0, 18); D2.names[me] = nm; S.name = nm; save(); }
      try { history.replaceState(null, '', location.pathname + location.search); } catch (e) { /* önemli değil */ }
      ensureWarm((al) => {
        D2.al[me] = al; const qs = qsOf(D2, D2.cur.seed);
        play(qs, { who: D2.names[me], al, guard: true, top: (i) => t('duel.label') + ' · ' + (i + 1) + ' / ' + qs.length, onAnswer: recorder(al), onDone: (ans) => {
          save(); const a = []; a[D2.cur.by] = D2.cur.ans; a[me] = CT.ansEnc(ans);
          const w = CT.winner(CT.ansDec(a[0]), CT.ansDec(a[1]), qs, D2.al); if (w !== null) D2.wins[w]++;
          duelResult(Object.assign(D2, { last: { seed: D2.cur.seed, a }, cur: null }), me);
        } });
      });
    });
  }
  function cmpTable(qs, a0, a1, D) {
    const al = alOf(D);
    const cell = (x, y, q, ax, ay) => { const px = CT.pts(x.res, x.ds, q, ax), py = CT.pts(y.res, y.ds, q, ay), win = x.res === 1 && (px > py || (px === py && x.ds - ax < y.ds - ay)); return `<td class="${x.res === 1 ? (win ? 'w' : '') : 'x'}">${x.res === 1 ? '+' + px + ' · ' + esc(sec(x.ds)) + ' ' + th('play.sec') : x.res === 2 ? th('duel.skipped') : '✗'}</td>`; };
    return `<table class="cmp"><thead><tr><th>${th('duel.q')}</th><th>${esc(D.names[0])}</th><th>${esc(D.names[1])}</th></tr></thead><tbody>` +
      qs.map((q, i) => `<tr><td>${esc(qShort(q))}</td>${cell(a0[i], a1[i], q, al[0], al[1])}${cell(a1[i], a0[i], q, al[1], al[0])}</tr>`).join('') + '</tbody></table>' +
      `<p class="note">${th('duel.allow', { a: D.names[0], s0: sec(al[0]), b: D.names[1], s1: sec(al[1]) })}</p>`;
  }
  function resultHead(D, a0, a1, qs) {
    const al = alOf(D), w = CT.winner(a0, a1, qs, al), s0 = CT.total(a0, qs, al[0]), s1 = CT.total(a1, qs, al[1]);
    return `<div class="win">${w === null ? th('duel.tieBang') : th('duel.won', { name: D.names[w] })}</div>${s0 === s1 && w !== null ? `<p class="muted" style="text-align:center;margin:0">${th('duel.tieNote')}</p>` : ''}
      <div class="vs"><div><div class="big">${s0}</div><div class="n">${esc(D.names[0])}</div></div><div class="dash">–</div><div><div class="big">${s1}</div><div class="n">${esc(D.names[1])}</div></div></div>
      <p class="muted" style="text-align:center">${th('duel.series', { a: D.names[0], w0: D.wins[0], w1: D.wins[1], b: D.names[1] })}</p>`;
  }
  // sonuç ekranı: skor yukarıda, soru soru karşılaştırma ortada (uzunsa kendi içinde kayar), düğmeler altta
  const duelPage = (D, a0, a1, qs, btns) => show(`<section class="sky">${resultHead(D, a0, a1, qs)}<div class="paper res"><div class="pane">${cmpTable(qs, a0, a1, D)}</div></div></section><div class="lawn">${HILL}${btns}</div>`, { pg: 'tab', tab: 'play', sun: true });
  // uzaktan rövanşta bir turun sonucu; me: bu cihazdaki oyuncu (bilinmiyorsa null)
  function duelResult(D, me) {
    const a0 = CT.ansDec(D.last.a[0]), a1 = CT.ansDec(D.last.a[1]), qs = qsOf(D, D.last.seed);
    const btns = me === null
      ? D.names.map((n, i) => `<button type="button" class="btn" data-me="${i}">${th('duel.startAs', { name: n })}</button>`).join('')
      : `<button type="button" class="btn pri" id="rv">${th('duel.rematch')}</button><button type="button" class="btn ghost" id="snd">${th('duel.onlyResult')}</button>`;
    duelPage(D, a0, a1, qs, btns); if (me !== null) beep('end');
    if (me === null) document.querySelectorAll('[data-me]').forEach((b) => b.addEventListener('click', () => { const m = +b.dataset.me, u = uFind(D.names[m]); if (u) switchUser(u.id); S.name = D.names[m]; save(); playAndInvite(D, m); }));
    else { $('rv').addEventListener('click', () => playAndInvite(D, me)); $('snd').addEventListener('click', () => share(D, me)); }
  }
  // aynı telefonda: first önce oynar, telefon diğerine geçer; ikinci oyuncu ilk turunda kendi ısınmasını yapar
  function nearRound(D, first) {
    const second = 1 - first, ans = [];
    const needWarm = (idx, cb) => { if (D.al[idx] !== null && D.al[idx] !== undefined) return cb(); const u = idx === 1 && uFind(D.names[1]); if (u && u.d && u.d.warm && typeof u.d.warm.a === 'number') { D.al[1] = u.d.warm.a; return cb(); } if (idx === 0) ensureWarm((a) => { D.al[0] = a; cb(); }); else warm(D.names[1], (a) => { D.al[1] = a || 0; warmReady(a, cb); }); };
    const seed = newSeed(), qs = qsOf(D, seed);
    const turn = (idx, then) => needWarm(idx, () => play(qs, { who: D.names[idx], al: D.al[idx], guard: true, top: (i) => t('duel.label') + ' · ' + (i + 1) + ' / ' + qs.length, onDone: (a) => { ans[idx] = a; then(); } }));
    turn(first, () => {
      doc(th('duel.nextPlayer', { name: D.names[second] }), `<p>${th('duel.handoff', { name: D.names[first] })}</p><button type="button" class="btn pri" id="go">${th('duel.ready')}</button>`, { noBack: true });
      $('go').addEventListener('click', () => turn(second, () => {
        const w = CT.winner(ans[0], ans[1], qs, alOf(D)); if (w !== null) D.wins[w]++;
        duelPage(D, ans[0], ans[1], qs, `<button type="button" class="btn pri" id="rv">${th('duel.rematchNear', { name: D.names[second] })}</button>`); beep('end');
        $('rv').addEventListener('click', () => nearRound(D, second));
      }));
    });
  }

  // ---------- tabloyu taşıma ve öğretmene gösterme ----------
  const summary = () => { const sum = {}; Object.keys(S.f).forEach((k) => { const s = statusOf(k); if (s) sum[k] = { s, z: Math.min(2, ezDays(k)), d: lastDay(k) }; }); return sum; };
  // koddaki özetten aynı durumu veren kayıt üret
  const histFrom = (x) => {
    if (x.s === 'g') return [['g', 0, x.d - 1], ['g', 0, x.d]];
    if (x.s === 'n') return [['g', 0, x.d]];
    const h = []; for (let i = x.z; i >= 1; i--) h.push(['g', 0, x.d - i]); h.push([x.s, 0, x.d]); return h;
  };
  function moveScreen() {
    const code = CT.encodeProgress(summary(), today()), msg = t('move.msg', { name: S.name || '—' }) + '\n' + code + getLine();
    doc(th('move.title'), `${seg('mv', [['s', th('move.tabSend')], ['l', th('move.tabLoad')]], 's')}<div id="ms"><p>${th('move.text')}</p>${sendBlock(t('move.send'), sendNote(), msg)}<div class="codebox" id="cb">${esc(code)}</div><button type="button" class="btn ghost" id="cp">${th('move.copy')}</button></div>
      <div id="ml" hidden><p>${th('move.loadText')}</p><textarea id="tx" rows="4" placeholder="${th('code.ph')}"></textarea><div class="err" id="err"></div>
      <button type="button" class="btn pri" id="ld">${th('move.load')}</button><button type="button" class="btn ghost" id="vw">${th('move.view')}</button></div>`, { back: usersPage });
    bindSeg('mv', (v) => { $('ms').hidden = v !== 's'; $('ml').hidden = v !== 'l'; });
    $('cp').addEventListener('click', () => copyText(code, $('cp'), $('cb')));
    bindBlock(msg);
    const read = () => { const m = $('tx').value.match(/T1-[0-9a-z]+-[0-9a-z]*/); if (!m) { $('err').textContent = t('code.errNone'); return null; } try { return { code: m[0], p: CT.decodeProgress(m[0]) }; } catch (e) { $('err').textContent = t('code.errBad'); return null; } };
    $('vw').addEventListener('click', () => { const r = read(); if (r) viewProgress(r.p); });
    $('ld').addEventListener('click', () => { const r = read(); if (r) confirmLoad(r.p); });
  }
  function progressOpen(code) {
    let p; try { p = CT.decodeProgress(code); } catch (e) { return codeScreen(t('code.errBad')); }
    viewProgress(p, true);
  }
  function viewProgress(p, offerLoad) {
    const stat = (k) => (p.sum[k] ? p.sum[k].s : ''), cnt = { g: 0, n: 0, h: 0, y: 0, r: 0 };
    Object.keys(p.sum).forEach((k) => { cnt[p.sum[k].s]++; });
    doc(th('move.viewTitle'), `<p class="muted">${th('move.viewDate', { d: dayTxt(p.day) })}</p><p>${th('move.counts', cnt)}</p>
      ${fullGrid(stat, false)}${legendRow('status')}<p class="note">${th('move.viewNote')}</p>${offerLoad ? `<button type="button" class="btn" id="ld">${th('move.load')}</button>` : ''}`);
    if ($('ld')) $('ld').addEventListener('click', () => confirmLoad(p));
  }
  function confirmLoad(p) {
    doc(th('move.loadTitle'), `${ubar()}<p>${th('move.sure')}</p><button type="button" class="btn" id="yes">${th('move.yes')}</button><button type="button" class="btn ghost" id="no">${th('app.home')}</button>`);
    bindUbar(() => confirmLoad(p));
    $('yes').addEventListener('click', () => { S.f = {}; Object.keys(p.sum).forEach((k) => { S.f[k] = histFrom(p.sum[k]); }); save(); doc(th('move.loaded'), `<button type="button" class="btn pri" id="hm">${th('app.home')}</button>`); $('hm').addEventListener('click', home); });
    $('no').addEventListener('click', home);
  }

  // ---------- ödev (1.12.2026): öğretmen hazırlar, öğrenci çözer, sonuç öğretmene döner ----------
  // kayıtlar yalnız bu cihazda: S.tw öğretmenin ödevleri, S.hw öğrencinin denemeleri, S.tr öğretmene gelen sonuçlar
  const HW_GOALS = [0, 0.6, 0.8, 1];
  const newId = () => { let x = ''; for (let i = 0; i < 6; i++) x += '0123456789abcdefghijklmnopqrstuvwxyz'[Math.floor(Math.random() * 36)]; return x; };
  const dayFromInput = (v) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Math.floor(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : 0; };
  const inputFromDay = (d) => new Date(d * 864e5).toISOString().slice(0, 10);
  const hwRec = (H) => { S.hw = S.hw || {}; return S.hw[H.id] || (S.hw[H.id] = { tries: 0, best: null, name: '' }); };
  // uygulamayı paylaş: indirme sayfasının bağlantısı (tarayıcıda oynanır ya da uygulama indirilir)
  const appLink = () => P.downloadUrl || P.pageUrl || '';
  function shareApp() {
    const msg = t('shareApp.msg', { app: P.fullName || P.brand, url: appLink() });
    sendPage(th('shareApp.btn'), t('shareApp.btn'), sendNote(), msg, aboutPage);
  }
  function teacherHub() {
    const list = (S.tw || []).slice().reverse();
    doc(th('hw.hubTitle'), `<p>${th('hw.hubText')}</p>
      <button type="button" class="btn pri" id="new">${th('hw.new')}</button><button type="button" class="btn ghost" id="res">${th('hw.results')}</button>
      ${list.length ? `<h2>${th('hw.mine')}</h2>` + list.map((h) => `<div class="card hwi"><b>${esc(h.title)}</b><p class="muted" style="margin:2px 0 8px">${th('hw.itemLine', { n: h.n })}${h.due ? ' · ' + th('hw.msgDue', { d: dayTxt(h.due) }) : ''}</p>
        <div class="row2"><button type="button" class="btn ghost" data-share="${esc(h.code)}">${th('hw.resend')}</button><button type="button" class="btn ghost" data-res="${esc(h.id)}">${th('hw.seeResults')}</button></div></div>`).join('') : ''}`, { back: prefsPage });
    $('new').addEventListener('click', () => hwCreate()); $('res').addEventListener('click', () => hwResults());
    document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => { try { hwShare(CT.decodeHW(b.dataset.share), b.dataset.share); } catch (e) { /* bozuk kayıt */ } }));
    document.querySelectorAll('[data-res]').forEach((b) => b.addEventListener('click', () => hwResults(b.dataset.res)));
  }
  // üç adım: adlar, tablolar, soru sayısı ile hedef ve teslim; geri dönünce yazılanlar kalır (v)
  function hwCreate(v) {
    v = v || { tn: S.tname || '', tt: '', n: 20, goal: 0.8, due: '', wa: S.twa || '', s: null };
    doc(th('hw.step', { a: 1, title: t('hw.createTitle') }), `<label class="l" for="tn" style="margin-top:0">${th('hw.teacherName')}</label><input type="text" id="tn" maxlength="30" autocomplete="off" value="${esc(v.tn)}" placeholder="${th('hw.teacherPh')}">
      <label class="l" for="tt">${th('hw.title')}</label><input type="text" id="tt" maxlength="40" autocomplete="off" value="${esc(v.tt)}" placeholder="${th('hw.titlePh')}"><div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('duel.pick')}</button>`, { back: teacherHub });
    $('go').addEventListener('click', () => { v.tn = CT.cleanText($('tn').value, 30); v.tt = CT.cleanText($('tt').value, 40); if (!v.tn || !v.tt) return ($('err').textContent = t(v.tn ? 'hw.errTitle' : 'hw.errTeacher')); hwTables(v); });
  }
  const hwTables = (v) => pickTables({ title: th('hw.step', { a: 2, title: t('pick.titleHw') }), sel: v.s && v.s.tables, set: v.s, back: () => hwCreate(v), go: th('play.next'), onGo: (s) => { v.s = s; hwFinish(v); } });
  function hwFinish(v) {
    doc(th('hw.step', { a: 3, title: v.tt }), `<span class="l" style="margin-top:0">${th('hw.count')}</span>${chipsHTML('cn', CT.HW_N.map((x) => [String(x), String(x)]), [String(v.n)])}
      <span class="l">${th('hw.goal')}</span><div class="chips" id="gl"></div>
      <details${v.due || v.wa ? ' open' : ''}><summary>${th('hw.optional')}</summary><label class="l" for="du" style="margin-top:4px">${th('hw.due')}</label><input type="date" id="du" min="${inputFromDay(today())}" value="${esc(v.due)}">
      <label class="l" for="tw">${th('hw.wa')}</label><input type="tel" id="tw" inputmode="tel" maxlength="20" autocomplete="off" value="${esc(v.wa)}" placeholder="${th('hw.waPh')}"><p class="note">${th('hw.waNote')}</p></details>
      <div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th('hw.create')}</button>`, { back: () => { v.due = $('du').value; v.wa = $('tw').value; hwTables(v); } });
    const drawGoals = () => { $('gl').innerHTML = HW_GOALS.map((g) => `<button type="button" class="chip${g === v.goal ? ' on' : ''}" data-g="${g}" aria-pressed="${g === v.goal}">${g ? th('hw.goalN', { n: Math.round(g * v.n) }) : th('hw.goalNone')}</button>`).join(''); };
    drawGoals();
    $('cn').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; v.n = +b.dataset.v; document.querySelectorAll('#cn .chip').forEach((c) => setOn(c, c === b)); drawGoals(); });
    $('gl').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; v.goal = +b.dataset.g; drawGoals(); });
    $('go').addEventListener('click', () => {
      const s = v.s, waRaw = $('tw').value.trim(), wa = CT.cleanPhone(waRaw), due = dayFromInput($('du').value);
      const err = waRaw && !wa ? t('hw.errWa') : due && due < today() ? t('hw.errDue') : '';
      if (err) { $('err').textContent = err; return; }
      const H = { id: newId(), upTo: s.upTo, tables: s.tables, ops: s.ops, n: v.n, goal: Math.round(v.goal * v.n), due, made: today(), title: v.tt, teacher: v.tn, wa };
      const code = CT.encodeHW(H);
      S.tname = v.tn; S.twa = wa; S.tw = (S.tw || []).concat([{ id: H.id, code, title: v.tt, n: v.n, due }]).slice(-30); save();
      hwShare(H, code);
    });
  }
  function hwShare(H, code) {
    const lines = [t('hw.msgInvite', { teacher: H.teacher, title: H.title }), t('hw.msgSet', { set: setTxt(H), n: H.n })];
    if (H.due) lines.push(t('hw.msgDue', { d: dayTxt(H.due) }));
    if (H.goal) lines.push(t('hw.goalLine', { n: H.goal }));
    const msg = lines.join('\n') + codeTail('o', code, 'hw.msgOpen');
    doc(th('hw.readyTitle'), `<p>${th('hw.readyText')}</p>${sendBlock(t('hw.sendClass'), t(P.share === 'whatsapp' ? 'hw.sendClassNote' : 'exam.shareNote'), msg)}
`, { back: teacherHub });
    bindBlock(msg);
  }
  // öğrenci tarafı
  function hwOpen(code) { let H; try { H = CT.decodeHW(code); } catch (e) { return codeScreen(t('code.errBad')); } hwHome(H, code); }
  function hwHome(H, code) {
    const rec = (S.hw && S.hw[H.id]) || { tries: 0, best: null, name: '' }, b = rec.best, late = H.due && today() > H.due;
    doc(esc(H.title), `<p class="muted">${th('hw.studentTitle', { teacher: H.teacher })}</p>${ubar()}
      <p>${esc(setTxt(H))} · ${th('hw.itemLine', { n: H.n })}</p>
      ${H.due ? `<p class="${late ? 'late' : 'muted'}">${late ? th('hw.lateLine', { d: dayTxt(H.due) }) : th('hw.msgDue', { d: dayTxt(H.due) })}</p>` : ''}
      ${H.goal ? `<p>${th('hw.goalLine', { n: H.goal })}</p>` : ''}
      ${b ? `<p class="ok-line">${th('hw.best', { ok: b.ok, n: H.n, p: b.pts, k: rec.tries })}</p>` : ''}
      <label class="l" for="nm">${th('hw.nameLabel')}</label><input type="text" id="nm" maxlength="18" autocomplete="off" value="${esc(rec.name || S.name || '')}" placeholder="${th('set.namePh')}"><p class="note">${th('hw.nameNote')}</p>
      <div class="err" id="err"></div><button type="button" class="btn pri" id="go">${th(b ? 'hw.retry' : 'hw.start')}</button>
      ${b ? `<button type="button" class="btn wa" id="snd">${th('hw.sendBest')}</button>` : ''}`);
    bindUbar(() => hwHome(H, code));
    $('go').addEventListener('click', () => { const nm = CT.cleanName($('nm').value); if (!nm) { $('err').textContent = t('hw.errName'); return; } const r = hwRec(H); r.name = nm; S.name = nm; save(); hwPlay(H, code); });
    if ($('snd')) $('snd').addEventListener('click', () => hwSend(H, code));
  }
  function hwPlay(H, code) {
    ensureWarm((al) => {
      const seed = newSeed(), qs = CT.makeSet(seed, H, H.n);
      play(qs, { who: hwRec(H).name, al, guard: true, top: (i) => t('hw.label') + ' · ' + (i + 1) + ' / ' + qs.length, onAnswer: recorder(al), onDone: (ans) => {
        const r = hwRec(H), a = CT.ansEnc(ans), cur = CT.hwScore(H, seed, a, al);
        r.tries++; const isBest = CT.better(cur, r.best);
        if (isBest) r.best = { seed, ans: a, al, ok: cur.ok, pts: cur.pts, time: cur.time };
        save(); hwAfter(H, code, qs, ans, al, isBest);
      } });
    });
  }
  // öğretmene giden mesaj: en iyi deneme, deneme sayısı, geç teslim ve sonuç kodu
  function hwSendParts(H) {
    const r = hwRec(H), b = r.best; if (!b) return { html: '', msg: '' };
    const sc = CT.hwScore(H, b.seed, b.ans, b.al), R = resultCard(sc.qs, sc.ans, H, b.al), day = today();
    const code = CT.encodeHR({ hw: H, name: r.name, seed: b.seed, ans: b.ans, al: b.al, tries: r.tries, day });
    const lines = [P.brand + ' · ' + t('hw.rHead'), t('hw.rHw', { title: H.title, teacher: H.teacher }), t('hw.rStudent', { name: r.name })].concat(reportLines(R, b.al));
    if (H.goal) lines.push(t(R.ok >= H.goal ? 'hw.rGoalMet' : 'hw.rGoalNot', { n: H.goal }));
    lines.push(t('hw.rTries', { k: r.tries }));
    if (H.due && day > H.due) lines.push(t('hw.rLate', { d: dayTxt(H.due) }));
    lines.push(t('report.date', { d: dateTxt(new Date()) }));
    const msg = lines.join('\n') + codeTail('r', code, 'hw.rLink', 'hw.rCode');
    const note = H.wa ? t('hw.sendDirect', { teacher: H.teacher }) : t(P.share === 'whatsapp' ? 'exam.sendNote' : 'exam.shareNote');
    return { html: `<p>${th('hw.sendBestNote')}</p>` + sendBlock(t('hw.sendBest'), note, msg, H.wa), msg };
  }
  function hwAfter(H, code, qs, ans, al, isBest, again) {
    const R = resultCard(qs, ans, H, al), r = hwRec(H), met = !H.goal || R.ok >= H.goal, back = () => hwAfter(H, code, qs, ans, al, isBest, true);
    if (!again) beep('end');
    show(`<section class="sky"><p class="mood">${esc(H.title)} · ${th('hw.tryN', { k: r.tries })}</p>${H.goal ? `<p style="margin:2px 0 4px" id="goal">${met ? `<b>${th('hw.goalMet')}</b>` : th('hw.goalNot', { g: H.goal, ok: R.ok })}</p>` : ''}${R.html}</section>
      <div class="lawn">${HILL}${r.tries > 1 ? `<p class="tip" id="bestl">${th(isBest ? 'hw.newBest' : 'hw.keptBest', { ok: r.best.ok, n: H.n })}</p>` : ''}<button type="button" class="btn pri" id="snd">${th('hw.sendBest')}</button>
      <div class="row2">${R.weak.length ? `<button type="button" class="btn ghost" id="prac">${th('hw.practiceFirst')}</button>` : ''}<button type="button" class="btn ghost${R.weak.length ? '' : ' one'}" id="again">${th('hw.retry')}</button></div></div>`, { pg: 'tab', tab: 'play' });
    bindResult(); $('snd').addEventListener('click', () => hwSend(H, code, back));
    if ($('prac')) $('prac').addEventListener('click', () => practice(R.weak, H.ops, 'practice', { label: t('hw.backToHw'), go: () => hwHome(H, code) }));
    $('again').addEventListener('click', () => hwPlay(H, code));
  }
  function hwSend(H, code, back) { const hs = hwSendParts(H); doc(th('hw.sendTitle'), hs.html, { back: back || (() => hwHome(H, code)) }); bindBlock(hs.msg, H.wa); }
  // öğretmen tarafı: gelen mesajlar (bir ya da birkaç tane) yapıştırılır
  const fillT = (tpl, v) => String(tpl).replace(/\{(\w+)\}/g, (m, k) => (v[k] !== undefined ? v[k] : m));
  // mesajdaki sonuç satırı koddan çıkan sonuçla aynı mı? (her dilin satır biçimiyle bakılır)
  function textEdited(chunk, sc, n) {
    const v = { ok: sc.ok, n, p: sc.pts, max: n * CT.PTS.g }; let seen = false;
    for (const l of Object.keys(CT_I18N)) { const tpl = CT_I18N[l].report.result, pre = tpl.split('{')[0]; if (pre && chunk.includes(pre)) { seen = true; if (chunk.includes(fillT(tpl, v))) return false; } }
    return seen;
  }
  function hwImport(text) {
    const re = /(?:#r-|\bR-)([0-9A-Za-z]+)/g; let m, prev = 0, added = 0, bad = 0, lastId = null;
    S.tr = S.tr || {};
    while ((m = re.exec(text))) {
      const chunk = text.slice(prev, m.index); prev = m.index + m[0].length;
      let R; try { R = CT.decodeHR(m[1]); } catch (e) { bad++; continue; }
      const sc = CT.hwScore(R.hw, R.seed, R.ans, R.al), edited = !R.valid || textEdited(chunk, sc, R.hw.n);
      const g = S.tr[R.hw.id] || (S.tr[R.hw.id] = { title: R.hw.title, items: {} });
      const k = lower(R.name), old = g.items[k]; let oldR = null;
      if (old) { try { oldR = CT.decodeHR(old.code); } catch (e) { oldR = null; } }
      if (!oldR || R.tries > oldR.tries || (R.tries === oldR.tries && R.day >= oldR.day)) g.items[k] = { code: m[1], edited };
      added++; lastId = R.hw.id;
    }
    save(); return { added, bad, lastId };
  }
  function classRows(g) {
    return Object.keys(g.items).map((k) => {
      const it = g.items[k]; let R; try { R = CT.decodeHR(it.code); } catch (e) { return null; }
      const sc = CT.hwScore(R.hw, R.seed, R.ans, R.al);
      return { k, R, sc, edited: it.edited || !R.valid, late: !!(R.hw.due && R.day > R.hw.due), met: !R.hw.goal || sc.ok >= R.hw.goal };
    }).filter(Boolean).sort((a, b) => b.sc.ok - a.sc.ok || b.sc.pts - a.sc.pts || a.R.name.localeCompare(b.R.name));
  }
  function classView(g, rows) {
    const H = rows[0].R.hw, met = rows.filter((x) => x.met).length, late = rows.filter((x) => x.late).length, ed = rows.some((x) => x.edited);
    const hard = {}, asked = {};
    rows.forEach((x) => { const seen = {}; x.sc.qs.forEach((q, i) => { const tr = CT.tierOf(x.sc.ans[i].res, x.sc.ans[i].ds, q, x.R.al); seen[q.key] = seen[q.key] || tr === 'r' || tr === 'y'; }); Object.keys(seen).forEach((k) => { asked[k] = (asked[k] || 0) + 1; if (seen[k]) hard[k] = (hard[k] || 0) + 1; }); });
    const top = Object.keys(hard).sort((a, b) => hard[b] - hard[a] || CT.easeOf(a) - CT.easeOf(b)).slice(0, 8);
    const stat = (k) => (!asked[k] ? '' : (hard[k] || 0) / asked[k] >= 0.5 ? 'r' : hard[k] ? 'y' : 'g'), T = new Set(H.tables);
    const grids = H.upTo ? tgrid(H.tables, H.upTo, stat) : regionGrids(H, stat, T);
    const state = (x) => [x.met ? '✓' : '–'].concat(x.late ? [t('hw.stLate')] : [], x.edited ? ['⚠'] : []).join(' ');
    return `<div class="card"><h2 style="margin-top:2px">${esc(g.title)}</h2><p class="muted">${esc(H.teacher)} · ${th('hw.itemLine', { n: H.n })}${H.goal ? ' · ' + th('hw.goalLine', { n: H.goal }) : ''}${H.due ? ' · ' + th('hw.msgDue', { d: dayTxt(H.due) }) : ''}</p>
      <p>${th('hw.summary', { k: rows.length, m: met, l: late })}</p>
      <table class="cmp"><thead><tr><th>${th('hw.colStudent')}</th><th>${th('hw.colOk')}</th><th>${th('hw.colPts')}</th><th>${th('hw.colTries')}</th><th>${th('hw.colState')}</th></tr></thead><tbody>
      ${rows.map((x) => `<tr><td><button type="button" class="lnk rowk" data-k="${esc(x.k)}" style="padding:0;min-height:32px">${esc(x.R.name)}</button></td><td>${x.sc.ok} / ${H.n}</td><td>${x.sc.pts}</td><td>${x.R.tries}</td><td class="${x.edited ? 'x' : x.met ? 'w' : ''}">${esc(state(x))}</td></tr>`).join('')}</tbody></table>
      <p class="note">${th('hw.stateKey')}${ed ? ' ' + th('hw.editedNote') : ''}</p></div>
      <div class="card"><h2 style="margin-top:2px">${th('hw.hard')}</h2>${top.length ? `<div class="tags">${top.map((k) => `<span>${esc(t('hw.hardLine', { f: kTxt(k), n: hard[k] }))}</span>`).join('')}</div>` : `<p>${th('hw.hardNone')}</p>`}
      <p class="rgt" style="margin-top:16px">${th('hw.classMap')}</p>${grids}
      <div class="legend"><span><i class="t-r"></i>${th('hw.lgMany')}</span><span><i class="t-y"></i>${th('hw.lgSome')}</span><span><i class="t-g"></i>${th('hw.lgFew')}</span></div></div>`;
  }
  function hwResults(selId, info) {
    const ids = Object.keys(S.tr || {}).filter((x) => Object.keys(S.tr[x].items).length), id = selId && ids.includes(selId) ? selId : ids[ids.length - 1];
    const rows = id ? classRows(S.tr[id]) : [];
    const msg = info ? t('hw.resAdded', { n: info.added }) + (info.bad ? ' ' + t('hw.resBad', { n: info.bad }) : '') : '';
    doc(th('hw.resTitle'), `<p>${th('hw.resPaste')}</p><textarea id="tx" rows="4" placeholder="${th('hw.resPh')}"></textarea><div class="err" id="err"></div>${msg ? `<p class="ok-line">${esc(msg)}</p>` : ''}<button type="button" class="btn pri" id="add">${th('hw.resAdd')}</button>
      ${ids.length > 1 ? `<div class="chips" id="hs">${ids.map((x) => `<button type="button" class="chip sm${x === id ? ' on' : ''}" data-id="${esc(x)}">${esc(S.tr[x].title)}</button>`).join('')}</div>` : ''}
      ${rows.length ? classView(S.tr[id], rows) + `<button type="button" class="lnk" id="clr">${th('hw.clear')}</button>` : `<p class="muted">${th('hw.resEmpty')}</p>`}`, { back: teacherHub });
    $('add').addEventListener('click', () => { const x = hwImport($('tx').value); if (!x.added) { $('err').textContent = t(x.bad ? 'code.errBad' : 'hw.resNone'); return; } hwResults(x.lastId, x); });
    if ($('hs')) $('hs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) hwResults(b.dataset.id); });
    document.querySelectorAll('.rowk').forEach((b) => b.addEventListener('click', () => { const x = rows.find((y) => y.k === b.dataset.k); if (x) hwStudent(x, () => hwResults(id)); }));
    if ($('clr')) $('clr').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.sure) { delete S.tr[id]; save(); hwResults(); } else { b.dataset.sure = '1'; b.textContent = t('hw.clearSure'); } });
  }
  function hwStudent(x, back) {
    const rc = resultCard(x.sc.qs, x.sc.ans, x.R.hw, x.R.al);
    doc(esc(x.R.name), `<p class="muted">${esc(x.R.hw.title)}</p>
      ${x.edited ? `<p class="late">${th('hw.editedOne')}</p>` : ''}${x.late ? `<p class="late">${th('hw.rLate', { d: dayTxt(x.R.hw.due) })}</p>` : ''}
      <p>${th('hw.rTries', { k: x.R.tries })} · ${th('hw.sentOn', { d: dayTxt(x.R.day) })}</p>${rc.html}<button type="button" class="btn ghost" id="bk">${th('hw.backList')}</button>`, { back });
    bindResult(); $('bk').addEventListener('click', back);
  }
  // sonuç bağlantısı doğrudan açılınca (öğretmen WhatsApp’taki bağlantıya dokundu)
  function hwResultOpen(code) {
    let R; try { R = CT.decodeHR(code); } catch (e) { return codeScreen(t('code.errBad')); }
    const sc = CT.hwScore(R.hw, R.seed, R.ans, R.al), x = { k: lower(R.name), R, sc, edited: !R.valid, late: !!(R.hw.due && R.day > R.hw.due), met: !R.hw.goal || sc.ok >= R.hw.goal };
    hwStudent(x, () => { hwImport('R-' + code); hwResults(R.hw.id, { added: 1, bad: 0 }); });
    $('bk').textContent = t('hw.addToList');
  }

  // ---------- yönlendirme ----------
  homeBtn.addEventListener('click', goBack);
  const route = () => { const h = location.hash || '', m = h.match(/^#d-([0-9A-Za-z]+)$/), o = h.match(/^#o-([0-9A-Za-z]+)$/), r = h.match(/^#r-([0-9A-Za-z]+)$/); if (m) openCode(m[1]); else if (o) hwOpen(o[1]); else if (r) hwResultOpen(r[1]); else home(); };
  window.addEventListener('hashchange', route);
  // mağaza uygulaması (Android): geri tuşu açık kutuyu kapatır; tur sürüyorsa önce sorar; başka ekrandan bir öncekine ya da Oyna’ya döner; Oyna’da uygulamadan çıkar
  try {
    const capApp = plug('App');
    if (capApp && capApp.addListener) capApp.addListener('appStateChange', (s) => { if (s && s.isActive) updCheck(); }); // arka planda bekleyen uygulamaya dönülünce
    if (capApp && capApp.addListener) capApp.addListener('backButton', () => {
      const cancel = document.querySelector('.ovl [data-cancel]'); if (cancel) { cancel.click(); return; }
      if (!atHome) goBack(); else if (capApp.exitApp) capApp.exitApp();
    });
  } catch (e) { /* tarayıcıda App eklentisi yoktur */ }
  $('deco').innerHTML = DECO; LANG = pickLang(); applyLook(); applyLang(); route();
  updCheck();
  remSchedule(); // hatırlatma açıksa önümüzdeki günler yeniden kurulur (dil ve o günün tekrarı hesaba katılır)
  // testler için
  window.CT_APP = { welcome, statusOf, histFrom, summary, dailyKeys, t, get S() { return S; } };
}
