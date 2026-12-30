# Önce öğren, misafirler, Arı oyunu, haftalık özet ve yatay ekran — tarayıcı sınaması (mağaza biçimi, 1.2.0)
#   node build.js && python3 test/e2e_ogren.py
import asyncio, os, pathlib, re
from playwright.async_api import async_playwright
ROOT = pathlib.Path(__file__).resolve().parents[1]; STORE = (ROOT / 'dist/www/index.html').as_uri(); OUT = ROOT / 'test/shots'; OUT.mkdir(exist_ok=True)
errs = []
def check(name, ok, info=''):
    print(('tamam ' if ok else 'HATA  ') + name, info)
    if not ok: errs.append(name)
DAY = "Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)"
FIT = "document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight && document.getElementById('app').scrollHeight <= document.getElementById('app').clientHeight + 1"
# görünür düğmeler ekranın içinde ve birbirinin üstüne binmiyor
OVER = """() => { const r = [...document.querySelectorAll('#app button, #tabs button, #homeBtn')].filter((b) => b.offsetParent && getComputedStyle(b).visibility !== 'hidden').map((b) => [b.id || b.dataset.v || b.dataset.k || b.dataset.t || b.dataset.tab, b.getBoundingClientRect()]).filter((x) => x[1].width);
  const bad = []; r.forEach(([n, a], i) => { if (a.left < -1 || a.right > innerWidth + 1) bad.push(n + ' taşıyor'); r.slice(i + 1).forEach(([m, b]) => { if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 3) bad.push(n + '/' + m); }); });
  document.querySelectorAll('#app button, #tabs button').forEach((b) => { if (!b.offsetParent) return; const w = b.getBoundingClientRect(), rg = document.createRange(); rg.selectNodeContents(b); const t = rg.getBoundingClientRect(); if (t.width > w.width + 1) bad.push('yazı taşıyor: ' + b.textContent); });
  const g = document.querySelector('.garden'); if (g) { const a = g.getBoundingClientRect(), b = document.getElementById('daily').getBoundingClientRect(); if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 3 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 45) bad.push('bahçe/günün tekrarı'); } return bad; }"""
async def warmup(pg):
    for _ in range(4):
        await pg.wait_for_selector('.task'); v = await pg.evaluate("document.getElementById('q').textContent.trim().split(/\\s+/)[0]")
        for d in v: await pg.click(f'.key[data-k="{d}"]')
        await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(560)
    await pg.click('#go')
async def product(pg): a, b = re.findall(r'\d+', await pg.inner_text('#q'))[:2]; return int(a) * int(b)
async def answer(pg):
    n = 0
    while await pg.locator('#skip').count():
        q = (await pg.inner_text('#q')).replace('\n', ' '); m = [int(x) for x in re.findall(r'\d+', q)]
        v = m[0] // m[1] if '÷' in q else (m[1] // m[0] if len(m) == 2 and q.strip().endswith(str(m[1])) and '=' in q.split(str(m[1]))[0] else m[0] * m[1])
        for d in str(v): await pg.click(f'.key[data-k="{d}"]')
        await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(760); n += 1
        if await pg.locator('#nextBtn:visible').count(): await pg.click('#nextBtn')
        if n > 40: break
    return n
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        async def page(w, h, loc='tr-TR', seed=None):
            c = await b.new_context(viewport={'width': w, 'height': h}, locale=loc, has_touch=True); g = await c.new_page(); g.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e))); await g.goto(STORE)
            if seed: await g.evaluate(f"(() => {{ const T = {DAY}; localStorage.setItem('pk-carpim-v1', JSON.stringify({seed})); }})()"); await g.goto(STORE)
            await g.wait_for_timeout(150); return g
        # 1) önce öğren: resim → seçenek → ısınma → yazma
        for w, h, loc in ((360, 616, 'tr-TR'), (360, 616, 'en-US'), (390, 800, 'tr-TR')):
            g = await page(w, h, loc); tag = f'{loc[:2]} {w}×{h}'; check(tag + ' Oyna sığıyor', await g.evaluate(FIT), await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_oyna_{loc[:2]}_{h}.png')
            await g.click('.garden g[data-t="7"]'); await g.click('#tpr'); check(tag + ' yeni işlem önce gösterilir, ısınma gelmez', await g.locator('.pic').count() == 1 and await g.locator('.task').count() == 0, (await g.inner_text('#app')).replace('\n', ' | '))
            for i in range(5):
                a = await product(g); check(tag + f' kart {i + 1} sığıyor', await g.evaluate(FIT) and not await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_kart{i}_{loc[:2]}_{h}.png')
                await g.click('#lgo'); vs = [int(x) for x in await g.eval_on_selector_all('#opts .key', 'l => l.map(x => x.dataset.v)')]; check(tag + ' dört seçenek, doğru içinde', len(set(vs)) == 4 and a in vs, vs)
                if i == 0:
                    await g.click(f'#opts .key[data-v="{[v for v in vs if v != a][0]}"]'); check(tag + ' yanlışta resim gelir, seçenek kapanır', await g.locator('#lpic .pic:visible').count() == 1 and await g.locator('#opts .key:disabled').count() == 1 and await g.evaluate(FIT)); await g.screenshot(path=OUT / f'og_yanlis_{loc[:2]}_{h}.png')
                await g.click(f'#opts .key[data-v="{a}"]'); await g.wait_for_timeout(760)
            check(tag + ' seçenekli cevap kayda girmez', await g.evaluate('Object.keys(CT_APP.S.f).length') == 0); check(tag + ' sonra ısınma', await g.locator('.task').count() == 1)
            await warmup(g); n = await answer(g); check(tag + ' sonra yazarak sorular', n >= 5 and await g.evaluate('Object.keys(CT_APP.S.f).length') == 5, n)
            await g.click('#bk'); await g.click('#tpr'); await g.click('#lskip'); check(tag + ' “biliyorum” doğrudan soruya geçer', await g.locator('#skip').count() == 1); await g.context.close()
        for look in ('f', 'c'):
            for loc in ('tr-TR', 'en-US'):
                g = await page(360, 616, loc, "{ look: '%s', f: { '7x8': [['r', 0, T - 1]] } }" % look); check(f'Oyna {look} {loc}', await g.evaluate(FIT) and not await g.evaluate(OVER), await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_ev_{look}_{loc[:2]}.png'); await g.click('#tabs [data-tab=user]'); check(f'Kullanıcı {look} {loc}', not await g.evaluate(OVER), await g.evaluate(OVER)); await g.context.close()
        # 20’ye kadar: ayrılmış dikdörtgen, ipucuyla aynı ayırma
        g = await page(360, 616); await g.evaluate("CT_APP.S.view = 20; CT_APP.S.vis = { 14: 1 }; localStorage.setItem('pk-carpim-v1', JSON.stringify(Object.assign(CT_APP.S, { f: Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((i) => [i < 14 ? i + 'x14' : '14x' + i, [['h', 50, 1]]])) })))"); await g.goto(STORE)
        await g.click('#tabs [data-tab=tables]'); await g.click('#sz [data-v="11"]'); await g.click('.tt[data-t="14"]'); await g.click('#tpr')
        for i in range(5):
            check('büyük çarpan kartı sığıyor', await g.locator('.pic.box').count() == 1 and await g.evaluate(FIT), (await g.inner_text('.lcap')) + ' | ' + await g.inner_text('.way')); await g.screenshot(path=OUT / f'og_buyuk{i}.png'); await g.click('#lgo'); await g.click(f'#opts .key[data-v="{await product(g)}"]'); await g.wait_for_timeout(760)
        await g.context.close()
        # 2) misafir: 7’ler tamamlanınca gelir, bir kez duyurulur, işlem gerilese de kalır
        FULL = "{ f: Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((i) => [Math.min(i,7) + 'x' + Math.max(i,7), [['g', 20, T - 4], ['g', 20, T - 1]]])), name: 'Ela', warm: { day: T, a: 0, k: 3 } }"
        g = await page(360, 616, seed=FULL); check('misafir duyurulur', await g.locator('.ovl .guest').count() == 1, (await g.inner_text('.ovl')).replace('\n', ' | ')); await g.screenshot(path=OUT / 'og_misafir.png')
        await g.click('.ovl [data-cancel]'); check('bahçede görünür', await g.locator('.garden .pet').count() == 1); await g.screenshot(path=OUT / 'og_misafir_bahce.png'); await g.goto(STORE); check('ikinci kez duyurulmaz', await g.locator('.ovl').count() == 0)
        await g.evaluate(f"CT_APP.S.f['7x8'].push(['r', 0, {DAY}]); localStorage.setItem('pk-carpim-v1', JSON.stringify(CT_APP.S))"); await g.goto(STORE); check('işlem gerileyince misafir gitmez', await g.locator('.garden .pet').count() == 1); await g.click('#tabs [data-tab=tables]'); check('Tablolar’da da görünür', await g.locator('.tt .pet').count() == 1)
        # 3) Arı oyunu
        await g.click('#tabs [data-tab=play]'); before = await g.evaluate('JSON.stringify([CT_APP.S.f, CT_APP.S.log])'); await g.click('#bee'); await g.screenshot(path=OUT / 'og_ari0.png'); await g.click('#go')
        for i in range(6):
            a = await product(g); vs = [int(x) for x in await g.eval_on_selector_all('.bo', 'l => l.map(x => x.dataset.v)')]
            if i == 0: check('Arı oyunu sığıyor', await g.evaluate(FIT) and not await g.evaluate(OVER), await g.evaluate(OVER)); await g.screenshot(path=OUT / 'og_ari.png')
            if i == 1: await g.click(f'.bo[data-v="{[v for v in vs if v != a][0]}"]'); await g.wait_for_timeout(560)
            await g.click(f'.bo[data-v="{a}"]'); await g.wait_for_timeout(400)
        check('ilk denemede bulunanlar sayılır (6 sorudan 5)', '5' in await g.inner_text('#bp'), await g.inner_text('#bp')); await g.wait_for_selector('#hm', timeout=70000); await g.screenshot(path=OUT / 'og_ari_son.png')
        check('en iyi sonuç saklanır, tablo değişmez', await g.evaluate('CT_APP.S.bee') == 5 and await g.evaluate('JSON.stringify([CT_APP.S.f, CT_APP.S.log])') == before); await g.click('#go'); await g.click('#homeBtn'); await g.wait_for_timeout(400); check('oyundan çıkılınca Oyna’da kalınır', await g.locator('#exam').count() == 1); await g.context.close()
        # 4) haftalık özet
        LOG = "{ f: { '7x8': [['r', 0, T - 1]], '6x7': [['h', 60, T]], '3x4': [['g', 20, T - 3], ['g', 20, T]] }, name: 'Ela', warm: { day: T, a: 0, k: 3 }, log: { [T]: [12, 10, ['3x4']], [T - 2]: [20, 15, []], [T - 9]: [50, 50, ['2x2']] } }"
        for w, h, loc in ((360, 616, 'tr-TR'), (390, 800, 'en-US')):
            g = await page(w, h, loc, LOG); await g.click('#tabs [data-tab=user]'); check(loc + ' Kullanıcı sığıyor', await g.evaluate(FIT) and not await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_kullanici_{loc[:2]}.png'); await g.click('#week'); x = await g.inner_text('#app'); check(loc + ' özet: 32 soru, 25 doğru, 2 gün; eski gün sayılmaz', '32' in x and '25' in x and '3 × 4' in x and '2 × 2' not in x and '7 × 8' in x, x.replace('\n', ' | ')); await g.screenshot(path=OUT / f'og_ozet_{loc[:2]}.png', full_page=True); await g.click('#wsend'); print(await g.inner_text('#mb') if await g.locator('#mb:visible').count() else await g.eval_on_selector('#mb', 'e => e.textContent')); await g.context.close()
        g = await page(360, 616); await g.click('#tabs [data-tab=user]'); await g.click('#week'); check('boş özet açılır', await g.locator('#wsend').count() == 0); await g.context.close()
        # 5) yatay ekran
        for w, h in ((640, 360), (800, 390), (915, 412)):
            for look in ('f', 'c'):
                g = await page(w, h, seed="{ look: '%s', name: 'Ela', warm: { day: T, a: 0, k: 3 }, f: { '7x8': [['r', 0, T - 1]] } }" % look); tag = f'yatay {w}×{h} {look} '
                async def shot(n): bad = await g.evaluate(OVER); check(tag + n, not bad and await g.evaluate('document.documentElement.scrollWidth <= innerWidth'), bad); await g.screenshot(path=OUT / f'og_yatay_{w}_{look}_{n}.png')
                await shot('oyna'); await g.click('#tabs [data-tab=tables]'); await shot('tablolar'); await g.click('#tabs [data-tab=user]'); await shot('kullanici'); await g.click('#tabs [data-tab=prefs]'); await shot('ayarlar')
                await g.click('#tabs [data-tab=play]'); await g.click('#prac'); await shot('soru'); vis = await g.eval_on_selector('.key.ok', 'e => e.getBoundingClientRect().bottom <= innerHeight'); check(tag + 'Tamam görünüyor', vis); await g.click('#skip'); await shot('aciklama'); check(tag + 'Devam görünüyor', await g.eval_on_selector('#nextBtn', 'e => e.getBoundingClientRect().bottom <= innerHeight + 1'))
                await g.goto(STORE); await g.click('#tabs [data-tab=tables]'); await g.click('.tt[data-t="6"]'); await shot('altilar'); await g.click('#tpr'); await shot('kart'); await g.click('#lgo'); await shot('secenek'); await g.goto(STORE); await g.click('#bee'); await g.click('#go'); await shot('ari'); await g.goto(STORE); await g.click('#exam'); await shot('secim'); await g.context.close()
        await b.close()
    print('hatalar:', errs or 'yok'); raise SystemExit(1 if errs else 0)
asyncio.run(main())
