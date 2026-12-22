#!/usr/bin/env python3
"""Ferramenta de tradução: dump (extrai FR com IDs), merge (aplica PT/ES) e check (valida invariantes)."""
import json, glob, re, sys, os
D = 'src/content/data'
LANGS = ['fr', 'en', 'pt', 'es']

def leaves(x, path, out):
    if isinstance(x, dict):
        if 'fr' in x and 'en' in x and all(isinstance(v, str) for v in x.values()):
            out.append((path, x)); return
        for k, v in x.items(): leaves(v, path + [str(k)], out)
    elif isinstance(x, list):
        for i, v in enumerate(x): leaves(v, path + [str(i)], out)

def strings_style(d):  # {fr:{k:v},en:{k:v}}
    return set(d.keys()) >= {'fr', 'en'} and isinstance(d['fr'], dict)

def items(file):
    d = json.load(open(f'{D}/{file}.json'))
    out = []
    if strings_style(d):
        for k, v in d['fr'].items():
            if isinstance(v, str): out.append((k, d['fr'][k], d['en'][k]))
            else:
                for i, s in enumerate(v): out.append((f'{k}.{i}', s, d['en'][k][i]))
    else:
        L = []; leaves(d, [], L)
        for p, x in L: out.append(('.'.join(p), x['fr'], x['en']))
    return out

def dump():
    for f in sorted(glob.glob(f'{D}/*.json')):
        name = os.path.basename(f)[:-5]
        it = items(name)
        if not it: continue
        print(f'## {name}')
        for p, fr, en in it: print(f'{p}\t{fr}')

def merge(tr_path):
    tr = json.load(open(tr_path))   # {file: {path: {pt:..., es:...}}}
    for file, m in tr.items():
        path = f'{D}/{file}.json'; d = json.load(open(path))
        if strings_style(d):
            for lang in ('pt', 'es'):
                d[lang] = {}
            for k, v in d['fr'].items():
                if isinstance(v, str):
                    for lang in ('pt', 'es'): d[lang][k] = m[k][lang]
                else:
                    for lang in ('pt', 'es'): d[lang][k] = [m[f'{k}.{i}'][lang] for i in range(len(v))]
        else:
            L = []; leaves(d, [], L)
            for p, x in L:
                key = '.'.join(p)
                x['pt'] = m[key]['pt']; x['es'] = m[key]['es']
        json.dump(d, open(path, 'w'), ensure_ascii=False, indent=2); open(path, 'a').write('\n')

NUM = re.compile(r'\d+(?:[.,]\d+)?')
TAG = re.compile(r'</?[a-z][^>]*>')
PH = re.compile(r'\{[a-zA-Z0-9_]+\}')
def norm_nums(s):  # ignora separador decimal e espaços finos
    return sorted(n.replace(',', '.') for n in NUM.findall(re.sub(r'<[^>]+>', '', s)))
def tags(s): return TAG.findall(s)
def hrefs(s): return re.findall(r'href="([^"]+)"', s)

def check():
    bad = 0
    for f in sorted(glob.glob(f'{D}/*.json')):
        name = os.path.basename(f)[:-5]
        d = json.load(open(f))
        rows = []
        if strings_style(d):
            for k, v in d['fr'].items():
                if isinstance(v, str): rows.append((k, d['fr'][k], {l: d[l].get(k) for l in ('en', 'pt', 'es')}))
                else:
                    for i, s in enumerate(v): rows.append((f'{k}.{i}', s, {l: d[l][k][i] if l in d and k in d[l] else None for l in ('en', 'pt', 'es')}))
        else:
            L = []; leaves(d, [], L)
            for p, x in L: rows.append(('.'.join(p), x['fr'], {l: x.get(l) for l in ('en', 'pt', 'es')}))
        for key, fr, others in rows:
            for l, t in others.items():
                if not fr.strip() and isinstance(t,str) and not t.strip(): continue
                if not isinstance(t, str) or not t.strip(): print(f'{name}:{key} [{l}] vazio/ausente'); bad += 1; continue
                if tags(fr) != tags(t): print(f'{name}:{key} [{l}] tags diferentes: {tags(fr)} vs {tags(t)}'); bad += 1
                if sorted(PH.findall(fr)) != sorted(PH.findall(t)): print(f'{name}:{key} [{l}] marcadores {{x}} diferentes'); bad += 1
                if hrefs(fr) != hrefs(t): print(f'{name}:{key} [{l}] href diferente'); bad += 1
                if l != 'en' and norm_nums(fr) != norm_nums(t):  # EN usa relógio de 12 h (7 a.m. / 7 p.m.)
                     print(f'{name}:{key} [{l}] números diferentes: {norm_nums(fr)} vs {norm_nums(t)} :: {t[:70]}'); bad += 1
    print('PROBLEMAS:', bad); return bad

if __name__ == '__main__':
    cmd = sys.argv[1]
    if cmd == 'dump': dump()
    elif cmd == 'merge': merge(sys.argv[2])
    elif cmd == 'check': sys.exit(1 if check() else 0)
