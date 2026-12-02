import re
# Çarpım tablosu oyunu — tarayıcı sınaması (derlenmiş dist/web ve dist/www)
# ısınma, sınav (ipucu ve Devam), çalışma, günün tekrarı, tablo kodu (taşıma, görüntüleme, yükleme),
# mesajla rövanş (bağlantı ve yapıştırma, yazma payları), aynı telefonda rövanş, İngilizce, mağaza profili (büyükler için kapı)
import asyncio, os, re, random
from playwright.async_api import async_playwright
WEB = 'file:///home/claude/harita/carpim/dist/web/index.html'
STORE = 'file:///home/claude/harita/carpim/dist/www/index.html'
OUT = '/home/claude/harita/carpim/test/shots'
random.seed(11)
errs = []
local = lambda l: WEB + l[l.index('#'):]

async def qparts(pg):
    return await pg.evaluate("""() => { const q = document.getElementById('q'); const out = [];
      q.childNodes.forEach((n) => { if (n.id === 'slot') out.push(null); else out.push(...n.textContent.trim().split(/\\s+/).filter(Boolean)); }); return out; }""")

def solve(p):
    if '→' in p: return int(p[0])
    a, op, b, _, c = p
    if op in ('÷', ':'): return int(a) // int(b)
    if c is None: return int(a) * int(b)
    return int(c) // int(b if a is None else a)

async def answer_all(pg, tag, wrong=0.0, skip=0.0, slow=(), shots=(), keyboard=False, limit=80):
    n = 0; res = []; hints = 0
    while await pg.locator('#keys').count():
        top = await pg.inner_text('.qtop span')
        p = await qparts(pg); ans = solve(p)
        if not await pg.evaluate('document.documentElement.scrollWidth <= window.innerWidth'): errs.append(f'taşma {tag} {p}')
        if n in slow: await pg.wait_for_timeout(3700)
        r = random.random(); warm = '→' in p
        if not warm and r < skip:
            await pg.click('#skip'); res.append('pas')
        else:
            v = ans if (warm or r >= skip + wrong) else (ans + random.choice([1, -1, 10]) if ans > 1 else ans + 1)
            for d in str(v):
                if keyboard: await pg.keyboard.press(d)
                else: await pg.click(f'.key[data-k="{d}"]')
            if n in shots: await pg.screenshot(path=f'{OUT}/{tag}_q{n}.png')
            if keyboard: await pg.keyboard.press('Enter')
            else: await pg.click('.key[data-k="ok"]')
            res.append('doğru' if v == ans else 'yanlış')
        await pg.wait_for_timeout(120)
        if await pg.locator('#nextBtn:not([hidden])').count():
            hints += 1
            if n in shots or hints == 1: await pg.screenshot(path=f'{OUT}/{tag}_ipucu{n}.png')
            if keyboard: await pg.keyboard.press('Enter')
            else: await pg.click('#nextBtn')
        else:
            await pg.wait_for_function("(t) => !document.querySelector('.qtop span') || document.querySelector('.qtop span').textContent !== t || !document.getElementById('fb') || document.getElementById('fb').textContent === ''", arg=top, timeout=6000)
        await pg.wait_for_function("() => !document.getElementById('fb') || document.getElementById('fb').textContent === ''", timeout=6000)
        n += 1
        if n > limit: errs.append('çok soru ' + tag); break
    return n, res, hints

async def warm_if(pg, tag):
    # ısınma girişi → üç sayı → hazırsın
    h = await pg.inner_text('h2') if await pg.locator('h2').count() else ''
    if await pg.locator('#keys').count() == 0 and await pg.locator('#go').count() and ('Isınma' in h or 'Warm-up' in h):
        await pg.screenshot(path=f'{OUT}/{tag}_isinma.png'); await pg.click('#go')
        await answer_all(pg, tag + '_isinma', shots=(0,))
        msg = await pg.inner_text('main'); await pg.click('#go'); return msg.replace('\n', ' ')
    return None

def watch(pg, name):
    pg.on('pageerror', lambda e: errs.append(f'{name}: {e}'))
    pg.on('console', lambda m: errs.append(f'{name} console: {m.text}') if m.type == 'error' and 'font' not in m.text.lower() and 'ERR_' not in m.text else None)

async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        ca = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        A = await ca.new_page(); watch(A, 'A')
        await A.goto(WEB); await A.screenshot(path=f'{OUT}/01_ana_bos.png', full_page=True)
        print('günün tekrarı kartı:', (await A.inner_text('.daily')).replace('\n', ' | '))
        # --- sınav: ısınma, ipucu ---
        await A.click('#exam'); await A.fill('#nm', 'Kartal'); await A.click('[data-p="6-9"]'); await A.click('#go')
        print('ısınma sonucu:', await warm_if(A, '02'))
        n, res, hints = await answer_all(A, '03_sinav', wrong=0.2, skip=0.05, slow=(3,), shots=(0, 3))
        print('sınav', n, 'soru;', res.count('doğru'), 'doğru;', hints, 'ipucu')
        await A.screenshot(path=f'{OUT}/04_sinav_sonuc.png', full_page=True)
        href = await A.get_attribute('#wa', 'href'); import urllib.parse as up
        print('gönderme: numarasız WhatsApp (kişiyi kullanıcı seçer):', href.startswith('https://wa.me/?text='), '| kopyala düğmesi:', await A.locator('#cpm').count(), '| mesaj kutusu aynı:', up.unquote(href.split('text=')[1]) == await A.locator('#mb').text_content())
        print('mesaj:\n' + up.unquote(href.split('text=')[1]))
        print('alt bilgide okul programı yok:', 'program' not in (await A.inner_text('#foot')).lower())
        if await A.locator('#prac').count():
            await A.click('#prac'); n2, r2, h2 = await answer_all(A, '05_calisma', wrong=0.25)
            print('çalışma', n2, 'soru,', r2.count('yanlış'), 'yanlış,', h2, 'ipucu'); await A.screenshot(path=f'{OUT}/05_calisma_son.png', full_page=True)
            await A.click('#hm')
        # --- günün tekrarı ---
        await A.click('#daily'); n3, r3, h3 = await answer_all(A, '06_gunluk', wrong=0.1)
        print('günün tekrarı', n3, 'soru'); await A.screenshot(path=f'{OUT}/06_gunluk_son.png', full_page=True); await A.click('#hm')
        print('günlük kart:', (await A.inner_text('.daily')).replace('\n', ' | '))
        await A.screenshot(path=f'{OUT}/07_ana_dolu.png', full_page=True)
        await A.click('#hb .tile[data-g="1"]'); print('durum sayıları:', await A.evaluate("(() => { const c = {}; Object.keys(CT_APP.S.f).forEach((k) => { const s = CT_APP.statusOf(k); c[s] = (c[s] || 0) + 1; }); return c; })()"))
        # dün ezber yapılmış gibi: bir işlemin kaydını bir gün geri al → bugün yeniden ezber → kalıcı
        print('kalıcı ezber sınaması:', await A.evaluate("""(() => { const S = CT_APP.S, k = Object.keys(S.f).find((x) => CT_APP.statusOf(x) === 'n'); if (!k) return 'n yok';
          const h = S.f[k]; const before = CT_APP.statusOf(k); h.forEach((e) => (e[2] -= 1)); const mid = CT_APP.statusOf(k); h.push(['g', 12, h[h.length - 1][2] + 1]); return k + ': ' + before + ' → ' + mid + ' → ' + CT_APP.statusOf(k); })()"""))
        # --- tablo kodu ---
        await A.click('#move'); code = await A.inner_text('#cb'); print('tablo kodu uzunluğu', len(code), code[:40])
        await A.screenshot(path=f'{OUT}/08_tablo_kodu.png', full_page=True)
        cb = await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')
        B = await cb.new_page(); watch(B, 'B'); await B.goto(WEB)
        await B.click('#code'); await B.fill('#tx', 'Tablo kodum (Kartal):\n' + code); await B.click('#go'); await B.wait_for_timeout(200)
        await B.screenshot(path=f'{OUT}/09_kod_goruntule.png', full_page=True); print('kod görüntüleme:', (await B.inner_text('main')).split('\n')[2][:120])
        await B.click('#ld'); await B.click('#yes'); await B.click('#hm')
        same = await B.evaluate("JSON.stringify(Object.keys(CT_APP.summary()).sort().map((k) => [k, CT_APP.statusOf(k)]))") == await A.evaluate("JSON.stringify(Object.keys(CT_APP.summary()).sort().map((k) => [k, CT_APP.statusOf(k)]))")
        print('yüklenen tablo aynı mı:', same)
        # --- mesajla rövanş ---
        await A.goto(WEB); await A.click('#duel'); await A.fill('#n0', 'Ali'); await A.click('#rg .tile[data-g="4"]'); await A.click('[data-p="all"]'); await A.click('#go')
        print('ısınma (aynı gün ikinci kez):', await warm_if(A, '10'))
        await answer_all(A, '10_ali', wrong=0.2, keyboard=True)
        msg = await A.inner_text('#cb'); link = re.search(r'(https://pekerakademi.github.io/Tabloom/#d-[0-9A-Za-z]+)', msg).group(1)
        await A.screenshot(path=f'{OUT}/11_davet.png', full_page=True); print('davet:', msg.split('\n')[0])
        C = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='tr-TR')).new_page(); watch(C, 'C')
        await C.goto(local(link)); await C.fill('#nm', 'Ayşe'); await C.click('#go')
        print('Ayşe ısınma:', await warm_if(C, '12'))
        await answer_all(C, '12_ayse', wrong=0.1, slow=(2,))
        await C.screenshot(path=f'{OUT}/13_rovans_sonuc.png', full_page=True)
        print('sonuç:', await C.inner_text('.win'), '|', (await C.inner_text('.cmp + p')))
        await C.click('#snd'); msg2 = await C.inner_text('#cb'); link2 = re.search(r'(https://pekerakademi.github.io/Tabloom/#d-[0-9A-Za-z]+)', msg2).group(1)
        await A.goto(local(link2)); await A.wait_for_timeout(200); await A.click('[data-me="0"]')
        await warm_if(A, '14'); await answer_all(A, '14_ali2', wrong=0.1)
        msg3 = await A.inner_text('#cb')
        await C.goto(WEB); await C.click('#code'); await C.fill('#tx', msg3); await C.click('#go'); await C.wait_for_timeout(200)
        print('2. davet ekranında ad soruluyor mu:', await C.locator('#nm').count(), '| önceki tur kartı:', await C.locator('.card .vs').count())
        await C.click('#go'); await warm_if(C, '15'); await answer_all(C, '15_ayse2', wrong=0.3)
        print('2. tur:', await C.inner_text('.win'), '|', await C.inner_text('.vs + p'))
        # --- aynı telefonda ---
        await A.goto(WEB); await A.click('#duel'); await A.click('#wh .chip[data-v="yakin"]'); await A.fill('#n0', 'Ali'); await A.fill('#n1', 'Veli')
        for g in ['1', '4']:
            if await A.locator(f'#rg .tile.on[data-g="{g}"]').count(): await A.click(f'#rg .tile[data-g="{g}"]')
        await A.click('#rg .tile[data-g="2"]'); await A.click('[data-p="11-15"]'); await A.click('#go')
        await warm_if(A, '16'); await answer_all(A, '16_ali', wrong=0.1); await A.screenshot(path=f'{OUT}/16_sira_veli.png', full_page=True); await A.click('#go')
        print('Veli ısınma:', await warm_if(A, '17')); await answer_all(A, '17_veli', wrong=0.1)
        await A.screenshot(path=f'{OUT}/18_yakin_sonuc.png', full_page=True); print('aynı telefonda:', await A.inner_text('.win'), '|', await A.inner_text('.cmp + p'))
        await A.click('#rv'); print('2. turda ısınma soruldu mu:', await A.locator('#keys').count() == 0); await answer_all(A, '19_veli2'); await A.click('#go'); await answer_all(A, '19_ali2')
        print('aynı telefonda 2. tur:', await A.inner_text('.vs + p'))
        # --- İngilizce ve karanlık, dar ekran ---
        D = await (await b.new_context(viewport={'width': 360, 'height': 740}, device_scale_factor=2, color_scheme='dark', locale='tr-TR')).new_page(); watch(D, 'D')
        await D.goto(WEB); await D.select_option('#langSel', 'en'); await D.wait_for_timeout(150)
        print('İngilizce başlık:', await D.inner_text('h1'), '|', await D.inner_text('#exam'))
        await D.screenshot(path=f'{OUT}/20_en_ana.png', full_page=True)
        await D.click('#exam'); await D.click('#rg .tile[data-g="4"]'); await D.click('#rg .tile[data-g="1"]'); await D.click('#go')
        await warm_if(D, '21_en'); await answer_all(D, '21_en', wrong=0.2, shots=(0,))
        await D.screenshot(path=f'{OUT}/22_en_sonuc.png', full_page=True)
        print('İngilizce mesaj ilk satırlar:', up.unquote((await D.get_attribute('#wa', 'href')).split('text=')[1]).split('\n')[:3])
        await D.reload(); print('dil hatırlanıyor mu:', await D.inner_text('h1'))
        # --- mağaza profili: tarayıcı dili İngilizce, büyükler için kapı ---
        E = await (await b.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, locale='en-US')).new_page(); watch(E, 'E')
        await E.goto(STORE); print('mağaza açılış dili:', await E.inner_text('h1'), '| alt bilgi:', (await E.inner_text('#foot')).replace('\n', ' / '))
        await E.click('#exam'); await E.click('#go'); await warm_if(E, '23_store'); await answer_all(E, '23_store', wrong=0.1)
        await E.click('#wa'); await E.wait_for_timeout(150); print('kapı açıldı mı:', await E.locator('.ovl').count()); await E.screenshot(path=f'{OUT}/24_kapi.png')
        q1 = await E.inner_text('#gq'); await E.fill('#gy', '7'); await E.click('#gg'); q2 = await E.inner_text('#gq'); print('yanlış sonuç:', await E.inner_text('#gerr'), '| işlem yenilendi:', q1 != q2)
        ga, gb = [int(x) for x in re.findall(r'\d+', await E.inner_text('#gq'))[:2]]; await E.fill('#gy', str(ga * gb)); await E.click('#gg'); await E.wait_for_timeout(200); print('kapıdan sonra katman kalktı mı:', await E.locator('.ovl').count() == 0, '| düğme:', await E.inner_text('#wa'))
        await E.click('#hm'); await E.click('#duel'); await E.fill('#n0', 'Sam'); await E.click('#go'); await answer_all(E, '25_store_duel')
        print('mağaza daveti:', (await E.inner_text('#cb')).replace('\n', ' / ')[:220])
        await b.close()
    print('HATALAR:', errs if errs else 'yok')

asyncio.run(main())
