import sys, os, re
from bs4 import BeautifulSoup
def extract(p):
    html = open(p, encoding='utf-8', errors='ignore').read()
    soup = BeautifulSoup(html, 'html.parser')
    for t in soup(['script','style','noscript','svg','nav','footer','header','form']):
        t.decompose()
    txt = soup.get_text('\n')
    lines = [re.sub(r'\s+',' ',l).strip() for l in txt.split('\n')]
    lines = [l for l in lines if l]
    out, prev = [], None
    for l in lines:
        if l != prev: out.append(l)
        prev = l
    return '\n'.join(out)
for f in sorted(os.listdir('raw')):
    if not f.endswith('.html'): continue
    i = f[:-5]
    t = extract('raw/'+f)
    open(f'txt/{i}.txt','w').write(t)
    flag = 'CF-BLOCKED' if 'Enable JavaScript and cookies' in t or len(t)<600 else 'ok'
    print(f'{i}\t{len(t):>7}\t{flag}')
