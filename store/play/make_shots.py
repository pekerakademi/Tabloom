# Times Tabloom · Play Store telefon ekran görüntüleri (1080×1920, 9:16)
#   node build.js && python3 store/play/make_shots.py
# Mağaza sürümü (dist/www) açılır; Capacitor eklentileri taklit edilir, örnek bir öğrencinin ilerlemesi yüklenir.
# Çıktı: store/play/tr/01-…png … ve store/play/en/01-…png … (mağazadaki sıra: soru, sonuç, ana sayfa, tablolarım, 7’ler, 20×20, öğretmen, rövanş)
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[2]
STORE = (ROOT / 'dist/www/index.html').as_uri()
OUT = ROOT / 'store/play'
W, H, DPR = 360, 640, 3

MOCK = """window.Capacitor = { Plugins: {
  App: { addListener: () => Promise.resolve({ remove() {} }), exitApp: () => {} },
  Share: { share: () => Promise.resolve({}) },
  Haptics: { vibrate: () => Promise.resolve() },
  LocalNotifications: {
    checkPermissions: () => Promise.resolve({ display: 'granted' }), requestPermissions: () => Promise.resolve({ display: 'granted' }),
    schedule: (o) => Promise.resolve({ notifications: o.notifications.map((n) => ({ id: n.id })) }), cancel: () => Promise.resolve()
  }
} };"""

# Örnek öğrenci: kolay işlemler ezberde, 6–9'lar karışık, 11'ler başlamış.
SEED = """(lang) => {
  const T = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const small = CT.KEYS.filter((k) => CT.pair(k)[1] <= 10).sort((a, b) => CT.easeOf(a) - CT.easeOf(b));
  const f = {}; const n = small.length;
  small.forEach((k, i) => {
    const p = i / n, j = (CT.pair(k)[0] * 7 + CT.pair(k)[1] * 3) % 10, easy = CT.pair(k).some((v) => v === 1 || v === 2 || v === 10);
    if (easy || p < 0.52) f[k] = [['g', 18, T - 4], ['g', 15, T - 2]];
    else if (p < 0.68) f[k] = j < 6 ? [['g', 20, T - 1]] : [['h', 38, T - 1]];
    else if (p < 0.84) f[k] = j < 3 ? [['g', 22, T - 3], ['g', 20, T - 1]] : j < 7 ? [['h', 41, T - 1]] : [['y', 75, T - 1]];
    else if (p < 0.95) f[k] = j < 4 ? [['h', 45, T - 1]] : j < 8 ? [['y', 82, T - 1]] : [['r', 0, T - 1]];
  });
  [1, 2, 3, 4, 5, 6, 7, 8, 10].forEach((m) => { f[CT.key(m, 11)] = m < 6 || m === 10 ? [['g', 20, T - 3], ['g', 18, T - 1]] : [['h', 44, T - 1]]; });
  [2, 3, 5].forEach((m) => { f[CT.key(m, 12)] = [['h', 50, T - 1]]; });
  const S = { f, lang, snd: true, vib: true, rem: true, remT: '18:00', view: 10, upTo: 10, tables: [2, 3, 4, 5, 6, 7, 8, 9, 10], ops: ['x'], warm: { day: T, a: 0 } };
  localStorage.setItem('pk-carpim-v1', JSON.stringify(S));
}"""

# Öğretmen ekranı için örnek sınıf: 7'ler ve 8'ler ödevi, beş öğrencinin sonuç kodu (takma adlar)
CLASS = """(lang) => {
  const T = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5);
  const H = { id: 'demo7x', upTo: 10, tables: [7, 8], ops: ['x'], n: 20, goal: 16, due: T + 2,
    title: lang === 'tr' ? '7’ler ve 8’ler' : '7s and 8s', teacher: 'Peker Hoca' };
  const kids = lang === 'tr'
    ? [['Ela', 20, 2, 0, 2], ['Kerem', 19, 4, 1, 1], ['Defne', 18, 3, 2, 2], ['Mert', 17, 6, 2, 3], ['Zeynep', 15, 5, 3, 1]]
    : [['Mia', 20, 2, 0, 2], ['Leo', 19, 4, 1, 1], ['Ava', 18, 3, 2, 2], ['Noah', 17, 6, 2, 3], ['Emma', 15, 5, 3, 1]];
  return kids.map(([name, ok, calc, slow, tries], s) => {
    const seed = 7919 * (s + 3), qs = CT.makeSet(seed, H, H.n);
    const ans = qs.map((q, i) => {
      if (i >= ok) return { res: 0, ds: 60 };
      if (i < calc) return { res: 1, ds: Math.round((q.e + q.h) / 2) };
      if (i < calc + slow) return { res: 1, ds: q.h + 25 };
      return { res: 1, ds: Math.max(8, q.e - 6) };
    });
    const order = qs.map((q, i) => i).sort((a, b) => ((a * 37 + s * 11) % 20) - ((b * 37 + s * 11) % 20));
    const mixed = order.map((i) => ans[i]);
    return '#r-' + CT.encodeHR({ hw: H, name, seed, ans: CT.ansEnc(mixed), al: 0, tries, day: T });
  }).join('\\n');
}"""

ANSWER = """(right) => { const q = document.getElementById('q'); const p = [];
  q.childNodes.forEach((n) => { if (n.id === 'slot') p.push(null); else p.push(...n.textContent.trim().split(/\\s+/).filter(Boolean)); });
  let ans; if (p.includes('→')) ans = +p[0]; else { const [a, op, b, , c] = p; ans = (op === '÷' || op === ':') ? (a === null ? c * b : b === null ? a / c : a / b) : (c === undefined || c === null) ? a * b : (a === null ? c / b : c / a); }
  return right ? ans : ans + (ans > 5 ? -1 : 1); }"""


async def answer(pg, right=True, wait=0):
    if wait: await pg.wait_for_timeout(wait)
    v = await pg.evaluate(ANSWER, right)
    for d in str(int(v)):
        await pg.click(f'.key[data-k="{d}"]')
    await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(150)
    if await pg.locator('#nextBtn:not([hidden])').count():
        await pg.click('#nextBtn')
    await pg.wait_for_timeout(650)


async def shot(pg, lang, name):
    d = OUT / lang; d.mkdir(parents=True, exist_ok=True)
    await pg.evaluate('document.fonts.ready'); await pg.wait_for_timeout(250)
    await pg.screenshot(path=str(d / f'{name}.png'))
    print(lang, name)


async def run(b, lang, only):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR, is_mobile=True, has_touch=True,
                              locale='tr-TR' if lang == 'tr' else 'en-US', reduced_motion='reduce')
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.add_init_script(MOCK)
    await pg.goto(STORE); await pg.evaluate(SEED, lang); await pg.goto(STORE); await pg.wait_for_selector('#exam')
    want = lambda n: not only or n in only

    if want('03-ana-sayfa'):
        await shot(pg, lang, '03-ana-sayfa')
    if want('04-tablolarim'):
        await pg.evaluate("document.getElementById('tbc').scrollIntoView({block:'start'}); window.scrollBy(0,-8)")
        await shot(pg, lang, '04-tablolarim')
    if want('05-tablo-7'):
        await pg.goto(STORE); await pg.wait_for_selector('#exam')
        await pg.click('.tt[data-t="7"]'); await pg.wait_for_timeout(300)
        await shot(pg, lang, '05-tablo-7')
    if want('01-soru') or want('02-sonuc'):
        await pg.goto(STORE); await pg.wait_for_selector('#exam')
        await pg.click('#exam'); await pg.wait_for_selector('#go'); await pg.click('#go')
        await pg.wait_for_selector('#keys')
        # 20 soru: 16 ezberden, 2 hesaplayarak (≈4,5 sn), 1 uzun süren (≈11 sn), 1 yanlış
        plan = {2: 4500, 9: 4500, 13: 11000}
        for i in range(20):
            if i == 7 and want('01-soru'):
                v = await pg.evaluate(ANSWER, True)
                for d in str(int(v)): await pg.click(f'.key[data-k="{d}"]')
                await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(180)
                await shot(pg, lang, '01-soru')
                if await pg.locator('#nextBtn:not([hidden])').count(): await pg.click('#nextBtn')
                await pg.wait_for_timeout(650)
                continue
            await answer(pg, i != 16, plan.get(i, 0))
        if want('02-sonuc'):
            await pg.wait_for_timeout(600)
            await shot(pg, lang, '02-sonuc')
    if want('06-tum-tablo'):
        await pg.goto(STORE); await pg.wait_for_selector('#exam')
        await pg.click('#full'); await pg.wait_for_timeout(300)
        await shot(pg, lang, '06-tum-tablo')
    if want('08-rovans'):
        await pg.goto(STORE); await pg.wait_for_selector('#exam')
        await pg.click('#duel'); await pg.wait_for_timeout(300)
        await shot(pg, lang, '08-rovans')
    if want('07-ogretmen'):
        await pg.goto(STORE); await pg.wait_for_selector('#exam')
        codes = await pg.evaluate(CLASS, lang)
        await pg.click('#tch'); await pg.click('#res'); await pg.wait_for_selector('#tx')
        await pg.fill('#tx', codes); await pg.click('#add'); await pg.wait_for_selector('table.cmp')
        await pg.evaluate("document.querySelector('table.cmp').closest('.card').scrollIntoView({block:'start'}); window.scrollBy(0,-12)")
        await shot(pg, lang, '07-ogretmen')
    await ctx.close()
    if errs: print('HATA', lang, errs)


# Tanıtım videosu için soru ekranı kareleri (boş → yazılıyor → geri bildirim), çıktı: argv'de verilen klasör
async def seq(b, lang, out):
    ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=DPR, is_mobile=True, has_touch=True,
                              locale='tr-TR' if lang == 'tr' else 'en-US', reduced_motion='reduce')
    pg = await ctx.new_page(); await pg.add_init_script(MOCK)
    await pg.goto(STORE); await pg.evaluate(SEED, lang); await pg.goto(STORE); await pg.wait_for_selector('#exam')
    await pg.click('#exam'); await pg.wait_for_selector('#go'); await pg.click('#go'); await pg.wait_for_selector('#keys')
    for _ in range(3): await answer(pg)
    d = pathlib.Path(out) / lang; d.mkdir(parents=True, exist_ok=True); n = 0
    async def grab():
        nonlocal n; await pg.evaluate('document.fonts.ready')
        await pg.screenshot(path=str(d / f'{n:02d}.png')); n += 1
    plan = []
    for _ in range(3):
        await pg.wait_for_timeout(300); fr = [n]; await grab()
        v = str(int(await pg.evaluate(ANSWER, True)))
        for ch in v:
            await pg.click(f'.key[data-k="{ch}"]'); fr.append(n); await grab()
        await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(180); fr.append(n); await grab()
        plan.append({'ans': v, 'frames': fr})
        if await pg.locator('#nextBtn:not([hidden])').count(): await pg.click('#nextBtn')
        await pg.wait_for_timeout(700)
    (d / 'seq.json').write_text(json.dumps(plan), encoding='utf-8')
    await ctx.close(); print('kare dizisi', lang, n, [q['ans'] for q in plan])


async def main():
    args = sys.argv[1:]
    langs = [a for a in args if a in ('tr', 'en')] or ['tr', 'en']
    if args and args[0] == 'video':
        async with async_playwright() as p:
            b = await p.chromium.launch()
            for lang in langs: await seq(b, lang, args[1])
            await b.close()
        return
    only = [a for a in args if a not in ('tr', 'en')]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for lang in langs: await run(b, lang, only)
        await b.close()

asyncio.run(main())
