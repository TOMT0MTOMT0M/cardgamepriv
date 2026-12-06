/**
 * DESSIN DES CADRES D'AVATAR (06/12, refonte du rendu — demande de Tom : « plus élégant / pro, moins AI slop… on garde le
 * côté créatif mais c'est surtout le rendu final qui est important »). Chaque cadre garde son idée (chat, feu, ange,
 * laurier…) ; ce qui change, c'est la finition : volume, lumière venue d'en haut à gauche, matière (métal poli, verre,
 * velours, sucre), ombres portées, lueurs.
 *
 * Comment c'est fait :
 *  - un <svg> par cadre (viewBox −60..60, photo de rayon 34), posé sur la photo (`.cf-svg`, cosmetiques.css) ;
 *  - la couleur du profil arrive par `--fc` : un aplat de cette couleur, puis un CALQUE D'OMBRAGE neutre par-dessus
 *    (dégradés blanc / noir translucides) — ainsi un seul jeu de dégradés sert toutes les couleurs ;
 *  - ces dégradés, l'ombre portée et la lueur vivent UNE fois dans la page (`#cfs-defs`, posé au premier cadre dessiné) ;
 *    les dégradés en `userSpaceOnUse` suivent la même grille −60..60 que tous les cadres, donc la même lumière ;
 *  - version LÉGÈRE (`light`, listes) : mêmes tracés, sans ombre ni lueur, rien ne bouge ;
 *  - ce qui tourne n'a que des ombrages RADIAUX (invariants par rotation) : la lumière ne tourne pas avec l'objet.
 * Durées : jetons `--amb-*` (src/core/motion.ts), dans cosmetiques.css.
 */
import type { Cosmetic } from '../core/cosmetics';

// ───────────────────────────────── géométrie ─────────────────────────────────
const TAU = Math.PI * 2;
type V = [number, number];
const f2 = (v: number) => v.toFixed(2);
const pt = (r: number, a: number): V => [r * Math.cos(a), r * Math.sin(a)];
const xy = (v: V) => `${f2(v[0])} ${f2(v[1])}`;
const P = (r: number, a: number) => xy(pt(r, a));
const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const norm = (v: V): V => {
  const l = Math.hypot(v[0], v[1]) || 1;
  return [v[0] / l, v[1] / l];
};
const perp = (v: V): V => [-v[1], v[0]];
const circ = (r: number) => `M${r} 0A${r} ${r} 0 1 0 ${-r} 0A${r} ${r} 0 1 0 ${r} 0Z`;
const dot = (x: number, y: number, s: number) => `M${f2(x + s)} ${f2(y)}a${s} ${s} 0 1 0 ${f2(-2 * s)} 0a${s} ${s} 0 1 0 ${f2(2 * s)} 0Z`;
/** `n` points sur un cercle (décalés de dx, dy : ombre ou reflet d'une perle) */
const dots = (n: number, r: number, s: number, ph = 0, dx = 0, dy = 0) =>
  Array.from({ length: n }, (_, i) => dot(r * Math.cos((i / n) * TAU + ph) + dx, r * Math.sin((i / n) * TAU + ph) + dy, s)).join('');
const poly = (n: number, rf: (i: number, a: number) => number, ph = -Math.PI / 2) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * TAU + ph;
    return (i ? 'L' : 'M') + P(rf(i, a), a);
  }).join('') + 'Z';
/** arc de cercle (sens horaire de a0 à a1) */
const arc = (r: number, a0: number, a1: number) => `M${P(r, a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${P(r, a1)}`;
/** fuseau : base B, pointe T, renflements w1 (côté gauche) et w2 (côté droit) — feuille, plume, pétale */
const leaf = (B: V, T: V, w1: number, w2 = w1) => {
  const d = norm([T[0] - B[0], T[1] - B[1]]), n = perp(d), m: V = [(B[0] + T[0]) / 2, (B[1] + T[1]) / 2];
  return `M${xy(B)}Q${xy(add(m, n, w1))} ${xy(T)}Q${xy(add(m, n, -w2))} ${xy(B)}Z`;
};
const star4 = (x: number, y: number, s: number) => {
  const c = `${f2(x)} ${f2(y)} `;
  return `M${f2(x)} ${f2(y - s)}Q${c}${f2(x + s)} ${f2(y)}Q${c}${f2(x)} ${f2(y + s)}Q${c}${f2(x - s)} ${f2(y)}Q${c}${f2(x)} ${f2(y - s)}Z`;
};
/** cœur bombé (largeur 12 s, hauteur ≈ 9,6 s), pointe en bas */
const heart = (x: number, y: number, s: number) => {
  const X = (k: number) => f2(x + k * s), Y = (k: number) => f2(y + k * s);
  return `M${X(0)} ${Y(3.4)}C${X(-1.4)} ${Y(2.3)} ${X(-6)} ${Y(-0.3)} ${X(-6)} ${Y(-2.7)}C${X(-6)} ${Y(-5.7)} ${X(-2.2)} ${Y(-6.6)} ${X(0)} ${Y(-3.7)}C${X(2.2)} ${Y(-6.6)} ${X(6)} ${Y(-5.7)} ${X(6)} ${Y(-2.7)}C${X(6)} ${Y(-0.3)} ${X(1.4)} ${Y(2.3)} ${X(0)} ${Y(3.4)}Z`;
};
/** pseudo-hasard stable : les mêmes tracés à chaque rendu */
const rnd = (i: number) => {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ───────────────────────────── dégradés et effets partagés ─────────────────────────────
const st = (o: number, c: string, a = 1) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`;
/** dégradé radial centré sur la photo : `stops` en RAYON (unités du cadre), ramenés à 0..1 */
const radU = (id: string, R: number, stops: Array<[number, string, number?]>) =>
  `<radialGradient id="cfs-${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${R}">${stops.map(([r, c, a]) => st(+(r / R).toFixed(4), c, a)).join('')}</radialGradient>`;
const linU = (id: string, x1: number, y1: number, x2: number, y2: number, stops: Array<[number, string, number?]>) =>
  `<linearGradient id="cfs-${id}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops.map(([o, c, a]) => st(o, c, a)).join('')}</linearGradient>`;
const DEFS = `<svg id="cfs-defs" aria-hidden="true" focusable="false" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none"><defs>
${linU('metal', -44, -44, 44, 44, [[0, '#fff', 0.6], [0.22, '#fff', 0.08], [0.45, '#000', 0.34], [0.6, '#fff', 0.26], [0.8, '#000', 0.4], [1, '#000', 0.14]])}
${linU('top', 0, -58, 0, 58, [[0, '#fff', 0.4], [0.45, '#fff', 0], [1, '#000', 0.42]])}
<linearGradient id="cfs-bb" x1="0" y1="0" x2="0.3" y2="1">${st(0, '#fff', 0.45)}${st(0.5, '#fff', 0)}${st(1, '#000', 0.4)}</linearGradient>
<radialGradient id="cfs-gloss" cx="0.36" cy="0.3" r="0.78">${st(0, '#fff', 0.9)}${st(0.3, '#fff', 0.14)}${st(1, '#000', 0.45)}</radialGradient>
${radU('bevel', 52, [[39.2, '#000', 0.5], [41.2, '#fff', 0.34], [43.2, '#fff', 0], [46.6, '#000', 0.32], [48.4, '#fff', 0.2], [52, '#fff', 0]])}
${radU('petal', 56, [[38, '#000', 0.45], [44, '#000', 0], [49.5, '#fff', 0.3], [56, '#fff', 0.08]])}
${radU('wave', 50, [[39.5, '#000', 0.45], [43, '#fff', 0], [46.8, '#fff', 0.4], [50, '#fff', 0.1]])}
${radU('tube', 46, [[38.8, '#000', 0.4], [40.9, '#000', 0], [42.3, '#fff', 0.75], [43.3, '#fff', 0], [45.2, '#000', 0.42]])}
${radU('neb', 54, [[37, '#4b2fb0', 0], [42.5, '#5b3bd6', 0.42], [46, '#2a7fd0', 0.22], [53, '#2a7fd0', 0]])}
${radU('flo', 60, [[39.5, '#ffd76b'], [44, '#ff8a26'], [50, '#e8431a'], [55, '#a5140c', 0.85], [60, '#5c0906', 0]])}
${radU('flm', 60, [[39.5, '#fff6c8'], [44, '#ffc24a'], [50, '#ff7a22', 0.85], [56, '#ff5a1a', 0]])}
${radU('fli', 60, [[39.5, '#ffffff'], [44, '#fff2b8'], [49, '#ffd36b', 0.7], [53, '#ffd36b', 0]])}
${linU('gold', -42, -42, 42, 42, [[0, '#fff3c4'], [0.24, '#ebb84f'], [0.48, '#93600f'], [0.68, '#f9d77e'], [1, '#a8701b']])}
${linU('silver', -42, -42, 42, 42, [[0, '#ffffff'], [0.3, '#c8cfd7'], [0.55, '#6f7984'], [0.75, '#eef1f4'], [1, '#8a939d']])}
${linU('bronze', -42, -42, 42, 42, [[0, '#ffd8b0'], [0.3, '#c9803f'], [0.55, '#6f3a14'], [0.75, '#e7a466'], [1, '#8d5222']])}
${linU('ice', 0, -48, 0, 48, [[0, '#ffffff'], [0.45, '#d4eeff'], [1, '#86bde8']])}
${linU('halo', 0, -55.5, 0, -45.5, [[0, '#fffbe8'], [0.45, '#f6cf6a'], [1, '#b97d14']])}
<linearGradient id="cfs-wing" x1="0" y1="0" x2="0.25" y2="1">${st(0, '#ffffff')}${st(0.55, '#eef2f8')}${st(1, '#b9c4d6')}</linearGradient>
<radialGradient id="cfs-heart" cx="0.36" cy="0.3" r="0.82">${st(0, '#ffe0e9')}${st(0.32, '#ff7aa3')}${st(0.75, '#d81f5c')}${st(1, '#7d0a31')}</radialGradient>
<linearGradient id="cfs-ear" x1="0" y1="0" x2="0" y2="1">${st(0, '#ffd2dc')}${st(0.6, '#f08ba4')}${st(1, '#b9506d')}</linearGradient>
<linearGradient id="cfs-velvet" x1="0" y1="0" x2="0.8" y2="1">${st(0, '#f2394e')}${st(0.45, '#b8142c')}${st(1, '#5e0612')}</linearGradient>
<linearGradient id="cfs-fur" x1="0" y1="0" x2="0" y2="1">${st(0, '#ffffff')}${st(0.55, '#eef1f5')}${st(1, '#b4bdc9')}</linearGradient>
<radialGradient id="cfs-sphere" cx="0.35" cy="0.3" r="0.8">${st(0, '#ffffff')}${st(0.35, '#dfe6f4')}${st(1, '#5d6a85')}</radialGradient>
<clipPath id="cfs-out"><path clip-rule="evenodd" d="M-70 -70H70V70H-70Z${circ(35.8)}"/></clipPath>
<filter id="cfs-sh" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0.3" dy="1.2" stdDeviation="1" flood-color="#000" flood-opacity="0.65"/></filter>
<filter id="cfs-blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="1.9"/></filter>
</defs></svg>`;
let defsDone = false;
/** pose les définitions partagées une fois dans la page (au premier cadre dessiné) */
function ensureDefs() {
  if (defsDone || typeof document === 'undefined') return;
  if (document.getElementById('cfs-defs')) return void (defsDone = true);
  if (!document.body) return;
  document.body.insertAdjacentHTML('beforeend', DEFS);
  defsDone = true;
}

// ───────────────────────────────── calques ─────────────────────────────────
type An = 'spin' | 'spinr' | 'tick' | 'flick' | 'breath' | 'float' | 'tw';
/**
 * Un tracé : `s` / `w` trait, `f` aplat, `o` opacité, `ev` règle « pair-impair » (anneaux évidés), `fx` ombre portée
 * (`sh`) ou flou de lueur (`blur`) — retirés en version légère —, `out` : coupé là où il passerait sur la photo.
 */
interface L {
  d: string;
  s?: string;
  w?: number;
  f?: string;
  o?: number;
  ev?: 1;
  fx?: 'sh' | 'blur';
  out?: 1;
}
/** un cadre : des tracés fixes, puis des groupes animés (keyframes `cf-*`, cosmetiques.css) */
interface Art {
  l: L[];
  a?: Array<{ an: An; l: L[] }>;
}
const FC = 'var(--fc)';
const G = (id: string) => `url(#cfs-${id})`;
const BLACK = (a: number) => `rgba(0,0,0,${a})`;
const WHITE = (a: number) => `rgba(255,255,255,${a})`;
/** anneau poli : la couleur, le reflet métallique, un filet d'ombre dedans et un fil de lumière dehors */
const bezel = (r: number, w: number, c = FC, metal = G('metal')): L[] => [
  { d: circ(r - w / 2 - 0.25), s: BLACK(0.55), w: 0.6 },
  { d: circ(r), s: c, w },
  { d: circ(r), s: metal, w },
  { d: circ(r + w / 2 + 0.15), s: WHITE(0.2), w: 0.35 },
];

let ARTS: Record<string, Art> | null = null;
/** Tracés calculés une seule fois, à la première demande (jamais au chargement du module). */
function arts(): Record<string, Art> {
  if (ARTS) return ARTS;
  const A: Record<string, Art> = {};

  A.none = { l: [{ d: circ(37.5), s: 'var(--gm-line-2, rgba(255,255,255,0.24))', w: 0.6 }] };
  // anneau de couleur (palette, couleur libre, anciens cadres) : un jonc poli
  A.ring = { l: bezel(40, 3) };

  // Double filet : deux joncs fins, la gorge entre les deux à peine teintée
  A.filet = { l: [{ d: circ(41.6), s: FC, w: 4.2, o: 0.1 }, ...bezel(38.9, 1.6), ...bezel(44.3, 1.1)] };

  // Pointillé : un rang de perles bombées (ombre, perle, reflet)
  A.points = {
    l: [
      ...bezel(38.7, 0.9),
      { d: dots(36, 44, 1.5, 0, 0.35, 0.6), f: BLACK(0.6) },
      { d: dots(36, 44, 1.5), f: FC, s: BLACK(0.35), w: 0.3 },
      { d: dots(36, 44, 1.5), f: G('top') },
      { d: dots(36, 44, 0.55, 0, -0.45, -0.55), f: WHITE(0.85) },
    ],
  };

  // Crans : une lunette de montre — piste des minutes gravée, index des heures polis, une trotteuse lumineuse dehors
  {
    let minor = '', major = '';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * TAU - Math.PI / 2;
      if (i % 5) minor += `M${P(42.4, a)}L${P(44.8, a)}`;
      else major += `M${P(41.4, a)}L${P(46.2, a)}`;
    }
    A.crans = {
      l: [
        { d: circ(43.6), s: FC, w: 6.6, o: 0.13 },
        { d: circ(43.6), s: G('bevel'), w: 6.6 },
        ...bezel(40.1, 0.9),
        ...bezel(47.1, 0.9),
        { d: minor, s: FC, w: 0.55, o: 0.9 },
        { d: major, s: FC, w: 1.5 },
        { d: major, s: G('metal'), w: 1.5 },
      ],
      a: [{ an: 'tick', l: [{ d: dot(0, -50.2, 2.2), f: WHITE(0.35), fx: 'blur' }, { d: 'M0 -48.6L-1.5 -51.4L1.5 -51.4Z', f: '#ffffff' }] }],
    };
  }

  // Pixel : un anneau en pixel art, ombré à la main (lumière en haut à gauche) et cerné de noir
  {
    // grille de 3 (cercle plus rond), anneau de deux pixels : rangée du dehors éclairée côté lumière, rangée du dedans
    // dans l'ombre côté opposé ; un pixel de liseré noir tout autour, comme un sprite
    let base = '', hi = '', hi2 = '', lo = '', lo2 = '', ol = '';
    const Ld = norm([-0.6, -0.8]), S = 3;
    for (let gx = -19; gx <= 19; gx++)
      for (let gy = -19; gy <= 19; gy++) {
        const x = gx * S, y = gy * S, d = Math.hypot(x, y), sq = `M${x - S / 2} ${y - S / 2}h${S}v${S}h${-S}Z`;
        if (d >= 40.2 && d < 46.4) {
          base += sq;
          const s = (x * Ld[0] + y * Ld[1]) / d, outer = d >= 43.3;
          if (s > 0.45 && outer) hi += sq;
          else if (s > 0.45 || (s > 0 && outer)) hi2 += sq;
          else if (s < -0.5 && !outer) lo2 += sq;
          else if (s < -0.1) lo += sq;
        } else if ((d >= 46.4 && d < 49.4) || (d >= 37.2 && d < 40.2)) ol += sq;
      }
    A.pixel = { l: [{ d: ol, f: '#0a0a0a' }, { d: base, f: FC }, { d: hi2, f: WHITE(0.2) }, { d: hi, f: WHITE(0.5) }, { d: lo, f: BLACK(0.25) }, { d: lo2, f: BLACK(0.5) }] };
  }

  // Pétales : une fleur à deux rangs — le rang du fond plus sombre, chaque pétale nervuré, ombre portée
  {
    const petal = (a: number, r0: number, r1: number, w: number) => {
      const B0 = pt(r0, a - w * 0.55), B1 = pt(r0, a + w * 0.55), T = pt(r1, a);
      const c0 = pt(r0 + (r1 - r0) * 0.55, a - w * 1.15), c1 = pt(r1 - 1.2, a - w * 0.55), c2 = pt(r1 - 1.2, a + w * 0.55), c3 = pt(r0 + (r1 - r0) * 0.55, a + w * 1.15);
      return `M${xy(B0)}C${xy(c0)} ${xy(c1)} ${xy(T)}C${xy(c2)} ${xy(c3)} ${xy(B1)}Z`;
    };
    const back: L[] = [], front: L[] = [];
    let veins = '';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU - Math.PI / 2, ab = a + Math.PI / 12;
      const pb = petal(ab, 38.4, 51, 0.2), pf = petal(a, 38.4, 54, 0.21);
      back.push({ d: pb, f: FC, fx: 'sh' }, { d: pb, f: BLACK(0.42), s: BLACK(0.3), w: 0.3 });
      front.push({ d: pf, f: FC, fx: 'sh' }, { d: pf, f: G('petal'), s: BLACK(0.28), w: 0.35 });
      veins += `M${P(40.2, a)}Q${P(46, a + 0.012)} ${P(50.5, a)}`;
    }
    A.petales = { l: [...back, ...front, { d: veins, s: WHITE(0.32), w: 0.4 }, ...bezel(38.4, 1.1, '#fff4de')] };
  }

  // Engrenage : un pignon d'acier usiné (dents à flancs obliques), biseau radial qui ne tourne pas avec lui
  {
    const N = 18, step = TAU / N, Rr = 43.6, Ro = 48.2;
    let g = '';
    for (let i = 0; i < N; i++) {
      const c = i * step - Math.PI / 2;
      g += `${i ? 'L' : 'M'}${P(Rr, c - 0.5 * step)}L${P(Rr, c - 0.27 * step)}L${P(Ro, c - 0.15 * step)}L${P(Ro, c + 0.15 * step)}L${P(Rr, c + 0.27 * step)}`;
    }
    g += 'Z' + circ(39.4);
    let holes = '';
    for (let i = 0; i < N; i++) holes += dot(...pt(41.5, (i + 0.5) * step - Math.PI / 2), 0.55);
    A.engrenage = {
      l: [{ d: circ(43.8), s: BLACK(0.45), w: 9, fx: 'blur' }],
      a: [{ an: 'spin', l: [{ d: g, f: FC, ev: 1 }, { d: g, f: G('bevel'), ev: 1, s: BLACK(0.5), w: 0.45 }, { d: holes, f: BLACK(0.55) }] }],
    };
  }

  // Vague : trois rubans d'eau ondulés, l'un dans l'autre, qui coulent en sens contraires — chacun avec son reflet
  // (un fil de lumière sur le bord intérieur) ; plus on s'éloigne de la photo, plus l'eau est profonde et transparente
  {
    const ribbon = (r: number, amp: number, k: number, ph: number) => poly(300, (_, a) => r + amp * Math.sin(k * a + ph) + amp * 0.3 * Math.sin(2 * k * a + ph * 1.7));
    const R1 = ribbon(42.2, 1.5, 8, 0), R2 = ribbon(45.2, 1.7, 7, 1.9), R3 = ribbon(48.2, 1.4, 9, 3.1);
    const lit = (r: number, amp: number, k: number, ph: number) => ribbon(r - 0.75, amp, k, ph);
    A.vague = {
      l: [...bezel(39, 0.9)],
      a: [
        { an: 'spinr', l: [{ d: R3, s: FC, w: 1.6, o: 0.35 }, { d: lit(48.2, 1.4, 9, 3.1), s: WHITE(0.3), w: 0.35 }] },
        { an: 'spin', l: [{ d: R2, s: FC, w: 2.2, o: 0.6, fx: 'sh' }, { d: R2, s: G('wave'), w: 2.2, o: 0.7 }, { d: lit(45.2, 1.7, 7, 1.9), s: WHITE(0.45), w: 0.4 }] },
        { an: 'spinr', l: [{ d: R1, s: FC, w: 2.8, fx: 'sh' }, { d: R1, s: G('wave'), w: 2.8 }, { d: lit(42.2, 1.5, 8, 0), s: WHITE(0.7), w: 0.45 }] },
      ],
    };
  }

  // Confettis : des paillettes de métal qui tombent en tournant (vues de face, de biais, par la tranche) ; certaines accrochent la lumière
  {
    // (plus serrés près de l'anneau, plus nombreux en haut : une gerbe qui vient de partir)
    let colA = '', gold = '', white = '', curl = '', glint = '';
    for (let i = 0; i < 64; i++) {
      const a = i * 2.39996 + 0.3, up = (1 - Math.sin(a)) / 2;
      if (rnd(i + 300) > 0.35 + 0.65 * up) continue;
      const r = 41.8 + Math.pow(rnd(i), 1.4) * (7 + 7 * up), c = pt(r, a), rot = rnd(i + 40) * TAU, k = 0.25 + rnd(i + 80) * 0.75;
      const co = Math.cos(rot), si = Math.sin(rot);
      const q = (ux: number, uy: number) => xy([c[0] + ux * co - uy * si * k, c[1] + ux * si + uy * co * k]);
      const kind = i % 5;
      const shape = kind === 4 ? dot(c[0], c[1], 0.8 + rnd(i + 9) * 0.45) : `M${q(-1.9, -1.15)}L${q(1.9, -1.15)}L${q(1.9, 1.15)}L${q(-1.9, 1.15)}Z`;
      if (kind === 3) curl += `M${q(-2.6, 0)}Q${q(-1.3, -2.2)} ${q(0, 0)}T${q(2.6, 0)}`;
      else if (i % 3 === 0) gold += shape;
      else if (i % 3 === 1) colA += shape;
      else white += shape;
      if (i % 9 === 0) glint += star4(c[0], c[1], 2);
    }
    A.confettis = {
      l: [
        ...bezel(39.4, 1.2),
        { d: colA, f: FC, fx: 'sh' },
        { d: colA, f: G('bb') },
        { d: gold, f: G('gold'), fx: 'sh' },
        { d: white, f: '#f3f4f8', fx: 'sh' },
        { d: white, f: G('bb') },
        { d: curl, s: FC, w: 0.8, fx: 'sh' },
      ],
      a: [{ an: 'tw', l: [{ d: glint, f: WHITE(0.6), fx: 'blur' }, { d: glint, f: '#ffffff' }] }],
    };
  }

  // Oreilles de chat : deux oreilles galbées, l'intérieur rose et ses poils, posées sur un jonc poli
  {
    let outer = '', inner = '', tufts = '';
    for (const [a, tilt] of [[-2.2, -0.06], [-0.94, 0.06]] as const) {
      const B0 = pt(39, a - 0.38), B1 = pt(39, a + 0.38), T = pt(58.5, a + tilt);
      outer += `M${xy(B0)}Q${P(51.5, a - 0.3 + tilt * 0.3)} ${xy(T)}Q${P(52, a + 0.26 + tilt * 0.3)} ${xy(B1)}Z`;
      const I0 = pt(41.6, a - 0.22), I1 = pt(41.6, a + 0.22), IT = pt(54, a + tilt * 1.1);
      inner += `M${xy(I0)}Q${P(49.5, a - 0.17 + tilt * 0.3)} ${xy(IT)}Q${P(50, a + 0.15 + tilt * 0.3)} ${xy(I1)}Z`;
      // trois mèches fines qui montent du creux de l'oreille, en éventail
      for (const k of [-0.1, -0.02, 0.07]) tufts += `M${P(42.4, a + k)}Q${P(46.5, a + k * 0.7 + tilt * 0.4)} ${P(50.5 - Math.abs(k) * 18, a + k * 0.35 + tilt * 0.8)}`;
    }
    A.chat = {
      l: [
        { d: outer, f: FC, fx: 'sh' },
        { d: outer, f: G('bb'), s: BLACK(0.4), w: 0.5 },
        { d: inner, f: G('ear') },
        { d: inner, f: BLACK(0.12), s: BLACK(0.25), w: 0.3 },
        { d: tufts, s: WHITE(0.7), w: 0.35 },
        ...bezel(40.3, 2.8),
      ],
    };
  }

  // Ronces : une tige vrillée et ses épines crochues (une seconde tige pousse lentement autour)
  {
    const stem = (r: number, k: number, ph: number) => poly(240, (_, a) => r + 1.7 * Math.sin(k * a + ph));
    const thorns = (r: number, k: number, ph: number, n: number, len: number) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + 0.11, sg = i % 2 ? 1 : -1, rr = r + 1.7 * Math.sin(k * a + ph);
        const B0 = pt(rr, a - 0.05), B1 = pt(rr, a + 0.05), T = pt(rr + sg * len, a + 0.085);
        s += `M${xy(B0)}Q${P(rr + sg * len * 0.45, a + 0.005)} ${xy(T)}Q${P(rr + sg * len * 0.35, a + 0.05)} ${xy(B1)}Z`;
      }
      return s;
    };
    const A1 = stem(43.2, 7, 0), T1 = thorns(43.2, 7, 0, 20, 4.6);
    const A2 = stem(45.4, 7, 2.4), T2 = thorns(45.4, 7, 2.4, 12, 3.2);
    A.ronces = {
      l: [
        ...bezel(38.6, 0.9),
        { d: A1, s: FC, w: 1.7, fx: 'sh' },
        { d: A1, s: BLACK(0.28), w: 1.7 },
        { d: A1, s: WHITE(0.3), w: 0.4 },
        { d: T1, f: FC, fx: 'sh' },
        { d: T1, f: G('top'), s: BLACK(0.35), w: 0.3 },
      ],
      a: [{ an: 'spin', l: [{ d: A2, s: FC, w: 1, o: 0.6 }, { d: T2, f: FC, o: 0.6 }, { d: T2, f: BLACK(0.3) }] }],
    };
  }

  // Laurier : une couronne de feuilles nervurées sur deux branches qui se rejoignent en bas, trois baies
  {
    let leaves = '', ribs = '', stems = '';
    for (const sd of [-1, 1]) {
      const a0 = Math.PI / 2 + sd * 0.2, a1 = Math.PI / 2 + sd * 2.45, n = 12;
      stems += sd < 0 ? arc(44.2, a1, a0) : arc(44.2, a0, a1);
      for (let j = 0; j < n; j++) {
        const t = (j + 0.4) / n, a = a0 + (a1 - a0) * t, L = 10.4 - 4.2 * t, W = 4.6 - 1.7 * t;
        const B = pt(44.2, a), N: V = [Math.cos(a), Math.sin(a)], T: V = [-Math.sin(a) * sd, Math.cos(a) * sd];
        for (const [kn, kt, kl] of [[0.55, 0.83, 1], [-0.42, 0.9, 0.8]] as const) {
          const d = norm(add([T[0] * kt, T[1] * kt], N, kn)), tip = add(B, d, L * kl);
          leaves += leaf(B, tip, W * kl * 0.9, W * kl * 0.75);
          ribs += `M${xy(add(B, d, 0.8))}L${xy(add(B, d, L * kl * 0.82))}`;
        }
      }
    }
    const berries = dot(0, 45.6, 1.45) + dot(-3, 46.8, 1.15) + dot(3, 46.8, 1.15);
    A.laurier = {
      l: [
        ...bezel(39, 1.1),
        { d: stems, s: FC, w: 0.9 },
        { d: leaves, f: FC, fx: 'sh' },
        { d: leaves, f: G('top'), s: BLACK(0.32), w: 0.3 },
        { d: ribs, s: BLACK(0.3), w: 0.35 },
        { d: berries, f: FC, fx: 'sh' },
        { d: berries, f: G('gloss') },
      ],
    };
  }

  // Impact : une onomatopée de manga — deux éclats encrés l'un dans l'autre, lignes de vitesse autour
  {
    const hs = [9, 3, 13, 5, 10, 2, 15, 6, 11, 4, 14, 7, 12, 3, 9, 6];
    // (évidés au centre : la photo reste visible)
    const burst1 = poly(64, (i) => (i % 2 ? 42 : 45 + hs[(i / 2) % 16] * 0.75)) + circ(39.6);
    const burst2 = poly(48, (i) => (i % 2 ? 40.6 : 43 + hs[((i / 2) * 5) % 16] * 0.42), -Math.PI / 2 + 0.05) + circ(39.6);
    let speed = '';
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * TAU + rnd(i) * 0.1, r0 = 53.5 + rnd(i + 5) * 2.5;
      speed += `M${P(r0, a)}L${P(r0 + 2.5 + rnd(i + 9) * 3, a)}`;
    }
    A.impact = {
      l: [{ d: speed, s: WHITE(0.5), w: 0.45 }],
      a: [
        {
          an: 'breath',
          l: [
            { d: burst1, f: FC, s: '#0b0b0b', w: 1.1, ev: 1, fx: 'sh' },
            { d: burst1, f: G('bevel'), ev: 1 },
            { d: burst2, f: '#ffffff', s: '#0b0b0b', w: 0.8, ev: 1 },
            { d: burst2, f: G('bevel'), o: 0.6, ev: 1 },
          ],
        },
      ],
    };
    A.impact.l.push({ d: circ(38.9), s: '#0b0b0b', w: 2.2 }, { d: circ(38.9), s: FC, w: 0.9 });
  }

  // Orbite : un anneau planétaire incliné, plein, dont la moitié arrière passe derrière la photo ; une lune nacrée
  {
    const cr = Math.cos(-0.38), sr = Math.sin(-0.38);
    const E = (rx: number, ry: number, t: number): V => {
      const ex = rx * Math.cos(t), ey = ry * Math.sin(t);
      return [ex * cr - ey * sr, ex * sr + ey * cr];
    };
    const half = (t0: number, t1: number) => {
      let s = '';
      for (let i = 0; i <= 48; i++) s += `${i ? 'L' : 'M'}${xy(E(57, 16.5, t0 + ((t1 - t0) * i) / 48))}`;
      for (let i = 48; i >= 0; i--) s += `L${xy(E(49.5, 13, t0 + ((t1 - t0) * i) / 48))}`;
      return s + 'Z';
    };
    const gapLine = (t0: number, t1: number) => {
      let s = '';
      for (let i = 0; i <= 48; i++) s += `${i ? 'L' : 'M'}${xy(E(53.6, 14.8, t0 + ((t1 - t0) * i) / 48))}`;
      return s;
    };
    const back = half(Math.PI, TAU), front = half(0, Math.PI), moon = E(57.5, 16.5, 0.7);
    A.orbite = {
      l: [
        { d: back, f: FC, o: 0.6, out: 1 },
        { d: back, f: BLACK(0.4), out: 1 },
        { d: gapLine(Math.PI, TAU), s: BLACK(0.5), w: 0.5, out: 1 },
        ...bezel(39.4, 1.2),
        { d: front, f: FC, fx: 'sh' },
        { d: front, f: G('metal') },
        { d: gapLine(0, Math.PI), s: BLACK(0.55), w: 0.55 },
      ],
      a: [{ an: 'float', l: [{ d: dot(moon[0], moon[1], 2.6), f: G('sphere'), fx: 'sh' }] }],
    };
  }

  // Éclairs : des arcs électriques qui naissent sur l'anneau et fourchent vers l'extérieur — lueur, gaine, cœur blanc
  {
    let bolts = '';
    const B: Array<[number, number[][], number[][]]> = [
      [-0.78, [[40.5, 0], [43.8, 0.07], [46.2, -0.02], [48.8, 0.09], [52.2, 0.03], [54.6, 0.12], [58, 0.07]], [[48.8, 0.09], [51, -0.06], [53.6, -0.03], [55.5, -0.13]]],
      [2.38, [[40.5, 0], [43.5, -0.08], [46.4, 0.02], [49, -0.1], [52.5, -0.03], [55.4, -0.13]], [[46.4, 0.02], [49.2, 0.1], [51.5, 0.06]]],
      [-2.55, [[40.5, 0], [43, 0.06], [45.6, -0.03], [48.2, 0.05]], []],
    ];
    for (const [a, main, fork] of B) {
      bolts += main.map(([r, da], j) => `${j ? 'L' : 'M'}${P(r, a + da)}`).join('');
      if (fork.length) bolts += fork.map(([r, da], j) => `${j ? 'L' : 'M'}${P(r, a + da)}`).join('');
      // l'arc rampe aussi sur l'anneau
      bolts += Array.from({ length: 7 }, (_, j) => `${j ? 'L' : 'M'}${P(40.5 + (j % 2 ? 1.3 : -0.9), a - 0.3 + j * 0.1)}`).join('');
    }
    A.eclairs = {
      l: [{ d: circ(40.5), s: '#8fd6ff', w: 3.6, o: 0.22, fx: 'blur' }, ...bezel(40.5, 1.8)],
      a: [{ an: 'flick', l: [{ d: bolts, s: '#6cc4ff', w: 3.2, o: 0.55, fx: 'blur' }, { d: bolts, s: '#bfe8ff', w: 1.2 }, { d: bolts, s: '#ffffff', w: 0.45 }] }],
    };
  }

  // Feu : de vraies langues de flamme qui MONTENT (courtes en bas, hautes en haut), trois couches de chaleur, quelques braises
  {
    const flames = (hk: number, wk: number) => {
      let s = '';
      const N = 26;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * TAU + (rnd(i) - 0.5) * 0.12;
        const h = (4 + 14.5 * Math.pow((1 - Math.sin(a)) / 2, 1.5) + rnd(i * 3) * 3.5) * hk;
        const n: V = [Math.cos(a), Math.sin(a)], dir = norm([n[0], n[1] - 0.8]), pp = perp(dir);
        const B0 = pt(39.4, a - 0.13 * wk), B1 = pt(39.4, a + 0.13 * wk), C = pt(39.4, a);
        const T = add(add(C, dir, h), pp, h * (rnd(i * 7) - 0.5) * 0.28);
        const c1 = add(add(B0, dir, h * 0.55), pp, -h * 0.1 * wk - 0.6), c2 = add(add(B1, dir, h * 0.42), pp, h * 0.16 * wk + 0.6);
        s += `M${xy(B0)}Q${xy(c1)} ${xy(T)}Q${xy(c2)} ${xy(B1)}Z`;
      }
      return s;
    };
    let embers = '';
    for (let i = 0; i < 7; i++) {
      const e = pt(53 + rnd(i + 3) * 6, -Math.PI / 2 + (rnd(i + 11) - 0.5) * 2.2);
      embers += dot(e[0], e[1], 0.45 + rnd(i) * 0.4);
    }
    A.feu = {
      l: [{ d: flames(1.05, 1.1), f: '#ff6a1f', o: 0.45, fx: 'blur' }, { d: flames(1, 1), f: G('flo') }, ...bezel(39.6, 1.6, '#ffb54a')],
      a: [
        { an: 'breath', l: [{ d: flames(0.7, 0.72), f: G('flm') }, { d: flames(0.42, 0.48), f: G('fli') }] },
        { an: 'tw', l: [{ d: embers, f: '#ffd27a', fx: 'blur' }, { d: embers, f: '#fff1c2' }] },
      ],
    };
  }

  // Ange : deux ailes de vraies plumes (rémiges et couvertures), une auréole d'or qui flotte
  {
    // une aile = un bras (courbe de l'épaule au poignet) ; les rémiges pendent du bras et s'ouvrent vers le bout, les
    // couvertures recouvrent leur base ; on pose de l'extérieur vers le corps pour que chaque plume couvre la suivante
    const feather = (B: V, dir: V, len: number, w: number) => {
      const n = perp(dir), T = add(B, dir, len), m = add(B, dir, len * 0.5);
      return `M${xy(add(B, n, -w * 0.3))}Q${xy(add(m, n, -w * 0.85))} ${xy(add(add(T, dir, -w * 0.6), n, -w * 0.5))}Q${xy(add(T, dir, 0.25))} ${xy(add(add(T, dir, -w * 0.6), n, w * 0.5))}Q${xy(add(m, n, w * 0.85))} ${xy(add(B, n, w * 0.3))}Z`;
    };
    const wing: L[] = [];
    const edge = 'rgba(112,128,160,0.65)';
    for (const sd of [-1, 1]) {
      const S: V = [sd * 34, -5], C: V = [sd * 40.5, -29], W: V = [sd * 47, -26];
      const arm = (u: number): V => [(1 - u) ** 2 * S[0] + 2 * u * (1 - u) * C[0] + u * u * W[0], (1 - u) ** 2 * S[1] + 2 * u * (1 - u) * C[1] + u * u * W[1]];
      const dirAt = (deg: number): V => [sd * Math.cos((deg * Math.PI) / 180), Math.sin((deg * Math.PI) / 180)];
      const row = (n: number, u0: number, u1: number, t0: number, t1: number, l0: number, l1: number, w: number, shadow: boolean) => {
        for (let k = n - 1; k >= 0; k--) {
          const q = n > 1 ? k / (n - 1) : 0, dir = dirAt(t0 + (t1 - t0) * q), B = arm(u0 + (u1 - u0) * q), len = l0 + (l1 - l0) * q;
          wing.push({ d: feather(B, dir, len, w), f: G('wing'), s: edge, w: 0.3, ...(shadow ? { fx: 'sh' as const } : {}) });
          wing.push({ d: `M${xy(add(B, dir, 1))}L${xy(add(B, dir, len * 0.86))}`, s: 'rgba(140,155,185,0.55)', w: 0.28 });
        }
      };
      row(6, 0.78, 1, 28, -12, 13, 14, 2.2, true); // rémiges primaires
      row(7, 0.05, 0.72, 66, 33, 9.5, 12.8, 2.5, true); // rémiges secondaires
      row(8, 0.04, 0.96, 52, 4, 5.2, 6, 2.2, false); // couvertures
      wing.push({ d: `M${xy(S)}Q${xy(C)} ${xy(W)}`, s: WHITE(0.9), w: 0.9 });
    }
    const halo = 'M-14.5 -50.8a14.5 4.1 0 1 0 29 0a14.5 4.1 0 1 0 -29 0Z';
    A.ange = {
      l: [...wing, ...bezel(40, 1.4, '#ffffff', G('top'))],
      a: [{ an: 'float', l: [{ d: halo, s: '#ffd76b', w: 3.4, o: 0.45, fx: 'blur' }, { d: halo, s: G('halo'), w: 2 }, { d: 'M-12 -53.4Q0 -55.9 12 -53.4', s: WHITE(0.75), w: 0.45 }] }],
    };
  }

  // Cœurs : des cœurs bombés et vernis, de tailles différentes, qui flottent autour de la photo
  {
    const H: Array<[number, number, number]> = [[0.6, 1.02, 49], [1.55, 0.7, 47.5], [2.5, 0.88, 49], [-2.6, 0.62, 48], [-1.55, 0.5, 47], [-0.45, 0.78, 48.5]];
    const hearts: L[] = [];
    for (const [a, s, r] of H) {
      const c = pt(r, a), d = heart(c[0], c[1], s);
      hearts.push({ d, f: G('heart'), s: 'rgba(90,0,30,0.55)', w: 0.35, fx: 'sh' });
      hearts.push({ d: `M${f2(c[0] - 3.6 * s)} ${f2(c[1] - 3.4 * s)}a${f2(1.3 * s)} ${f2(0.8 * s)} -30 1 0 ${f2(1.6 * s)} -0.9Z`, f: WHITE(0.85) });
    }
    A.coeurs = { l: bezel(40.2, 1.6), a: [{ an: 'float', l: hearts }] };
  }

  // Galaxie : une nébuleuse en anneau, poussière d'étoiles qui tourne, quatre étoiles qui scintillent
  {
    let dust = '', stars = '';
    for (let i = 0; i < 70; i++) {
      const a = rnd(i) * TAU, r = 40 + rnd(i + 70) * 11 * Math.sqrt(rnd(i + 140));
      dust += dot(...pt(r, a), 0.18 + rnd(i + 210) * 0.42);
    }
    for (const [x, y, s] of [[41, -33, 5], [-45, 25, 4], [-30, -44, 3], [46, 29, 3.2]] as const) stars += star4(x, y, s);
    A.galaxie = {
      l: [
        { d: circ(44.5), s: G('neb'), w: 13 },
        { d: arc(44, -2.6, -0.9), s: FC, w: 5, o: 0.28, fx: 'blur' },
        { d: arc(45, 0.6, 2.2), s: FC, w: 4, o: 0.22, fx: 'blur' },
        ...bezel(39.6, 0.9),
      ],
      a: [
        { an: 'spin', l: [{ d: dust, f: '#e9e4ff', o: 0.85 }] },
        { an: 'tw', l: [{ d: stars, f: '#ffffff', fx: 'blur', o: 0.7 }, { d: stars, f: '#ffffff' }] },
      ],
    };
  }

  // Néon : un vrai tube de verre courbé, ouvert en bas sur ses deux électrodes ; la lueur grésille
  {
    const g0 = Math.PI / 2 + 0.17, g1 = Math.PI / 2 - 0.17 + TAU;
    const tube = arc(43, g0, g1);
    const cap = (a: number, sg: number) => {
      const c = pt(43, a), t: V = [-Math.sin(a) * sg, Math.cos(a) * sg], n: V = [Math.cos(a), Math.sin(a)];
      const p = (u: number, v: number) => xy(add(add(c, t, u), n, v));
      return `M${p(-0.6, -1.9)}L${p(3, -1.6)}L${p(3, 1.6)}L${p(-0.6, 1.9)}Z`;
    };
    const caps = cap(g0, -1) + cap(g1, 1);
    const wires = `M${P(43, g0 + 0.07)}Q${P(48, g0 + 0.03)} ${P(52, g0 - 0.06)}M${P(43, g1 - 0.07)}Q${P(48, g1 - 0.03)} ${P(52, g1 + 0.06)}`;
    A.neon = {
      l: [
        { d: wires, s: '#2b2f35', w: 0.7 },
        { d: circ(37.4), s: '#39ffd2', w: 0.6, o: 0.4 },
        { d: tube, s: '#1d6f60', w: 3.2 },
        { d: tube, s: '#39ffd2', w: 2.4 },
        { d: caps, f: '#59606a', s: BLACK(0.6), w: 0.3 },
        { d: caps, f: G('metal') },
      ],
      a: [{ an: 'flick', l: [{ d: tube, s: '#39ffd2', w: 7.5, o: 0.32, fx: 'blur' }, { d: tube, s: '#f2fffc', w: 0.9 }] }],
    };
  }

  // Podium de saison : jonc d'or poli, et un petit podium or / argent / bronze en relief
  {
    const step = (x0: number, x1: number, top: number, metal: string): L[] => {
      const front = `M${x0} ${top}H${x1}V56H${x0}Z`, lid = `M${x0} ${top}L${f2(x0 + 1.3)} ${f2(top - 1.3)}H${f2(x1 + 1.3)}L${x1} ${top}Z`, side = `M${x1} ${top}L${f2(x1 + 1.3)} ${f2(top - 1.3)}V${f2(56 - 1.3)}L${x1} 56Z`;
      return [{ d: front, f: G(metal), s: BLACK(0.45), w: 0.3, fx: 'sh' }, { d: lid, f: G(metal) }, { d: lid, f: WHITE(0.45) }, { d: side, f: G(metal) }, { d: side, f: BLACK(0.4) }];
    };
    A.podium = {
      l: [
        ...bezel(40.5, 3, '#e7b44b', G('gold')),
        ...bezel(44.6, 0.8, '#e7b44b', G('gold')),
        ...step(-12.6, -4.2, 48.6, 'silver'),
        ...step(4.2, 12.6, 50.6, 'bronze'),
        ...step(-4.2, 4.2, 45.6, 'gold'),
      ],
    };
  }

  // (Avent 2026) Flocon givré : un cristal à six branches facetté en haut, un anneau de glace, du givre qui scintille
  {
    const crystal = (cx: number, cy: number, r: number) => {
      let s = '';
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * TAU - Math.PI / 2, d: V = [Math.cos(b), Math.sin(b)], n = perp(d), C: V = [cx, cy];
        const q = (u: number, v: number) => xy(add(add(C, d, u), n, v));
        s += `M${q(0, -0.55)}L${q(r * 0.92, -0.4)}L${q(r, 0)}L${q(r * 0.92, 0.4)}L${q(0, 0.55)}Z`;
        for (const [u, l] of [[0.42, 0.34], [0.66, 0.24]] as const)
          for (const sg of [-1, 1]) {
            const e: V = norm(add(d, n, sg * 1.25)), base = add(C, d, r * u), m = perp(e);
            s += `M${xy(add(base, m, -0.35))}L${xy(add(add(base, e, r * l), m, -0.25))}L${xy(add(base, e, r * l + 0.5))}L${xy(add(add(base, e, r * l), m, 0.25))}L${xy(add(base, m, 0.35))}Z`;
          }
      }
      return s + Array.from({ length: 6 }, (_, k) => `${k ? 'L' : 'M'}${xy(add([cx, cy], pt(r * 0.17, (k / 6) * TAU - Math.PI / 2)))}`).join('') + 'Z';
    };
    const big = crystal(0, -50.5, 9.2);
    // givre : de petits flocons AU TRAIT (nets même en petit), fixes ; seules des étincelles scintillent
    const mini = (cx: number, cy: number, r: number) => {
      let s = '';
      for (let k = 0; k < 6; k++) {
        const b = (k / 6) * TAU - Math.PI / 2, ex = cx + r * Math.cos(b), ey = cy + r * Math.sin(b);
        s += `M${f2(cx)} ${f2(cy)}L${f2(ex)} ${f2(ey)}`;
        const mx = cx + r * 0.55 * Math.cos(b), my = cy + r * 0.55 * Math.sin(b), w = r * 0.32;
        for (const sg of [-1, 1]) s += `M${f2(mx)} ${f2(my)}L${f2(mx + w * Math.cos(b + sg * 0.85))} ${f2(my + w * Math.sin(b + sg * 0.85))}`;
      }
      return s;
    };
    let frost = '', spark = '';
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + 0.75 + (i / 9) * (TAU - 1.5), c = pt(46.8 + (i % 3) * 0.9, a);
      frost += mini(c[0], c[1], i % 3 === 1 ? 3.3 : 2.4);
      const sp = pt(44.2, a + 0.16);
      spark += star4(sp[0], sp[1], 1.3);
    }
    A.flocon = {
      l: [
        { d: circ(40), s: '#bfe6ff', w: 4, o: 0.25, fx: 'blur' },
        ...bezel(40, 2, '#dff1ff', G('ice')),
        { d: frost, s: '#d8efff', w: 0.5, fx: 'sh' },
        { d: big, f: '#bfe6ff', o: 0.6, fx: 'blur' },
        { d: big, f: G('ice'), s: '#7fb6e0', w: 0.25 },
      ],
      a: [{ an: 'tw', l: [{ d: spark, f: '#ffffff' }] }],
    };
  }

  // (Avent 2026) Sucre d'orge : un tore de sucre torsadé, rouge et blanc, verni (reflet en long, ombre de cylindre)
  {
    let red = '', thin = '';
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU;
      red += `M${P(38.8, a)}L${P(38.8, a + 0.13)}L${P(45.2, a + 0.3)}L${P(45.2, a + 0.17)}Z`;
      thin += `M${P(38.8, a + 0.2)}L${P(38.8, a + 0.235)}L${P(45.2, a + 0.405)}L${P(45.2, a + 0.37)}Z`;
    }
    A.sucre = {
      l: [
        { d: circ(42), s: BLACK(0.6), w: 7, fx: 'blur' },
        { d: circ(42), s: '#fbf6f1', w: 6.4 },
        { d: red, f: '#d91c35' },
        { d: thin, f: '#d91c35', o: 0.8 },
        { d: circ(42), s: G('tube'), w: 6.4 },
        { d: circ(42), s: G('top'), w: 6.4 },
        { d: circ(38.8) + circ(45.2), s: BLACK(0.35), w: 0.35 },
      ],
    };
  }

  // (Avent 2026) Chapeau de Noël : velours rouge plissé, bordure de fourrure gonflée, pompon, posé de travers
  {
    const body = 'M-38 -21C-35 -42 -22 -60 2 -63C20 -65 37 -60 47 -46C49.5 -42.5 48.5 -38 45.5 -36.5C40 -45 30 -50 18 -48.5C6 -46.5 -12 -35 -38 -21Z';
    const fold = 'M-20 -40C-8 -52 10 -58 30 -55M-6 -47C6 -53 18 -55 34 -51';
    let fur = '';
    const b0 = -2.62, b1 = -0.52;
    for (let i = 0; i <= 14; i++) {
      const a = b0 + ((b1 - b0) * i) / 14;
      fur += dot(...pt(41, a), 3.4 + rnd(i) * 0.5) + dot(...pt(44.6, a + 0.03), 2.9 + rnd(i + 20) * 0.5);
    }
    let pom = '';
    for (let i = 0; i < 9; i++) pom += dot(...add([47.5, -41], pt(i ? 2.6 : 0, (i / 8) * TAU), 1), i ? 2.6 : 3.4);
    A.bonnet = {
      l: [
        ...bezel(40.5, 1.8, '#c9202f'),
        { d: body, f: G('velvet'), fx: 'sh' },
        { d: fold, s: WHITE(0.16), w: 1.6 },
        { d: fold, s: BLACK(0.2), w: 0.5 },
        { d: fur, f: G('fur'), fx: 'sh' },
        { d: fur, f: G('top'), o: 0.5 },
        { d: pom, f: G('fur'), fx: 'sh' },
        { d: dot(46, -43, 1.6), f: WHITE(0.9) },
      ],
    };
  }

  ARTS = A;
  return A;
}

const lay = (x: L, light: boolean) =>
  `<path d="${x.d}" fill="${x.f ?? 'none'}"${x.s ? ` stroke="${x.s}" stroke-width="${x.w ?? 1}"` : ''}${x.o != null ? ` opacity="${x.o}"` : ''}${x.ev ? ' fill-rule="evenodd"' : ''}${x.fx && !light ? ` filter="url(#cfs-${x.fx})"` : ''}${x.out ? ' clip-path="url(#cfs-out)"' : ''}/>`;

/** Le <svg> d'un cadre. `light` : fixe et sans effet (listes). */
export function frameSvg(f: Cosmetic, light = false): string {
  ensureDefs();
  const all = arts();
  const a = all[f.art ?? (f.id === 'none' ? 'none' : 'ring')] ?? all.ring;
  const groups = (a.a ?? []).map((g) => `<g${light ? '' : ` class="cf-a cf-${g.an}"`}>${g.l.filter((x) => !(light && x.fx === 'blur')).map((x) => lay(x, light)).join('')}</g>`).join('');
  return `<svg class="cf-svg" viewBox="-60 -60 120 120" aria-hidden="true">${a.l.filter((x) => !(light && x.fx === 'blur')).map((x) => lay(x, light)).join('')}${groups}</svg>`;
}
