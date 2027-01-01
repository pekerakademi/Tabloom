# Öğren (çiçeği büyüt), misafirler, Arı oyunu, haftalık özet ve yatay ekran — tarayıcı sınaması (mağaza biçimi, 1.2.0)
#   node build.js && python3 test/e2e_ogren.py
import asyncio, functools, http.server, os, pathlib, re, threading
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
            seed = seed or '{ f: {} }'  # kayıtsız açılışta tanıtım sorulur; bu bölümler onu görmüş sayar
            if seed: await g.evaluate(f"(() => {{ const T = {DAY}; localStorage.setItem('pk-carpim-v1', JSON.stringify(Object.assign({{ tour: 1 }}, {seed}))); }})()"); await g.goto(STORE)
            await g.wait_for_timeout(150); return g
        # 1) Öğren (çiçeği büyüt): isteğe bağlı, on dokunuş, kayda girmez; Çalış doğrudan ısınma ve sorulara gider
        for w, h, loc, look, n in ((360, 616, 'tr-TR', 'f', 7), (360, 616, 'en-US', 'f', 10), (390, 800, 'tr-TR', 'f', 4), (360, 616, 'tr-TR', 'c', 7), (360, 616, 'tr-TR', 'f', 17), (360, 616, 'tr-TR', 'f', 20)):
            g = await page(w, h, loc, "{ look: '%s', f: {} }" % look); tag = f'{loc[:2]} {w}×{h} {look} {n}'; await g.click('#tabs [data-tab=tables]')
            if n > 10: await g.click('#sz [data-v="11"]')
            await g.click(f'.tt[data-t="{n}"]'); check(tag + ' tablo sayfası sığıyor', await g.evaluate(FIT) and not await g.evaluate(OVER), await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_tablo_{look}_{n}.png')
            await g.click('#tlrn'); await g.screenshot(path=OUT / f'og_buyut0_{look}_{n}.png'); check(tag + ' başta nokta yok', await g.locator('.dots circle').count() == 0, await g.inner_text('#ge'))
            for i in range(1, 11):
                if i % 2 or look == 'c': await g.click('#add')
                else: await g.locator('.grow').click(position={'x': 5, 'y': 5})
                if not (await g.locator('.dots circle').count() == n * i and str(n * i) in re.findall(r'\d+', await g.inner_text('#ge')) and await g.evaluate(FIT)): check(tag + f' {i}. dokunuş', False, await g.inner_text('#ge'))
                if i in (4, 10): await g.screenshot(path=OUT / f'og_buyut{i}_{look}_{n}.png')
            check(tag + ' on dokunuşta tablo tamam', not await g.evaluate(OVER), (await g.inner_text('#ge')) + ' | ' + await g.inner_text('#add'))
            await g.locator('#gp [data-i="3"]').click(); check(tag + ' açık yaprağa dokununca o işlem', str(n * 3) in await g.inner_text('#ge') and await g.locator('.dots .dim').count() == n * 7, await g.inner_text('#ge'))
            check(tag + ' kayda girmez', await g.evaluate('Object.keys(CT_APP.S.f).length') == 0); await g.click('#add'); check(tag + ' Çalış: ısınma, sonra sorular', await g.locator('.task').count() == 1)
            if n == 7 and look == 'f': await warmup(g); check('sorular geliyor', await answer(g) >= 5 and await g.evaluate('Object.keys(CT_APP.S.f).length') == 5); await g.click('#bk'); await g.click('#tlrn'); await g.click('#homeBtn'); check('geri: tablo sayfası', await g.locator('#tpr').count() == 1); await g.click('#tpr'); check('Çalış doğrudan soruya', await g.locator('#skip').count() == 1)
            await g.context.close()
        for look in ('f', 'c'):
            for loc in ('tr-TR', 'en-US'):
                g = await page(360, 616, loc, "{ look: '%s', f: { '7x8': [['r', 0, T - 1]] } }" % look); check(f'Oyna {look} {loc}', await g.evaluate(FIT) and not await g.evaluate(OVER), await g.evaluate(OVER)); await g.screenshot(path=OUT / f'og_ev_{look}_{loc[:2]}.png'); await g.click('#tabs [data-tab=user]'); check(f'Kullanıcı {look} {loc}', not await g.evaluate(OVER), await g.evaluate(OVER)); await g.context.close()
        # 1b) yeni sürüm sorusu (pazartesi) ve değerlendirme sorusu (art arda 4 gün) — Capacitor taklidiyle
        from datetime import datetime, timedelta
        MOCK = "window.__upd = 0; window.__ev = {}; window.Capacitor = { Plugins: { App: { addListener: (e, f) => { window.__ev[e] = f; return Promise.resolve({}); } }, AppUpdate: { getAppUpdateInfo: () => { window.__upd++; const a = +(localStorage.getItem('__a') || 1); return a < 0 ? Promise.reject(new Error('ağ yok')) : Promise.resolve({ updateAvailability: a }); } } } };"
        async def asks(g): await g.wait_for_timeout(150); return await g.locator('#askGo').count()
        async def at(g, day, avail):
            await g.clock.set_fixed_time(day); await g.evaluate(f"localStorage.setItem('__a', '{avail}')"); await g.reload(); await g.wait_for_selector('#exam')
            return await g.evaluate('window.__upd'), await asks(g)
        mon = datetime(2027, 1, 4, 10, 0)  # pazartesi
        for look in ('f', 'c'):
            g = await page(360, 616, 'tr-TR', "{ look: '%s', f: {} }" % look); await g.add_init_script(MOCK)
            check('pazartesi yeni sürüm sorulur', await at(g, mon, 2) == (1, 1), await g.inner_text('.sheet') if await asks(g) else ''); await g.screenshot(path=OUT / f'og_soru_guncelle_{look}.png')
            check('Güncelle Play Store’a gider', 'play.google.com' in await g.get_attribute('#askGo', 'href')); check('pencere sığıyor', await g.evaluate(FIT)); await g.click('.sheet [data-cancel]'); check('Sonra kapatır', await asks(g) == 0)
            if look == 'c': await g.context.close(); continue
            check('aynı gün yeniden sorulmaz', await at(g, mon + timedelta(hours=5), 2) == (0, 0))
            check('pazar günü sorulmaz', await at(g, mon + timedelta(days=6, hours=13), 2) == (0, 0))
            check('sonraki pazartesi sorulur', await at(g, mon + timedelta(days=7), 1) == (1, 0))
            check('pazartesi girilmedi: çarşamba bakılır', await at(g, mon + timedelta(days=16), 2) == (1, 1))
            check('bağlantı yoksa pencere yok', await at(g, mon + timedelta(days=21), -1) == (1, 0))
            check('bakılamadıysa sonraki girişte yeniden', await at(g, mon + timedelta(days=22), 2) == (1, 1))
            check('o hafta bir daha bakılmaz', await at(g, mon + timedelta(days=23), 2) == (0, 0))
            await g.clock.set_fixed_time(mon + timedelta(days=28)); await g.evaluate("window.__ev.appStateChange({ isActive: true })"); check('arka plandan dönünce de bakılır', await asks(g) == 1 and await g.evaluate('window.__upd') == 1)
            await g.context.close()
        async def day_round(g):  # bir çalışma turu yapıp Oyna’ya dön
            await g.click('#tabs [data-tab=tables]'); await g.click('.tt[data-t="2"]'); await g.click('#tpr')
            await g.wait_for_selector('.task')
            if not await g.locator('#skip').count(): await warmup(g)
            await answer(g); await g.click('#hm'); await g.wait_for_selector('#exam')
            if await g.locator('.sheet .guest').count(): await g.click('.sheet [data-cancel]')
        for name, gap, choose in (('Sonra', 1, 'later'), ('Değerlendir', 1, 'go'), ('gün atlanınca', 2, None)):
            g = await page(360, 616, 'tr-TR', "{ look: 'f', f: {}, vis: { 2: 1 }, rv: { d: %s - %d, n: 3 } }" % (DAY, gap)); await g.add_init_script(MOCK)
            check(f'{name}: tur bitmeden sorulmaz', await asks(g) == 0); await day_round(g)
            check(f'{name}: 4. gün tur sonrası', await asks(g) == (1 if choose else 0), await g.evaluate('JSON.stringify(CT_APP.S.rv)'))
            if choose:
                check(f'{name}: pencere sığıyor', await g.evaluate(FIT)); await g.screenshot(path=OUT / 'og_soru_degerlendir.png')
                if choose == 'later': await g.click('.sheet [data-cancel]')
                else:
                    async with g.context.expect_page() as pop: await g.click('#askGo')
                    await (await pop.value).close()
                await g.click('#tabs [data-tab=prefs]'); await g.click('#tabs [data-tab=play]'); check(f'{name}: yeniden sorulmaz', await asks(g) == 0)
                rv = await g.evaluate('CT_APP.S.rv'); check(f'{name}: kayıt', rv.get('off') == 1 if choose == 'go' else (rv.get('c') == 1 and rv.get('next') == rv.get('d') + 30), rv)
            await g.context.close()
        # web sitesinde hiç sorulmaz
        g = await b.new_page(); await g.add_init_script(MOCK); await g.goto((ROOT / 'dist/web/index.html').as_uri()); await g.wait_for_selector('#exam'); check('web: soru yok', await asks(g) == 0 and await g.evaluate('window.__upd') == 0); await g.close()
        # 1c) tanıtım: ilk açılışta sorulur; dört adımın her birinde kutu ekranda ve anlatılan yerin üstüne binmiyor
        GEO = """() => { const a = document.querySelector('.tour .spot').getBoundingClientRect(), c = document.querySelector('.tour .card').getBoundingClientRect();
          return { icerde: c.left >= 0 && c.top >= 0 && c.right <= innerWidth + 1 && c.bottom <= innerHeight + 1,
            ustunde: Math.max(0, Math.min(a.right, c.right) - Math.max(a.left, c.left)) * Math.max(0, Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top)) > 4, alan: a.width > 40 && a.height > 30 }; }"""
        # kayıt yeniden yüklemede kalsın diye sayfa yerel sunucudan açılır (file:// için başsız tarayıcı hemen yenilemede kaydı bazen yitiriyor)
        class Q(http.server.SimpleHTTPRequestHandler):
            def log_message(self, *a): pass
        srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(ROOT))); threading.Thread(target=srv.serve_forever, daemon=True).start()
        HTTP = f'http://127.0.0.1:{srv.server_port}/dist/www/index.html'
        for w, h, loc, look in ((360, 616, 'tr-TR', 'f'), (360, 616, 'tr-TR', 'c'), (360, 616, 'en-US', 'f'), (640, 360, 'tr-TR', 'f'), (800, 360, 'tr-TR', 'c')):
            c = await b.new_context(viewport={'width': w, 'height': h}, locale=loc, has_touch=True); g = await c.new_page(); g.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e)))
            if look == 'c': await g.add_init_script("if (!localStorage.getItem('pk-carpim-v1')) localStorage.setItem('pk-carpim-v1', JSON.stringify({ look: 'c' }))")
            await g.goto(HTTP); await g.wait_for_selector('#exam'); tag = f'tanıtım {loc[:2]} {w}×{h} {look}'
            if look == 'c' and await g.locator('#tgo').count() == 0:  # yalnız görünüm kayıtlıyken de sorulur
                check(tag + ' soruldu', False)
            check(tag + ' ilk açılışta sorulur', await g.locator('#tgo').count() == 1, await g.inner_text('.sheet')); await g.screenshot(path=OUT / f'og_tanitim0_{w}_{loc[:2]}_{look}.png')
            await g.click('#tgo')
            for i in range(4):
                m = await g.evaluate(GEO); txt = await g.inner_text('.tour .card')
                check(f'{tag} adım {i + 1}', m['icerde'] and m['alan'] and not m['ustunde'] and 'tour.' not in txt and f'{i + 1} / 4' in txt, (m, txt.replace('\n', ' ')))
                await g.screenshot(path=OUT / f'og_tanitim{i + 1}_{w}_{loc[:2]}_{look}.png'); await g.click('#tnx')
            check(tag + ' bitince Oyna', await g.locator('.ovl').count() == 0 and await g.locator('#exam').count() == 1)
            check(tag + ' kayda bir şey girmez', await g.evaluate('Object.keys(CT_APP.S.f).length') == 0)
            await g.reload(); await g.wait_for_selector('#exam'); check(tag + ' yeniden sorulmaz', await g.locator('.ovl').count() == 0)
            await g.click('#tabs [data-tab=prefs]'); await g.screenshot(path=OUT / f'og_tanitim_ayar_{w}_{loc[:2]}_{look}.png')
            if h > w: check(tag + ' Ayarlar sığıyor', await g.evaluate(FIT) and not await g.evaluate(OVER), await g.evaluate(OVER))
            await g.click('#tourBtn'); check(tag + ' Ayarlar’dan açılır', await g.locator('.tour').count() == 1); await g.click('#tsk'); check(tag + ' Geç kapatır', await g.locator('.ovl').count() == 0 and await g.locator('#exam').count() == 1)
            await c.close()
        c = await b.new_context(viewport={'width': 360, 'height': 616}, locale='tr-TR'); g = await c.new_page(); await g.goto(HTTP); await g.click('.sheet [data-cancel]')
        check('tanıtım: Hayır kapatır', await g.locator('.ovl').count() == 0); await g.reload(); await g.wait_for_selector('#exam'); check('tanıtım: Hayır denince yeniden sorulmaz', await g.locator('.ovl').count() == 0); await c.close()
        g = await page(360, 616, 'tr-TR', "{ tour: undefined, f: { '7x8': [['g', 20, T]] } }"); check('önceden kullanana sorulmaz', await g.locator('#tgo').count() == 0); await g.context.close()
        # 2) misafir: 7’ler tamamlanınca gelir, bir kez duyurulur, işlem gerilese de kalır
        FULL = "{ f: Object.fromEntries([1,2,3,4,5,6,7,8,9,10].map((i) => [Math.min(i,7) + 'x' + Math.max(i,7), [['g', 20, T - 4], ['g', 20, T - 1]]])), name: 'Ela', warm: { day: T, a: 0, k: 3 } }"
        g = await page(360, 616, seed=FULL); check('misafir duyurulur', await g.locator('.ovl .guest').count() == 1, (await g.inner_text('.ovl')).replace('\n', ' | ')); await g.screenshot(path=OUT / 'og_misafir.png')
        await g.click('.ovl [data-cancel]'); check('bahçede görünür', await g.locator('.garden .pet').count() == 1); await g.screenshot(path=OUT / 'og_misafir_bahce.png'); await g.goto(STORE); check('ikinci kez duyurulmaz', await g.locator('.ovl').count() == 0)
        await g.evaluate(f"CT_APP.S.f['7x8'].push(['r', 0, {DAY}]); localStorage.setItem('pk-carpim-v1', JSON.stringify(CT_APP.S))"); await g.goto(STORE); check('işlem gerileyince misafir gitmez', await g.locator('.garden .pet').count() == 1); await g.click('#tabs [data-tab=tables]'); check('Tablolar’da da görünür', await g.locator('.tt .pet').count() == 1)
        # 2b) bahçedeki dokuz çiçeğin her birine ayrı misafir
        ALL = "{ vis: { 2: T, 3: T, 4: T, 5: T, 6: T, 7: T, 8: T, 9: T, 10: T }, f: Object.fromEntries([2, 3, 4, 5, 6, 7, 8, 9, 10].flatMap((n) => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((i) => [CT.key(n, i), [['g', 20, T - 3], ['g', 20, T]]]))) }"
        gx = await page(360, 616, 'tr-TR', ALL); pets = await gx.eval_on_selector_all('.garden .pet', 'l => l.map(x => x.innerHTML)'); check('bahçede dokuz ayrı misafir', len(pets) == 9 and len(set(pets)) == 9, (len(pets), len(set(pets)))); await gx.screenshot(path=OUT / 'og_dokuz_misafir.png'); await gx.context.close()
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
                await g.goto(STORE); await g.click('#tabs [data-tab=tables]'); await g.click('.tt[data-t="6"]'); await shot('altilar'); await g.click('#tlrn'); await shot('buyut0'); [await g.click('#add') for _ in range(10)]; await shot('buyut');  await g.goto(STORE); await g.click('#bee'); await g.click('#go'); await shot('ari'); await g.goto(STORE); await g.click('#exam'); await shot('secim'); await g.context.close()
        await b.close()
    print('hatalar:', errs or 'yok'); raise SystemExit(1 if errs else 0)
asyncio.run(main())
