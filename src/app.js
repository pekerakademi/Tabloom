// Çarpım tablosu oyunu — arayüz. Bütün metinler dil dosyalarından (CT_I18N) gelir; burada görünür metin yazılmaz.
{
  'use strict';
  const P = CT_PROFILES[typeof CT_PROFILE !== 'undefined' ? CT_PROFILE : 'web'];
  const N_EXAM = 20, N_DUEL = 15, BATCH = 5;
  const RANK = { r: 0, y: 1, h: 2, n: 3, g: 4 };
  const RANGE = { 1: '1–10 × 1–10', 2: '1–10 × 11–20', 3: '11–20 × 1–10', 4: '11–20 × 11–20' };
  const app = document.getElementById('app'), homeBtn = document.getElementById('homeBtn'), langSel = document.getElementById('langSel');
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------- kayıt (yalnız bu cihazda) ----------
  const today = () => { const d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
  let S = {}; try { S = JSON.parse(localStorage.getItem(P.storageKey)) || {}; } catch (e) { S = {}; }
  if (!S || typeof S !== 'object') S = {};
  if (!S.f || typeof S.f !== 'object') S.f = {};
  // eski kayıtları yeni biçime taşı: [kademe, süre, gün]
  (() => {
    const T = today(), valid = new Set(CT.KEYS);
    Object.keys(S.f).forEach((k) => {
      const h = (Array.isArray(S.f[k]) ? S.f[k] : []).filter(Array.isArray).map((e) => [typeof e[0] === 'number' ? CT.tierOf(e[0], e[1], CT.limits(k, 'x')) : e[0], +e[1] || 0, typeof e[2] === 'number' ? e[2] : T]).filter((e) => 'ghyr'.includes(e[0]));
      if (valid.has(k) && h.length) S.f[k] = h.slice(-6); else delete S.f[k];
    });
  })();
  const save = () => { try { localStorage.setItem(P.storageKey, JSON.stringify(S)); } catch (e) { /* kayıt yoksa da oyun çalışır */ } };
  const record = (k, tier, ds) => { const h = S.f[k] || []; h.push([tier, ds, today()]); S.f[k] = h.slice(-6); };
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
  function applyLang() {
    document.documentElement.lang = LANG; document.documentElement.dir = CT_I18N[LANG].meta.dir || 'ltr';
    document.title = P.brand + ' · ' + t('app.title');
    $('logo').innerHTML = MARK + '<span>' + esc(P.brand.slice(0, P.brandSplit || 0)) + '<b>' + esc(P.brand.slice(P.brandSplit || 0)) + '</b></span>'; homeBtn.textContent = t('app.home');
    // alt bilgi (yalnız ana sayfada görünür): yayıncı, iletişim, gizlilik; web sürümünde indirme bağlantısı
    $('foot').innerHTML = esc(P.fullName) + ' · ' + esc(P.publisher) + '<br>' + `<a href="mailto:${esc(P.contact)}">${esc(P.contact)}</a> · <a href="${esc(P.privacyUrl)}" target="_blank" rel="noopener" data-ext>${th('app.privacy')}</a>` + (P.showGet && P.downloadUrl ? ` · <a href="${esc(P.downloadUrl)}" target="_blank" rel="noopener">${th('app.getApp')}</a>` : '');
    const langs = P.langs.filter((l) => CT_I18N[l]);
    langSel.hidden = langs.length < 2; langSel.setAttribute('aria-label', t('app.lang'));
    langSel.innerHTML = langs.map((l) => `<option value="${l}"${l === LANG ? ' selected' : ''}>${esc(CT_I18N[l].meta.name)}</option>`).join('');
  }
  langSel.addEventListener('change', () => { LANG = langSel.value; S.lang = LANG; save(); applyLang(); remSchedule(); home(); });

  // ---------- kullanıcılar (24.12.2026): aynı cihazda oynayan kardeşler ----------
  // S her zaman oynayan kullanıcının kaydıdır. Birden çok kullanıcı varsa S.us = [{ id, nm (rumuz), d (oynamayanın kaydı) }], S.uid oynayan.
  // Dil, ses, titreşim, hatırlatma ve öğretmen kayıtları cihazındır; aşağıdaki alanlar kullanıcıya aittir.
  const UK = ['f', 'warm', 'name', 'daily', 'hw', 'upTo', 'tables', 'ops', 'regions', 'view', 'bigOpen'], U_MAX = 6;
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
    save();
  }
  function removeUser(id) {
    if (!multi()) return;
    if (id === S.uid) switchUser(S.us.find((u) => u.id !== id).id);
    S.us = S.us.filter((u) => u.id !== id);
    if (S.us.length < 2) { S.name = S.us[0].nm; delete S.us; delete S.uid; }
    save();
  }
  // “Kim oynuyor?” satırı: yalnız birden çok kullanıcı varsa; full ise (ana sayfa) ekleme ve düzenleme de görünür
  const ubar = (full) => (multi() ? `<div class="ubar" id="ubar"><span class="muted" id="uq">${th('usr.who')}</span>${full ? `<button type="button" class="lnk" id="uedit">${th('usr.edit')}</button>` : ''}<div class="chips" role="group" aria-labelledby="uq">${S.us.map((u) => `<button type="button" class="chip${u.id === S.uid ? ' on' : ''}" data-u="${esc(u.id)}" aria-pressed="${u.id === S.uid}">${esc(u.nm)}</button>`).join('')}${full && S.us.length < U_MAX ? `<button type="button" class="chip" id="uadd" aria-label="${th('usr.add')}">+</button>` : ''}</div></div>` : '');
  function bindUbar(redraw) {
    if (!$('ubar')) return;
    $('ubar').querySelectorAll('[data-u]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.u !== S.uid) { switchUser(b.dataset.u); redraw(); } }));
  }
  function addUser() {
    const one = !multi(), seen = Object.keys(S.f).length;
    show(`<h2>${th('usr.add')}</h2><p>${th('usr.addText')}</p><div class="card">${one ? nameField('u0', S.name, seen ? 'usr.first' : 'usr.firstNew') : ''}${nameField('u1', '', 'usr.second')}
      <p class="note">${th('set.nameNote2')}</p><div class="err" id="err"></div><button type="button" class="btn" id="go">${th('usr.create')}</button></div>`);
    $('go').addEventListener('click', () => {
      const a = one ? CT.cleanName($('u0').value) : '', b = CT.cleanName($('u1').value);
      if (!b || (one && !a)) return ($('err').textContent = t(one ? 'duel.errNames' : 'usr.errEmpty'));
      if (one ? lower(a) === lower(b) : uFind(b)) return ($('err').textContent = t('usr.errSame'));
      if (one) { S.us = [{ id: newId(), nm: a }]; S.uid = S.us[0].id; S.name = a; }
      const u = { id: newId(), nm: b, d: { f: {}, name: b } };
      S.us.push(u); switchUser(u.id); remSchedule(); home();
    });
  }
  function usersScreen() {
    show(`<h2>${th('usr.title')}</h2><p>${th('usr.text')}</p><div class="card">${S.us.map((u, i) => `<div class="urow"><input type="text" data-n="${esc(u.id)}" maxlength="18" autocomplete="off" value="${esc(u.nm)}" aria-label="${th('usr.nameN', { n: i + 1 })}"><button type="button" class="lnk" data-del="${esc(u.id)}">${th('usr.del')}</button></div>`).join('')}
      <div class="err" id="err"></div><button type="button" class="btn" id="go">${th('usr.save')}</button></div>${S.us.length < U_MAX ? `<button type="button" class="btn ghost" id="uadd">${th('usr.add')}</button>` : ''}`);
    $('go').addEventListener('click', () => {
      const v = [...document.querySelectorAll('[data-n]')].map((x) => [x.dataset.n, CT.cleanName(x.value)]);
      if (v.some((x) => !x[1])) return ($('err').textContent = t('usr.errEmpty'));
      if (new Set(v.map((x) => lower(x[1]))).size < v.length) return ($('err').textContent = t('usr.errSame'));
      v.forEach(([id, nm]) => { const u = S.us.find((x) => x.id === id); u.nm = nm; if (id === S.uid) S.name = nm; else if (u.d) u.d.name = nm; });
      save(); home();
    });
    document.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = '1'; b.textContent = t('usr.delSure'); return; } removeUser(b.dataset.del); remSchedule(); if (multi()) usersScreen(); else home(); }));
    if ($('uadd')) $('uadd').addEventListener('click', addUser);
  }
  // kurulum ekranlarında ad alanı: birden çok kullanıcı varsa yazmak yerine kullanıcı seçilir
  const whoField = (id, val, label) => (multi() ? ubar() + `<input type="hidden" id="${id}" value="${esc(uName())}">` : nameField(id, val, label));

  // ---------- ekran ----------
  // guard: sınav, rövanş ve ödev turu sürerken ana sayfaya ya da geri tuşuyla çıkmadan önce sorulur
  let nav = 0, keyH = null, atHome = false, guard = false, pausedMs = 0;
  const show = (html, withHome = true) => { nav++; keyH = null; atHome = false; guard = false; app.innerHTML = html; homeBtn.hidden = !withHome; $('foot').hidden = true; window.scrollTo(0, 0); };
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
  // Tablolarım: her tablo bir düğme; üstünde hedefteki işlem sayısı, altında işlemlerin renkleri
  const tkeys = (n, M) => Array.from({ length: M }, (x, i) => CT.key(n, i + 1));
  const tMet = (n, M, stat) => tkeys(n, M).filter((k) => CT.meets(stat(k), k)).length;
  const strip = (n, M, stat) => '<span class="strip" aria-hidden="true">' + tkeys(n, M).map((k) => { const s = stat(k); return `<i class="${s ? 't-' + s : ''}"></i>`; }).join('') + '</span>';
  const tile = (n, M, stat) => `<button type="button" class="tt" data-t="${n}"><span class="tl"><b>${esc(tName(n))}</b><span class="cnt">${tMet(n, M, stat)}/${M}</span></span>${strip(n, M, stat)}</button>`;
  const upSeg = (id, M) => `<div class="chips seg" id="${id}" role="group" aria-label="${th('set.upToLabel')}">${CT.UPTO.map((m) => `<button type="button" class="chip sm${m === M ? ' on' : ''}" data-m="${m}" aria-pressed="${m === M}">${esc(upToTxt(m))}</button>`).join('')}</div>`;
  const bindSeg = (id, onPick) => $(id).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; document.querySelectorAll('#' + id + ' .chip').forEach((c) => setOn(c, c === b)); onPick(+b.dataset.m); });
  function tablesBlock(stat, M, openBig) {
    const small = CT.TABLES.filter((n) => n <= 10), big = CT.TABLES.filter((n) => n > 10);
    return `<p class="rgt">${th('tbl.small')}</p><div class="tgrid">${small.map((n) => tile(n, M, stat)).join('')}</div>
      <details id="bigd"${openBig ? ' open' : ''}><summary>${th('tbl.big')}</summary><div class="tgrid">${big.map((n) => tile(n, M, stat)).join('')}</div></details>`;
  }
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
  const colorsBox = (kind) => `<details class="colors"><summary>${th('tbl.colors')}</summary>${legendRow(kind || 'status')}${rulesNote()}</details>`;
  const rulesBox = () => `<details><summary>${th('rules.summary')}</summary><p class="note">${th('rules.points')} ${th('rules.times')} ${th('rules.tie')}</p></details>`;

  // ---------- seçim: tablolar, kaça kadar, soru türleri ----------
  const setOn = (el, on) => { el.classList.toggle('on', on); el.setAttribute('aria-pressed', on); };
  const chipsHTML = (id, items, on) => `<div class="chips" id="${id}">` + items.map(([v, txt]) => `<button type="button" class="chip${on.includes(v) ? ' on' : ''}" data-v="${v}" aria-pressed="${on.includes(v)}">${esc(txt)}</button>`).join('') + '</div>';
  function bindChips(id, onChange) { $(id).addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) { setOn(b, !b.classList.contains('on')); if (onChange) onChange(); } }); }
  const chipVals = (id) => [...document.querySelectorAll('#' + id + ' .chip.on:not([hidden])')].map((b) => b.dataset.v);
  const PRESETS = [['2-5', '2–5'], ['6-9', '6–9'], ['2-10', '2–10'], ['11-15', '11–15'], ['16-20', '16–20'], ['all', null]];
  const selHTML = (st) => `<span class="l">${th('set.tables')}</span>${chipsHTML('tb', CT.TABLES.map((x) => [String(x), String(x)]), st.tables.map(String))}
    <div class="chips" id="pre" style="margin-top:8px">${PRESETS.map(([p, txt]) => `<button type="button" class="chip sm" data-p="${p}">${txt ? esc(txt) : th('set.all')}</button>`).join('')}</div>
    <span class="l">${th('set.upToLabel')}</span>${upSeg('ut', st.upTo)}
    <span class="l">${th('set.ops')}</span>${chipsHTML('op', CT.OPS.map((o) => [o, t('set.op.' + o)]), st.ops)}`;
  let selM = 10; // kurulum ekranında seçili “kaça kadar”
  const readSel = () => ({ upTo: selM, tables: chipVals('tb').map(Number), ops: chipVals('op') });
  const checkSel = (s) => (!s.tables.length || !s.ops.length ? t('set.errTable') : '');
  // özet satırı + Değiştir: seçim kapalı durur, Başla düğmesi üstte kalır; açık ise seçim hemen görünür (öğretmen ödevi)
  function selBlock(st, open) {
    selM = st.upTo;
    return `<span class="l">${th('set.sel')}</span><p class="selsum"><span id="ssum">${esc(setTxt(st))}</span>${open ? '' : ` <button type="button" class="lnk" id="schg">${th('set.change')}</button>`}</p><div id="spanel"${open ? '' : ' hidden'}>${selHTML(st)}</div>`;
  }
  function bindSel() {
    const upd = () => { const s = readSel(); $('ssum').textContent = s.tables.length && s.ops.length ? setTxt(s) : '—'; };
    bindChips('tb', upd); bindChips('op', upd);
    bindSeg('ut', (m) => { selM = m; upd(); });
    $('pre').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; const p = b.dataset.p, [a, z] = p === 'all' ? [1, 20] : p.split('-').map(Number); document.querySelectorAll('#tb .chip').forEach((c) => setOn(c, +c.dataset.v >= a && +c.dataset.v <= z)); upd(); });
    if ($('schg')) $('schg').addEventListener('click', () => { $('spanel').hidden = false; $('schg').hidden = true; });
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
  // qs: sorular; o: { top, who, al (yazma payı), warm (ısınma: yönerge sayının üstünde durur), why (ısınmada tuşların altındaki not), prog (ilerleme çubuğu), guard (çıkmadan önce sor), onAnswer(q, a), onDone(ans) }
  function play(qs, o) {
    let i = 0, typed = '', t0 = 0, lock = false; const ans = [];
    const draw = () => {
      const q = qs[i];
      show(`<div class="qtop"><span>${esc(o.top ? o.top(i) : t('play.q') + ' ' + (i + 1) + ' / ' + qs.length)}</span>${o.who ? `<b>${esc(o.who)}</b>` : ''}</div><div class="bar"><i style="width:${(o.prog === undefined ? i / qs.length : o.prog) * 100}%"></i></div>${o.warm ? `<p class="task">${th('warm.task')}</p>` : ''}
        <div class="q" id="q" aria-live="polite">${q.parts.map((p) => (p === null ? '<span class="slot" id="slot">&nbsp;</span>' : esc(partTxt(p)))).join(' ')}</div>
        <div class="fb" id="fb"></div><div class="hint" id="hint" hidden></div><button type="button" class="btn" id="nextBtn" hidden>${th('play.next')}</button>
        <div class="keys" id="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<button type="button" class="key" data-k="${d}">${d}</button>`).join('')}<button type="button" class="key del" data-k="del" aria-label="${th('play.del')}">${th('play.del')}</button><button type="button" class="key" data-k="0">0</button><button type="button" class="key ok" data-k="ok">${th('play.ok')}</button></div>
        ${o.warm ? `<p class="note why">${esc(o.why)}</p>` : `<button type="button" class="lnk skip" id="skip">${th('play.skip')}</button>`}`);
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
      if (res === 1) { slot.classList.add('ok'); fb.className = 'fb ' + (tier === 'y' ? 'mid' : 'ok'); fb.textContent = t(tier === 'g' ? 'play.fbG' : tier === 'h' ? 'play.fbH' : 'play.fbY') + ' +' + CT.PTS[tier]; }
      else { slot.classList.add('no'); slot.textContent = q.ans; fb.className = 'fb no'; fb.textContent = res === 2 ? t('play.fbSkip', { a: q.ans }) : t('play.fbWrong', { v: typed, a: q.ans }); }
      if (res !== 1 || tier === 'y') { // yanlıştan ya da uzun süren cevaptan sonra strateji ipucu; “Devam”la geçilir
        $('hint').innerHTML = `<b>${th('play.hintTitle')}</b> ${esc(hintTxt(CT.hintOf(q)))}`; $('hint').hidden = false;
        $('keys').classList.add('dim'); $('nextBtn').hidden = false; $('nextBtn').addEventListener('click', advance);
        if ($('skip')) $('skip').hidden = true;
        keyH = (k) => { if (k === 'ok') advance(); };
      } else setTimeout(advance, 650);
    };
    draw();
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
  // alone: Ayarlar'dan yapılan ölçüm; ardından soru gelmez, ana sayfaya dönülür
  function warmReady(a, go, alone) {
    show(`<h2>${th(alone ? 'warm.doneTitle' : 'warm.readyTitle')}</h2>${alone ? '' : `<p>${th('warm.next')}</p>`}<p class="muted">${a === null ? th('warm.notDone') : a ? th('warm.added', { s: sec(a) }) : th('warm.none')}</p><button type="button" class="btn" id="go">${th(alone ? 'app.home' : 'warm.go')}</button>`);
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
  const rewarm = () => warm(uName(), (a) => { keepWarm(a); warmReady(a, home, true); });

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

  // ---------- ana sayfa ----------
  // sıra: günün tekrarı, sınav ve rövanş, zorlandıklarım, kod/öğretmen/paylaş; sonra Tablolarım; en altta ayarlar ve alt bilgi
  function home() {
    const wk = weakKeys(), seen = Object.keys(S.f).length, dk = dailyKeys(), doneToday = S.daily && S.daily.day === today(), M = viewM();
    const bigSeen = Object.keys(S.f).some((k) => CT.pair(k)[1] > 10);
    show(`<h1>${th('app.title')}</h1>${multi() ? ubar(true) : `<p class="muted" style="margin-top:0">${th('app.intro')}</p><button type="button" class="chip sm" id="uadd">+ ${th('usr.add')}</button>`}
      ${dk.length ? `<div class="card daily"><div><h2>${th('daily.title')}</h2><p class="${doneToday ? 'ok-line' : 'muted'}">${doneToday ? th('daily.done') : th('daily.desc', { n: dk.length })}</p></div><button type="button" class="btn${doneToday ? ' ghost' : ' gold'}" id="daily">${th(doneToday ? 'daily.again' : 'daily.start')}</button></div>` : ''}
      <div class="row2 tiles"><button type="button" class="btn" id="exam">${th('mode.exam')}<small>${th('mode.examSub', { n: N_EXAM })}</small></button><button type="button" class="btn" id="duel">${th('mode.duel')}<small>${th('mode.duelSub', { n: N_DUEL })}</small></button></div>
      ${wk.length ? `<button type="button" class="btn gold" id="prac">${th('map.practice')} <small>${th('map.practiceCount', { n: wk.length })}</small></button>` : ''}
      <div class="row2"><button type="button" class="btn ghost" id="code">${th('mode.code')}</button><button type="button" class="btn ghost" id="tch">${th('hw.hubTitle')}</button></div>
      ${appLink() ? `<p style="text-align:center;margin:4px 0 0"><button type="button" class="lnk" id="shr">${th('shareApp.btn')}</button></p>` : ''}
      <div class="card" id="tbc"><div class="thead"><h2>${th('tbl.mine')}</h2>${upSeg('hm10', M)}</div><p class="note" style="margin-top:0">${th('tbl.tap')}</p>
      <div id="tblist">${tablesBlock(statusOf, M, M === 20 || bigSeen || S.bigOpen)}</div>
      ${seen ? '' : `<p class="note">${th('map.empty')}</p>`}${colorsBox()}
      <button type="button" class="lnk" id="full">${th('tbl.full')}</button>
      ${seen ? `<br><button type="button" class="lnk" id="move">${th('map.move')}</button><br><button type="button" class="lnk" id="reset">${th('map.reset')}</button>` : ''}</div>
      ${prefsCard()}`, false);
    atHome = true; $('foot').hidden = false;
    bindUbar(home); if ($('uadd')) $('uadd').addEventListener('click', addUser); if ($('uedit')) $('uedit').addEventListener('click', usersScreen);
    const bindTiles = () => { $('tblist').querySelectorAll('.tt').forEach((b) => b.addEventListener('click', () => tablePage(+b.dataset.t))); const d = $('bigd'); if (d) d.addEventListener('toggle', () => { S.bigOpen = d.open; save(); }); };
    bindTiles();
    bindSeg('hm10', (m) => { S.view = m; save(); const open = $('bigd') && $('bigd').open; $('tblist').innerHTML = tablesBlock(statusOf, m, open || m === 20); bindTiles(); });
    if ($('daily')) $('daily').addEventListener('click', () => practice(dk, lastSettings().ops, 'daily'));
    $('exam').addEventListener('click', () => examSetup()); $('duel').addEventListener('click', duelSetup); $('code').addEventListener('click', () => codeScreen());
    if ($('prac')) $('prac').addEventListener('click', () => practice(wk, lastSettings().ops, 'practice'));
    $('full').addEventListener('click', () => fullView());
    if ($('move')) $('move').addEventListener('click', moveScreen);
    $('tch').addEventListener('click', teacherHub);
    if ($('shr')) $('shr').addEventListener('click', shareApp);
    if ($('reset')) $('reset').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.sure) { S.f = {}; S.daily = null; save(); home(); } else { b.dataset.sure = '1'; b.textContent = t('map.resetSure'); } });
    bindPrefs();
  }
  // ayarlar: ses, titreşim (cihaz destekliyorsa), günlük hatırlatma (yalnız mağaza uygulamasında)
  const prefChip = (k, label, on) => `<button type="button" class="chip pref${on ? ' on' : ''}" data-k="${k}" aria-pressed="${on}">${esc(label)} · ${th(on ? 'pref.on' : 'pref.off')}</button>`;
  const prefsCard = () => `<div class="card" id="prefs"><h2 style="margin-top:2px">${th('pref.title')}</h2><div class="chips">${prefChip('snd', t('pref.snd'), sndOn())}${canVib() ? prefChip('vib', t('pref.vib'), vibOn()) : ''}${LN() ? prefChip('rem', t('pref.rem'), !!S.rem) : ''}</div>
    ${LN() ? `<div id="remRow"${S.rem ? '' : ' hidden'}><label class="l" for="remT">${th('pref.time')}</label><input type="time" id="remT" value="${esc(remTime())}"><p class="note">${th('pref.remNote')}</p></div><p class="err" id="remErr"></p>` : ''}
    ${warmSaved() ? `<p class="note" style="margin:10px 0 0">${S.warm.a ? th('pref.warmNow', { s: sec(S.warm.a) }) : th('warm.none')}</p><button type="button" class="lnk" id="rewarm">${th('pref.rewarm')}</button>` : ''}</div>`;
  function bindPrefs() {
    const redraw = () => { $('prefs').outerHTML = prefsCard(); bindPrefs(); };
    $('prefs').querySelectorAll('.pref').forEach((b) => b.addEventListener('click', async () => {
      const k = b.dataset.k;
      if (k === 'snd') { S.snd = !sndOn(); save(); beep('ok'); return redraw(); }
      if (k === 'vib') { S.vib = !vibOn(); save(); buzz(); return redraw(); }
      if (k === 'rem') {
        if (S.rem) { S.rem = false; save(); await remSchedule(); return redraw(); }
        const ok = await remEnable(); redraw(); if (!ok && $('remErr')) $('remErr').textContent = t('pref.denied');
      }
    }));
    if ($('rewarm')) $('rewarm').addEventListener('click', rewarm);
    if ($('remT')) $('remT').addEventListener('change', (e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) { S.remT = e.target.value; save(); remSchedule(); } });
  }

  // ---------- bir tablonun sayfası: işlemler, Çalış, Sınav ----------
  function tablePage(n, M) {
    M = CT.UPTO.includes(M) ? M : viewM();
    const ks = tkeys(n, M), met = tMet(n, M, statusOf), byRank = (k) => (statusOf(k) ? RANK[statusOf(k)] : 2.5);
    const todo = ks.filter((k) => !CT.meets(statusOf(k), k)).sort((a, b) => byRank(a) - byRank(b) || CT.easeOf(a) - CT.easeOf(b));
    const facts = ks.map((k, i) => { const s = statusOf(k); return `<div class="tf${s ? ' t-' + s : ''}"><span>${n} ${esc(opSym('x'))} ${i + 1}</span><b>${n * (i + 1)}</b></div>`; }).join('');
    const prev = n > 2 ? n - 1 : null, next = n < 20 ? n + 1 : null;
    show(`<h2>${esc(tLong(n))}</h2><p class="muted" style="margin-top:0">${th('tbl.onTarget', { n: met, m: M })}</p>${upSeg('tp10', M)}
      <div class="tfacts" style="grid-template-rows:repeat(${M / 2},auto)">${facts}</div>
      <div class="row2 tiles"><button type="button" class="btn gold" id="tpr">${th('tbl.practice')}<small>${todo.length ? th('tbl.practiceSub', { n: todo.length }) : th('tbl.practiceAll')}</small></button><button type="button" class="btn" id="tex">${th('tbl.exam')}<small>${th('tbl.examSub', { n: N_EXAM })}</small></button></div>
      ${colorsBox()}
      <div class="row2 pn">${prev ? `<button type="button" class="lnk" id="tprev">‹ ${esc(tName(prev))}</button>` : '<span></span>'}${next ? `<button type="button" class="lnk" id="tnext" style="text-align:right">${esc(tName(next))} ›</button>` : '<span></span>'}</div>
      <button type="button" class="btn ghost" id="tbk">${th('tbl.back')}</button>`);
    bindSeg('tp10', (m) => { S.view = m; save(); tablePage(n, m); });
    const back = { label: t('tbl.back') + ' · ' + tName(n), go: () => tablePage(n, M) };
    $('tpr').addEventListener('click', () => practice(todo.length ? todo : ks.slice().sort((a, b) => CT.easeOf(a) - CT.easeOf(b)), lastSettings().ops, 'practice', back));
    $('tex').addEventListener('click', () => examSetup({ upTo: M, tables: [n], ops: lastSettings().ops }));
    if ($('tprev')) $('tprev').addEventListener('click', () => tablePage(prev, M));
    if ($('tnext')) $('tnext').addEventListener('click', () => tablePage(next, M));
    $('tbk').addEventListener('click', home);
  }
  // 20 × 20 tablonun tamamı (renkler); satır başına dokununca o tablo açılır
  function fullView() {
    show(`<h2>${th('tbl.fullTitle')}</h2><p class="note">${th('tbl.fullNote')}</p><div class="card">${fullGrid(statusOf, true)}${legend('status')}</div><button type="button" class="btn ghost" id="tbk">${th('tbl.back')}</button>`);
    document.querySelectorAll('.fg .rh').forEach((b) => b.addEventListener('click', () => tablePage(+b.dataset.t, 20)));
    $('tbk').addEventListener('click', home);
  }

  // ---------- sınav ----------
  // pre: tablo sayfasından gelen hazır seçim (ör. yalnız 7’ler, 10’a kadar)
  function examSetup(pre) {
    const st = pre || lastSettings();
    show(`<h2>${th('exam.title')}</h2><p class="muted">${th('exam.desc', { n: N_EXAM })}</p>
      <div class="card">${whoField('nm', S.name, 'set.name')}${multi() ? '' : `<p class="note">${th('set.nameNote')}</p>`}${selBlock(st, false)}<div class="err" id="err"></div><button type="button" class="btn" id="go">${th('set.start')}</button></div>${rulesBox()}`);
    bindSel(); bindUbar(() => examSetup(pre));
    $('go').addEventListener('click', () => {
      const s = readSel(), nm = CT.cleanName($('nm').value), bad = checkSel(s);
      if (bad) { $('err').textContent = bad; $('spanel').hidden = false; return; }
      S.name = nm; keep(s); save();
      ensureWarm((al) => { const qs = CT.makeSet(newSeed(), s, N_EXAM); play(qs, { who: nm, al, guard: true, onAnswer: recorder(al), onDone: (ans) => { save(); examResult(qs, ans, s, nm, al); } }); });
    });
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
    const chip = (x, c) => `<span style="background:var(${c});color:${x === 'h' ? 'var(--calcInk)' : x === 'y' ? 'var(--slowInk)' : '#fff'}">${th('tier.' + x)} ${cnt[x]}</span>`;
    const tag = (k, n) => `<span>${esc(kTxt(k))}${n > 1 ? ' (' + th('exam.times', { n }) + ')' : ''}</span>`;
    const html = `<div class="big">${ok}<span class="of"> ${th('exam.correct', { n: qs.length })}</span></div>
      <div class="tiers">${chip('g', '--ok')}${chip('h', '--calc')}${chip('y', '--slow')}${chip('r', '--bad')}</div><p class="muted" style="margin-top:4px">${th('exam.points', { p: pts, max: maxP })}${al ? ' · ' + th('exam.warmNote', { s: sec(al) }) : ''}</p>
      <div class="card"><h2 style="margin-top:2px">${th('exam.thisExam')}</h2>${grids}${legend('tier')}
      ${redK.length ? `<p style="margin-top:14px"><b>${th('exam.redo')}</b></p><div class="tags">${redK.map((k) => tag(k, red[k])).join('')}</div>` : ''}
      ${slowK.length ? `<p style="margin-top:12px"><b>${th('exam.faster')}</b></p><div class="tags">${slowK.map((k) => tag(k, 1)).join('')}</div>` : ''}
      ${memoK.length ? `<p style="margin-top:12px"><b>${th('exam.memo')}</b> <span class="muted">${th('exam.memoNote')}</span></p><div class="tags">${memoK.map((k) => tag(k, 1)).join('')}</div>` : ''}
      ${!weak.length ? `<p style="margin-top:12px">${th('exam.allGood')}</p>` : ''}</div>`;
    return { html, weak, cnt, ok, pts, maxP, red, redK, slowK, memoK, n: qs.length };
  }
  // sonuç mesajının ortak satırları
  function reportLines(R, al) {
    const list = (ks) => (ks.length ? ks.map(kTxt).join(', ') : t('report.none'));
    const redList = R.redK.length ? R.redK.map((k) => kTxt(k) + (R.red[k] > 1 ? ' (' + t('exam.times', { n: R.red[k] }) + ')' : '')).join(', ') : t('report.none');
    return [t('report.result', { ok: R.ok, n: R.n, p: R.pts, max: R.maxP }), t('report.tiers', R.cnt), t('report.redo', { list: redList }), t('report.slow', { list: list(R.slowK) }), t('report.memo', { list: list(R.memoK) })].concat(al ? [t('report.warm', { s: sec(al) })] : []);
  }
  const moodKey = (ok, n) => (ok >= n * 0.9 ? 'exam.msgHigh' : ok >= n * 0.7 ? 'exam.msgMid' : 'exam.msgLow');
  function examResult(qs, ans, s, nm, al) {
    const R = resultCard(qs, ans, s, al);
    const msg = [P.brand + ' · ' + t('report.head'), t('report.nick', { name: nm || '—' }), setTxt(s)].concat(reportLines(R, al), [t('report.date', { d: dateTxt(new Date()) })]).join('\n') + getLine();
    show(`<p class="muted" style="margin-bottom:0">${th(moodKey(R.ok, R.n))}</p>${R.html}
      ${R.weak.length ? `<button type="button" class="btn gold" id="prac">${th('exam.practice')} <small>${th('exam.practiceSub', { n: R.weak.length, b: Math.min(BATCH, R.weak.length) })}</small></button>` : ''}
      ${sendBlock(t('exam.share'), t(P.share === 'whatsapp' ? 'exam.sendNote' : 'exam.shareNote'), msg)}
      <div class="row2"><button type="button" class="btn ghost" id="again">${th('exam.again')}</button><button type="button" class="btn ghost" id="hm">${th('app.home')}</button></div>`);
    bindBlock(msg); beep('end');
    if ($('prac')) $('prac').addEventListener('click', () => practice(R.weak, s.ops, 'practice'));
    $('again').addEventListener('click', () => examSetup(s)); $('hm').addEventListener('click', home);
  }

  // ---------- çalışma ve günün tekrarı: 5’erli turlar; her işlem hedefine ulaşana kadar ----------
  // doğru ama hedefin altında kalan işlem en çok üç kez sorulur
  function practice(keys, ops, kind, back) {
    const rest = keys.slice();
    ensureWarm((al) => {
      const round = () => {
        const batch = rest.splice(0, BATCH), total = batch.length, queue = batch.map((k) => ({ k, n: 0 })).sort(() => Math.random() - 0.5); let done = 0;
        const label = t(kind === 'daily' ? 'daily.label' : 'practice.label');
        const step = () => {
          if (!queue.length) {
            save(); beep('end');
            if (kind === 'daily') { S.daily = { day: today() }; save(); remSchedule(); show(`<h2>${th('daily.endTitle')}</h2><p>${th('daily.endText')}</p><button type="button" class="btn" id="hm">${th('app.home')}</button><button type="button" class="btn ghost" id="ex">${th('practice.toExam')}</button>`); }
            else show(`<h2>${th('practice.endTitle', { n: total })}</h2><p>${th('practice.updated')} ${rest.length ? th('practice.more', { n: rest.length }) : th('practice.noMore')}</p>
              ${back ? `<button type="button" class="btn gold" id="bk">${esc(back.label)}</button>` : ''}${rest.length ? `<button type="button" class="btn ${back ? 'ghost' : 'gold'}" id="nx">${th('practice.next', { n: Math.min(BATCH, rest.length) })}</button>` : ''}<button type="button" class="btn${back ? ' ghost' : ''}" id="hm">${th('app.home')}</button>${back ? '' : `<button type="button" class="btn ghost" id="ex">${th('practice.toExam')}</button>`}`);
            if ($('bk')) $('bk').addEventListener('click', back.go); if ($('nx')) $('nx').addEventListener('click', round); $('hm').addEventListener('click', home); if ($('ex')) $('ex').addEventListener('click', () => examSetup()); return;
          }
          const it = queue.shift(), q = CT.makeOne(newSeed(), it.k, ops);
          play([q], { al, who: uName(), top: () => t('practice.progress', { label, d: done, n: total }),
            onAnswer: (q2, a) => { const x = CT.tierOf(a.res, a.ds, q2, al); record(it.k, x, a.ds); it.n++; const st = statusOf(it.k); if (CT.meets(st, it.k) || st === 'n' || (a.res === 1 && it.n >= 3)) done++; else queue.splice(Math.min(2, queue.length), 0, it); }, onDone: step });
          const bar = document.querySelector('.bar i'); if (bar) bar.style.width = (done / total) * 100 + '%';
        };
        step();
      };
      round();
    });
  }

  // ---------- rövanş ----------
  function duelSetup() {
    const st = lastSettings();
    show(`<h2>${th('duel.title')}</h2><p class="muted">${th('duel.desc', { n: N_DUEL })}</p>
      <div class="card"><span class="l" style="margin-top:0">${th('duel.how')}</span>${chipsHTML('wh', [['uzak', t('duel.remote')], ['yakin', t('duel.near')]], ['uzak'])}
      ${whoField('n0', S.name, 'set.name')}<div id="n1box" hidden>${nameField('n1', multi() ? S.us.find((u) => u.id !== S.uid).nm : '', 'set.name2')}</div>
      <p class="note">${th('set.nameNote2')}</p>${selBlock(st, false)}<div class="err" id="err"></div><button type="button" class="btn" id="go">${th('set.start')}</button></div>${rulesBox()}`);
    bindSel(); bindUbar(duelSetup);
    $('wh').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; $('wh').querySelectorAll('.chip').forEach((c) => setOn(c, c === b)); $('n1box').hidden = b.dataset.v !== 'yakin'; });
    $('go').addEventListener('click', () => {
      const s = readSel(), near = chipVals('wh')[0] === 'yakin', a = CT.cleanName($('n0').value), b = CT.cleanName($('n1').value), bad = checkSel(s);
      if (bad) { $('spanel').hidden = false; return ($('err').textContent = bad); }
      if (!a || (near && !b)) return ($('err').textContent = t(near ? 'duel.errNames' : 'duel.errName'));
      if (near && lower(a) === lower(b)) return ($('err').textContent = t('duel.errSame'));
      S.name = a; keep(s); save();
      const D = { upTo: s.upTo, tables: s.tables, ops: s.ops, n: N_DUEL, names: [a, near ? b : ''], wins: [0, 0], al: near ? [null, null] : [0, 0], last: null, cur: null };
      if (near) nearRound(D, 0); else playAndInvite(D, 0);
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
    let msg, head;
    const series = t('duel.msgSeries', { a: D.names[0], w0: D.wins[0], w1: D.wins[1], b: D.names[1] });
    if (D.cur) {
      head = `<div class="big">${CT.total(myAns, qs, al[me])}</div><p class="muted">${th('duel.myPoints', { ok: myAns.filter((x) => x.res === 1).length, n: D.n })}</p><h2>${th('duel.invite')}</h2><p>${th('duel.inviteText')}</p>`;
      msg = t('duel.msgInvite', { name: D.names[me], set: setTxt(D), n: D.n }) + (D.last ? '\n' + series : '') + inv.tail;
    } else {
      const lq = qsOf(D, D.last.seed), a0 = CT.ansDec(D.last.a[0]), a1 = CT.ansDec(D.last.a[1]), w = CT.winner(a0, a1, lq, al);
      head = `<h2>${th('duel.sendResult')}</h2><p>${th('duel.sendResultText', { name: other })}</p>`;
      msg = t('duel.msgResult', { a: D.names[0], s0: CT.total(a0, lq, al[0]), s1: CT.total(a1, lq, al[1]), b: D.names[1] }) + (w === null ? t('duel.msgTie') : t('duel.msgWon', { name: D.names[w] })) + '\n' + series + (P.pageUrl ? '\n' + t('duel.msgResultLink') : '') + inv.tail;
    }
    show(`${head}${sendBtn('wa', t(P.share === 'whatsapp' ? 'duel.sendWa' : 'duel.share'), msg, '')}
      <button type="button" class="btn ghost" id="cp">${th('duel.copy')}</button><div class="codebox" id="cb">${esc(msg)}</div>
      <p class="note">${th('duel.sendNote')}</p><button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`);
    bindSend('wa', msg, '', $('cb'));
    $('cp').addEventListener('click', () => copyText(msg, $('cp'), $('cb')));
    $('hm').addEventListener('click', home);
  }
  // davet mesajı (#d- ya da D-) ya da tablo kodu (T1-) yapıştırma
  function codeScreen(err) {
    show(`<h2>${th('code.title')}</h2><p>${th('code.text')}</p><textarea id="tx" rows="5" placeholder="${th('code.ph')}"></textarea><div class="err" id="err">${err ? esc(err) : ''}</div><button type="button" class="btn" id="go">${th('code.open')}</button>`);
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
    show(`<h2>${th('duel.invited', { name: from })}</h2><p>${th('duel.invitedText', { set: setTxt(D), n: D.n, name: from })}</p>${lastBlock(D)}
      <div class="card">${D.names[me] ? `<p style="margin:0">${th('duel.you')} <b>${esc(D.names[me])}</b></p>${mine ? '' : ubar()}` : whoField('nm', S.name, 'set.name')}${rulesBox()}<div class="err" id="err"></div><button type="button" class="btn" id="go">${th('set.start')}</button></div>`);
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
  // uzaktan rövanşta bir turun sonucu; me: bu cihazdaki oyuncu (bilinmiyorsa null)
  function duelResult(D, me) {
    const a0 = CT.ansDec(D.last.a[0]), a1 = CT.ansDec(D.last.a[1]), qs = qsOf(D, D.last.seed);
    const btns = me === null
      ? D.names.map((n, i) => `<button type="button" class="btn" data-me="${i}">${th('duel.startAs', { name: n })}</button>`).join('')
      : `<button type="button" class="btn gold" id="rv">${th('duel.rematch')}</button><button type="button" class="btn ghost" id="snd">${th('duel.onlyResult')}</button>`;
    show(`${resultHead(D, a0, a1, qs)}<div class="card">${cmpTable(qs, a0, a1, D)}</div>${btns}<button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`); if (me !== null) beep('end');
    if (me === null) document.querySelectorAll('[data-me]').forEach((b) => b.addEventListener('click', () => { const m = +b.dataset.me, u = uFind(D.names[m]); if (u) switchUser(u.id); S.name = D.names[m]; save(); playAndInvite(D, m); }));
    else { $('rv').addEventListener('click', () => playAndInvite(D, me)); $('snd').addEventListener('click', () => share(D, me)); }
    $('hm').addEventListener('click', home);
  }
  // aynı telefonda: first önce oynar, telefon diğerine geçer; ikinci oyuncu ilk turunda kendi ısınmasını yapar
  function nearRound(D, first) {
    const second = 1 - first, ans = [];
    const needWarm = (idx, cb) => { if (D.al[idx] !== null && D.al[idx] !== undefined) return cb(); const u = idx === 1 && uFind(D.names[1]); if (u && u.d && u.d.warm && typeof u.d.warm.a === 'number') { D.al[1] = u.d.warm.a; return cb(); } if (idx === 0) ensureWarm((a) => { D.al[0] = a; cb(); }); else warm(D.names[1], (a) => { D.al[1] = a || 0; warmReady(a, cb); }); };
    const seed = newSeed(), qs = qsOf(D, seed);
    const turn = (idx, then) => needWarm(idx, () => play(qs, { who: D.names[idx], al: D.al[idx], guard: true, top: (i) => t('duel.label') + ' · ' + (i + 1) + ' / ' + qs.length, onDone: (a) => { ans[idx] = a; then(); } }));
    turn(first, () => {
      show(`<h2>${th('duel.nextPlayer', { name: D.names[second] })}</h2><p>${th('duel.handoff', { name: D.names[first] })}</p><button type="button" class="btn" id="go">${th('duel.ready')}</button>`, false);
      $('go').addEventListener('click', () => turn(second, () => {
        const w = CT.winner(ans[0], ans[1], qs, alOf(D)); if (w !== null) D.wins[w]++;
        show(`${resultHead(D, ans[0], ans[1], qs)}<div class="card">${cmpTable(qs, ans[0], ans[1], D)}</div>
          <button type="button" class="btn gold" id="rv">${th('duel.rematchNear', { name: D.names[second] })}</button><button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`); beep('end');
        $('rv').addEventListener('click', () => nearRound(D, second)); $('hm').addEventListener('click', home);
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
    show(`<h2>${th('move.title')}</h2><p>${th('move.text')}</p><div class="codebox" id="cb">${esc(code)}</div>
      <button type="button" class="btn ghost" id="cp">${th('move.copy')}</button>${sendBlock(t('move.send'), t(P.share === 'whatsapp' ? 'exam.sendNote' : 'exam.shareNote'), msg)}
      <div class="card"><h2 style="margin-top:2px">${th('move.loadTitle')}</h2><p class="muted">${th('move.loadText')}</p><textarea id="tx" rows="4" placeholder="${th('code.ph')}"></textarea><div class="err" id="err"></div>
      <div class="row2"><button type="button" class="btn ghost" id="vw">${th('move.view')}</button><button type="button" class="btn" id="ld">${th('move.load')}</button></div></div>`);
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
    show(`<h2>${th('move.viewTitle')}</h2><p class="muted">${th('move.viewDate', { d: dayTxt(p.day) })}</p><p>${th('move.counts', cnt)}</p>
      <div class="card">${fullGrid(stat, false)}${legend('status')}<p class="note">${th('move.viewNote')}</p></div>${offerLoad ? `<button type="button" class="btn" id="ld">${th('move.load')}</button>` : ''}`);
    if ($('ld')) $('ld').addEventListener('click', () => confirmLoad(p));
  }
  function confirmLoad(p) {
    show(`<h2>${th('move.loadTitle')}</h2>${ubar()}<p>${th('move.sure')}</p><button type="button" class="btn" id="yes">${th('move.yes')}</button><button type="button" class="btn ghost" id="no">${th('app.home')}</button>`);
    bindUbar(() => confirmLoad(p));
    $('yes').addEventListener('click', () => { S.f = {}; Object.keys(p.sum).forEach((k) => { S.f[k] = histFrom(p.sum[k]); }); save(); show(`<h2>${th('move.loaded')}</h2><button type="button" class="btn" id="hm">${th('app.home')}</button>`); $('hm').addEventListener('click', home); });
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
    show(`<h2>${th('shareApp.btn')}</h2><p>${th('shareApp.text')}</p>${sendBlock(t('shareApp.btn'), t(P.share === 'whatsapp' ? 'exam.sendNote' : 'exam.shareNote'), msg)}
      <button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`);
    bindBlock(msg); $('hm').addEventListener('click', home);
  }
  function teacherHub() {
    const list = (S.tw || []).slice().reverse();
    show(`<h2>${th('hw.hubTitle')}</h2><p>${th('hw.hubText')}</p>
      <button type="button" class="btn" id="new">${th('hw.new')}</button><button type="button" class="btn ghost" id="res">${th('hw.results')}</button>
      ${list.length ? `<h2>${th('hw.mine')}</h2>` + list.map((h) => `<div class="card hwi"><b>${esc(h.title)}</b><p class="muted" style="margin:2px 0 8px">${th('hw.itemLine', { n: h.n })}${h.due ? ' · ' + th('hw.msgDue', { d: dayTxt(h.due) }) : ''}</p>
        <div class="row2"><button type="button" class="btn ghost" data-share="${esc(h.code)}">${th('hw.resend')}</button><button type="button" class="btn ghost" data-res="${esc(h.id)}">${th('hw.seeResults')}</button></div></div>`).join('') : ''}`);
    $('new').addEventListener('click', hwCreate); $('res').addEventListener('click', () => hwResults());
    document.querySelectorAll('[data-share]').forEach((b) => b.addEventListener('click', () => { try { hwShare(CT.decodeHW(b.dataset.share), b.dataset.share); } catch (e) { /* bozuk kayıt */ } }));
    document.querySelectorAll('[data-res]').forEach((b) => b.addEventListener('click', () => hwResults(b.dataset.res)));
  }
  function hwCreate() {
    const st = lastSettings(); let n = 20, goal = 0.8;
    show(`<h2>${th('hw.createTitle')}</h2>
      <div class="card"><label class="l" for="tn" style="margin-top:0">${th('hw.teacherName')}</label><input type="text" id="tn" maxlength="30" autocomplete="off" value="${esc(S.tname || '')}" placeholder="${th('hw.teacherPh')}">
      <label class="l" for="tt">${th('hw.title')}</label><input type="text" id="tt" maxlength="40" autocomplete="off" placeholder="${th('hw.titlePh')}">
      ${selBlock(st, true)}
      <span class="l">${th('hw.count')}</span>${chipsHTML('cn', CT.HW_N.map((x) => [String(x), String(x)]), [String(n)])}
      <span class="l">${th('hw.goal')}</span><div class="chips" id="gl"></div>
      <label class="l" for="du">${th('hw.due')}</label><input type="date" id="du" min="${inputFromDay(today())}">
      <label class="l" for="tw">${th('hw.wa')}</label><input type="tel" id="tw" inputmode="tel" maxlength="20" autocomplete="off" value="${esc(S.twa || '')}" placeholder="${th('hw.waPh')}"><p class="note">${th('hw.waNote')}</p>
      <div class="err" id="err"></div><button type="button" class="btn" id="go">${th('hw.create')}</button></div>`);
    bindSel();
    const drawGoals = () => { $('gl').innerHTML = HW_GOALS.map((g) => `<button type="button" class="chip${g === goal ? ' on' : ''}" data-g="${g}" aria-pressed="${g === goal}">${g ? th('hw.goalN', { n: Math.round(g * n) }) : th('hw.goalNone')}</button>`).join(''); };
    drawGoals();
    $('cn').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; n = +b.dataset.v; document.querySelectorAll('#cn .chip').forEach((c) => setOn(c, c === b)); drawGoals(); });
    $('gl').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (!b) return; goal = +b.dataset.g; drawGoals(); });
    $('go').addEventListener('click', () => {
      const s = readSel(), bad = checkSel(s), tn = CT.cleanText($('tn').value, 30), tt = CT.cleanText($('tt').value, 40), waRaw = $('tw').value.trim(), wa = CT.cleanPhone(waRaw), due = dayFromInput($('du').value);
      const err = bad || (!tn ? t('hw.errTeacher') : !tt ? t('hw.errTitle') : waRaw && !wa ? t('hw.errWa') : due && due < today() ? t('hw.errDue') : '');
      if (err) { $('err').textContent = err; return; }
      const H = { id: newId(), upTo: s.upTo, tables: s.tables, ops: s.ops, n, goal: Math.round(goal * n), due, made: today(), title: tt, teacher: tn, wa };
      const code = CT.encodeHW(H);
      S.tname = tn; S.twa = wa; keep(s); S.tw = (S.tw || []).concat([{ id: H.id, code, title: tt, n, due }]).slice(-30); save();
      hwShare(H, code);
    });
  }
  function hwShare(H, code) {
    const lines = [t('hw.msgInvite', { teacher: H.teacher, title: H.title }), t('hw.msgSet', { set: setTxt(H), n: H.n })];
    if (H.due) lines.push(t('hw.msgDue', { d: dayTxt(H.due) }));
    if (H.goal) lines.push(t('hw.goalLine', { n: H.goal }));
    const msg = lines.join('\n') + codeTail('o', code, 'hw.msgOpen');
    show(`<h2>${th('hw.readyTitle')}</h2><p>${th('hw.readyText')}</p>${sendBlock(t('hw.sendClass'), t(P.share === 'whatsapp' ? 'hw.sendClassNote' : 'exam.shareNote'), msg)}
      <button type="button" class="btn ghost" id="hub">${th('hw.hubTitle')}</button>`);
    bindBlock(msg); $('hub').addEventListener('click', teacherHub);
  }
  // öğrenci tarafı
  function hwOpen(code) { let H; try { H = CT.decodeHW(code); } catch (e) { return codeScreen(t('code.errBad')); } hwHome(H, code); }
  function hwHome(H, code) {
    const rec = (S.hw && S.hw[H.id]) || { tries: 0, best: null, name: '' }, b = rec.best, late = H.due && today() > H.due;
    show(`<p class="muted" style="margin-bottom:0">${th('hw.studentTitle', { teacher: H.teacher })}</p><h1>${esc(H.title)}</h1>${ubar()}
      <div class="card"><p style="margin-top:0">${esc(setTxt(H))} · ${th('hw.itemLine', { n: H.n })}</p>
      ${H.due ? `<p class="${late ? 'late' : 'muted'}">${late ? th('hw.lateLine', { d: dayTxt(H.due) }) : th('hw.msgDue', { d: dayTxt(H.due) })}</p>` : ''}
      ${H.goal ? `<p>${th('hw.goalLine', { n: H.goal })}</p>` : ''}
      ${b ? `<p class="ok-line">${th('hw.best', { ok: b.ok, n: H.n, p: b.pts, k: rec.tries })}</p>` : ''}
      <label class="l" for="nm">${th('hw.nameLabel')}</label><input type="text" id="nm" maxlength="18" autocomplete="off" value="${esc(rec.name || S.name || '')}" placeholder="${th('set.namePh')}"><p class="note">${th('hw.nameNote')}</p>
      <div class="err" id="err"></div><button type="button" class="btn" id="go">${th(b ? 'hw.retry' : 'hw.start')}</button>
      ${b ? `<button type="button" class="btn wa" id="snd">${th('hw.sendBest')}</button>` : ''}</div>`);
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
    return { html: `<h2>${th('hw.sendTitle')}</h2><p class="muted">${th('hw.sendBestNote')}</p>` + sendBlock(t('hw.sendBest'), note, msg, H.wa), msg };
  }
  function hwAfter(H, code, qs, ans, al, isBest) {
    const R = resultCard(qs, ans, H, al), r = hwRec(H), met = !H.goal || R.ok >= H.goal, hs = hwSendParts(H);
    beep('end');
    show(`<p class="muted" style="margin-bottom:0">${esc(H.title)} · ${th('hw.tryN', { k: r.tries })}</p>${R.html}
      <div class="card">${H.goal ? `<p style="margin-top:0"><b>${met ? th('hw.goalMet') : th('hw.goalNot', { g: H.goal, ok: R.ok })}</b></p>` : ''}
      ${r.tries > 1 ? `<p class="muted">${th(isBest ? 'hw.newBest' : 'hw.keptBest', { ok: r.best.ok, n: H.n })}</p>` : ''}
      ${R.weak.length ? `<button type="button" class="btn ${met ? 'ghost' : 'gold'}" id="prac">${th('hw.practiceFirst')} <small>${th('exam.practiceSub', { n: R.weak.length, b: Math.min(BATCH, R.weak.length) })}</small></button>` : ''}
      <button type="button" class="btn ghost" id="again">${th('hw.retry')}</button></div>
      ${hs.html}<button type="button" class="btn ghost" id="hm">${th('app.home')}</button>`);
    bindBlock(hs.msg, H.wa);
    if ($('prac')) $('prac').addEventListener('click', () => practice(R.weak, H.ops, 'practice', { label: t('hw.backToHw'), go: () => hwHome(H, code) }));
    $('again').addEventListener('click', () => hwPlay(H, code)); $('hm').addEventListener('click', home);
  }
  function hwSend(H, code) {
    const hs = hwSendParts(H);
    show(`<p class="muted" style="margin-bottom:0">${esc(H.title)}</p>${hs.html}<button type="button" class="btn ghost" id="bk">${th('hw.backToHw')}</button>`);
    bindBlock(hs.msg, H.wa); $('bk').addEventListener('click', () => hwHome(H, code));
  }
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
    show(`<h2>${th('hw.resTitle')}</h2>
      <div class="card"><p style="margin-top:0">${th('hw.resPaste')}</p><textarea id="tx" rows="4" placeholder="${th('hw.resPh')}"></textarea><div class="err" id="err"></div>${msg ? `<p class="ok-line">${esc(msg)}</p>` : ''}<button type="button" class="btn" id="add">${th('hw.resAdd')}</button></div>
      ${ids.length > 1 ? `<div class="chips" id="hs">${ids.map((x) => `<button type="button" class="chip sm${x === id ? ' on' : ''}" data-id="${esc(x)}">${esc(S.tr[x].title)}</button>`).join('')}</div>` : ''}
      ${rows.length ? classView(S.tr[id], rows) + `<button type="button" class="lnk" id="clr">${th('hw.clear')}</button>` : `<p class="muted">${th('hw.resEmpty')}</p>`}
      <button type="button" class="btn ghost" id="hub">${th('hw.hubTitle')}</button>`);
    $('add').addEventListener('click', () => { const x = hwImport($('tx').value); if (!x.added) { $('err').textContent = t(x.bad ? 'code.errBad' : 'hw.resNone'); return; } hwResults(x.lastId, x); });
    if ($('hs')) $('hs').addEventListener('click', (e) => { const b = e.target.closest('.chip'); if (b) hwResults(b.dataset.id); });
    document.querySelectorAll('.rowk').forEach((b) => b.addEventListener('click', () => { const x = rows.find((y) => y.k === b.dataset.k); if (x) hwStudent(x, () => hwResults(id)); }));
    if ($('clr')) $('clr').addEventListener('click', (e) => { const b = e.currentTarget; if (b.dataset.sure) { delete S.tr[id]; save(); hwResults(); } else { b.dataset.sure = '1'; b.textContent = t('hw.clearSure'); } });
    $('hub').addEventListener('click', teacherHub);
  }
  function hwStudent(x, back) {
    const rc = resultCard(x.sc.qs, x.sc.ans, x.R.hw, x.R.al);
    show(`<p class="muted" style="margin-bottom:0">${esc(x.R.hw.title)}</p><h2>${esc(x.R.name)}</h2>
      ${x.edited ? `<p class="late">${th('hw.editedOne')}</p>` : ''}${x.late ? `<p class="late">${th('hw.rLate', { d: dayTxt(x.R.hw.due) })}</p>` : ''}
      <p>${th('hw.rTries', { k: x.R.tries })} · ${th('hw.sentOn', { d: dayTxt(x.R.day) })}</p>${rc.html}<button type="button" class="btn ghost" id="bk">${th('hw.backList')}</button>`);
    $('bk').addEventListener('click', back);
  }
  // sonuç bağlantısı doğrudan açılınca (öğretmen WhatsApp’taki bağlantıya dokundu)
  function hwResultOpen(code) {
    let R; try { R = CT.decodeHR(code); } catch (e) { return codeScreen(t('code.errBad')); }
    const sc = CT.hwScore(R.hw, R.seed, R.ans, R.al), x = { k: lower(R.name), R, sc, edited: !R.valid, late: !!(R.hw.due && R.day > R.hw.due), met: !R.hw.goal || sc.ok >= R.hw.goal };
    hwStudent(x, () => { hwImport('R-' + code); hwResults(R.hw.id, { added: 1, bad: 0 }); });
    $('bk').textContent = t('hw.addToList');
  }

  // ---------- yönlendirme ----------
  homeBtn.addEventListener('click', () => leave(home));
  const route = () => { const h = location.hash || '', m = h.match(/^#d-([0-9A-Za-z]+)$/), o = h.match(/^#o-([0-9A-Za-z]+)$/), r = h.match(/^#r-([0-9A-Za-z]+)$/); if (m) openCode(m[1]); else if (o) hwOpen(o[1]); else if (r) hwResultOpen(r[1]); else home(); };
  window.addEventListener('hashchange', route);
  // mağaza uygulaması (Android): geri tuşu açık kutuyu kapatır; tur sürüyorsa önce sorar; başka ekrandan ana sayfaya döner; ana sayfada uygulamadan çıkar
  try {
    const capApp = plug('App');
    if (capApp && capApp.addListener) capApp.addListener('backButton', () => {
      const cancel = document.querySelector('.ovl [data-cancel]'); if (cancel) { cancel.click(); return; }
      if (!atHome) leave(home); else if (capApp.exitApp) capApp.exitApp();
    });
  } catch (e) { /* tarayıcıda App eklentisi yoktur */ }
  LANG = pickLang(); applyLang(); route();
  remSchedule(); // hatırlatma açıksa önümüzdeki günler yeniden kurulur (dil ve o günün tekrarı hesaba katılır)
  // testler için
  window.CT_APP = { statusOf, histFrom, summary, dailyKeys, t, get S() { return S; } };
}
