"""Aller-retour avec Gemini (Antigravity, tâche /images-a-creer) pour les images des cartes à créer.
  python scripts/futures/gemini.py liste      → a-integrer/images-a-creer/liste.csv (cartes sans image, ou image pas full art)
  python scripts/futures/gemini.py importe [--essai]  → contrôle ce que Gemini a déposé, recadre en 768:1072 et remet dans le
                                                 lanceur (Admin › 🆕 À créer › « Image trouvée, à vérifier »)
Une carte validée ou écartée par Hugo n'est jamais touchée. L'ancienne image est gardée dans images/avant-gemini/."""
import csv, json, os, re, shutil, sys
from collections import Counter
import numpy as np
from PIL import Image, ImageOps
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIR = os.environ.get('FUTURES_DIR') or os.path.join(ROOT, 'donnees', 'futures-cartes-a-chercher')
IMG = os.path.join(DIR, 'images')
DEP = os.path.join(DIR, 'a-integrer', 'images-a-creer')
EXT = ('.png', '.jpg', '.jpeg', '.webp', '.avif')
W, H = 768, 1072
MIN_H = int(os.environ.get('MIN_H', 800))  # hauteur utile après recadrage : en dessous, l'image serait floue en grand
sys.stdout.reconfigure(encoding='utf8')


def lis(f, vide):
    p = os.path.join(DIR, f)
    return json.load(open(p, encoding='utf8')) if os.path.exists(p) else vide


def presentes(d):
    return {os.path.splitext(f)[0]: f for f in sorted(os.listdir(d)) if f.lower().endswith(EXT)} if os.path.isdir(d) else {}


def transparente(im):
    return im.mode in ('RGBA', 'LA', 'PA', 'P') and float((np.asarray(im.convert('RGBA').getchannel('A')) < 200).mean()) > 0.02


def etat(im):
    """ce qui empêche une image d'être full art (vide = bonne)"""
    w, h = im.size
    if transparente(im):
        return 'détourée, sans décor'
    if min(h, w * H / W) < MIN_H:
        return 'trop petite'
    if w > h * 1.05:
        return 'en largeur'
    return 'carrée' if w > h * 0.85 else ''


def libres():
    dec = lis('decisions.json', {})
    return [c for c in lis('cartes.json', []) if not dec.get(c['id'], {}).get('ok') and not dec.get(c['id'], {}).get('non')], dec


def liste():
    cartes, dec = libres()
    la, lignes = presentes(IMG), []
    for c in cartes:
        f = la.get(c['id'])
        pb = etat(Image.open(os.path.join(IMG, f))) if f else ''
        lignes.append([c['id'], c['n'], c['f'], dec.get(c['id'], {}).get('s') or c['s'], 'trouver' if not f else 'ameliorer' if pb else 'verifier', pb, f'images/{f}' if f else '', c.get('w', ''), c.get('q', '')])
    ordre = {'trouver': 0, 'ameliorer': 1, 'verifier': 2}
    lignes.sort(key=lambda l: (-l[3], ordre[l[4]], l[2], l[1]))
    os.makedirs(os.path.join(DEP, 'images'), exist_ok=True)
    with open(os.path.join(DEP, 'liste.csv'), 'w', encoding='utf-8-sig', newline='') as o:
        e = csv.writer(o, delimiter=';')
        e.writerow(['id', 'nom', 'licence', 'etoiles', 'travail', 'probleme', 'image_actuelle', 'page_wiki', 'recherche'])
        e.writerows(lignes)
    print(len(lignes), 'cartes :', dict(Counter(l[4] for l in lignes)), dict(Counter(l[5] for l in lignes if l[5])))


def recadre(im, cx):
    """768:1072 ; `cx` = centre du sujet en % de la largeur (colonne centre_x) ; en hauteur, on garde plutôt le haut (visage)"""
    im = ImageOps.exif_transpose(im).convert('RGB')
    w, h = im.size
    if w / h > W / H:
        lw = round(h * W / H)
        x = min(max(round(w * cx / 100 - lw / 2), 0), w - lw)
        im = im.crop((x, 0, x + lw, h))
    else:
        lh = round(w * H / W)
        y = round((h - lh) * 0.25)
        im = im.crop((0, y, w, y + lh))
    im.thumbnail((W * 2, H * 2), Image.LANCZOS)
    return im


def importe(essai):
    cartes, _ = libres()
    cartes = {c['id']: c for c in cartes}
    toutes = {c['id']: c for c in lis('cartes.json', [])}
    infos = {}
    p = os.path.join(DEP, 'resultat.csv')
    if os.path.exists(p):
        for r in csv.DictReader(open(p, encoding='utf-8-sig', newline=''), delimiter=';'):
            if r.get('id'):
                infos[r['id'].strip()] = {k: (v or '').strip() for k, v in r.items() if isinstance(k, str) and not isinstance(v, list)}
    la, bilan, refus, vues = presentes(IMG), Counter(), [], {}
    for cid, f in presentes(os.path.join(DEP, 'images')).items():
        nom = toutes.get(cid, {}).get('n', cid)

        def non(pourquoi):
            bilan['refusée'] += 1
            refus.append(f'{nom} ({cid}) : {pourquoi}')
        if cid not in toutes:
            non('id inconnu')
            continue
        if cid not in cartes:
            bilan['déjà réglée par Hugo'] += 1
            continue
        try:
            im = Image.open(os.path.join(DEP, 'images', f))
            im.load()
        except Exception as e:
            non(f'fichier illisible ({type(e).__name__})')
            continue
        if transparente(im):
            non('détourée, pas de décor')
            continue
        info = infos.get(cid, {})
        m = re.search(r'\d+(?:[.,]\d+)?', info.get('centre_x', ''))
        cx = min(max(float(m[0].replace(',', '.')), 0), 100) if m else 50
        im = recadre(im, cx)
        if im.height < MIN_H:
            non(f'trop petite une fois recadrée ({im.width} × {im.height})')
            continue
        # la même image rendue pour deux cartes : l'une des deux est fausse
        h = np.asarray(im.convert('L').resize((12, 16), Image.LANCZOS), dtype=float)
        bits = (h > h.mean()).tobytes()
        if bits in vues:
            non(f'même image que {vues[bits]}')
            continue
        vues[bits] = nom
        bilan['remise dans l’admin'] += 1
        if essai:
            continue
        if cid in la:
            vieux = os.path.join(IMG, 'avant-gemini')
            os.makedirs(vieux, exist_ok=True)
            if not os.path.exists(os.path.join(vieux, la[cid])):
                shutil.move(os.path.join(IMG, la[cid]), os.path.join(vieux, la[cid]))
            else:
                os.remove(os.path.join(IMG, la[cid]))
        im.save(os.path.join(IMG, cid + '.jpg'), quality=92)
        u = info.get('url_image') or info.get('source') or ''
        toutes[cid]['src'] = u if re.match(r'https?://', u) else ''
        fait = os.path.join(DEP, 'importees')
        os.makedirs(fait, exist_ok=True)
        os.replace(os.path.join(DEP, 'images', f), os.path.join(fait, f))
    if not essai:
        tmp = os.path.join(DIR, 'cartes.json.tmp')
        json.dump(list(toutes.values()), open(tmp, 'w', encoding='utf8', newline='\n'), ensure_ascii=False, indent=0)
        os.replace(tmp, os.path.join(DIR, 'cartes.json'))
    print('ESSAI' if essai else 'FAIT', dict(bilan))
    print('\n'.join(refus))


if __name__ == '__main__':
    a = sys.argv[1:]
    liste() if a[:1] == ['liste'] else importe('--essai' in a) if a[:1] == ['importe'] else print(__doc__)
