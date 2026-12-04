# Tabloom · logo ve simge üretici
#   python3 make_logo.py   → store/logo/*.svg|png, store/icon*.svg, store/icons/*.png, store/assets/*.png
# İşaret: dört yaprak bir "×" çizer ve çiçek gibi açar. Her yaprak, iki köşesi yuvarlatılmış bir karedir
# (oyundaki tablo kareleri); yapraklar 2 × 2'lik bir tablo gibi dizilir. Renkler oyunun durum renkleri.
import os, subprocess
from textpath import text_path, font, kern

HERE = os.path.dirname(os.path.abspath(__file__))
STORE = os.path.dirname(HERE)
LORA = '/usr/share/fonts/truetype/google-fonts/Lora-Variable.ttf'

NAVY, GOLD, CREAM, PAPER, NIGHT = '#1A2331', '#B8863F', '#F3EEE4', '#FCFAF6', '#11151C'
INK_DARK, GREEN, GREEN_DARK = '#E9DDC5', '#2F6B4F', '#4FA27A'
# yaprak sırası: sağ alt, sol alt, sol üst, sağ üst (saat yönünde 90° döndürülür)
LEAVES_ON_DARK = ['#A9D3B6', '#6BA886', '#3E8A63', '#E5BE6E']
LEAVES_ON_LIGHT = ['#7DB894', '#4E9A72', '#2F6B4F', '#D9A94E']
RATIO, TIP, GAP, DOT = .86, .07, .075, .20


def leaf(s, r, t):
    return (f"M{t:.2f},0 L{s - r:.2f},0 A{r:.2f},{r:.2f} 0 0 1 {s:.2f},{r:.2f} L{s:.2f},{s - t:.2f} "
            f"A{t:.2f},{t:.2f} 0 0 1 {s - t:.2f},{s:.2f} L{r:.2f},{s:.2f} A{r:.2f},{r:.2f} 0 0 1 0,{s - r:.2f} "
            f"L0,{t:.2f} A{t:.2f},{t:.2f} 0 0 1 {t:.2f},0 Z")


def mark(cx, cy, size, leaves, dot):
    s = size / (2 * (1 + GAP)); g = s * GAP
    d = leaf(s, s * RATIO, s * TIP)
    out = [f'<path d="{d}" fill="{c}" transform="rotate({90 * i} {cx:.2f} {cy:.2f}) translate({cx + g:.2f},{cy + g:.2f})"/>'
           for i, c in enumerate(leaves)]
    out.append(f'<circle cx="{cx:.2f}" cy="{cy:.2f}" r="{s * DOT:.2f}" fill="{dot}"/>')
    return '<g>' + ''.join(out) + '</g>'


def word(x, baseline, size, c1, c2):
    """'Ta' + 'bloom' iki renkte; aradaki kern korunur. (svg, genişlik)"""
    f = font(LORA, 700); cm = f.getBestCmap(); upm = f['head'].unitsPerEm
    dA, wA = text_path('Ta', LORA, 700, size, x=x, baseline=baseline)
    k = kern(f, cm[ord('a')], cm[ord('b')]) * size / upm
    dB, wB = text_path('bloom', LORA, 700, size, x=x + wA + k, baseline=baseline)
    return f'<path d="{dA}" fill="{c1}"/><path d="{dB}" fill="{c2}"/>', wA + k + wB


def times(x, baseline, size, color):
    d, w = text_path('TIMES', LORA, 700, size, x=x, baseline=baseline, tracking=.32)
    return f'<path d="{d}" fill="{color}"/>', w


def svg(w, h, body, vb=None):
    vb = vb or f'0 0 {w} {h}'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="{w}" height="{h}">{body}</svg>\n'


def write(path, text):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    open(path, 'w', encoding='utf-8').write(text)


def png(src, dst, w, h=None, flatten=None):
    args = ['rsvg-convert', '-w', str(w), '-h', str(h or w), src, '-o', dst]
    subprocess.run(args, check=True)
    if flatten:  # saydamlık kalmasın (App Store simgesi)
        subprocess.run(['convert', dst, '-background', flatten, '-alpha', 'remove', '-alpha', 'off', dst], check=True)


# ---------- yatay ve dikey logo ----------
def horizontal(dark):
    leaves, dot = (LEAVES_ON_DARK, CREAM) if dark else (LEAVES_ON_LIGHT, NAVY)
    c1, c2 = (INK_DARK, GREEN_DARK) if dark else (NAVY, GREEN)
    T, W = 40, 150
    t_svg, t_w = times(219, 28, T, GOLD)
    w_svg, w_w = word(219, 159, W, c1, c2)
    body = mark(87.5, 79.5, 175, leaves, dot) + t_svg + w_svg
    width = 219 + max(t_w, w_w)
    pad = 12
    return svg(round(width + 2 * pad), 175 + 2 * pad + 8, body, vb=f'{-pad} {-8 - pad} {width + 2 * pad:.1f} {175 + 2 * pad + 8}')


def stacked_parts(cx, top, msize, dark):
    leaves, dot = (LEAVES_ON_DARK, CREAM) if dark else (LEAVES_ON_LIGHT, NAVY)
    c1, c2 = (INK_DARK, GREEN_DARK) if dark else (NAVY, GREEN)
    k = msize / 340
    T, W = 40 * k, 150 * k
    _, t_w = times(0, 0, T, GOLD); _, w_w = word(0, 0, W, c1, c2)
    tb = top + msize + 58 * k + 28 * k
    wb = tb + 26 * k + 105 * k
    t_svg, _ = times(cx - t_w / 2, tb, T, GOLD)
    w_svg, _ = word(cx - w_w / 2, wb, W, c1, c2)
    return mark(cx, top + msize / 2, msize, leaves, dot) + t_svg + w_svg, wb, max(w_w, msize)


def stacked(dark):
    _, _, wmax = stacked_parts(0, 20, 340, dark)
    width = round(wmax + 60)
    body, bottom, _ = stacked_parts(width / 2, 20, 340, dark)
    return svg(width, round(bottom + 30), body)


# ---------- simgeler ----------
def icon(size_frac, bg=NAVY, canvas=1024):
    c = canvas / 2
    back = f'<rect width="{canvas}" height="{canvas}" fill="{bg}"/>' if bg else ''
    return svg(canvas, canvas, back + mark(c, c, canvas * size_frac, LEAVES_ON_DARK, CREAM))


def splash(dark):
    bg = NIGHT if dark else PAPER
    body, bottom, _ = stacked_parts(1366, 0, 560, dark)
    # dikeyde ortala: içerik 0..bottom
    off = 1366 - bottom / 2
    return svg(2732, 2732, f'<rect width="2732" height="2732" fill="{bg}"/><g transform="translate(0,{off:.1f})">{body}</g>')


def feature(sub='Multiplication facts to 20'):
    # Google Play öne çıkan görsel 1024 × 500 (İngilizce ve Türkçe mağaza sayfası için ayrı alt yazı)
    t_svg, t_w = times(0, 0, 34, GOLD)
    w_svg, w_w = word(0, 0, 118, INK_DARK, '#6BA886')
    sub_d, sub_w = text_path(sub, LORA, 500, 34, x=0, baseline=0)
    x0 = 430
    body = (f'<rect width="1024" height="500" fill="{NAVY}"/>' + mark(230, 250, 300, LEAVES_ON_DARK, CREAM) +
            f'<g transform="translate({x0},178)">{times(0, 0, 34, GOLD)[0]}</g>'
            f'<g transform="translate({x0},300)">{w_svg}</g>'
            f'<g transform="translate({x0 + 2},360)"><path d="{sub_d}" fill="#A9D3B6"/></g>')
    return svg(1024, 500, body)


if __name__ == '__main__':
    L = lambda *p: os.path.join(HERE, *p)
    S = lambda *p: os.path.join(STORE, *p)
    write(L('tabloom-mark.svg'), svg(512, 512, mark(256, 256, 480, LEAVES_ON_LIGHT, NAVY)))
    write(L('tabloom-mark-dark.svg'), svg(512, 512, mark(256, 256, 480, LEAVES_ON_DARK, CREAM)))
    write(L('tabloom-logo.svg'), horizontal(False))
    write(L('tabloom-logo-dark.svg'), horizontal(True))
    write(L('tabloom-logo-stacked.svg'), stacked(False))
    write(L('tabloom-logo-stacked-dark.svg'), stacked(True))
    write(L('feature-graphic.svg'), feature())
    write(L('feature-graphic-tr.svg'), feature('20’ye kadar çarpım tablosu'))
    for n, w in [('tabloom-logo', 1600), ('tabloom-logo-dark', 1600), ('tabloom-logo-stacked', 1200), ('tabloom-logo-stacked-dark', 1200)]:
        h = None
        import re
        vb = re.search(r'viewBox="([^"]+)"', open(L(n + '.svg')).read()).group(1).split()
        h = round(w * float(vb[3]) / float(vb[2]))
        png(L(n + '.svg'), L(n + '.png'), w, h)
    png(L('tabloom-mark.svg'), L('tabloom-mark.png'), 1024)
    png(L('feature-graphic.svg'), L('feature-graphic.png'), 1024, 500, flatten=NAVY)
    png(L('feature-graphic-tr.svg'), L('feature-graphic-tr.png'), 1024, 500, flatten=NAVY)

    # simge kaynakları (store/)
    write(S('icon.svg'), icon(0.60))                 # iOS ve genel: tam kare zemin, Apple köşeleri kendisi yuvarlar
    write(S('icon-maskable.svg'), icon(0.52))        # maskeli web simgesi: %80'lik güvenli dairenin içinde
    write(S('icon-foreground.svg'), icon(0.43, bg=None))  # Android uyarlanabilir simge ön katmanı (66/108 güvenli daire)
    for w in (1024, 512, 192, 180):
        png(S('icon.svg'), S('icons', f'icon-{w}.png'), w, flatten=NAVY)
    png(S('icon-maskable.svg'), S('icons', 'icon-maskable-512.png'), 512, flatten=NAVY)
    png(S('icon.svg'), S('assets', 'icon-only.png'), 1024, flatten=NAVY)
    png(S('icon-foreground.svg'), S('assets', 'icon-foreground.png'), 1024)
    write('/tmp/bg.svg', svg(1024, 1024, f'<rect width="1024" height="1024" fill="{NAVY}"/>'))
    png('/tmp/bg.svg', S('assets', 'icon-background.png'), 1024, flatten=NAVY)
    write('/tmp/splash.svg', splash(False)); png('/tmp/splash.svg', S('assets', 'splash.png'), 2732, flatten=PAPER)
    write('/tmp/splash-dark.svg', splash(True)); png('/tmp/splash-dark.svg', S('assets', 'splash-dark.png'), 2732, flatten=NIGHT)
    print('tamam')
