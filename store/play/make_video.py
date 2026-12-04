# Times Tabloom · Google Play tanıtım videosu (1920×1080, 30 fps, yaklaşık 30 sn, sessiz)
#   node build.js && python3 store/play/make_shots.py && python3 store/play/make_shots.py video <kare-klasörü>
#   python3 store/play/make_video.py <kare-klasörü> <çıktı-klasörü> [tr|en] [sahne-no ...]
# Her sahne ayrı bir mp4 olarak çizilir (kareler doğrudan ffmpeg'e akar), sonra -c copy ile birleştirilir.
# Play Store videoyu YouTube bağlantısıyla alır; yatay video önerilir.
import json, math, os, subprocess, sys, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / 'logo'))
import make_logo as LG  # noqa: E402

W, H, FPS = 1920, 1080, 30
NAVY = (26, 35, 49)
CREAM, MUTED, GOLD, MINT = (243, 238, 228), (196, 206, 199), (229, 190, 110), (169, 211, 182)
LORA = '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'

TEXT = {
    'tr': {
        2: ('SINAV', ['Soruyu gör,', 'cevabı yaz.'], ['Ezberden mi, hesaplayarak mı?', 'Süre söyler.']),
        3: ('SONUÇ', ['Sınav bitince', 'tablon çıkar.'], ['Ezberdekiler yeşil,', 'tekrar edilecekler kırmızı.']),
        4: ('TABLOLARIM', ['Her tabloyu', 'ayrı çalış.'], ['2’lerden 20’lere kadar,', 'kendi hızında.']),
        5: ('İLERLEME', ['20 × 20 tablo', 'renklerle dolar.'], ['İki ayrı gün ezberden gelen', 'işlem kalıcı sayılır.']),
        6: ('ÖĞRETMEN', ['Ödev gönder,', 'sonuçlar sana gelsin.'], ['Sınıfın en çok zorlandığı', 'işlemleri tek bakışta gör.']),
        'sub': '20’ye kadar çarpım tablosu',
        'line': 'Ücretsiz · Reklamsız · Kişisel veri toplamaz',
    },
    'en': {
        2: ('TEST', ['See the question,', 'type the answer.'], ['From memory or worked out?', 'The timer can tell.']),
        3: ('RESULTS', ['Finish the test,', 'see your table.'], ['Memorised facts in green,', 'facts to practise in red.']),
        4: ('MY TABLES', ['Practise each', 'table on its own.'], ['From the 2s to the 20s,', 'at your own pace.']),
        5: ('PROGRESS', ['Watch the 20 × 20', 'table fill up.'], ['A fact counts as learnt after', 'two days from memory.']),
        6: ('TEACHERS', ['Set homework,', 'get the results back.'], ['See which facts the class', 'finds hardest.']),
        'sub': 'Multiplication facts to 20',
        'line': 'Free · No ads · No personal data collected',
    },
}
DUR = {1: 3.0, 2: 6.3, 3: 4.0, 4: 4.6, 5: 4.0, 6: 4.2, 7: 4.2}
KEYS = {'0': (540, 1364), '1': (202, 734), '2': (540, 734), '3': (878, 734), '4': (202, 944), '5': (540, 944), '6': (878, 944),
        '7': (202, 1154), '8': (540, 1154), '9': (878, 1154), 'ok': (878, 1364)}

# ---------- yardımcılar ----------
clamp = lambda x: max(0.0, min(1.0, x))
ease = lambda x: 1 - (1 - clamp(x)) ** 3
def back(x, s=1.4):
    x = clamp(x) - 1
    return 1 + (s + 1) * x ** 3 + s * x ** 2

def font(size, weight=400):
    f = ImageFont.truetype(LORA, size)
    f.set_variation_by_axes([weight])
    return f

def fade(im, a):
    if a >= 0.999: return im
    im = im.copy(); al = im.getchannel('A').point(lambda v: int(v * a)); im.putalpha(al); return im

def text_img(s, f, fill, spacing=0):
    if spacing:
        ws = [f.getlength(c) for c in s]; w = int(sum(ws) + spacing * (len(s) - 1)) + 4
    else:
        w = int(f.getlength(s)) + 4
    asc, desc = f.getmetrics(); im = Image.new('RGBA', (w, asc + desc + 4), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    if spacing:
        x = 0
        for c, cw in zip(s, ws): d.text((x, 2), c, font=f, fill=fill); x += cw + spacing
    else:
        d.text((2, 2), s, font=f, fill=fill)
    return im

def svg_png(body, path):
    p = pathlib.Path(path); p.write_text(LG.svg(W, H, body), encoding='utf-8')
    png = p.with_suffix('.png'); subprocess.run(['rsvg-convert', '-w', str(W), '-h', str(H), '-o', str(png), str(p)], check=True)
    return Image.open(png).convert('RGBA')

# ---------- sabit katmanlar ----------
def background():
    y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((x - 1360) / 900) ** 2 + ((y - 540) / 700) ** 2)
    g = np.clip(1 - r, 0, 1) ** 2
    base = np.array(NAVY, np.float32); glow = np.array((40, 54, 76), np.float32)
    img = base + (glow - base) * g[..., None]
    return Image.fromarray(img.clip(0, 255).astype(np.uint8), 'RGB')

SW, SH, BZ = 486, 864, 16              # ekran ve çerçeve
PW, PH = SW + 2 * BZ, SH + 2 * BZ
PX, PY = 1360 - PW // 2, (H - PH) // 2

def rr_mask(w, h, r, k=4):
    m = Image.new('L', (w * k, h * k), 0); ImageDraw.Draw(m).rounded_rectangle((0, 0, w * k - 1, h * k - 1), r * k, fill=255)
    return m.resize((w, h), Image.LANCZOS)

def phone_layers():
    body = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
    k = 4; big = Image.new('RGBA', (PW * k, PH * k), (0, 0, 0, 0)); d = ImageDraw.Draw(big)
    d.rounded_rectangle((0, 0, PW * k - 1, PH * k - 1), 46 * k, fill=(12, 16, 23, 255), outline=(58, 70, 90, 255), width=3 * k)
    body = big.resize((PW, PH), Image.LANCZOS)
    pad = 80; sh = Image.new('L', (PW + 2 * pad, PH + 2 * pad), 0)
    ImageDraw.Draw(sh).rounded_rectangle((pad, pad + 26, pad + PW, pad + PH + 26), 46, fill=150)
    sh = sh.filter(ImageFilter.GaussianBlur(34)); shadow = Image.new('RGBA', sh.size, (0, 0, 0, 0)); shadow.putalpha(sh)
    return body, shadow, pad, rr_mask(SW, SH, 32)

def screen(path):
    return Image.open(path).convert('RGB').resize((SW, SH), Image.LANCZOS)

# ---------- sahne çizimi ----------
class Ctx:
    def __init__(s, lang, frames, outdir):
        s.lang, s.frames, s.out = lang, pathlib.Path(frames) / lang, pathlib.Path(outdir)
        s.bg = background(); s.body, s.shadow, s.pad, s.mask = phone_layers()
        sd = HERE / lang
        s.scr = {n: screen(sd / f'{n}.png') for n in ('02-sonuc', '04-tablolarim', '05-tablo-7', '06-tum-tablo', '07-ogretmen')}
        s.plan = json.loads((s.frames / 'seq.json').read_text(encoding='utf-8'))   # make_shots.py video: cevaplar ve kare sıraları
        s.seq = {i: screen(s.frames / f'{i:02d}.png') for q in s.plan for i in q['frames']}
        s.last = s.seq[s.plan[-1]['frames'][-1]]
        tmp = s.out / '_layers'; tmp.mkdir(parents=True, exist_ok=True)
        # logo: işaret ve yazı ayrı katman (açılış ve kapanış)
        s.mark = svg_png(LG.mark(960, 380, 360, LG.LEAVES_ON_DARK, LG.CREAM), tmp / f'mark.svg')
        tsvg, tw = LG.times(0, 0, 40, LG.GOLD); wsvg, ww = LG.word(0, 0, 150, LG.INK_DARK, '#6BA886')
        s.word = svg_png(f'<g transform="translate({960 - tw / 2:.1f},640)">{tsvg}</g><g transform="translate({960 - ww / 2:.1f},790)">{wsvg}</g>', tmp / 'word.svg')
        T = TEXT[lang]
        s.t_sub = text_img(T['sub'], font(46), MINT)
        s.t_line = text_img(T['line'], font(32), MUTED)
        s.t_pub = text_img('Peker Academy', font(28, 600), GOLD, spacing=3)

    def phone(s, img, a=1.0, dx=0, dot=True):
        frame = s.body.copy(); frame.paste(img, (BZ, BZ), s.mask)
        if dot: ImageDraw.Draw(frame).ellipse((PW / 2 - 7, BZ + 9, PW / 2 + 7, BZ + 23), fill=(12, 16, 23, 255))
        return fade(s.shadow, a), fade(frame, a), (PX + dx, PY)

    def caption(s, key, t, dur):
        kick, head, sub = TEXT[s.lang][key]
        hs = 76
        while max(font(hs, 700).getlength(l) for l in head) > 820 and hs > 50: hs -= 2
        items = [(text_img(kick, font(30, 600), GOLD, spacing=5), 0, 0.0)]
        y = 0; out = []
        out.append((items[0][0], y, 0.0)); y += 62
        for i, l in enumerate(head): out.append((text_img(l, font(hs, 700), CREAM), y, 0.10 + 0.08 * i)); y += int(hs * 1.18)
        y += 26
        for i, l in enumerate(sub): out.append((text_img(l, font(38), MUTED), y, 0.30 + 0.06 * i)); y += 52
        top = (H - y) // 2 - 10
        res = []
        for im, yy, delay in out:
            a = ease((t - 0.25 - delay) / 0.5) * (1 - ease((t - (dur - 0.45)) / 0.4))
            if a <= 0: continue
            res.append((fade(im, a), (150, top + yy + int((1 - a) * 26))))
        return res

    def compose(s, layers):
        fr = s.bg.copy()
        for im, pos in layers: fr.paste(im, pos, im)
        return fr

    def scene(s, n):
        d = DUR[n]; N = round(d * FPS)
        for i in range(N):
            t = i / FPS
            yield s.draw(n, t, d)

    def tap(s, img, key, a):
        if a <= 0: return img
        img = img.copy(); x, y = KEYS[key]; x, y = x * SW / 1080, y * SH / 1920
        ov = Image.new('RGBA', img.size, (0, 0, 0, 0)); r = 30 + 10 * (1 - a)
        ImageDraw.Draw(ov).ellipse((x - r, y - r, x + r, y + r), fill=(184, 134, 63, int(150 * a)))
        base = img.convert('RGBA'); base.alpha_composite(ov); return base.convert('RGB')

    def seq_frame(s, t):
        # her soru: boş 0,5 sn · her rakam 0,3 sn · Tamam + geri bildirim 0,65 sn; rakamda ve Tamam'da dokunma izi
        t = max(t, 0)
        for q in s.plan:
            steps = [(0.5, q['frames'][0], None)] + [(0.3, f, ch) for f, ch in zip(q['frames'][1:-1], q['ans'])] + [(0.65, q['frames'][-1], 'ok')]
            for dur, idx, key in steps:
                if t < dur:
                    img = s.seq[idx]
                    return s.tap(img, key, 1 - t / 0.28) if key else img
                t -= dur
        return s.last

    def draw(s, n, t, d):
        L = []
        if n == 1:   # açılış: işaret döner ve açar, yazı yükselir
            k = back(t / 1.0); a = ease(t / 0.6) * (1 - ease((t - 2.55) / 0.4))
            m = s.mark.crop((960 - 230, 380 - 230, 960 + 230, 380 + 230))
            sz = max(2, int(460 * (0.35 + 0.65 * k)))
            m = m.resize((sz, sz), Image.LANCZOS).rotate(-90 * (1 - ease(t / 1.0)), resample=Image.BICUBIC)
            L.append((fade(m, a), (960 - sz // 2, 380 - sz // 2)))
            aw = ease((t - 0.7) / 0.6) * (1 - ease((t - 2.55) / 0.4))
            if aw > 0: L.append((fade(s.word, aw), (0, int((1 - aw) * 24))))
            asub = ease((t - 1.15) / 0.6) * (1 - ease((t - 2.55) / 0.4))
            if asub > 0: L.append((fade(s.t_sub, asub), (960 - s.t_sub.width // 2, 850 + int((1 - asub) * 18))))
            return s.compose(L)
        if n == 2:
            a = ease(t / 0.7); img = s.seq_frame(t - 0.8)
            sh, ph, (x, y) = s.phone(img, a, dx=int((1 - a) * 140))
        elif n == 3:
            img = Image.blend(s.last, s.scr['02-sonuc'], ease(t / 0.45)); sh, ph, (x, y) = s.phone(img)
        elif n == 4:
            img = Image.blend(s.scr['02-sonuc'], s.scr['04-tablolarim'], ease(t / 0.45))
            if t > 2.3: img = Image.blend(s.scr['04-tablolarim'], s.scr['05-tablo-7'], ease((t - 2.3) / 0.45))
            sh, ph, (x, y) = s.phone(img)
        elif n == 5:
            img = Image.blend(s.scr['05-tablo-7'], s.scr['06-tum-tablo'], ease(t / 0.45)); sh, ph, (x, y) = s.phone(img)
        elif n == 6:
            img = Image.blend(s.scr['06-tum-tablo'], s.scr['07-ogretmen'], ease(t / 0.45)); sh, ph, (x, y) = s.phone(img)
        if n in (2, 3, 4, 5, 6):
            L.append((sh, (x - s.pad, y - s.pad))); L.append((ph, (x, y)))
            L += s.caption(n, t, d)
            return s.compose(L)
        # kapanış: telefon kaybolur, logo ve satırlar gelir
        a = 1 - ease(t / 0.5)
        if a > 0:
            sh, ph, (x, y) = s.phone(s.scr['07-ogretmen'], a, dx=int((1 - a) * 80))
            L.append((sh, (x - s.pad, y - s.pad))); L.append((ph, (x, y)))
        k = back((t - 0.4) / 0.9); am = ease((t - 0.4) / 0.5)
        if am > 0:
            m = s.mark.crop((960 - 230, 380 - 230, 960 + 230, 380 + 230)); sz = max(2, int(400 * (0.4 + 0.6 * k)))
            m = m.resize((sz, sz), Image.LANCZOS); L.append((fade(m, am), (960 - sz // 2, 330 - sz // 2)))
        aw = ease((t - 0.8) / 0.6)
        if aw > 0: L.append((fade(s.word, aw), (0, -60 + int((1 - aw) * 20))))
        for im, y0, t0 in ((s.t_sub, 790, 1.1), (s.t_line, 868, 1.4), (s.t_pub, 948, 1.7)):
            aa = ease((t - t0) / 0.5)
            if aa > 0: L.append((fade(im, aa), (960 - im.width // 2, y0 + int((1 - aa) * 14))))
        return s.compose(L)


def render(ctx, n):
    out = ctx.out / f'{ctx.lang}-{n}.mp4'; tmp = ctx.out / f'{ctx.lang}-{n}.part.mp4'
    cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
           '-c:v', 'libx264', '-crf', '18', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-r', str(FPS), str(tmp)]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for fr in ctx.scene(n): p.stdin.write(fr.tobytes())
    p.stdin.close()
    if p.wait() != 0: raise SystemExit(f'ffmpeg hata: sahne {n}')
    os.replace(tmp, out); print('sahne', ctx.lang, n, 'tamam'); return out


def join(ctx):
    lst = ctx.out / f'{ctx.lang}-list.txt'
    lst.write_text(''.join(f"file '{ctx.lang}-{n}.mp4'\n" for n in sorted(DUR)), encoding='utf-8')
    final = ctx.out / f'tabloom-tanitim-{ctx.lang}.mp4'; tmp = ctx.out / f'tabloom-tanitim-{ctx.lang}.part.mp4'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', '-movflags', '+faststart', str(tmp)], check=True)
    os.replace(tmp, final); print('video:', final); return final


if __name__ == '__main__':
    frames, outdir = sys.argv[1], sys.argv[2]
    rest = sys.argv[3:]
    langs = [a for a in rest if a in TEXT] or ['tr', 'en']
    scenes = [int(a) for a in rest if a.isdigit()] or sorted(DUR)
    pathlib.Path(outdir).mkdir(parents=True, exist_ok=True)
    for lang in langs:
        c = Ctx(lang, frames, outdir)
        if rest and 'still' in rest:   # yalnız kontrol kareleri
            for n, t in ((1, 1.6), (2, 3.6), (3, 2.0), (4, 3.6), (5, 2.0), (6, 2.0), (7, 3.5)):
                c.draw(n, t, DUR[n]).save(pathlib.Path(outdir) / f'still-{lang}-{n}.jpg', quality=90)
            continue
        for n in scenes: render(c, n)
        join(c)
