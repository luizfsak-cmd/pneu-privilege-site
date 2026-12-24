#!/usr/bin/env python3
"""Auditoria estática do SEO sobre a exportação (out/): títulos, descrições, canonical, hreflang, H1/hierarquia, ALT, JSON-LD, links internos.
Uso: npm run build:pages && python3 scripts/seo-audit.py [out] [/basePath]"""
import json, os, re, sys
from urllib.parse import urlparse
from bs4 import BeautifulSoup

root = sys.argv[1] if len(sys.argv) > 1 else 'out'
base = sys.argv[2] if len(sys.argv) > 2 else '/pneu-privilege-site'
LANGS = {'fr-CA', 'en-CA', 'pt-BR', 'es', 'x-default'}
problems, pages = [], []

def local(url):
    p = urlparse(url).path
    if base and p.startswith(base): p = p[len(base):]
    return p or '/'

def exists(p):
    f = os.path.join(root, p.lstrip('/'))
    return os.path.isfile(f) or os.path.isfile(os.path.join(f, 'index.html')) or os.path.isfile(f + '.html')

for d, _, fs in os.walk(root):
    if '_next' in d or '/admin' in d: continue
    if 'index.html' not in fs: continue
    rel = '/' + os.path.relpath(d, root).replace('.', '').strip('/')
    rel = rel if rel != '/' else '/'
    if rel in ('/', '/_not-found') or rel.endswith('404'): continue
    soup = BeautifulSoup(open(os.path.join(d, 'index.html'), encoding='utf-8'), 'html.parser')
    P = lambda m: problems.append(f'{rel}: {m}')
    t = soup.title.string if soup.title else ''
    desc = (soup.find('meta', attrs={'name': 'description'}) or {}).get('content', '')
    if not t or len(t) > 70: P(f'title ausente/longo ({len(t or "")})')
    utility = any(x in rel for x in ('desabonnement', 'verifier', 'espace', 'inscription'))   # páginas utilitárias (noindex permanente)
    if not desc or len(desc) > 165 or (len(desc) < 50 and not utility): P(f'description fora de 50–165 ({len(desc)})')
    can = soup.find('link', rel='canonical')
    if not can: P('sem canonical')
    elif not exists(local(can['href'])): P(f'canonical aponta para página inexistente {can["href"]}')
    robots = (soup.find('meta', attrs={'name': 'robots'}) or {}).get('content', '')
    noindex = 'noindex' in robots
    alts = {l['hreflang']: l['href'] for l in soup.find_all('link', rel='alternate') if l.get('hreflang')}
    if not noindex or True:
        if set(alts) != LANGS: P(f'hreflang incompleto: {sorted(alts)}')
    for need in ('og:title', 'og:description', 'og:image', 'og:url', 'og:locale'):
        if not soup.find('meta', property=need): P(f'falta {need}')
    for need in ('twitter:card', 'twitter:image'):
        if not soup.find('meta', attrs={'name': need}): P(f'falta {need}')
    hs = [(int(h.name[1]), h.get_text(' ', strip=True)) for h in soup.find_all(re.compile('^h[1-6]$'))]
    if sum(1 for l, _ in hs if l == 1) != 1: P(f'H1 deve ser único ({sum(1 for l, _ in hs if l == 1)})')
    prev = 0
    for l, tx in hs:
        if prev and l > prev + 1: P(f'salto de nível H{prev}→H{l} ({tx[:30]})')
        prev = l
    for img in soup.find_all('img'):
        if img.get('alt') is None: P(f'img sem alt: {img.get("src","")[:50]}')
    ld = []
    for s in soup.find_all('script', type='application/ld+json'):
        try: ld.append(json.loads(s.string))
        except Exception as e: P(f'JSON-LD inválido: {e}')
    types = {n.get('@type') if isinstance(n.get('@type'), str) else '/'.join(n.get('@type')) for g in ld for n in g.get('@graph', [])}
    for g in ld:
        if g.get('@context') != 'https://schema.org': P('JSON-LD sem @context')
    for a in soup.find_all('a', href=True):
        h = a['href']
        if h.startswith(('http', 'mailto:', 'tel:', '#', 'javascript:')): 
            if h.startswith('http') and 'github.io' in h and not exists(local(h)): P(f'link interno quebrado {h}')
            continue
        if not exists(local(h.split('#')[0].split('?')[0])): P(f'link quebrado {h}')
    pages.append((rel, len(t), len(desc), sorted(types), noindex))

for r in pages: print(f'{r[0]:<28} title={r[1]:<3} desc={r[2]:<3} noindex={r[4]!s:<5} ld={",".join(r[3]) or "-"}')
print(f'\n{len(pages)} páginas, {len(problems)} problema(s)')
for p in problems: print(' -', p)
# sitemap
sm = open(os.path.join(root, 'sitemap.xml'), encoding='utf-8').read()
urls = re.findall(r'<loc>(.*?)</loc>', sm)
miss = [u for u in urls if not exists(local(u))]
print(f'sitemap: {len(urls)} URLs, {len(miss)} sem página', *miss[:5])
sys.exit(1 if problems or miss else 0)
