# Isınma (yazma payı) — tarayıcı sınaması (mağaza biçimi)
# yönerge yazma ekranında, ilk (deneme) sayı ölçüye girmez, seyrek yapılır (ertesi gün, bir hafta sonra, sonra ayda bir), eski kayıt geçerli kalır,
# yetersiz ölçüm kaydedilmez, Ayarlar'dan yeniden ölçülür; 360 × 640 ekrana sığar (tr, en)
import asyncio, os
from playwright.async_api import async_playwright
from tanitim import quiet
STORE = 'file:///home/claude/harita/carpim/dist/www/index.html'
OUT = '/home/claude/harita/carpim/test/shots'
errs = []
def check(name, ok, info=''):
    print(('tamam ' if ok else 'HATA  ') + name, info)
    if not ok: errs.append(name)
num = "document.getElementById('q').textContent.trim().split(/\\s+/)[0]"

async def typ(pg, v):
    for d in v: await pg.click(f'.key[data-k="{d}"]')
    hot = await pg.locator('.key.ok.hot').count(); await pg.click('.key[data-k="ok"]'); return hot
async def run(pg, waits=(0, 0, 0, 0), wrong=()):
    tops = []; hots = []
    for i, w in enumerate(waits):
        await pg.wait_for_selector('.task'); tops.append(await pg.inner_text('.qtop span'))
        if w: await pg.wait_for_timeout(w)
        v = await pg.evaluate(num)
        for _ in range(2 if i in wrong else 1):
            hots.append(await typ(pg, v if i not in wrong else str(int(v) + 1 if int(v) % 10 < 9 else int(v) - 1)))
            await pg.wait_for_timeout(1350 if i in wrong else 600)
    return tops, hots
async def start(pg): await pg.click('#exam'); await pg.click('.pk[data-v="4"]'); await pg.click('#go')
async def prefs(pg): await pg.click('#tabs [data-tab="prefs"]')
warmS = 'JSON.stringify(CT_APP.S.warm || null)'

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        quiet(b)
        for lang, loc in (('tr', 'tr-TR'), ('en', 'en-US')):
            ctx = await b.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True, locale=loc)
            pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e)))
            await pg.goto(STORE); await prefs(pg); check(lang + ' ölçüm yokken ayarlarda düğme yok', await pg.locator('#rewarm').count() == 0); await pg.goto(STORE)
            await start(pg); await pg.wait_for_selector('.task')
            fit = await pg.evaluate("document.documentElement.scrollHeight <= innerHeight && document.documentElement.scrollWidth <= innerWidth"); bot = await pg.evaluate("Math.round(document.querySelector('.why').getBoundingClientRect().bottom)")
            check(lang + ' yönerge ve tuşlar 360×640 ekrana sığıyor', bot <= 640, f'{bot} {fit}')
            await pg.screenshot(path=f'{OUT}/isinma_{lang}_deneme.png')
            # deneme çok yavaş (5 sn), ölçümler hızlı → pay 0'a yakın olmalı
            tops, hots = await run(pg, (5000, 0, 0, 0) if lang == 'tr' else (0, 0, 0, 0))
            check(lang + ' deneme + 3 ölçüm', len(tops) == 4, tops); check(lang + ' sayı tamamlanınca Tamam vurgulu', all(hots))
            await pg.wait_for_selector('#go'); await pg.screenshot(path=f'{OUT}/isinma_{lang}_hazir.png')
            w = await pg.evaluate('CT_APP.S.warm'); check(lang + ' deneme ölçüye girmiyor', w and w['a'] <= 3 and w['k'] == 1, w)
            if lang == 'en': await ctx.close(); continue
            await pg.click('#go'); await pg.wait_for_selector('#skip'); check('ısınmadan sonra sınav başlıyor', await pg.locator('.task').count() == 0)
            # eski tarihli kayıt: yeniden ısınma yok
            # sıklık: (kaçıncı ölçüm, kaç gün önce) → bugün ısınma var mı; k yoksa eski kayıt (sıradaki ölçüm bir hafta sonra)
            for k, ago, want in ((1, 0, 0), (1, 1, 1), (2, 6, 0), (2, 7, 1), (3, 29, 0), (3, 30, 1), (9, 29, 0), (9, 31, 1), (None, 1, 0), (None, 7, 1)):
                await pg.evaluate("([k, ago]) => { const T = Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5); const w = { day: T - ago, a: 7 }; if (k) w.k = k; CT_APP.S.warm = w; localStorage.setItem('pk-carpim-v1', JSON.stringify(CT_APP.S)); }", [k, ago])
                await pg.goto(STORE); await start(pg); await pg.wait_for_selector('#keys')
                check(f'sıklık: ölçüm {k}, {ago} gün önce → {"ısınma" if want else "doğrudan sınav"}', await pg.locator('.task').count() == want)
            # zamanı gelen ölçüm yetersiz kalırsa önceki değer geçerli, sayaç ilerlemez
            await run(pg, (0, 0, 0, 0), wrong=(1, 2)); await pg.wait_for_selector('#go'); w = await pg.evaluate('CT_APP.S.warm'); check('zamanı gelen ama yetersiz ölçüm: önceki değer kalır', w['a'] == 7 and 'k' not in w, w)
            await pg.goto(STORE); await start(pg); await run(pg); await pg.wait_for_selector('#go'); w = await pg.evaluate('CT_APP.S.warm'); check('yenilenen ölçüm sayılıyor', w['k'] == 3 and w['a'] <= 3, w)
            # ayarlardan yeniden ölçme: yavaş yazınca pay artar, ana sayfaya dönülür
            await pg.goto(STORE); await prefs(pg); print('   ayarlar:', (await pg.inner_text('#prefs')).replace('\n', ' / '))
            await pg.locator('#prefs').screenshot(path=f'{OUT}/isinma_ayarlar.png')
            await pg.click('#rewarm'); await run(pg, (0, 2300, 2300, 2300)); await pg.wait_for_selector('#go')
            print('   sonuç:', (await pg.inner_text('main')).replace('\n', ' / ')); w = await pg.evaluate('CT_APP.S.warm'); check('yeniden ölçme kaydedildi', 8 <= w['a'] <= 20 and w['k'] == 4, w)
            await pg.click('#go'); check('Ayarlar’a dönüldü', await pg.locator('#prefs').count() == 1)
            # yetersiz ölçüm: üç ölçümün ikisi iki kez yanlış → eski değer kalır
            before = await pg.evaluate(warmS); await pg.click('#rewarm'); await run(pg, (0, 0, 0, 0), wrong=(1, 2)); await pg.wait_for_selector('#go')
            print('   sonuç:', (await pg.inner_text('main')).replace('\n', ' / ')); check('yetersiz ölçüm eskiyi bozmuyor', await pg.evaluate(warmS) == before)
            # ilk kullanımda yetersiz ölçüm: kaydedilmez, sınav yine başlar
            await pg.evaluate("localStorage.clear()"); await pg.goto(STORE); await start(pg); await run(pg, (0, 0, 0, 0), wrong=(2, 3)); await pg.wait_for_selector('#go')
            check('ilk ölçüm yetersizse kaydedilmiyor', await pg.evaluate(warmS) == 'null'); await pg.click('#go'); check('sınav yine başlıyor', await pg.locator('#skip').count() == 1)
            await ctx.close()
        await b.close()
    print('hatalar:', errs or 'yok'); raise SystemExit(1 if errs else 0)
asyncio.run(main())
