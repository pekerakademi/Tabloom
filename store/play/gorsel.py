# Times Tabloom · Play Store görselleri (yeni arayüz, 25.12.2026)
#   node build.js && python3 store/play/video/cek.py <klasör> && python3 store/play/gorsel.py <klasör>
# 1.2.0 seti (2.1.2027) store/play/v120 altında; 1.1.x görselleri store/play/<dil> içinde durur.
# Çıktı: store/play/v120/<dil>/01…08 telefon (1080×1920), store/play/v120/<dil>/tablet-1…4 (1440×2560), store/logo/feature-graphic*.png (1024×500)
import pathlib, sys
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; ROOT = HERE.parents[1]; D = pathlib.Path(sys.argv[1]).resolve()
sys.path.insert(0, str(HERE / 'video'))
TEL = [('01-bahce', 'oyna', 'Her yaprak bir işlem', 'Every petal is a fact'), ('02-buyut', 'buyut', 'Çiçeği büyüt, tabloyu anla', 'Grow the flower, see the table'), ('03-soru', 's3', 'Ezberden mi, hesaplayarak mı?', 'From memory or worked out?'),
       ('04-aciklama', 'y3', 'Yanılırsan birlikte bakarız', 'Got it wrong? Look together'), ('05-ari-oyunu', 'ari', 'Arı oyunu: 60 saniye', 'Bee game: 60 seconds'), ('06-tablolar', 'tablolar', 'Ezberledikçe çiçeklerin açar', 'Watch your flowers open'),
       ('07-kullanicilar', 'kullanici', 'Kardeşlerin bahçesi ayrı', 'A garden for every child'), ('08-ogretmen', 'sinif', 'Öğretmen ödev gönderir', 'Teachers can set homework')]
TAB = [('tablet-1', 'oyna', ('Her yaprak bir işlem', 'Every petal is a fact')), ('tablet-2', 'sec2', ('Çalışacağın tabloyu seç', 'Pick the tables you need')), ('tablet-3', 's3', ('Ezberden mi, hesaplayarak mı?', 'From memory or worked out?')), ('tablet-4', 'tablolar', ('Ezberledikçe çiçeklerin açar', 'Watch your flowers open'))]
SUB = {'tr': 'Çarpım tablosunu oyunla öğren', 'en': 'Learn times tables by playing'}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--allow-file-access-from-files']); pg = b.new_page(); pg.on('pageerror', lambda e: print('HATA', e)); pg.goto('file://' + str(HERE / 'gorsel.html'))
    for i, lang in enumerate(('tr', 'en')):
        out = HERE / 'v120' / lang; out.mkdir(parents=True, exist_ok=True)
        for n, src, tr, en in TEL:
            pg.set_viewport_size({'width': 1080, 'height': 1920}); pg.evaluate('(o) => shot(o)', dict(W=1080, H=1920, t=(tr, en)[i], img=f'file://{D}/{lang}/{src}.png', night=src == 'gece', fw=810, top=330, r=88, b=20, fs=100)); pg.screenshot(path=str(out / f'{n}.png'))
        for n, src, k in TAB:
            pg.set_viewport_size({'width': 1440, 'height': 2560}); pg.evaluate('(o) => shot(o)', dict(W=1440, H=2560, t=k[i], img=f'file://{D}/{lang}/tab-{src}.png', night=False, fw=1240, top=400, r=70, b=26, fs=126)); pg.screenshot(path=str(out / f'{n}.png'))
        pg.set_viewport_size({'width': 1024, 'height': 500}); pg.evaluate('(o) => feature(o)', {'sub': SUB[lang]}); pg.screenshot(path=str(ROOT / 'store/logo' / ('feature-graphic-tr.png' if lang == 'tr' else 'feature-graphic.png'))); print(lang, 'tamam')
    b.close()
