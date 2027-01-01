# Mağaza uygulaması: Android geri tuşu (App eklentisi taklit edilir), turdan çıkma onayı, gömülü Lora yazı tipi,
# paylaşma eklentisi (kapı yok), titreşim (Haptics) ve günlük hatırlatma (LocalNotifications) eklentileri, ses ayarı
import asyncio, json
from playwright.async_api import async_playwright
from tanitim import quiet
STORE = 'file:///home/claude/harita/carpim/dist/www/index.html'
MOCK = """window.__shared = []; window.__exited = 0; window.__vib = []; window.__sched = []; window.__cancel = []; window.__perm = 'prompt'; window.__permAsk = 0;
window.Capacitor = { Plugins: {
  App: { addListener: (ev, cb) => { if (ev === 'backButton') window.__back = cb; return Promise.resolve({ remove() {} }); }, exitApp: () => { window.__exited++; } },
  Share: { share: (o) => { window.__shared.push(o.text); return Promise.resolve({}); } },
  Haptics: { vibrate: (o) => { window.__vib.push(o && o.duration); return Promise.resolve(); } },
  LocalNotifications: {
    checkPermissions: () => Promise.resolve({ display: window.__perm }),
    requestPermissions: () => { window.__permAsk++; window.__perm = window.__grant || 'denied'; return Promise.resolve({ display: window.__perm }); },
    schedule: (o) => { window.__sched.push(o.notifications); return Promise.resolve({ notifications: o.notifications.map((n) => ({ id: n.id })) }); },
    cancel: (o) => { window.__cancel.push(o.notifications.length); return Promise.resolve(); }
  }
} };"""
errs = []

async def answer_one(pg, right=True):
    p = await pg.evaluate("""() => { const q = document.getElementById('q'); const out = [];
      q.childNodes.forEach((n) => { if (n.id === 'slot') out.push(null); else out.push(...n.textContent.trim().split(/\\s+/).filter(Boolean)); }); return out; }""")
    if '→' in p: ans = int(p[0])
    else:
        a, op, b, _, c = p
        ans = int(a) // int(b) if op in ('÷', ':') else int(a) * int(b) if c is None else int(c) // int(b if a is None else a)
    v = ans if right else ans + 1
    for d in str(v): await pg.click(f'.key[data-k="{d}"]')
    await pg.click('.key[data-k="ok"]'); await pg.wait_for_timeout(120)
    if await pg.locator('#nextBtn:not([hidden])').count(): await pg.click('#nextBtn')
    await pg.wait_for_timeout(700)

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        quiet(b)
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
        # sekmeler ana ekranlarda görünür; iletişim Ayarlar → Paylaş ve iletişim'de
        await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#abt'); print('iletişim:', (await pg.inner_text('#foot')).replace('\n', ' / '))
        await pg.evaluate('window.__back()'); print('geri → Ayarlar:', await pg.locator('#prefs').count() == 1); await pg.evaluate('window.__back()'); await pg.wait_for_selector('#exam'); print('geri → Oyna: tamam')
        if await pg.evaluate('window.__exited') != 1: errs.append('Ayarlardan geri dönerken çıkış çağrıldı')
        # başka ekranda geri → ana sayfa
        await pg.click('#exam')
        await pg.wait_for_selector('#go')
        print('sekmeler tablo seçiminde gizli:', not await pg.is_visible('#tabs'))
        if await pg.is_visible('#tabs'): errs.append('sekmeler tablo seçiminde görünüyor')
        await pg.click('#schg'); await pg.wait_for_selector('.sheet'); await pg.evaluate('window.__back()'); await pg.wait_for_timeout(60)
        print('açık pencerede geri → pencere kapandı:', await pg.locator('.sheet').count() == 0 and await pg.locator('.pk').count() == 9)
        if await pg.locator('.sheet').count() or not await pg.locator('.pk').count(): errs.append('pencere geri tuşuyla kapanmadı')
        await pg.evaluate('window.__back()')
        await pg.wait_for_selector('#exam')
        print('sınav ekranından geri → ana sayfa: tamam')
        if await pg.evaluate('window.__exited') != 1: errs.append('ekrandan geri dönerken çıkış çağrıldı')
        # sınav sürerken geri → onay kutusu; geri bir daha → kutu kapanır, sınav sürer; Çık → ana sayfa
        await pg.click('#exam'); await pg.click('.pk[data-v="3"]'); await pg.click('#go')
        if await pg.locator('.task').count():
            for _ in range(4): await answer_one(pg)
            await pg.click('#go')
        await pg.wait_for_selector('#keys')
        await pg.evaluate('window.__back()'); await pg.wait_for_selector('.ovl')
        print('sınavda geri → onay kutusu:', await pg.locator('.ovl').count() == 1)
        await pg.evaluate('window.__back()'); await pg.wait_for_timeout(100)
        print('kutu açıkken geri → kutu kapandı, sınav sürüyor:', await pg.locator('.ovl').count() == 0 and await pg.locator('#keys').count() == 1)
        if await pg.locator('.ovl').count() or not await pg.locator('#keys').count(): errs.append('onay kutusu geri tuşuyla kapanmadı')
        # yanlış cevapta titreşim, doğru cevapta yok
        v0 = len(await pg.evaluate('window.__vib')); await answer_one(pg, True); v1 = len(await pg.evaluate('window.__vib')); await answer_one(pg, False); v2 = len(await pg.evaluate('window.__vib'))
        print('titreşim: doğruda', v1 - v0, '· yanlışta', v2 - v1, '· süre', (await pg.evaluate('window.__vib'))[-1:])
        if v1 != v0 or v2 != v1 + 1: errs.append('titreşim yanlış zamanda')
        await pg.evaluate('window.__back()'); await pg.wait_for_selector('.ovl'); await pg.click('#lvGo'); await pg.wait_for_selector('#exam')
        print('Çık → ana sayfa: tamam')
        # öğretmen ödevi: gönder düğmesi doğrudan paylaşma eklentisini açar (kapı yok)
        await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#tch'); await pg.click('#new')
        await pg.wait_for_selector('#tn')
        await pg.fill('#tn', 'Ayşe Öğretmen'); await pg.fill('#tt', 'Deneme')
        await pg.click('#go'); await pg.click('.pk[data-v="6"]'); await pg.click('#go'); await pg.click('#go')
        await pg.wait_for_selector('#wa')
        await pg.click('#wa'); await pg.wait_for_timeout(200)
        sh = await pg.evaluate('window.__shared')
        print('paylaşma eklentisi doğrudan çağrıldı:', len(sh) == 1 and await pg.locator('.ovl').count() == 0, '|', (sh[0].split('\n')[0] if sh else ''))
        if len(sh) != 1: errs.append('paylaşma eklentisi çağrılmadı')
        # uygulamayı paylaş (mağaza): mesajda indirme sayfası
        await pg.goto(STORE); await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#abt'); await pg.wait_for_selector('#shr')
        await pg.click('#shr'); await pg.wait_for_selector('#wa'); await pg.click('#wa'); await pg.wait_for_timeout(200)
        sh = await pg.evaluate('window.__shared'); last = sh[-1] if sh else ''
        print('uygulamayı paylaş (mağaza):', last[:60], '…', 'indir.html' in last)
        if 'pekerakademi.github.io/Tabloom/indir.html' not in last: errs.append('paylaşma mesajında indirme bağlantısı yok')
        for _ in range(3): await pg.evaluate('window.__back()')
        await pg.wait_for_selector('#exam'); await pg.click('#tabs [data-tab="prefs"]')
        # ayarlar: ses ve titreşim kapanır/açılır, kayıtta kalır
        await pg.click('#prefs .pref[data-k="snd"]'); await pg.click('#prefs .pref[data-k="vib"]')
        st = await pg.evaluate('[CT_APP.S.snd, CT_APP.S.vib]'); print('ses ve titreşim kapalı:', st, '|', await pg.locator('#prefs .pref').evaluate_all('(b) => b.map((x) => x.textContent + " " + x.getAttribute("aria-checked"))'))
        if st != [False, False]: errs.append('ses/titreşim ayarı kaydedilmedi')
        v3 = len(await pg.evaluate('window.__vib'))
        await pg.click('#prefs .pref[data-k="vib"]'); v4 = len(await pg.evaluate('window.__vib')); await pg.click('#prefs .pref[data-k="snd"]')
        print('titreşim açılınca deneme titreşimi:', v4 - v3 == 1)
        # günlük hatırlatma: izin reddedilirse açılmaz; izin verilirse 14 günlük bildirim kurulur
        await pg.evaluate("window.__grant = 'denied'"); await pg.click('#prefs .pref[data-k="rem"]'); await pg.wait_for_timeout(200)
        print('izin reddedildi:', await pg.inner_text('#remErr'), '| açık mı:', await pg.evaluate('!!CT_APP.S.rem'))
        if await pg.evaluate('!!CT_APP.S.rem'): errs.append('izin yokken hatırlatma açıldı')
        await pg.evaluate("window.__perm = 'prompt'; window.__grant = 'granted'"); await pg.click('#prefs .pref[data-k="rem"]'); await pg.wait_for_timeout(250)
        sc = await pg.evaluate('window.__sched'); lastS = sc[-1] if sc else []
        times = sorted(set(n['schedule']['at'][11:16] for n in lastS))
        print('hatırlatma açıldı:', await pg.evaluate('!!CT_APP.S.rem'), '| bildirim sayısı:', len(lastS), '| saat (UTC):', times, '| simge:', lastS[0].get('smallIcon') if lastS else None, '| metin:', lastS[0]['body'] if lastS else '')
        if not (13 <= len(lastS) <= 14): errs.append('hatırlatma sayısı beklenmedik')
        await pg.fill('#remT', '07:45'); await pg.dispatch_event('#remT', 'change'); await pg.wait_for_timeout(200)
        sc = await pg.evaluate('window.__sched'); lastS = sc[-1]
        loc = await pg.evaluate("(a) => a.map((s) => { const d = new Date(s); return String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0'); })", [n['schedule']['at'] for n in lastS])
        print('saat değişti → yerel saat:', sorted(set(loc)), '| ilk gün bugün mü yarın mı:', lastS[0]['schedule']['at'][:10])
        if set(loc) != {'07:45'}: errs.append('hatırlatma saati yanlış')
        # o günün tekrarı yapıldıysa bugün bildirim yok
        await pg.evaluate("CT_APP.S.daily = { day: Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 864e5) }; CT_APP.S.remT = '23:59'; localStorage.setItem('pk-carpim-v1', JSON.stringify(CT_APP.S))")
        await pg.goto(STORE); await pg.wait_for_timeout(300)
        sc = await pg.evaluate('window.__sched'); print('tekrar yapıldıktan sonra açılışta kurulan:', len(sc[-1]) if sc else 0, '(bugün hariç 13 beklenir)')
        if not sc or len(sc[-1]) != 13: errs.append('günün tekrarı yapılınca bugünkü bildirim atlanmadı')
        await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#prefs .pref[data-k="rem"]'); await pg.wait_for_timeout(200)
        print('hatırlatma kapatıldı:', not await pg.evaluate('!!CT_APP.S.rem'), '| iptal çağrıları:', await pg.evaluate('window.__cancel.length'))
        # uygulamayı paylaş (web): WhatsApp bağlantısı ve kopyalanacak mesaj
        wp = await b.new_page(viewport={'width': 390, 'height': 800}, locale='tr-TR')
        wp.on('pageerror', lambda e: errs.append('web sayfa hatası: ' + str(e)))
        await wp.goto('file:///home/claude/harita/carpim/dist/web/index.html'); await wp.click('#tabs [data-tab="prefs"]'); await wp.click('#abt'); await wp.click('#shr'); await wp.wait_for_selector('#wa')
        href = await wp.get_attribute('#wa', 'href'); box = await wp.locator('#mb').text_content()
        print('uygulamayı paylaş (web):', box)
        if not href.startswith('https://wa.me/?text=') or 'indir.html' not in box: errs.append('web paylaşma mesajı hatalı')
        await wp.goto('file:///home/claude/harita/carpim/dist/web/index.html'); await wp.click('#tabs [data-tab="prefs"]')
        print('web: hatırlatma düğmesi yok:', await wp.locator('#prefs .pref[data-k="rem"]').count() == 0)
        await wp.close()
        # görünüm: Çiçekli ↔ Klasik, açık ↔ koyu; kayıtta kalır, telefon koyuya geçince “Telefona göre” uyar
        look = '[document.documentElement.dataset.look, document.documentElement.dataset.tone].join(" ")'
        a0 = await pg.evaluate(look); await pg.emulate_media(color_scheme='dark'); await pg.wait_for_timeout(150); a1 = await pg.evaluate(look); await pg.click('#tone [data-v="l"]'); a2 = await pg.evaluate(look); await pg.click('#lk [data-v="c"]'); a3 = await pg.evaluate(look); await pg.click('#tone [data-v="d"]'); await pg.emulate_media(color_scheme='light'); await pg.goto(STORE); a4 = await pg.evaluate(look)
        print('görünüm:', a0, '→ telefon koyu', a1, '→ açık seç', a2, '→ klasik', a3, '→ koyu seç, telefon açık, yeniden aç', a4)
        if [a0, a1, a2, a3, a4] != ['f light', 'f dark', 'f light', 'c light', 'c dark']: errs.append('görünüm seçimi')
        # yazı tipi: Lora yerel dosyadan
        await pg.evaluate('document.fonts.ready')
        lora = await pg.evaluate("document.fonts.check('700 22px Lora') && [...document.fonts].some(f => f.family.replace(/\"/g,'') === 'Lora' && f.status === 'loaded')")
        print('Lora yerel dosyadan yüklendi:', lora)
        if not lora: errs.append('Lora yüklenmedi')
        await pg.click('#tabs [data-tab="prefs"]'); await pg.click('#lk [data-v="f"]'); await pg.wait_for_timeout(300); await pg.evaluate('document.fonts.ready')
        fl = await pg.evaluate("['Grandstander', 'Andika'].map((n) => [...document.fonts].some((f) => f.family.replace(/\"/g, '') === n && f.status === 'loaded'))"); print('Grandstander ve Andika yerel dosyadan yüklendi:', fl)
        if not all(fl): errs.append('Çiçekli görünümün yazı tipi yüklenmedi')
        await b.close()
    print('HATALAR:', errs or 'yok')

asyncio.run(main())
