# Yazıyı SVG yoluna çevirir (logo dosyaları yazı tipine bağlı kalmasın diye).
# Lora değişken yazı tipinden istenen kalınlıkta örnek alır; GPOS 'kern' çiftlerini uygular.
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

_cache = {}


def font(path, wght):
    key = (path, wght)
    if key not in _cache:
        f = TTFont(path)
        if 'fvar' in f:
            f = instancer.instantiateVariableFont(f, {'wght': wght})
        _cache[key] = f
    return _cache[key]


def _kern_lookups(f):
    if 'GPOS' not in f:
        return []
    g = f['GPOS'].table
    idx = set()
    for fr in g.FeatureList.FeatureRecord:
        if fr.FeatureTag == 'kern':
            idx.update(fr.Feature.LookupListIndex)
    return [g.LookupList.Lookup[i] for i in sorted(idx)]


def _sub(st):
    return st.ExtSubTable if getattr(st, 'ExtSubTable', None) is not None else st


def kern(f, a, b):
    total = 0
    for lk in _kern_lookups(f):
        for st in map(_sub, lk.SubTable):
            if getattr(st, 'LookupType', 2) != 2 or a not in st.Coverage.glyphs:
                continue
            v = None
            if st.Format == 1:
                ps = st.PairSet[st.Coverage.glyphs.index(a)]
                for r in ps.PairValueRecord:
                    if r.SecondGlyph == b:
                        v = getattr(r.Value1, 'XAdvance', 0) if r.Value1 else 0
                        break
                if v is None:
                    continue
            else:
                c1 = st.ClassDef1.classDefs.get(a, 0)
                c2 = st.ClassDef2.classDefs.get(b, 0)
                rec = st.Class1Record[c1].Class2Record[c2]
                v = getattr(rec.Value1, 'XAdvance', 0) if rec.Value1 else 0
            total += v or 0
            break
    return total


def text_path(text, path, wght, size, x=0, baseline=0, tracking=0, extra=None):
    """(svg path d, genişlik) döndürür. tracking: em başına harf arası; extra: {(i): ek boşluk em} el ayarı."""
    f = font(path, wght)
    gs = f.getGlyphSet()
    cmap = f.getBestCmap()
    upm = f['head'].unitsPerEm
    sc = size / upm
    names = [cmap[ord(c)] for c in text]
    pen = SVGPathPen(gs)
    cx = x
    for i, gn in enumerate(names):
        tp = TransformPen(pen, (sc, 0, 0, -sc, cx, baseline))
        gs[gn].draw(tp)
        adv = f['hmtx'][gn][0]
        if i + 1 < len(names):
            adv += kern(f, gn, names[i + 1])
            adv += tracking * upm
            if extra and i in extra:
                adv += extra[i] * upm
        cx += adv * sc
    return pen.getCommands(), cx - x


def cap_height(path, wght):
    f = font(path, wght)
    os2 = f['OS/2']
    return getattr(os2, 'sCapHeight', 0) or int(f['head'].unitsPerEm * 0.7), f['head'].unitsPerEm


def x_height(path, wght):
    f = font(path, wght)
    return getattr(f['OS/2'], 'sxHeight', 0), f['head'].unitsPerEm
