# Sinh en.js, ko.js, zh.js từ nguon.txt. Chạy: python i18n/build.py (trong thư mục cong-ty)
import re, json, os, sys
here = os.path.dirname(os.path.abspath(__file__))
norm = lambda s: re.sub(r'\s+', ' ', s).strip()
D = {'en': {}, 'ko': {}, 'zh': {}}
n = 0
for i, ln in enumerate(open(os.path.join(here, 'nguon.txt'), encoding='utf-8'), 1):
    ln = ln.strip()
    if not ln or ln.startswith('#'): continue
    p = [x.strip() for x in ln.split(' || ')]
    if len(p) != 4: sys.exit('Dòng %d không đủ 4 cột (%d): %s' % (i, len(p), ln[:60]))
    k = norm(p[0])
    if k in D['en']: sys.exit('Dòng %d trùng khoá: %s' % (i, k))
    for lg, v in zip(('en', 'ko', 'zh'), p[1:]): D[lg][k] = v
    n += 1
for lg, d in D.items():
    open(os.path.join(here, lg + '.js'), 'w', encoding='utf-8').write(
        '/* Sinh tự động từ nguon.txt, đừng sửa tay. */\n(window.I18N_D=window.I18N_D||{}).%s=%s;\n' % (lg, json.dumps(d, ensure_ascii=False, indent=0)))
print(n, 'entries written: en.js ko.js zh.js')
