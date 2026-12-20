"""Builds tournament/public/Index.html and tournament/admin/Index.html from template.html.

The template holds the shared page code once. Blocks wrapped in §P[ ... §P] go only into the
public page, and blocks wrapped in §A[ ... §A] go only into the admin page.
Edit template.html, then run:  python3 tournament/src/build.py
"""
import re, pathlib
here = pathlib.Path(__file__).resolve().parent
tpl = (here / 'template.html').read_text()

def build(keep, drop, out):
    t = re.sub(r'§%s\[.*?§%s\]' % (drop, drop), '', tpl, flags=re.S)
    t = t.replace('§%s[' % keep, '').replace('§%s]' % keep, '')
    assert '§' not in t
    (here.parent / out).write_text(t)

build('P', 'A', 'public/Index.html')
build('A', 'P', 'admin/Index.html')
print('Built public/Index.html and admin/Index.html')
