# Mağaza uygulaması: Android geri tuşu (App eklentisi taklit edilir), gömülü Lora yazı tipi, paylaşma eklentisi
import asyncio
from playwright.async_api import async_playwright
STORE = 'file:///home/claude/harita/carpim/dist/www/index.html'
MOCK = """window.__shared = []; window.__exited = 0;
window.Capacitor = { Plugins: {
  App: { addListener: (ev, cb) => { if (ev === 'backButton') window.__back = cb; return Promise.resolve({ remove() {} }); }, exitApp: () => { window.__exited++; } },
  Share: { share: (o) => { window.__shared.push(o.text); return Promise.resolve({}); } }
} };"""
errs = []

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={'width': 390, 'height': 800}, locale='tr-TR')
        pg.on('pageerror', lambda e: errs.append('sayfa hatası: ' + str(e)))
        await pg.add_init_script(MOCK)
        await pg.goto(STORE)
        await pg.wait_for_timeout(400)
        ok = await pg.evaluate("typeof window.__back === 'function'")
        print('geri tuşu dinleniyor:', ok)
        if not ok: errs.append('geri tuşu dinleyicisi yok')
        # ana sayfada geri → çıkış
        await pg.evaluate('window.__back()')
        ex = await pg.evaluate('window.__exited')
        print('ana sayfada geri → çıkış:', ex)
        if ex != 1: errs.append('ana sayfada çıkış çağrılmadı')
        # başka ekranda geri → ana sayfa
        await pg.click('#exam')
        await pg.wait_for_selector('#go')
        await pg.evaluate('window.__back()')
        await pg.wait_for_selector('#exam')
        print('sınav ekranından geri → ana sayfa: tamam')
        if await pg.evaluate('window.__exited') != 1: errs.append('ekrandan geri dönerken çıkış çağrıldı')
        # açık büyükler kutusu: geri → kutu kapanır, ekran değişmez
        await pg.click('#tch'); await pg.click('#new')
        await pg.wait_for_selector('#tn')
        await pg.evaluate("() => { const b = [...document.querySelectorAll('button')].find(x => x.id === 'go'); }")
        await pg.fill('#tn', 'Ayşe Öğretmen'); await pg.fill('#tt', 'Deneme')
        await pg.click('#go')
        await pg.wait_for_selector('#wa')
        await pg.click('#wa')
        await pg.wait_for_selector('.ovl')
        await pg.evaluate('window.__back()')
        await pg.wait_for_timeout(100)
        kalan = await pg.locator('.ovl').count(); ekranda = await pg.locator('#wa').count()
        print('kutu açıkken geri → kutu kapandı:', kalan == 0, '| ekran aynı:', ekranda == 1)
        if kalan or not ekranda: errs.append('büyükler kutusu geri tuşuyla kapanmadı')
        # kapıdan geçince paylaşma eklentisi çağrılır
        await pg.click('#wa'); await pg.wait_for_selector('#gq')
        q = await pg.inner_text('#gq'); a, b2 = [int(x) for x in q.replace('= ?', '').split('×')]
        await pg.fill('#gy', str(a * b2)); await pg.click('#gg')
        await pg.wait_for_timeout(200)
        sh = await pg.evaluate('window.__shared')
        print('paylaşma eklentisi çağrıldı:', len(sh) == 1, '|', (sh[0].split('\n')[0] if sh else ''))
        if len(sh) != 1: errs.append('paylaşma eklentisi çağrılmadı')
        # uygulamayı paylaş (mağaza): kapıdan sonra paylaşma eklentisi, mesajda indirme sayfası
        await pg.click('#hub'); await pg.wait_for_selector('#new'); await pg.goto(STORE); await pg.wait_for_selector('#shr')
        await pg.click('#shr'); await pg.wait_for_selector('#wa'); await pg.click('#wa')
        if await pg.locator('.ovl').count():
            q = await pg.inner_text('#gq'); a, b2 = [int(x) for x in q.replace('= ?', '').split('×')]
            await pg.fill('#gy', str(a * b2)); await pg.click('#gg')
        await pg.wait_for_timeout(200)
        sh = await pg.evaluate('window.__shared')
        last = sh[-1] if sh else ''
        print('uygulamayı paylaş (mağaza):', last[:60], '…', 'indir.html' in last)
        if 'pekerakademi.github.io/Tabloom/indir.html' not in last: errs.append('paylaşma mesajında indirme bağlantısı yok')
        await pg.evaluate('window.__back()'); await pg.wait_for_selector('#exam')
        # uygulamayı paylaş (web): WhatsApp bağlantısı ve kopyalanacak mesaj
        wp = await b.new_page(viewport={'width': 390, 'height': 800}, locale='tr-TR')
        wp.on('pageerror', lambda e: errs.append('web sayfa hatası: ' + str(e)))
        await wp.goto('file:///home/claude/harita/carpim/dist/web/index.html'); await wp.click('#shr'); await wp.wait_for_selector('#wa')
        href = await wp.get_attribute('#wa', 'href'); box = await wp.locator('#mb').text_content()
        print('uygulamayı paylaş (web):', box)
        if not href.startswith('https://wa.me/?text=') or 'indir.html' not in box: errs.append('web paylaşma mesajı hatalı')
        await wp.close()
        # yazı tipi: Lora yerel dosyadan
        await pg.evaluate('document.fonts.ready')
        lora = await pg.evaluate("document.fonts.check('700 22px Lora') && [...document.fonts].some(f => f.family.replace(/\"/g,'') === 'Lora' && f.status === 'loaded')")
        print('Lora yerel dosyadan yüklendi:', lora)
        if not lora: errs.append('Lora yüklenmedi')
        await b.close()
    print('HATALAR:', errs or 'yok')

asyncio.run(main())
