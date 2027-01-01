# Ödev: öğretmen hazırlar → öğrenciler çözer (hedef, çalışma, yeniden deneme, geç teslim) → öğretmen sonuçları yapıştırır
# (sınıf listesi, değiştirilmiş mesaj, sınıf tablosu), sonuç bağlantısı, mağaza biçiminde O-/R- kodları
import asyncio, os, re, random
from urllib.parse import unquote
from tanitim import quiet
src = open(os.path.join(os.path.dirname(__file__), 'e2e.py'), encoding='utf-8').read()
exec(src[:src.index('async def main')])  # qparts, solve, answer_all, warm_if, watch, errs, WEB, STORE, OUT

async def student(ctx, link, name, wrong, tag):
    pg = await ctx.new_page(); watch(pg, tag)
    await pg.goto(link); await pg.wait_for_timeout(200)
    head = await pg.inner_text('main')
    await pg.fill('#nm', name); await pg.click('#go')
    await warm_if(pg, tag)
    n, res, hints = await answer_all(pg, tag, wrong=wrong)
    return pg, n, res, head

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        quiet(b)
        T = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        tp = await T.new_page(); watch(tp, 'öğretmen')
        await tp.goto(WEB); await tab(tp, 'prefs'); await tp.click('#tch'); await tp.screenshot(path=f'{OUT}/odev_01_hub.png')
        await tp.click('#new')
        await tp.click('#go'); print('boş form uyarısı:', await tp.inner_text('#err'))
        await tp.fill('#tn', 'Ayşe Öğretmen'); await tp.fill('#tt', '4-B · 6–9 tabloları'); await tp.click('#go'); await tp.screenshot(path=f'{OUT}/odev_02a_tablo.png'); await pick(tp, [6, 7, 8, 9])
        # geri dönünce yazılanlar ve seçim duruyor
        await tp.click('#homeBtn'); k1 = await tp.locator('.pk.on').count(); await tp.click('#homeBtn'); k2 = await tp.input_value('#tt'); await tp.click('#go'); await tp.click('#go'); print('geri dönünce seçim ve ad duruyor:', k1 == 4 and k2.startswith('4-B'))
        if k1 != 4 or not k2.startswith('4-B'): errs.append('ödev adımlarında geri dönünce kayboldu')
        await tp.click('details summary'); await tp.fill('#tw', '0532 abc'); await tp.click('#cn .chip[data-v="10"]')
        print('hedef seçenekleri (10 soru):', [await c.inner_text() for c in await tp.locator('#gl .chip').all()])
        await tp.click('#go'); print('hatalı numara uyarısı:', await tp.inner_text('#err'))
        await tp.fill('#tw', '+90 532 111 22 33')
        await tp.screenshot(path=f'{OUT}/odev_02_form.png', full_page=True)
        await tp.click('#go')
        msg = await tp.locator('#mb').text_content(); print('ödev mesajı:\n' + msg)
        link = re.search(r'https://\S+#o-[0-9A-Za-z]+', msg).group(0); local_link = WEB + link[link.index('#'):]
        await tp.screenshot(path=f'{OUT}/odev_03_hazir.png', full_page=True)

        # öğrenci 1: önce hedefin altında, çalışma, yeniden deneme
        S1 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        a, n, res, head = await student(S1, local_link, 'Ali Kaya', 0.6, 'odev_ali')
        print('öğrenci ekranı:', head.replace('\n', ' | ')[:200])
        print('1. deneme:', n, 'soru,', res.count('doğru'), 'doğru')
        txt = await a.inner_text('main'); print('hedef satırı:', [l for l in txt.split('\n') if 'Hedef' in l][:1])
        await a.screenshot(path=f'{OUT}/odev_04_ali1.png'); await a.click('#snd'); href = await a.get_attribute('#wa', 'href'); print('doğrudan öğretmene:', href.startswith('https://wa.me/905321112233?text='))
        await a.click('#homeBtn')
        if await a.locator('#prac').count():
            await a.click('#prac'); await answer_all(a, 'odev_ali_calisma')
            print('çalışma sonunda ödeve dön düğmesi:', await a.locator('#bk').count())
            if await a.locator('#nx').count():  # birden fazla tur varsa ödeve dön
                pass
            await a.click('#bk')
        print('ödev ekranında en iyi sonuç:', await a.inner_text('.ok-line'))
        await a.click('#go'); await warm_if(a, 'odev_ali2'); n2, res2, _ = await answer_all(a, 'odev_ali2', wrong=0.0)
        print('2. deneme doğru:', res2.count('doğru'), '|', [l for l in (await a.inner_text('main')).split('\n') if 'en iyi' in l.lower()][:1])
        await a.click('#snd'); m1 = await a.locator('#mb').text_content(); print('Ali mesajı:\n' + m1)
        print('bağlantı mesajla aynı:', unquote((await a.get_attribute('#wa', 'href')).split('text=')[1]) == m1)

        # öğrenci 2: hedefin altında kalır, mesajındaki sonuç satırı elle değiştirilir
        S2 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        z, n, res, _ = await student(S2, local_link, 'Zeynep', 0.4, 'odev_zey')
        await z.click('#snd'); m2 = await z.locator('#mb').text_content()
        m2t = re.sub(r'Sonuç: (\d+) /', lambda m: 'Sonuç: ' + str(min(10, int(m.group(1)) + 3)) + ' /', m2, count=1)
        print('Zeynep mesajı değiştirildi mi:', m2t != m2)

        # öğrenci 3: son günü geçmiş ödev (kod sayfada üretilir)
        H = await tp.evaluate("(l) => CT.decodeHW(l.split('#o-')[1])", link)
        old = await tp.evaluate("(H) => { const d = new Date(); const today = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); return CT.encodeHW(Object.assign({}, H, { id: 'late01', due: today - 2, title: 'Geçmiş ödev' })); }", H)
        S3 = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        c3 = await S3.new_page(); watch(c3, 'geç'); await c3.goto(WEB + '#o-' + old); await c3.wait_for_timeout(200)
        print('geç uyarısı:', await c3.inner_text('.late'))
        await c3.fill('#nm', 'Can'); await c3.click('#go'); await warm_if(c3, 'odev_can'); await answer_all(c3, 'odev_can', wrong=0.1)
        await c3.click('#snd'); m3 = await c3.locator('#mb').text_content(); print('geç teslim satırı:', [l for l in m3.split('\n') if 'Geç' in l])

        # öğretmen: hepsini birden yapıştırır
        await tp.goto(WEB); await tab(tp, 'prefs'); await tp.click('#tch'); await tp.click('#res')
        await tp.fill('#tx', m1 + '\n\n' + m2t + '\n\n' + m3); await tp.click('#add')
        print('eklenen:', await tp.inner_text('.ok-line'))
        print('ödev seçici:', [await c.inner_text() for c in await tp.locator('#hs .chip').all()])
        await tp.click('#hs .chip:has-text("4-B")')
        rows = await tp.eval_on_selector_all('.cmp tbody tr', 'rs => rs.map(r => r.innerText.replace(/\\t/g, " | "))'); print('sınıf listesi:', rows)
        print('özet:', await tp.inner_text('.card p:nth-of-type(2)'))
        print('zorlanılan işlemler:', (await tp.inner_text('.tags'))[:160].replace('\n', ' '))
        await tp.screenshot(path=f'{OUT}/odev_05_sinif.png', full_page=True)
        await tp.click('.rowk >> nth=0'); print('öğrenci ayrıntısı:', (await tp.inner_text('main'))[:120].replace('\n', ' | '))
        await tp.click('#bk')
        # aynı mesaj ikinci kez yapıştırılınca öğrenci sayısı artmaz
        await tp.fill('#tx', m1); await tp.click('#add'); await tp.click('#hs .chip:has-text("4-B")')
        print('tekrar yapıştırınca satır sayısı:', await tp.locator('.cmp tbody tr').count())
        await tp.click('#hs .chip:has-text("Geçmiş")'); print('geç ödev satırı:', await tp.eval_on_selector_all('.cmp tbody tr', 'rs => rs.map(r => r.innerText.replace(/\\t/g, " | "))'))
        # sonuç bağlantısı doğrudan açılır
        rlink = re.search(r'#r-[0-9A-Za-z]+', m1).group(0)
        T2 = await b.new_context(viewport={'width': 390, 'height': 844}, locale='tr-TR'); t2 = await T2.new_page(); watch(t2, 'öğretmen2')
        await t2.goto(WEB + rlink); await t2.wait_for_timeout(200)
        print('sonuç bağlantısı:', (await t2.inner_text('main'))[:80].replace('\n', ' | '), '| düğme:', await t2.inner_text('#bk'))
        await t2.click('#bk'); print('eklendi, satır:', await t2.locator('.cmp tbody tr').count())
        # bozuk kod
        await t2.goto(WEB + rlink[:-3] + 'AAA'); await t2.wait_for_timeout(200)
        print('bozuk sonuç kodu:', await t2.inner_text('main') if await t2.locator('#err').count() == 0 else await t2.inner_text('#err'))

        # mağaza biçimi: kodlar O-/R- ile, yapıştırarak açılır; öğretmen numarasına gönderme doğrudan (kapı yok, 4.12.2026)
        M = await b.new_context(viewport={'width': 390, 'height': 844}, locale='tr-TR'); mp = await M.new_page(); watch(mp, 'mağaza')
        await mp.goto(STORE); await tab(mp, 'prefs'); await mp.click('#tch'); await mp.click('#new')
        await mp.fill('#tn', 'Ms Smith'); await mp.fill('#tt', 'Class 4B'); await mp.click('#go'); await pick(mp, [2, 5]); await mp.click('details summary'); await mp.fill('#tw', '447700900123'); await mp.click('#go')
        sm = await mp.locator('#mb').text_content(); print('mağaza ödev mesajı son satırlar:', sm.split('\n')[-2:])
        M2 = await b.new_context(viewport={'width': 390, 'height': 844}, locale='en-GB'); sp = await M2.new_page(); watch(sp, 'mağaza öğrenci')
        await sp.goto(STORE); await sp.click('#code'); await sp.fill('#tx', sm); await sp.click('#go'); await sp.wait_for_timeout(200)
        print('mağazada ödev açıldı:', (await sp.inner_text('#ttl')), '|', await sp.inner_text('main >> p >> nth=0'))
        await sp.fill('#nm', 'Sam'); await sp.click('#go'); await warm_if(sp, 'odev_sam'); await answer_all(sp, 'odev_sam', wrong=0.2); await sp.click('#snd')
        async with sp.context.expect_page() as pop: await sp.click('#wa')
        wpg = await pop.value; print('öğretmene gönderirken kutu yok:', await sp.locator('.ovl').count() == 0, '| açılan:', wpg.url[:30]); await wpg.close()
        smsg = await sp.locator('#mb').text_content(); print('İngilizce sonuç mesajı:', smsg.split('\n')[:3], '| kod satırı:', smsg.split('\n')[-1][:12])
        await mp.goto(STORE); await mp.click('#code'); await mp.fill('#tx', smsg); await mp.click('#go'); await mp.wait_for_timeout(200)
        print('mağazada sonuç eklendi:', await mp.inner_text('.ok-line'), '| satır:', await mp.locator('.cmp tbody tr').count())
        await mp.screenshot(path=f'{OUT}/odev_06_magaza_sinif.png', full_page=True)
        await b.close()
    print('HATALAR:', errs or 'yok')

asyncio.run(main())
