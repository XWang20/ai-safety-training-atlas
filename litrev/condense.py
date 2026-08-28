import os, re, sys
KEY = re.compile(r'(limitation|caveat|future work|open question|we find|we found|does not|fail|weak|gap|however|surprising|conclusion|takeaway|key result|implication|why this matters|we recommend|next step|remains|unclear|cannot|risk that|drawback)', re.I)
BOIL = re.compile(r'(Related content|Read more|Enabling independent research|How Claude is accelerating|Patterns and problems in emerging|Loading…|Share this|Sign up|Subscribe|Cookie)', re.I)
def condense(p, head=4500, keymax=6000):
    lines = [l for l in open(p, encoding='utf-8').read().split('\n') if l.strip() and not BOIL.search(l)]
    text = '\n'.join(lines)
    headpart = text[:head]
    rest = text[head:]
    picks, n = [], 0
    for para in rest.split('\n'):
        if len(para) > 90 and KEY.search(para):
            picks.append(para); n += len(para)
            if n > keymax: break
    return headpart + ('\n\n--- [KEY PASSAGES] ---\n' + '\n'.join(picks) if picks else '')
os.makedirs('cond', exist_ok=True)
for f in sorted(os.listdir('txt')):
    i = f[:-4]
    c = condense('txt/'+f)
    open(f'cond/{i}.md','w').write(c)
    print(i, len(c))
