# Tanıtım videosu ve mağaza görselleri için uygulama ekranlarını çeker (gerçek uygulama, dist/www). Çıktı: <klasör>/<dil>/*.png ve dokunma.json
#   node build.js && python3 store/play/video/cek.py <klasör>
import json, pathlib, sys
from playwright.sync_api import sync_playwright
U = 'file://' + str(pathlib.Path(__file__).resolve().parents[3] / 'dist/www/index.html'); OUT = pathlib.Path(sys.argv[1])
W, H = 390, 800
NAMES = {'tr': ('Yıldız', 'Roket', 'Minik'), 'en': ('Star', 'Rocket', 'Tiny')}
SEED = """([lang, names, look, tone]) => { const T = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5), f = {};
  'gggggggggg,gggggggngg,gggghggngg,gggggggggg,gggggnhggg,ggggnghrgg,ggggnghgng,gghgnrgn_g,gggggggggg'.split(',').forEach((r, i) => [...r].forEach((s, j) => { const a = Math.min(i + 2, j + 1), b = Math.max(i + 2, j + 1), k = a + 'x' + b; if (s === '_' || f[k]) return; f[k] = s === 'g' ? [['g', 20, T - 5], ['g', 20, T - 3]] : s === 'n' ? [['g', 20, T - 1]] : [[s, 60, T - 1]]; }));
  localStorage.setItem('pk-carpim-v1', JSON.stringify({ lang, f, name: names[0], warm: { day: T, a: 0, k: 3 }, vis: { 2: T - 1, 3: T - 1, 4: T - 1, 5: T - 1, 10: T - 1 }, look, tone, tables: [6, 9], upTo: 10, ops: ['x', 'e', 'd'], us: [{ id: 'a', nm: names[0] }, { id: 'b', nm: names[1], d: { f: {}, name: names[1] } }, { id: 'c', nm: names[2], d: { f: {}, name: names[2] } }], uid: 'a' })); }"""
FIND = """([a1, b1, a2, b2]) => { for (let s = 1; s < 4e6; s++) { const q = CT.makeSet(s, { upTo: 10, tables: [7, 8], ops: ['x', 'e', 'd'] }, 20); const m = (p, a, b) => p[0] === a && p[1] === 'x' && p[2] === b && p[4] === null; if (m(q[0].parts, a1, b1) && m(q[1].parts, a2, b2)) return s; } return 0; }"""
with sync_playwright() as p:
    b = p.chromium.launch()
    for lang in ('tr', 'en'):
        d = OUT / lang; d.mkdir(parents=True, exist_ok=True); taps = {}
        pg = b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=3, locale='tr-TR' if lang == 'tr' else 'en-US').new_page()
        def shot(n): pg.wait_for_timeout(90); pg.screenshot(path=str(d / (n + '.png')))
        def tap(n, sel): r = pg.locator(sel).first.bounding_box(); taps[n] = [round((r['x'] + r['width'] / 2) / W, 4), round((r['y'] + r['height'] / 2) / H, 4)]; pg.click(sel)
        def start(look='f', tone='l'): pg.goto(U); pg.evaluate(SEED, [lang, NAMES[lang], look, tone]); pg.goto(U); pg.wait_for_timeout(350); pg.evaluate('document.fonts.ready')
        start(); seed = pg.evaluate(FIND, [7, 8, 8, 6]); print(lang, 'soru dizisi', seed)
        pg.add_style_tag(content='*{transition:none!important}'); shot('oyna')
        tap('sinav', '#exam'); shot('sec0'); tap('t7', '.pk[data-v="7"]'); shot('sec1'); tap('t8', '.pk[data-v="8"]'); shot('sec2')
        pg.evaluate(f'Math.random = () => ({seed} + 0.5) / 4294967295'); tap('basla', '#go'); shot('s0')
        tap('k5', '.key[data-k="5"]'); shot('s1'); tap('k6', '.key[data-k="6"]'); shot('s2'); pg.wait_for_timeout(400); tap('ok', '.key[data-k="ok"]'); shot('s3')
        pg.wait_for_timeout(900); shot('y0'); print(pg.inner_text('#q').replace('\n', ' ')); tap('k4', '.key[data-k="4"]'); shot('y1'); pg.click('.key[data-k="6"]'); shot('y2'); pg.click('.key[data-k="ok"]'); shot('y3'); taps['devam'] = [0.5, 0.9]
        start(); pg.click('#tabs [data-tab=tables]'); pg.click('.tt[data-t="7"]'); pg.click('#tlrn')
        for _ in range(6): pg.click('#add'); pg.wait_for_timeout(120)
        pg.wait_for_timeout(600); shot('buyut')
        start(); pg.evaluate('Math.random = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })()'); pg.click('#bee'); pg.click('#go')
        for _ in range(4):
            x, y = [int(v) for v in __import__('re').findall(r'\d+', pg.inner_text('#q'))[:2]]; pg.click(f'.bo[data-v="{x * y}"]'); pg.wait_for_timeout(450)
        shot('ari')
        start(); tap('c7', '.garden g[data-t="7"]'); shot('yedi'); start(); pg.click('#tabs [data-tab=tables]'); shot('tablolar'); pg.click('#tabs [data-tab=user]'); shot('kullanici')
        start('f', 'd'); shot('gece'); start('c', 'l'); shot('klasik'); start(); pg.click('#tabs [data-tab=prefs]'); shot('ayarlar')
        # öğretmen: sınıf sonuçları (örnek öğrenciler, cevaplar kodla üretilir)
        msg = pg.evaluate("""(lang) => { const T = Math.floor(Date.now() / 864e5), hw = { id: 'ornek1', upTo: 10, tables: [6, 7, 8, 9], ops: ['x', 'e', 'd'], n: 20, goal: 16, due: 0, made: T, title: lang === 'tr' ? '4-B' : 'Class 4B', teacher: lang === 'tr' ? 'Öğretmen' : 'Teacher', wa: '' };
          const st = lang === 'tr' ? [['Defne', 19], ['Kaan', 18], ['Mira', 17], ['Ege', 16], ['Asya', 14]] : [['Mia', 19], ['Leo', 18], ['Ava', 17], ['Noah', 16], ['Emma', 14]];
          return st.map(([name, ok], i) => { const seed = 100 + i, qs = CT.makeSet(seed, hw, 20), bad = new Set(qs.map((q, j) => [CT.easeOf(q.key), j]).sort((a, b) => b[0] - a[0]).slice(0, 20 - ok).map((x) => x[1]));
            return 'R-' + CT.encodeHR({ hw, name, seed, ans: CT.ansEnc(qs.map((q, j) => (bad.has(j) ? { res: 0, ds: 45, v: '1' } : { res: 1, ds: 14 + (i * 7 + j * 5) % 14, v: String(q.ans) }))), al: 0, tries: 1 + i % 2, day: T }); }).join('\\n\\n'); }""", lang)
        pg.click('#tch'); pg.click('#res'); pg.fill('#tx', msg); pg.click('#add'); pg.wait_for_timeout(100)
        pg.evaluate("() => { document.querySelectorAll('#tx,#add,#err').forEach((x) => x.remove()); document.querySelector('#app > p').remove(); const c = document.querySelector('#app .card'); c.style.border = 0; c.style.margin = 0; c.style.padding = 0; document.activeElement && document.activeElement.blur(); }"); shot('sinif')
        # tablet (600 × 1080): mağazanın tablet görselleri için dört ekran
        tb = b.new_context(viewport={'width': 600, 'height': 1080}, device_scale_factor=2.5, locale='tr-TR' if lang == 'tr' else 'en-US').new_page(); tb.goto(U); tb.evaluate(SEED, [lang, NAMES[lang], 'f', 'l']); tb.goto(U); tb.wait_for_timeout(350)
        ts = lambda n: (tb.wait_for_timeout(100), tb.screenshot(path=str(d / f'tab-{n}.png')))
        ts('oyna'); tb.click('#tabs [data-tab=tables]'); ts('tablolar'); tb.click('#tabs [data-tab=play]'); tb.click('#exam'); tb.click('.pk[data-v="7"]'); tb.click('.pk[data-v="8"]'); ts('sec2'); tb.evaluate(f'Math.random = () => ({seed} + 0.5) / 4294967295'); tb.click('#go')
        for k in ('5', '6', 'ok'): tb.click(f'.key[data-k="{k}"]')
        ts('s3')
        (d / 'dokunma.json').write_text(json.dumps(taps)); print(taps)
    b.close()
