# Times Tabloom tanıtım videosu (1920×1080, 30 fps, 40 sn, müzikli). Yeni arayüze göre (25.12.2026).
#   node build.js && python3 store/play/video/cek.py <klasör> && python3 store/play/video/ses.py <klasör>/ses.wav
#   python3 store/play/video/film.py <klasör> tr|en [sahne ...]        sahneler ayrı dosyaya çizilir, sonra birleştirilir
#   python3 store/play/video/film.py <klasör> tr|en kare 2.4 7.3 ...   yalnız kontrol kareleri
import json, pathlib, subprocess, sys, os, time
from playwright.sync_api import sync_playwright
HERE = pathlib.Path(__file__).resolve().parent; D = pathlib.Path(sys.argv[1]).resolve(); LANG = sys.argv[2]; REST = sys.argv[3:]
Z = json.loads((HERE / 'zaman.json').read_text()); FPS = Z['fps']; B = Z['sahne']
YAZI = {
 'tr': {'sec': ['Tablonu seç.', 'Dokunduğun çiçek renklenir.'], 'yaz': ['Cevabı yaz.', 'Ezberden mi bildin, hesaplayarak mı?|Süre söyler.'], 'yanlis': ['Yanılırsan|birlikte bakarız.', 'Yazdığın da doğrusu da görünür,|altında kolay bir yol.'],
        'ac': ['Ezberledikçe|çiçeklerin açar.', 'Her çiçek bir tablo, her yaprak bir işlem.'], 'kisi': ['Herkesin bahçesi|kendine.', 'Kardeşler ayrı oynar.|Çiçekli, klasik ya da koyu.'], 'ogr': ['Öğretmen ödev|gönderir.', 'Sınıfın zorlandığı işlemler tek ekranda.']},
 'en': {'sec': ['Pick your tables.', 'Tap a flower and it fills with colour.'], 'yaz': ['Type the answer.', 'From memory or worked out?|The timer can tell.'], 'yanlis': ['Got it wrong?|Let’s look together.', 'See what you wrote, the correct answer|and an easy way.'],
        'ac': ['Learn a fact,|open a petal.', 'Each flower is a table, each petal is one fact.'], 'kisi': ['A garden for|every child.', 'Brothers and sisters play separately.|Garden, classic or dark.'], 'ogr': ['Teachers can|set homework.', 'See which facts the class finds hardest.']}}
ALT = {'tr': 'Çarpım tablosunu oyunla öğren', 'en': 'Learn your times tables by playing'}
SON = {'tr': ('Çarpım tablosunu oyunla öğren', 'Ücretsiz, reklamsız. Kişisel veri toplamaz.'), 'en': ('Learn your times tables by playing', 'Free, no ads. No personal data collected.')}
LEAF = 'M3.3,0 L6.5,0 A40,40 0 0 1 46.5,40 L46.5,43.3 A3.3,3.3 0 0 1 43.3,46.5 L40,46.5 A40,40 0 0 1 0,6.5 L0,3.3 A3.3,3.3 0 0 1 3.3,0 Z'
mark = '<svg class="pop" style="transform-origin:50% 50%" viewBox="0 0 100 100">' + ''.join(f'<path fill="{c}" d="{LEAF}" transform="rotate({90*i} 50 50) translate(53.5 53.5)"/>' for i, c in enumerate(('#7DB894', '#4E9A72', '#2F6B4F', '#D9A94E'))) + '<circle cx="50" cy="50" r="9.3" fill="#1A2331"/></svg>'
son = f'<div class="lg">{mark}<div class="n pop">Times Ta<b>bloom</b></div></div><div class="d pop">{SON[LANG][0]}</div><br><div class="l pop">{SON[LANG][1]}</div>'
args = {'alt': ALT[LANG], 'son': son, 'yazi': YAZI[LANG], 'dokun': json.loads((D / LANG / 'dokunma.json').read_text()), 'resim': {k: f'file://{D}/{LANG}/{k}.png' for k in sorted({e[1] for e in Z['ekran']})}}
with sync_playwright() as p:
    b = p.chromium.launch(args=['--force-color-profile=srgb', '--allow-file-access-from-files']); pg = b.new_page(viewport={'width': 1920, 'height': 1080}); pg.on('pageerror', lambda e: print('HATA', e))
    pg.goto('file://' + str(HERE / 'film.html')); pg.evaluate('([z, x]) => init(z, x)', [Z, args])
    if REST[:1] == ['kare']:
        for t in REST[1:]: pg.evaluate(f'seek({t})'); pg.wait_for_timeout(40); pg.screenshot(path=str(D / f'kare-{LANG}-{float(t):05.2f}.jpg'), type='jpeg', quality=88)
    else:
        for n in [int(x) for x in REST] or range(1, len(B)):
            f0, f1 = round(B[n - 1] * FPS), round(B[n] * FPS); out = D / f'{LANG}-{n}.mp4'; tmp = D / f'{LANG}-{n}.part.mp4'; t0 = time.time()
            ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-vf', 'scale=in_range=full:out_range=tv,format=yuv420p', '-color_range', 'tv', '-r', str(FPS), str(tmp)], stdin=subprocess.PIPE)
            for f in range(f0, f1): pg.evaluate(f'seek({f / FPS})'); ff.stdin.write(pg.screenshot(type='jpeg', quality=92))
            ff.stdin.close()
            if ff.wait(): raise SystemExit('ffmpeg hata')
            os.replace(tmp, out); print(LANG, 'sahne', n, f1 - f0, 'kare', round(time.time() - t0), 'sn', flush=True)
    b.close()
if REST[:1] != ['kare']:
    lst = D / f'{LANG}-liste.txt'; lst.write_text(''.join(f"file '{LANG}-{n}.mp4'\n" for n in range(1, len(B)))); fin = D / f'tabloom-tanitim-{LANG}.mp4'; tmp = D / f'tabloom-tanitim-{LANG}.part.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(D / 'ses.wav'), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af', 'volume=-1.6dB', '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-shortest', '-movflags', '+faststart', str(tmp)], check=True); os.replace(tmp, fin); print('video:', fin)
