# Kullanıcılar (kardeşler) — tarayıcı sınaması (mağaza biçimi)
# ekleme, geçiş, ayrı tablo / günün tekrarı / yazma hızı / ödev, ad değiştirme, silme, hatırlatma, davet ve ödev bağlantısında seçim
import asyncio, os, re
from playwright.async_api import async_playwright
from tanitim import quiet
STORE = 'file:///home/claude/harita/carpim/dist/www/index.html'
OUT = '/home/claude/harita/carpim/test/shots'
MOCK = "window.__sched = []; window.Capacitor = { Plugins: { LocalNotifications: { checkPermissions: () => Promise.resolve({ display: 'granted' }), requestPermissions: () => Promise.resolve({ display: 'granted' }), schedule: (o) => { window.__sched.push(o.notifications); return Promise.resolve(); }, cancel: () => Promise.resolve() } } };"
errs = []
def check(name, ok, info=''):
    print(('tamam ' if ok else 'HATA  ') + name, info)
    if not ok: errs.append(name)
KEY = 'pk-carpim-v1'
store = f"JSON.parse(localStorage.getItem('{KEY}'))"
T = "Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5)"
TU, TP = '#tabs [data-tab="user"]', '#tabs [data-tab="play"]'
bar = "[...document.querySelectorAll('#ubar [data-u]')].map((b) => (b.querySelector('span:last-child') || b).textContent + (b.classList.contains('on') ? '*' : '')).join(' ')"
fit = "document.documentElement.scrollWidth <= innerWidth"

async def ans(pg):  # ekrandaki soruyu ya da ısınma sayısını doğru cevapla
    v = await pg.evaluate("""() => { const p = []; document.getElementById('q').childNodes.forEach((n) => { if (n.id === 'slot') p.push(null); else p.push(...n.textContent.trim().split(/\\s+/).filter(Boolean)); });
      if (p.includes('→')) return +p[0]; const [a, op, b, , c] = p; return op === '÷' ? a / b : c === null || c === undefined ? a * b : a === null ? c / b : c / a; }""")
    top = await pg.inner_text('.qtop')
    for d in str(int(v)): await pg.click(f'.key[data-k="{d}"]')
    await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(150)
    if await pg.locator('#nextBtn:not([hidden])').count(): await pg.click('#nextBtn')
    await pg.wait_for_timeout(620); return top

async def finish(pg):
    n = 0; first = ''
    while await pg.locator('#keys').count():
        x = await ans(pg); first = first or x; n += 1
        if n > 60: errs.append('çok soru'); break
    return n, first.replace('\n', ' | ')

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        quiet(b)
        ctx = await b.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='tr-TR')
        pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e))); await pg.add_init_script(MOCK)
        # tek kullanıcı, ilerlemesi olan eski kayıt
        await pg.goto(STORE)
        await pg.evaluate(f"localStorage.setItem('{KEY}', JSON.stringify({{ f: {{ '7x8': [['g', 20, {T} - 3], ['g', 18, {T} - 1]], '6x7': [['r', 0, {T} - 1]] }}, name: 'Ela', warm: {{ day: {T}, a: 4, k: 1 }}, daily: {{ day: {T} }}, snd: false, rem: true, remT: '23:59', upTo: 10, tables: [6, 7], ops: ['x'], tname: 'Peker Hoca' }}))")
        await pg.goto(STORE); await pg.wait_for_selector('#exam'); await pg.wait_for_timeout(150)
        check('oynayanın adı Oyna ekranında', 'Ela' in await pg.inner_text('#who')); await pg.click(TU); check('tek kullanıcı ve ekle düğmesi', await pg.evaluate(bar) == 'Ela*' and await pg.inner_text('#uadd') == 'Kullanıcı ekle')
        check('tekrar yapıldı: bugünkü bildirim yok', len((await pg.evaluate('window.__sched'))[-1]) == 13)
        await pg.screenshot(path=f'{OUT}/kul_1_ana.png')
        await pg.click('#uadd'); check('ilk kullanıcının rumuzu hazır geliyor', await pg.input_value('#u0') == 'Ela', await pg.inner_text('label[for=u0]'))
        await pg.click('#go'); e1 = await pg.inner_text('#err'); await pg.fill('#u1', 'ELA'); await pg.click('#go'); e2 = await pg.inner_text('#err'); check('boş ve aynı rumuz uyarısı', e1 and e2 and e1 != e2, (e1, e2))
        await pg.fill('#u1', 'Kerem'); await pg.screenshot(path=f'{OUT}/kul_2_ekle.png'); await pg.click('#go'); await pg.wait_for_selector('#ubar'); await pg.wait_for_timeout(150)
        check('yeni kullanıcıya geçildi', await pg.evaluate(bar) == 'Ela Kerem*', await pg.evaluate(bar))
        S = await pg.evaluate(store); ela = next(u for u in S['us'] if u['nm'] == 'Ela')
        check('Kerem boş başlıyor', S['f'] == {} and 'warm' not in S and 'daily' not in S and S['name'] == 'Kerem'); check('Ela olduğu gibi duruyor', sorted(ela['d']['f']) == ['6x7', '7x8'] and ela['d']['warm']['a'] == 4 and ela['d']['tables'] == [6, 7])
        check('cihaz ayarları ortak', S['snd'] is False and S['rem'] is True and S['tname'] == 'Peker Hoca')
        check('kardeşin tekrarı duruyor: bugünkü bildirim geliyor', len((await pg.evaluate('window.__sched'))[-1]) == 14)
        await pg.screenshot(path=f'{OUT}/kul_3_iki.png'); check('taşma yok', await pg.evaluate(fit))
        # Kerem sınava girer: kendi ısınması, kendi tablosu
        await pg.click(TP); check('Oyna ekranında Kerem', 'Kerem' in await pg.inner_text('#who')); await pg.click('#exam'); check('sınavda ad sorulmuyor, seçim boş', await pg.locator('#nm').count() == 0 and await pg.locator('.pk.on').count() == 0); await pg.click('.pk[data-v="4"]'); await pg.screenshot(path=f'{OUT}/kul_4_sinav.png')
        await pg.click('#go'); check('Kerem için ısınma', await pg.locator('.task').count() == 1 and 'Kerem' in await pg.inner_text('.qtop')); await finish(pg); await pg.click('#go'); n, top = await finish(pg); check('sınav 20 soru', n == 20, top)
        S = await pg.evaluate(store); check('cevaplar yalnız Kerem’e yazıldı', len(S['f']) > 5 and sorted(next(u for u in S['us'] if u['nm'] == 'Ela')['d']['f']) == ['6x7', '7x8'], len(S['f']))
        # Ela’ya geç: tablo ve ölçüm geri gelir; ısınma sorulmaz
        await pg.click(TU); await pg.click('#ubar [data-u]:not(.on)'); S = await pg.evaluate(store); check('Ela’ya geçince kendi tablosu', sorted(S['f']) == ['6x7', '7x8'] and S['warm']['a'] == 4 and S['tables'] == [6, 7], await pg.evaluate(bar))
        await pg.goto(STORE); check('yeniden açılınca son kullanıcı', 'Ela' in await pg.inner_text('#who'))
        await pg.click('#prac'); check('Ela’da ısınma yok, çalışmada adı görünüyor', await pg.locator('.task').count() == 0 and 'Ela' in await pg.inner_text('.qtop')); await finish(pg)
        # görünüm her kullanıcının kendisinindir
        look = '[document.documentElement.dataset.look, document.documentElement.dataset.tone].join(" ")'
        await pg.goto(STORE); await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#lk [data-v="c"]'); await pg.click('#tone [data-v="d"]'); l1 = await pg.evaluate(look); await pg.click(TU); await pg.click('#ubar [data-u]:not(.on)'); l2 = await pg.evaluate(look); await pg.screenshot(path=f'{OUT}/kul_10_gorunum.png'); await pg.click('#ubar [data-u]:not(.on)'); l3 = await pg.evaluate(look)
        check('görünüm kullanıcıya ait', [l1, l2, l3] == ['c dark', 'f light', 'c dark'], (l1, l2, l3))
        # aynı telefonda rövanş: ikinci oyuncu hazır gelir, ölçümü kayıtlı olduğu için ısınma istenmez
        await pg.goto(STORE); await pg.click('#duel'); await pg.click('#wh [data-v="yakin"]'); check('rövanşta ikinci rumuz hazır', await pg.input_value('#n1') == 'Kerem'); await pg.screenshot(path=f'{OUT}/kul_5_rovans.png')
        await pg.click('#go'); await pg.click('#prev'); await pg.click('#go'); await finish(pg); await pg.click('#go'); check('Kerem ısınmadan başlıyor', await pg.locator('.task').count() == 0 and 'Kerem' in await pg.inner_text('.qtop')); await finish(pg); check('rövanş sonucu', await pg.locator('.vs').count() == 1)
        # ödev bağlantısı: seçim satırı ve kullanıcı başına ayrı deneme
        code = await pg.evaluate(f"CT.encodeHW({{ id: 'abc123', upTo: 10, tables: [2, 3], ops: ['x'], n: 10, goal: 8, due: 0, made: {T}, title: 'Deneme', teacher: 'Peker Hoca', wa: '' }})")
        await pg.goto(STORE + '#o-' + code); await pg.reload(); check('ödevde kim oynuyor', await pg.evaluate(bar) == 'Ela* Kerem'); await pg.screenshot(path=f'{OUT}/kul_6_odev.png')
        await pg.click('#go'); await finish(pg); await pg.goto(STORE); await pg.goto(STORE + '#o-' + code); await pg.reload(); t1 = await pg.inner_text('#go'); await pg.click('#ubar [data-u]:not(.on)'); t2 = await pg.inner_text('#go'); check('ödev denemesi kullanıcıya ait', t1 == 'Yeniden dene' and t2 == 'Ödeve başla', (t1, t2, await pg.input_value('#nm')))
        # rövanş daveti: kodda adı geçen kullanıcıya kendiliğinden geçilir
        d = await pg.evaluate("(() => { const D = { upTo: 10, tables: [2, 3], ops: ['x'], n: 15, names: ['Defne', 'Ela'], wins: [0, 0], al: [0, 0], last: null, cur: { seed: 5, by: 0, ans: '10a'.repeat(15) } }; return CT.encode(D); })()")
        await pg.goto(STORE); await pg.goto(STORE + '#d-' + d); await pg.reload(); check('davette adı geçen kullanıcıya geçildi', (await pg.evaluate('CT_APP.S.name')) == 'Ela' and await pg.locator('#ubar').count() == 0)
        # üçüncü kullanıcı, ad değiştirme, silme
        await pg.goto(STORE); await pg.click(TU); await pg.click('#uadd'); check('üçüncüde yalnız yeni rumuz', await pg.locator('#u0').count() == 0); await pg.fill('#u1', 'kerem'); await pg.click('#go'); check('kayıtlı rumuz uyarısı', bool(await pg.inner_text('#err'))); await pg.fill('#u1', '<b>Çok Uzun Rumuz</b>'); await pg.click('#go'); await pg.wait_for_selector('#ubar'); check('üç kullanıcı, taşma yok', await pg.evaluate(fit), await pg.evaluate(bar))
        await pg.screenshot(path=f'{OUT}/kul_7_uc.png'); await pg.click('#uedit'); await pg.screenshot(path=f'{OUT}/kul_8_duzenle.png')
        f = pg.locator('[data-n]'); await f.nth(0).fill('Kerem'); await pg.click('#go'); check('aynı ada izin yok', bool(await pg.inner_text('#err'))); await f.nth(0).fill('Elif'); await f.nth(2).fill('Can'); await pg.click('#go'); await pg.wait_for_selector('#uadd'); check('adlar değişti', await pg.evaluate(bar) == 'Elif Kerem Can*', await pg.evaluate(bar))
        await pg.click('#uedit'); d3 = pg.locator('[data-del]').nth(2); await d3.click(); check('silmeden önce soruyor', (await d3.inner_text()).startswith('Emin') and await pg.evaluate("CT_APP.S.us.length") == 3, await d3.inner_text()); await d3.click(); check('oynayan silinince başkasına geçilir', await pg.evaluate("CT_APP.S.us.length") == 2 and await pg.evaluate('CT_APP.S.name') == 'Elif')
        d2 = pg.locator('[data-del]').nth(1); await d2.click(); await d2.click(); await pg.wait_for_selector('#uadd'); S = await pg.evaluate(store); check('tek kullanıcı kalınca eski düzen', 'us' not in S and S['name'] == 'Elif' and '7x8' in S['f'] and await pg.evaluate(bar) == 'Elif*')
        await ctx.close()
        # İngilizce, 6 kullanıcı sınırı
        ctx = await b.new_context(viewport={'width': 360, 'height': 640}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='en-US'); pg = await ctx.new_page(); pg.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e)))
        await pg.goto(STORE); await pg.click(TU); await pg.click('#uadd'); await pg.fill('#u0', 'Mia'); await pg.fill('#u1', 'Leo'); await pg.click('#go')
        for nm in ('Ava', 'Noah', 'Emma', 'Liam'): await pg.click('#uadd'); await pg.fill('#u1', nm); await pg.click('#go')
        check('en: altı kullanıcı, ekle düğmesi kalkar', await pg.locator('#uadd').count() == 0 and await pg.evaluate(fit), await pg.evaluate(bar)); await pg.screenshot(path=f'{OUT}/kul_9_en.png')
        # değerlendirme ve güncelleme bağlantıları: uygulamada Play Store sayfası, iPhone’da adres boşken ve web sürümünde yok
        PLAY = 'https://play.google.com/store/apps/details?id=com.pekerakademi.tabloom'
        await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#abt'); hr = await pg.eval_on_selector_all('#store a', '(l) => l.map((a) => a.href + "|" + a.target + "|" + a.hasAttribute("data-ext"))')
        check('değerlendir ve güncelle Play Store’a gider', hr == [PLAY + '|_blank|false'] * 2, await pg.inner_text('#store')); check('sürüm numarası görünür', re.search(r'Times Tabloom \d+\.\d+\.\d+', await pg.inner_text('#foot')) is not None); await ctx.close()
        for nm, url, mock in (('iPhone', STORE, "window.Capacitor = { getPlatform: () => 'ios', Plugins: {} };"), ('web', STORE.replace('dist/www', 'dist/web'), '')):
            ctx = await b.new_context(viewport={'width': 360, 'height': 640}, locale='tr-TR'); pg = await ctx.new_page()
            if mock: await pg.add_init_script(mock)
            await pg.goto(url); await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#abt'); check(nm + ': mağaza düğmesi yok', await pg.locator('#store').count() == 0 and await pg.locator('#shr').count() == 1); await ctx.close()
        await b.close()
    print('hatalar:', errs or 'yok'); raise SystemExit(1 if errs else 0)
asyncio.run(main())
