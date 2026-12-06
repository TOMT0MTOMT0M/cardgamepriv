#!/usr/bin/env python3
"""
(06/12/2026, demande de Hugo) NOMS JAPONAIS À L'EUROPÉENNE — « Tanjiro Kamado » et pas « Tanjirou Kamado ».

Les personnages d'animés de la Pop Culture viennent d'AniList, qui écrit les voyelles longues à la japonaise
(« ou », « uu », « oo »). Les versions françaises et européennes les écrivent simplement : Kyojuro Rengoku, Satoru
Gojo, Shoto Todoroki, Jotaro Kujo, Sesshomaru…

Ce script lit src/core/sets/popculture.ts (noms actuels) et écrit src/core/sets/renomRomaji.ts : id → nouveau nom,
appliqué comme les autres renommages de curation.ts (nom affiché seulement, en français comme en anglais ; ids,
numéros, images et collections inchangés). À relancer après chaque `make-pop.py gen`.

  python scripts/make-romaji.py          → écrit le fichier et affiche le nombre de renommages
  python scripts/make-romaji.py --liste  → affiche aussi chaque renommage (ancien → nouveau)

Règle, mot par mot, seulement pour les mots qui sont du japonais romanisé (syllabes japonaises de bout en bout) :
« ou » → « o », « uu » → « u », « oo » → « o » ; « ii », « ei » inchangés. Exceptions plus bas.
"""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'src', 'core', 'sets', 'popculture.ts')
OUT = os.path.join(ROOT, 'src', 'core', 'sets', 'renomRomaji.ts')

# sous-thèmes non concernés (noms de cartes en anglais, ou noms officiels déjà européens)
SKIP_SUBS = {'Yu-Gi-Oh', 'Yu-Gi-Oh 5D\'s', 'Yu-Gi-Oh VRAINS', 'Yu-Gi-Oh GX', 'Yu-Gi-Oh ZEXAL', 'Yu-Gi-Oh ARC-V'}
# mots gardés tels quels : pas japonais (anglais, coréen), ou « ou » qui n'est pas une voyelle longue (Inoue = I-no-u-e)
KEEP = {
    'boo', 'foo', 'boota', 'taizoo', 'rookie', 'toon', 'soo', 'woo', 'sunwoo', 'hoon', 'kuroo', 'tomoo',
    'moon', 'moore', 'youzi', 'fouche', 'karoo', 'susanoo', 'puu',
    'inoue', 'takenouchi', 'jinnouchi', 'mizouchi', 'makunouchi', 'takinoue', 'minoura', 'mitsuura', 'mizuumi',
    'hououmaru', 'ooumi', 'kagenou', 'soun', 'satoosa', 'joou',
    'ou', 'ouhi',  # « roi », « reine » seuls (Midland no Ou, Majin Ou) : « O » n'aurait plus de sens
}
# corrections à la main quand la règle ne suffit pas (id → nom)
MANUAL = {}

SYL = r'(?:(?:kk|tt|ss|pp|cch|tch)?(?:ky|gy|sh|ch|ts|ny|hy|by|py|my|ry|[kgsztdnhbpmyrwfj])?[aeiou]|n)'
ROMAJI = re.compile(rf'^{SYL}+$', re.I)


def fix_word(w):
    if not w or w.lower() in KEEP or not ROMAJI.match(w):
        return w
    out = re.sub(r'ou', 'o', w)
    out = re.sub(r'uu', 'u', out)
    out = re.sub(r'oo', 'o', out)
    out = re.sub(r'^Ou', 'O', out)
    out = re.sub(r'^Oo', 'O', out)
    out = re.sub(r'^Uu', 'U', out)
    return out


def fix_name(name):
    return ''.join(fix_word(p) for p in re.split(r'([^A-Za-z]+)', name))


def main():
    t = open(SRC, encoding='utf-8').read()
    subs = re.findall(r'\{ id: "([^"]+)", label: ("(?:[^"\\]|\\.)*"), code: "[^"]*", group: "([a-z]+)" \}', t)
    rows = re.findall(r'^  \[(\d+), (\d+), "([^"]+)", ("(?:[^"\\]|\\.)*"), \'(\w)\'', t, re.M)
    ren, seen = {}, {}
    for s, _n, cid, name, _r in rows:
        _sid, lab, group = subs[int(s)]
        lab, name = json.loads(lab), json.loads(name)
        if group != 'anime' or lab in SKIP_SUBS:
            continue
        new = MANUAL.get(cid) or fix_name(name)
        if new != name:
            ren[cid] = (name, new, lab)
    # deux cartes d'un même sous-thème qui finiraient avec le même nom : signalé, pas renommé
    names = {}
    for s, _n, cid, name, _r in rows:
        nm = ren[cid][1] if cid in ren else json.loads(name)
        names.setdefault((s, nm.lower()), []).append(cid)
    clash = {c for L in names.values() if len(L) > 1 for c in L if c in ren}
    for c in sorted(clash):
        print(f'DOUBLON, pas renommé : {c} {ren[c][0]} → {ren[c][1]}', file=sys.stderr)
        del ren[c]
    L = ['/**',
         ' * GÉNÉRÉ par scripts/make-romaji.py (ne pas éditer à la main : exceptions et corrections dans le script).',
         " * (06/12/2026) noms japonais des animés écrits à l'européenne (« Tanjiro Kamado », pas « Tanjirou Kamado »).",
         ' * Nom affiché seulement, en français comme en anglais (appliqué avec RENAME_15_11, curation.ts).',
         f' * {len(ren)} cartes.',
         ' */',
         'export const RENAME_ROMAJI: Readonly<Record<string, string>> = {']
    for cid in sorted(ren):
        L.append(f'  {json.dumps(cid)}: {json.dumps(ren[cid][1], ensure_ascii=False)},')
    L.append('};')
    open(OUT, 'w', encoding='utf-8', newline='\n').write('\n'.join(L) + '\n')
    if '--liste' in sys.argv:
        for cid in sorted(ren, key=lambda c: (ren[c][2], ren[c][0])):
            print(f'{ren[cid][2]} :: {ren[cid][0]} → {ren[cid][1]}')
    print(f'{len(ren)} renommages → {os.path.relpath(OUT, ROOT)}', file=sys.stderr)


if __name__ == '__main__':
    main()
