# Tanıtım videosunun müziği ve sesleri. Hepsi burada hesaplanır: hazır kayıt, örnek ya da ses kitaplığı kullanılmaz (telif sorunu olmaz).
#   python3 store/play/video/ses.py <çıktı.wav>     120 vuruş/dk; zamanlar zaman.json'dan (görüntüyle ortak)
import json, pathlib, sys
import numpy as np
from scipy.signal import butter, lfilter, sosfilt, fftconvolve
from scipy.io import wavfile
SR = 48000; Z = json.loads((pathlib.Path(__file__).parent / 'zaman.json').read_text()); DUR = Z['sure']; N = int(SR * DUR)
rng = np.random.default_rng(7)
mus, fx, dry = np.zeros((N + SR * 3, 2)), np.zeros((N + SR * 3, 2)), np.zeros((N + SR * 3, 2))
ST = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
hz = lambda n: 440 * 2 ** ((ST[n[0]] + 12 * (int(n[-1]) + 1) - 69) / 12)
def put(bus, t, x, g=1.0, pan=0.0):
    i = int(round(t * SR)); a = (pan + 1) * np.pi / 4
    if i < 0 or i >= len(bus): return
    x = x[:len(bus) - i] * g; bus[i:i + len(x), 0] += x * np.cos(a) * 1.414; bus[i:i + len(x), 1] += x * np.sin(a) * 1.414
def tt(d): return np.arange(int(SR * d)) / SR
def edge(x, a=.002, r=.02): n, m = int(SR * a), int(SR * r); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def marimba(f, d=1.1, soft=0.0):
    t = tt(d); b = np.sin(2 * np.pi * f * t) * np.exp(-t * (4.2 + f / 420)); b += (.28 - .15 * soft) * np.sin(2 * np.pi * f * 3.95 * t) * np.exp(-t * 17); b += (.10 - .08 * soft) * np.sin(2 * np.pi * f * 9.1 * t) * np.exp(-t * 42)
    k = rng.standard_normal(int(SR * .012)) * np.linspace(1, 0, int(SR * .012)) ** 2; b[:len(k)] += lfilter(*butter(2, 2500 / (SR / 2)), k) * (.12 - .1 * soft); return edge(b, .0008, .05)
def pluck(f, d=1.0, br=.5):  # tel sesi (Karplus-Strong)
    P = int(SR / f - .5); n = int(SR * d); e = np.zeros(n); b = rng.uniform(-1, 1, P); b = lfilter([br, 1 - br], [1], b); e[:P] = b - b.mean()
    a = np.zeros(P + 2); a[0] = 1; g = .9955 ** (1 + f / 700); a[P] = -g / 2; a[P + 1] = -g / 2; y = lfilter([1], a, e); return edge(y / (np.abs(y).max() + 1e-9), .0005, .08)
def bass(f, d=.8): t = tt(d); return edge((np.sin(2 * np.pi * f * t) + .55 * np.sin(4 * np.pi * f * t) * np.exp(-t * 4) + .3 * np.sin(6 * np.pi * f * t) * np.exp(-t * 9)) * np.exp(-t * 2.6), .006, .06)
def noise(d, lo, hi): x = rng.standard_normal(int(SR * d)); return sosfilt(butter(3, [lo / (SR / 2), min(.98, hi / (SR / 2))], 'band', output='sos'), x)
def shaker(): d = .075; t = tt(d); x = noise(d, 5500, 13000); return x * np.exp(-((t - .018) / .018) ** 2)
def kick(): t = tt(.24); return edge(np.sin(2 * np.pi * (52 * t + 5.2 * (1 - np.exp(-t * 28)))) * np.exp(-t * 17), .002, .03)
def snap(): d = .16; t = tt(d); x = noise(d, 1300, 4200); e = sum(np.where(t >= o, np.exp(-(t - o).clip(0) * r), 0) * g for o, r, g in ((0, 260, .5), (.011, 260, .6), (.022, 42, 1))); return x * e
def tone(fr, kind='sine', g=1):  # uygulamanın kendi bildirim sesleri (app.js → TONES)
    L = max(a + d for _, a, d in fr) + .1; y = np.zeros(int(SR * L))
    for f, a, d in fr:
        t = tt(d + .03); s = np.sin(2 * np.pi * f * t) if kind == 'sine' else 2 / np.pi * np.arcsin(np.sin(2 * np.pi * f * t)); e = np.minimum(t / .012, 1) * np.exp(-np.maximum(t - .012, 0) * 5.5 / d); i = int(a * SR); y[i:i + len(t)] += s * e
    return edge(y, .001, .03) * g
def tick(): t = tt(.05); return edge(np.sin(2 * np.pi * 1450 * t) * np.exp(-t * 120) + .5 * np.sin(2 * np.pi * 620 * t) * np.exp(-t * 90), .0008, .01)
def pop(f=420): t = tt(.16); return edge(np.sin(2 * np.pi * np.cumsum(f * (1 + 1.3 * np.minimum(t / .07, 1) ** .7)) / SR) * np.exp(-t * 24), .002, .03)
def swish(d=.6, up=True):
    t = tt(d); x = rng.standard_normal(len(t)); y = np.zeros(len(t)); B = 24; e = np.sin(np.pi * t / d) ** 2
    for k in range(B):
        c = 500 * 2 ** (3.2 * (k / B if up else 1 - k / B)); w = np.exp(-((t / d - (k + .5) / B) * B / 1.6) ** 2); y += sosfilt(butter(2, [c * .8 / (SR / 2), c * 1.25 / (SR / 2)], 'band', output='sos'), x) * w
    return y / (np.abs(y).max() + 1e-9) * e
def sparkle(d=1.2):
    y = np.zeros(int(SR * (d + 1)))
    for i, n in enumerate(('E6', 'B6', 'G6', 'D7', 'A6', 'E7', 'B6')): x = marimba(hz(n), .9, 1); k = int(SR * i * d / 9); y[k:k + len(x)] += x * (.9 - .08 * i)
    return y
# ---------- müzik ----------
CH = {'C': ('C4', 'E4', 'G4', 'C5'), 'G': ('D4', 'G4', 'B4', 'D5'), 'Am': ('C4', 'E4', 'A4', 'C5'), 'F': ('C4', 'F4', 'A4', 'C5'), 'Fm7': ('C4', 'E4', 'F4', 'A4')}
BS = {'C': ('C2', 'G2'), 'G': ('G2', 'D2'), 'GB': ('B2', 'G2'), 'Am': ('A2', 'E2'), 'F': ('F2', 'C2'), 'Fm7': ('F2', 'C2')}
BAR = {2: 'C', 3: 'GB', 4: 'Am', 5: 'F', 6: 'C', 7: 'G', 8: 'F', 9: 'G', 10: 'C', 11: 'GB', 12: 'Am', 13: 'Fm7', 14: 'C', 15: 'F', 16: 'G', 17: 'C'}
MEL = {2: 'E5 . G5 A5 . G5 E5 .', 3: 'D5 . G5 B5 . A5 G5 .', 4: 'C6 . B5 A5 . E5 G5 .', 5: 'A5 . G5 F5 . A5 C6 .', 6: 'G5 . E5 G5 . A5 C6 .', 7: 'B5 . A5 G5 . D5 E5 .', 8: 'F5 . A5 C6 . A5 F5 .', 9: 'G5 . A5 B5 . D6 . .',
       10: 'E6 . D6 C6 . G5 A5 .', 11: 'B5 . D6 G5 . B5 D6 .', 12: 'C6 . A5 E5 . A5 B5 .', 13: 'A5 . . E5 . . C5 .', 14: 'E5 . G5 A5 . G5 E5 .', 15: 'F5 . A5 C6 . D6 C6 .', 16: 'B5 . D6 B5 . A5 G5 B5', 17: 'C6 . G5 E5 . G5 C6 .', 18: 'A5 . C6 F5 G5 . B5 D6'}
strum = lambda t, c, g=.1, up=False: [put(mus, t + i * .013, pluck(hz(n), .85, .55), g * (1 - .08 * i), -.25) for i, n in enumerate(CH[c][::-1] if up else CH[c])]
# açılış: on yaprak, on nota
for i, n in enumerate('C5 D5 E5 F5 G5 A5 B5 C6 D6 E6'.split()): put(mus, .5 + i * .25, marimba(hz(n)), .30, -.25 + i * .055); put(fx, .5 + i * .25, pop(300 + 25 * i), .05)
put(mus, .5, bass(hz('C3'), 1.6), .16); strum(3.0, 'G', .11); put(mus, 3.0, bass(hz('G2'), 1), .2); strum(3.5, 'G', .09, True)
for b in range(2, 19):
    t0 = 2.0 * b; night = b == 13; halves = [(0, 'F'), (4, 'G')] if b == 18 else [(0, BAR[b])]
    for h, c in halves:
        nm = 'G' if c == 'GB' else c; n8 = 4 if b == 18 else 8
        for e in range(n8):
            t = t0 + (h + e) * .25; p = h + e
            if not night and p in (0, 3, 4, 6, 7): strum(t, nm, .085 if p in (0, 4) else .055, p in (3, 7))
            if night and p in (0, 4): strum(t, nm, .06)
            if e == 0: put(mus, t, bass(hz(BS[c][0]), .95), .17)
            if e == 4: put(mus, t, bass(hz(BS[c][1]), .8), .14)
            if e == 7 and not night: put(mus, t, bass(hz(BS[c][0]), .25), .07)
    for e, n in enumerate(MEL[b].split()):
        if n != '.':
            put(mus, t0 + e * .25, marimba(hz(n), 1.6 if night else 1.0, .8 if night else 0), .23 if night else .25, .12)
            if b in (10, 11, 12, 15, 16, 17): put(mus, t0 + e * .25, marimba(hz(n) / 2, .9, .6), .10, -.15)
    for e in range(8):
        if not night: put(dry, t0 + e * .25, shaker(), .05 if e % 2 else .032, .35)
        if not night and e in (0, 4): put(dry, t0 + e * .25, kick(), .26)
        if not night and e in (2, 6): put(dry, t0 + e * .25, snap(), .10, -.1)
for i, n in enumerate(('C4', 'G4', 'C5', 'E5', 'G5', 'C6')): put(mus, 38 + i * .03, marimba(hz(n), 1.9), .2, -.2 + .08 * i)
put(mus, 38, bass(hz('C2'), 1.8), .2); strum(38, 'C', .12); put(dry, 38, kick(), .26)
# ---------- olaylar ----------
S = {'tik': (tick(), .30), 'tus': (tick(), .26), 'sec': (pop(420), .30), 'sec2': (pop(500), .30), 'dogru': (tone([(660, 0, .09), (880, .08, .14)]), .34), 'yanlis': (tone([(392, 0, .14), (330, .12, .2)], 'tri'), .34)}
duck = np.ones(len(mus))
for t, _, s in Z['dokun']:
    x, g = S[s]; put(fx, t + (.12 if s in ('dogru', 'yanlis') else 0), x, g, .25)
    if s in ('dogru', 'yanlis'): put(fx, t, tick(), .26, .25); i = int((t + .06) * SR); n = int(SR * .75); duck[i:i + n] *= 1 - .5 * np.sin(np.linspace(0, np.pi, n)) ** .5
put(fx, 3.6, swish(.8), .10, .3); put(fx, 34.0, swish(.7, False), .09, .2)
for t in (18, 24, 30): put(fx, t - .12, swish(.35), .05, .3)
put(fx, 25.85, sparkle(), .11, .1); put(fx, 36.0, tone([(523.25, 0, .16), (659.25, .11, .16), (783.99, .22, .34)]), .2)
# ---------- karışım ----------
ir_t = tt(1.5); ir = np.stack([rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 5.2) for _ in range(2)], 1); ir[:int(.012 * SR)] = 0; ir = lfilter(*butter(1, 5200 / (SR / 2)), ir, axis=0); ir /= np.sqrt((ir ** 2).sum(0))
send = mus * .8 + fx * .7 + dry * .15; wet = np.stack([fftconvolve(send[:, c], ir[:, c])[:len(mus)] for c in range(2)], 1)
mix = (mus * duck[:, None] + dry * duck[:, None] + fx + wet * .16 * duck[:, None])[:N]
f = int(SR * .9); mix[-f:] *= np.cos(np.linspace(0, np.pi / 2, f))[:, None] ** 1.5
mix = np.tanh(mix / np.abs(mix).max() * 1.35); mix *= .82 / np.abs(mix).max()
wavfile.write(sys.argv[1], SR, (mix * 32767).astype(np.int16)); print('yazıldı', sys.argv[1], round(len(mix) / SR, 2), 'sn')
