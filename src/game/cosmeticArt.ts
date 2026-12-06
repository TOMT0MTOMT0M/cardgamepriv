/**
 * DESSIN DES COSMÉTIQUES DU PROFIL (14/11, refonte de la personnalisation) — un seul endroit pour tout ce qui se voit
 * d'un élément équipé, partout où un profil apparaît (profil, atelier, classement, chat, amis) :
 *  - les CADRES : un <svg> posé sur la photo, dessiné par src/game/frameArt.ts (06/12 : volume, matière, lumière) ;
 *    la couleur du profil arrive par `--fc` (posée sur `.cf`) ;
 *  - les ICÔNES au trait de l'interface (cadenas, coche, crayon, maillon…) et des badges : plus aucun emoji ;
 *  - le TITRE dans son style d'écriture (`.ts-<id>`, src/game/atelier.css) ;
 *  - le « plus » d'un ACCORD (cadre + fond de la même matière) : quelques éléments animés derrière la photo.
 * Version LÉGÈRE (`light`) pour les listes : l'anneau et son ornement, fixes — aucun mouvement, aucun effet.
 * Données (catalogue, déblocages, accords) : src/core/cosmetics.ts.
 */
import './cosmetiques.css';
import type { Cosmetic, Matter } from '../core/cosmetics';
import { titleStyleOf, accentColor, mediaPos } from '../core/cosmetics';
import { esc } from './ui';
import { badgeMedal } from './badgeArt';
import { frameSvg } from './frameArt';

// (06/12) le dessin des cadres vit dans src/game/frameArt.ts (refonte du rendu)
export { frameSvg };

// ───────────────────────── icônes au trait (grille 24, trait 1,6) ─────────────────────────
const ICONS = {
  lock: 'M7 11V8a5 5 0 0 1 10 0v3M6 11h12v9H6zM12 15v2',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  pen: 'M4 20l1-4L16.5 4.5a2.1 2.1 0 0 1 3 3L8 19l-4 1zM14.5 6.5l3 3',
  link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  close: 'M6 6l12 12M18 6L6 18',
  trash: 'M5 7h14M10 7V5h4v2M7 7l1 12h8l1-12M10 11v5M14 11v5',
  swapImg: 'M4 6h16v12H4zM4 15l4.5-4.5 4 4 3-3L20 16M15.5 9.5h.01',
  left: 'M14 6l-6 6 6 6',
  right: 'M10 6l6 6-6 6',
  // familles de l'atelier
  background: 'M12 4l8 4.5-8 4.5-8-4.5zM4 13l8 4.5 8-4.5',
  banner: 'M3 6h18v8H3zM7 18h10',
  frame: 'M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8z',
  title: 'M5 6h14M12 6v12M9 18h6',
  accent: 'M12 3s6 6.2 6 10.5a6 6 0 0 1-12 0C6 9.2 12 3 12 3z',
  vitrine: 'M4 8h5v10H4zM9.5 6h5v12h-5zM15 8h5v10h-5z',
  badge: 'M12 3l7 3v6c0 4.2-2.9 7.4-7 9c-4.1-1.6-7-4.8-7-9V6z',
} as const;
export type IconName = keyof typeof ICONS;
/** Icône au trait (prend la couleur du texte). */
export const icon = (name: IconName, size = 16) =>
  `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><path d="${ICONS[name]}"/></svg>`;
/** Badge : le médaillon (src/game/badgeArt.ts, même gabarit que le labo 048). 20 px par défaut ; repli : médaillon neutre. */
export const badgeIcon = (id: string, size = 20) => badgeMedal(id, size);

/**
 * (v2.1.13) ANIMATION DE PROFIL (src/core/cosmetics.ts, PROFILE_FX) : un calque posé par-dessus la bannière
 * (`.pfx`, cosmetiques.css). Neige : 16 flocons en CSS pur ; aurore : deux voiles de dégradés qui ondulent. Rien en
 * « mouvements réduits » (le calque reste, fixe). Aucune boucle JS, aucun canevas.
 */
export function pfxHtml(id: string): string {
  let inner = '';
  if (id === 'neige')
    for (let i = 0; i < 16; i++) inner += `<i style="--x:${((i * 61) % 100) + 0.5}%;--d:${-((i * 37) % 90) / 10}s;--s:${2 + ((i * 7) % 4)}px;--k:${0.85 + ((i * 13) % 6) / 10}"></i>`;
  else if (id === 'aurore') inner = '<i></i><i></i>';
  return `<span class="pfx pfx-${esc(id)}" data-fx="${esc(id)}" aria-hidden="true">${inner}</span>`;
}

/** Couleur propre d'un cadre « anneau de couleur » (palette, couleur libre, cadres d'avant le 07/11) ; sinon celle du profil. */
const ownColor = (f: Cosmetic) => (f.art || f.id === 'none' ? undefined : f.css && !/gradient/.test(f.css) ? f.css : f.id === 'mythic' ? '#c86bff' : undefined);

/**
 * Photo + cadre : `<span class="cf">` (taille : celle de la photo, donnée par le CSS de l'appelant sur `.cf`), la photo
 * (`ava` : <img>, initiale…) et le cadre par-dessus. `under` : calque glissé DERRIÈRE la photo (le plus d'un accord).
 */
export function framed(f: Cosmetic, ava: string, o: { light?: boolean; cls?: string; under?: string } = {}): string {
  const c = ownColor(f);
  return `<span class="cf${o.cls ? ` ${o.cls}` : ''}" data-frame="${esc(f.id)}"${c ? ` style="--fc:${c}"` : ''}>${o.under ?? ''}<span class="cf-ph">${ava}</span>${frameSvg(f, o.light)}</span>`;
}

/** (30/11) cadrage d'une photo ou d'une bannière : attribut style (l'image couvre son cadre, déplacée et agrandie) */
export const posStyle = (pos?: string) => {
  const p = mediaPos(pos);
  return p ? ` style="object-position:${p.x}% ${p.y}%;transform:scale(${p.z});transform-origin:${p.x}% ${p.y}%"` : '';
};
/** (30/11) couleur du pseudo : attribut style */
export const nameStyle = (color?: string) => {
  const c = accentColor(color);
  return c ? ` style="color:${c}"` : '';
};

/** Le titre porté, dans son style d'écriture (src/game/atelier.css). */
export const titleHtml = (label: string, styleId?: string, cls = '') => `<span class="pf-title ts ts-${titleStyleOf(styleId).id}${cls ? ` ${cls}` : ''}">${esc(label)}</span>`;

// ───────────────────────────── le « plus » d'un accord ─────────────────────────────
/**
 * Éléments animés d'un accord, dans une boîte de 300 × 300 centrée sur la photo (`.ac-fx`, glissée sous elle par
 * `framed({ under })`). Chaque élément : position, taille, forme et son animation (keyframes `ac-*`, atelier.css ;
 * durées en multiples du jeton `--amb-particule`). Rien d'autre que des <i> en CSS : pas de canevas, pas de script.
 */
export function accordFx(m: Matter): string {
  const out: string[] = [];
  const A = 'var(--fc)';
  const p = (css: string, an: string, k = 1, delay = 0, more = '') => out.push(`<i style="${css};animation:ac-${an} calc(var(--amb-particule) * ${k.toFixed(2)}) linear calc(var(--amb-particule) * ${(-delay).toFixed(2)}) infinite${more}"></i>`);
  const star = 'polygon(50% 0,62% 38%,100% 50%,62% 62%,50% 100%,38% 62%,0 50%,38% 38%)';
  const boltShape = 'polygon(55% 0,100% 0,62% 42%,88% 42%,20% 100%,42% 54%,14% 54%)';
  if (m === 'feu') for (let i = 0; i < 16; i++) p(`left:${56 + ((i * 37) % 190)}px;top:${196 + ((i * 13) % 36)}px;width:${2 + (i % 3)}px;height:${2 + (i % 3)}px;border-radius:50%;background:${i % 3 ? '#ff8a2a' : '#ffd36b'}`, i % 2 ? 'rise-a' : 'rise-b', 0.85 + (i % 4) * 0.13, i * 0.12);
  if (m === 'foudre') {
    p(`left:214px;top:4px;width:26px;height:118px;background:#dff3ff;rotate:14deg;clip-path:${boltShape}`, 'flash', 2, 0);
    p(`left:52px;top:176px;width:20px;height:92px;background:#dff3ff;rotate:196deg;clip-path:${boltShape}`, 'flash', 2, 1);
  }
  if (m === 'ombre') for (let i = 0; i < 3; i++) p(`left:${-10 + i * 54}px;top:${196 + i * 8}px;width:220px;height:58px;border-radius:50%;background:rgba(0,0,0,0.8);filter:blur(14px)`, 'drift', 1.9, i * 0.6, ' alternate');
  if (m === 'cosmos') for (let i = 0; i < 6; i++) p(`left:${i * 44}px;top:${16 + ((i * 53) % 200)}px;width:46px;height:1px;background:linear-gradient(90deg,transparent,#ffffff);rotate:26.5deg`, 'streak', 1.45, i * 0.24);
  if (m === 'neon') {
    p(`left:30px;top:30px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,transparent 0 66%,${A} 66.5% 68%,transparent 68.5%)`, 'burst', 0.6, 0);
    p(`left:52px;top:52px;width:196px;height:196px;border-radius:50%;background:radial-gradient(circle,transparent 0 67%,#ffffff 67.5% 68.2%,transparent 68.7%)`, 'flick', 1.3, 0);
  }
  if (m === 'retro') p('left:-300px;top:-250px;width:900px;height:900px;background:repeating-linear-gradient(0deg,rgba(255,255,255,0.09) 0 1px,transparent 1px 4px)', 'scan', 0.2, 0);
  if (m === 'sport') for (let i = 0; i < 16; i++) p(`left:${18 + ((i * 53) % 264)}px;top:0;width:4px;height:8px;background:${i % 2 ? A : '#ffffff'}`, 'fall', 1.1 + (i % 3) * 0.15, i * 0.085);
  if (m === 'manga') {
    p(`left:0;top:0;width:300px;height:300px;background:repeating-conic-gradient(from 0deg at 50% 50%,#ffffff 0 1deg,transparent 1deg 9deg);mask-image:radial-gradient(circle,transparent 0 74px,#000 76px,transparent 150px);-webkit-mask-image:radial-gradient(circle,transparent 0 74px,#000 76px,transparent 150px)`, 'burst', 0.35, 0);
    p(`left:0;top:0;width:300px;height:300px;background:repeating-conic-gradient(from 4.5deg at 50% 50%,${A} 0 0.6deg,transparent 0.6deg 9deg);mask-image:radial-gradient(circle,transparent 0 82px,#000 84px,transparent 150px);-webkit-mask-image:radial-gradient(circle,transparent 0 82px,#000 84px,transparent 150px)`, 'burst', 0.35, 0.17);
  }
  if (m === 'doux') for (let i = 0; i < 10; i++) p(`left:${40 + ((i * 61) % 220)}px;top:${170 + ((i * 17) % 50)}px;width:${6 + (i % 3) * 2}px;height:${6 + (i % 3) * 2}px;background:${i % 2 ? '#ffffff' : A};clip-path:${star}`, i % 2 ? 'rise-a' : 'rise-b', 1.6, i * 0.16);
  if (m === 'monde') for (let i = 0; i < 3; i++) p(`left:30px;top:30px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,transparent 0 68.5%,${A} 69% 70%,transparent 70.5%)`, 'ripple', 1.4, i * 0.46);
  return `<span class="ac-fx" data-accord="${m}" aria-hidden="true">${out.join('')}</span>`;
}
