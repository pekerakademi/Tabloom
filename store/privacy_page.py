# Gizlilik sayfasını (site/gizlilik.html) iki dildeki taslaktan üretir: store/gizlilik-politikasi.tr.md ve store/privacy-policy.en.md
#   python3 store/privacy_page.py
# İç notlar (yayındaki sürüm / hukukçu notu) sayfaya konmaz. Sayfa tarayıcı diline göre açılır; altta dil düğmesi var.
import html, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
SKIP = ('Yayındaki sürüm', 'Published version', 'Not:', 'Note:')

def md(path):
    out, para, lst = [], [], []
    def flush():
        if para: out.append('<p>' + ' '.join(para) + '</p>'); para.clear()
        if lst: out.append('<ul>' + ''.join('<li>' + x + '</li>' for x in lst) + '</ul>'); lst.clear()
    inline = lambda s: re.sub(r'(pekeracademy@gmail\.com)', r'<a href="mailto:\1">\1</a>', re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', html.escape(s, quote=False)))
    for ln in path.read_text(encoding='utf-8').splitlines():
        if ln.startswith(SKIP): continue
        if not ln.strip(): flush(); continue
        if ln.startswith('# '): flush(); out.append('<h1>' + inline(ln[2:]) + '</h1>'); continue
        if ln.startswith('## '): flush(); out.append('<h2>' + inline(ln[3:]) + '</h2>'); continue
        if ln.startswith('- '): lst.append(inline(ln[2:])); continue
        para.append(inline(ln))
    flush(); return '\n    '.join(out)

tr, en = md(ROOT / 'store/gizlilik-politikasi.tr.md'), md(ROOT / 'store/privacy-policy.en.md')
page = f'''<!DOCTYPE html>
<html lang="tr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Times Tabloom · Gizlilik</title>
<meta name="description" content="Times Tabloom gizlilik politikası · privacy policy">
<link rel="icon" href="tabloom-mark.svg">
<style>
:root{{--bg:#FCFAF6;--card:#FFFFFF;--ink:#1A1A1A;--muted:#5B5B5B;--brand:#1A2331;--line:#E6DFD2;--ok:#2F6B4F;color-scheme:light}}
@media (prefers-color-scheme:dark){{:root{{--bg:#11151C;--card:#1A202B;--ink:#EDE8DE;--muted:#A8A196;--brand:#E9DDC5;--line:#2B3342;--ok:#4FA27A;color-scheme:dark}}}}
*{{box-sizing:border-box}}
body{{margin:0;background:var(--bg);color:var(--ink);font:17px/1.55 Georgia,'Times New Roman',serif}}
.wrap{{max-width:640px;margin:0 auto;padding:24px 18px 40px}}
.logo{{display:block;width:44px;height:44px;margin:0 0 6px}}
h1{{font-size:27px;line-height:1.2;color:var(--brand);margin:6px 0 10px}}
h2{{font-size:20px;color:var(--brand);margin:24px 0 6px}}
p,li{{margin:6px 0}}
ul{{padding-left:22px}}
a{{color:var(--ok);text-underline-offset:3px}}
.foot{{margin-top:26px;font-size:14px;color:var(--muted);text-align:center}}
.lang{{display:block;margin:8px auto 0;background:none;border:0;color:var(--muted);font:inherit;font-size:14px;text-decoration:underline;cursor:pointer;min-height:44px}}
[hidden]{{display:none!important}}
</style>
</head>
<body>
<div class="wrap">
  <img class="logo" src="tabloom-mark.svg" alt="">
  <div data-l="tr">
    {tr}
    <p class="foot"><a href="./">Times Tabloom</a> · <a href="indir.html">Uygulamayı indir</a></p>
    <button class="lang" type="button" data-to="en">English</button>
  </div>
  <div data-l="en" hidden>
    {en}
    <p class="foot"><a href="./">Times Tabloom</a> · <a href="indir.html">Get the app</a></p>
    <button class="lang" type="button" data-to="tr">Türkçe</button>
  </div>
</div>
<script>
(function () {{
  var pick = function (l) {{
    document.querySelectorAll('[data-l]').forEach(function (b) {{ b.hidden = b.getAttribute('data-l') !== l; }});
    document.documentElement.lang = l;
    document.title = l === 'tr' ? 'Times Tabloom · Gizlilik' : 'Times Tabloom · Privacy';
  }};
  var q = (location.search.match(/[?&]lang=(tr|en)/) || [])[1];
  var nav = (navigator.languages || [navigator.language || '']).map(function (x) {{ return String(x).slice(0, 2).toLowerCase(); }});
  pick(q || (nav[0] === 'tr' ? 'tr' : 'en'));
  document.querySelectorAll('.lang').forEach(function (b) {{ b.addEventListener('click', function () {{ pick(b.getAttribute('data-to')); }}); }});
}})();
</script>
</body>
</html>
'''
(ROOT / 'site/gizlilik.html').write_text(page, encoding='utf-8')
print('site/gizlilik.html', len(page), 'bayt')
