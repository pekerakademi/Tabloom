# Times Tabloom · Android projesine (npx cap add android'den sonra) yapılan ekler
#   python3 ci/android_patch.py
# 1) Bildirim simgesi: ci/res/drawable/ic_stat_tabloom.xml → android/app/src/main/res/drawable/
# 2) Tam zamanlı alarm izni (SCHEDULE_EXACT_ALARM) kaldırılır: günlük hatırlatmanın dakikası dakikasına gelmesi gerekmez;
#    izin olmadan eklenti hatırlatmayı yaklaşık zamanlı kurar. Mağaza incelemesinde gereksiz izin kalmasın.
import pathlib, re, shutil
ROOT = pathlib.Path(__file__).resolve().parent.parent
res = ROOT / 'android/app/src/main/res/drawable'
res.mkdir(parents=True, exist_ok=True)
shutil.copy(ROOT / 'ci/res/drawable/ic_stat_tabloom.xml', res / 'ic_stat_tabloom.xml')
man = ROOT / 'android/app/src/main/AndroidManifest.xml'
s = man.read_text(encoding='utf-8')
if 'xmlns:tools=' not in s:
    s = re.sub(r'<manifest\b', '<manifest xmlns:tools="http://schemas.android.com/tools"', s, count=1)
rm = '<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />'
if rm not in s:
    s = s.replace('</manifest>', '    ' + rm + '\n</manifest>')
man.write_text(s, encoding='utf-8')
print('bildirim simgesi ve izin düzeltmesi tamam')
