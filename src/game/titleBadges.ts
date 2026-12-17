/**
 * (30/11, V3) INSIGNES DES TITRES UNIQUES — sortis du labo 048 (qui les relit ici) pour être montrés dans le jeu
 * (Succès d'albums). `titleBadge(id, tint)` = le médaillon d'un titre de src/core/uniqueTitles.ts.
 *
 * Les 83 symboles des insignes, dessinés à la main (aucun logo officiel). Repère commun : centré en (0,0), tient dans
 * ±24. Le médaillon (insigne()) les pose au centre dans la teinte du titre ; les « creux » sont en noir de médaillon.
 * Trait par défaut : 3, bouts ronds. Remplir = F / CF / EF ; trait = S / CS ; creux = K / CK / KS.
 */
import { NOIR, F, S, K, KS, CF, CS, CK, EF, rot, poly, star, medaillon } from './badgeArt';
const SIX = 'M5,-12 C-4,-10 -7,-2 -7,5 C-7,10 -4,13 0,13 C4,13 7,10 7,6 C7,2 4,-1 0,-1 C-3,-1 -6,1 -7,4';
const pt = (r: number, a: number) => `${(r * Math.cos((a * Math.PI) / 180)).toFixed(1)},${(r * Math.sin((a * Math.PI) / 180)).toFixed(1)}`;
/** Rayons effilés : [angle, longueur], base au rayon r0, demi-largeur angulaire da. */
const rayons = (l: [number, number][], r0: number, da: number) => l.map(([a, R]) => `M${pt(r0, a - da)} L${pt(R, a)} L${pt(r0, a + da)}Z`).join(' ');
/** (30/11, retour Hugo) Une lame verticale (pointe en haut, poignée en bas) ; `halo` = détourée en noir pour passer devant une autre. */
const KATANA_LAME = 'M0,-25 C3.4,-17 3.8,-4 2.7,7 H-2.7 C-1.8,-4 -1.3,-17 0,-25Z';
const katana = (halo: boolean) =>
  (halo ? KS(KATANA_LAME, 4.5) + `<ellipse cy="10" rx="6.5" ry="2.4" stroke="${NOIR}" stroke-width="3"/>` + KS('M0,13 V23', 8) : '') +
  F(KATANA_LAME) + EF(0, 10, 6.5, 2.4) + S('M0,13 V23', 4.6) + KS('M-1.6,15.5 L1.6,17.5 M-1.6,19.5 L1.6,21.5', 1.1);
/** Une dague, pointe en haut : lame large à gouttière, garde, poignée, pommeau (pivot des deux dagues : le pommeau). */
const DAGUE_LAME = 'M0,-19 C5,-13 6.5,-6 6,4 H-6 C-6.5,-6 -5,-13 0,-19Z';
const dague = (halo: boolean) =>
  (halo ? KS(DAGUE_LAME, 4) + KS('M-9,7 Q0,5 9,7', 7.6) + KS('M0,10 V15', 7.4) + CK(0, 18.5, 5.2) : '') +
  F(DAGUE_LAME) + KS('M0,-12 V2', 1.8) + S('M-9,7 Q0,5 9,7', 4) + S('M0,10 V15', 4.2) + CF(0, 18.5, 3.2);
/** Déplace et met à l'échelle un morceau de symbole. */
const at = (x: number, y: number, s: number, inner: string) => `<g transform="translate(${x},${y}) scale(${s})">${inner}</g>`;
/** La flamme (même tracé que la série de 7 jours, src/game/badgeArt.ts). */
const FLAMME = 'M0,-24 C4,-12 18,-8 18,6 C18,16 10,23 0,23 C-10,23 -18,16 -17,6 C-16,-2 -10,-6 -8,-14 C-4,-10 -2,-8 -2,-4 C2,-10 2,-18 0,-24Z';
/** Dessin en pixels centré : une ligne par rangée, « X » = case pleine ; `c` = taille d'une case. */
const pixels = (rows: string[], c: number) => {
  const x0 = (-rows[0].length * c) / 2, y0 = (-rows.length * c) / 2;
  return F(rows.flatMap((r, j) => [...r].map((ch, i) => (ch === 'X' ? `M${x0 + i * c + 0.3},${y0 + j * c + 0.3} h${c - 0.6} v${c - 0.6} h${-(c - 0.6)}Z` : ''))).join(''));
};
/** Couronne de laurier ouverte en haut, `inner` réduit au centre. */
const laurier = (inner: string) => {
  const branche =
    S('M-1.7,19.9 A20,20 0 0 1 -11.5,-16.4', 1.6) +
    [100, 122, 144, 166, 188, 210, 232].map((a) => {
      const r = (a * Math.PI) / 180, x = 20 * Math.cos(r), y = 20 * Math.sin(r);
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="5" ry="2.3" transform="rotate(${a + 65} ${x.toFixed(1)} ${y.toFixed(1)})" fill="currentColor" stroke="none"/>`;
    }).join('');
  return branche + `<g transform="scale(-1,1)">${branche}</g>` + at(0, 0, 0.5, inner);
};
/** La palme : une tige courbe, des folioles de part et d'autre, plus courtes vers la pointe. */
const palme = () => {
  const P = [[-6, 24], [-8, 6], [0, -10], [14, -20]];
  const b = (t: number, k: 0 | 1) => (1 - t) ** 3 * P[0][k] + 3 * (1 - t) ** 2 * t * P[1][k] + 3 * (1 - t) * t * t * P[2][k] + t ** 3 * P[3][k];
  const d = (t: number, k: 0 | 1) => 3 * (1 - t) ** 2 * (P[1][k] - P[0][k]) + 6 * (1 - t) * t * (P[2][k] - P[1][k]) + 3 * t * t * (P[3][k] - P[2][k]);
  let out = S(`M${P[0].join(',')} C${P[1].join(',')} ${P[2].join(',')} ${P[3].join(',')}`, 2.4);
  for (const t of [0.12, 0.21, 0.3, 0.39, 0.48, 0.57, 0.66, 0.75, 0.84, 0.92]) {
    const x = b(t, 0), y = b(t, 1), a = (Math.atan2(d(t, 1), d(t, 0)) * 180) / Math.PI, L = 14 - t * 9;
    for (const s of [-1, 1]) {
      const ar = ((a + s * 30) * Math.PI) / 180, cx = x + Math.cos(ar) * L, cy = y + Math.sin(ar) * L;
      out += `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${L.toFixed(1)}" ry="1.3" transform="rotate(${(a + s * 30).toFixed(0)} ${cx.toFixed(1)} ${cy.toFixed(1)})" fill="currentColor" stroke="none"/>`;
    }
  }
  return out;
};

export const SYMBOLES: Record<string, string> = {
  // --- jeux vidéo
  // Radiant (Valorant) : emblème rayonnant, cœur en losange avec l'« œil »
  sunburst:
    F(rayons([[-90, 24], [-62, 23], [-118, 23], [-34, 22], [-146, 22], [-6, 21], [-174, 21], [22, 17], [158, 17], [50, 14], [130, 14]], 12, 8)) +
    KS('M0,-17 L11,0 L0,19 L-11,0Z', 4) + F('M0,-17 L11,0 L0,19 L-11,0Z') + K('M-7,0 Q0,-6.5 7,0 Q0,6.5 -7,0Z') + CF(0, 0, 2.3),
  ball: CS(0, 0, 21, 3.5) + F('M-21,0 A21,21 0 0 1 21,0 Z') + KS('M-21,0 H21', 4) + CK(0, 0, 8.5) + CS(0, 0, 6, 3) + CF(0, 0, 2.2),
  // Challenger (LoL) : couronne ailée, la gemme au centre
  crown:
    [1, -1].map((m) => `<g transform="scale(${m},1)">` +
      F('M-8,16 C-16,15 -22,9 -24,0 L-19,1.5 L-23,-8 L-17.5,-5 L-20,-15 L-14.5,-10 L-14,-21 C-10,-14 -8,-6 -8,2Z') + '</g>').join('') +
    KS('M-11,20 L-12,-6 L-5,1 L0,-17 L5,1 L12,-6 L11,20Z', 3.5) + F('M-11,20 L-12,-6 L-5,1 L0,-17 L5,1 L12,-6 L11,20Z') +
    K('M0,-1 L6,7.5 L0,16 L-6,7.5Z') + F('M0,2.5 L3.4,7.5 L0,12.5 L-3.4,7.5Z'),
  paw: EF(-14, -3, 4, 5.5) + EF(-5, -12, 4, 5.5) + EF(5, -12, 4, 5.5) + EF(14, -3, 4, 5.5) + F('M0,-1 C8,-1 15,7 14,14 C13,20 6,17 0,17 C-6,17 -13,20 -14,14 C-15,7 -8,-1 0,-1Z'),
  compass: CS(0, 0, 16, 2) + F('M0,-24 L5,-5 L24,0 L5,5 L0,24 L-5,5 L-24,0 L-5,-5Z') + CK(0, 0, 3.5),
  egg: F('M0,-23 C14,-23 20,-4 20,5 C20,16 11,23 0,23 C-11,23 -20,16 -20,5 C-20,-4 -14,-23 0,-23Z') + KS('M-11,2 C-11,-6 -8,-12 -3,-16', 2.6) + KS('M-12,12 C-6,17 4,18 10,13', 2.2),
  // Maître des Cieux (Summoners War) : le parchemin d'invocation ouvert, cercle d'invocation dessus
  crystal:
    F('M-15,-16 H15 V16 H-15Z') + S('M-21,-18 H21 M-21,18 H21', 6) + CF(-22, -18, 3.6) + CF(22, -18, 3.6) + CF(-22, 18, 3.6) + CF(22, 18, 3.6) +
    `<circle r="10" fill="none" stroke="${NOIR}" stroke-width="2.4"/>` + K(star(6, 7.5, 3.6)),
  mushroom: F('M-22,3 C-22,-14 -10,-22 0,-22 C10,-22 22,-14 22,3Z M-9,6 H9 L7,19 C6,23 -6,23 -7,19Z') + CK(-10, -7, 4) + CK(9, -8, 3.6) + CK(0, -15, 3),
  gem: F('M-14,-20 H14 L24,-6 L0,22 L-24,-6Z') + KS('M-24,-6 H24 M-8,-6 L0,-20 L8,-6 M-8,-6 L0,22 M8,-6 L0,22', 1.8),
  gamepad: F('M-24,2 C-24,-10 -18,-14 -10,-14 H10 C18,-14 24,-10 24,2 C24,12 20,18 15,18 C10,18 8,12 4,10 H-4 C-8,12 -10,18 -15,18 C-20,18 -24,12 -24,2Z') + KS('M-15,-6 V6 M-21,0 H-9', 3) + CK(14, -5, 2.6) + CK(19, 1, 2.6),
  // --- anime et manga
  // Hokage (Naruto) : le signe de Konoha, la spirale et la pointe
  leaf:
    S('M-19,18 L-13.6,-7.5 A17,17 0 1 1 6.5,12.6 Z', 3.2) + S('M3,-4 a3,3 0 0 1 6,0 a6,6 0 0 1 -12,0 a9,9 0 0 1 18,0', 3) +
    S('M-12,23 L6,17', 3),
  clover: CF(-8, -8, 9) + CF(8, -8, 9) + CF(-8, 8, 9) + CF(8, 8, 9) + KS('M-17,0 H17 M0,-17 V17', 2.4) + S('M6,14 Q12,20 10,24', 3),
  katana:
    F('M23,-23 C13,-19 1,-8 -7,5 L-3,9 C7,1 18,-10 23,-23Z') +
    rot(-45, EF(-6, 8, 3.6, 8.5), -6, 8) +
    S('M-9,11 L-19,21', 6) + KS('M-13,13 L-11,15 M-16,16 L-14,18', 1.6) +
    S('M-22,-4 A24,24 0 0 1 -4,-22', 2.2) + S('M22,4 A24,24 0 0 1 4,22', 2.2),
  // Pilier (Demon Slayer) : deux sabres nichirin croisés, tsuba visible (la clé « flame » est gardée)
  flame: rot(-42, katana(false)) + rot(42, katana(true)),
  magnifier: CS(-4, -4, 13, 4) + S('M6,6 L20,20', 6) + S('M-12,-8 A9,9 0 0 1 -6,-13', 2),
  spikes:
    F('M-12,3 L-19,-5 L-11,-8 L-15,-20 L-6,-13 L-2,-25 L3,-14 L10,-22 L10,-10 L19,-14 L12,3Z') +
    F('M-10,1 H10 V10 C10,20 -10,20 -10,10Z') + KS('M-7,6 L-2,8.5 M7,6 L2,8.5', 2.2) +
    S('M-23,12 L-19,8 M23,12 L19,8 M-24,-6 L-21,-4 M24,-6 L21,-4', 2.6),
  magiccircle: CS(0, 0, 21, 2.5) + S('M0,-17 L15,9 L-15,9Z M0,17 L-15,-9 L15,-9Z', 2.5) + CF(0, 0, 3),
  oni:
    F('M-17,-8 C-17,-18 -9,-20 0,-20 C9,-20 17,-18 17,-8 L15,10 C13,18 6,23 0,23 C-6,23 -13,18 -15,10Z M-15,-14 L-22,-24 L-8,-18Z M15,-14 L22,-24 L8,-18Z') +
    K('M-12,-6 L-3,-3 L-4,2 L-12,0Z M12,-6 L3,-3 L4,2 L12,0Z M-6,12 L-4,18 L-2,12Z M2,12 L4,18 L6,12Z') +
    KS('M-9,12 H9', 2.4),
  // Petit Géant (Haikyu) : le ballon de volley, panneaux courbes
  volley: CS(0, 0, 21, 3.2) + [0, 120, 240].map((a) => rot(a, S('M0,0 C-7,-6 -9,-14 -6,-20.2', 2.6) + S('M6.5,-3.5 C2,-10 1.5,-16 4.5,-20.5', 2.2))).join(''),
  spiral: S('M0,0 C0,-3 4,-3 4,0 C4,6 -6,6 -6,-2 C-6,-12 10,-12 10,0 C10,16 -14,16 -14,-4 C-14,-22 18,-22 18,0', 3.2),
  bolt: F('M6,-24 L-14,3 H-2 L-6,24 L14,-4 H2Z'),
  // Stand Requiem (JoJo) : la Flèche, pointe large avec le scarabée dessus
  arrow:
    S('M0,8 V24', 4.4) + F('M0,-24 C5,-16 13,-7 15,5 L5,1.5 L0,10 L-5,1.5 L-15,5 C-13,-7 -5,-16 0,-24Z') +
    K('M0,-11 C3.6,-11 4.8,-7 4.8,-4 C4.8,1 2.8,3.5 0,3.5 C-2.8,3.5 -4.8,1 -4.8,-4 C-4.8,-7 -3.6,-11 0,-11Z') + CK(0, -13.5, 2.3) +
    KS('M-4.5,-6 L-8.5,-9 M4.5,-6 L8.5,-9 M-4.5,-1 L-8.5,1 M4.5,-1 L8.5,1', 1.6) + S('M0,-9.5 V2', 1.1),
  torii: F('M-24,-15 Q0,-8 24,-15 L22,-8 Q0,-2 -22,-8Z') + S('M-16,0 H16', 3.5) + S('M-12,-5 V22 M12,-5 V22', 4.2),
  rampart: F('M-22,22 V-14 H-14 V-6 H-4 V-14 H4 V-6 H14 V-14 H22 V22Z') + KS('M-22,4 H22 M-22,14 H-6 M6,14 H22', 1.8) + K('M-6,22 V12 A6,6 0 0 1 6,12 V22Z'),
  smile: CS(0, 0, 21, 3.5) + CF(-8, -6, 3) + CF(8, -6, 3) + F('M-14,3 Q0,23 14,3 Q0,9 -14,3Z'),
  strawhat: EF(0, 11, 24, 8) + F('M-14,9 C-14,-14 14,-14 14,9Z') + KS('M-14,3 H14', 4),
  horns: F('M-4,20 C-22,20 -24,-6 -16,-22 C-16,-8 -10,-2 -2,0Z M4,20 C22,20 24,-6 16,-22 C16,-8 10,-2 2,0Z M0,4 L5,13 L0,22 L-5,13Z'),
  crescent: F('M6,-19 A21,21 0 1 0 6,19 A28,28 0 0 1 6,-19Z') + F('M15,-10 L17,-4 L23,-2 L17,0 L15,6 L13,0 L7,-2 L13,-4Z'),
  // Monarque des Ombres (Solo Leveling) : deux dagues croisées, lame / garde / poignée
  daggers: `<g transform="translate(-4,0)">${rot(-22, dague(false), 0, 19)}</g><g transform="translate(4,0)">${rot(22, dague(true), 0, 19)}</g>`,
  eye: S('M-23,0 Q0,-21 23,0 Q0,21 -23,0Z', 3) + CF(0, 0, 10) + KS('M0,-9 V9', 3.2),
  sword: F('M0,-24 L5,-14 V8 H-5 V-14Z M-13,8 H13 V12.5 H-13Z') + S('M0,12 V19', 4.5) + CF(0, 22, 2.4),
  cards: rot(-18, S('M-9,-22 H9 V10 H-9Z', 2.8), 0, 22) + rot(18, S('M-9,-22 H9 V10 H-9Z', 2.8), 0, 22) + F('M-9,-20 H9 V12 H-9Z') + K('M0,-9 L5,-1 L0,7 L-5,-1Z'),
  kodama:
    rot(-10, F('M-12,-18 C-4,-24 14,-22 16,-8 C18,6 12,16 0,16 C-14,16 -18,4 -16,-8 C-16,-12 -14,-16 -12,-18Z M-5,15 C-8,24 8,24 5,15Z') + CK(-6, -6, 3.4) + CK(7, -5, 3.4) + CK(0, 6, 2.8)),
  // --- cinéma et musique
  skyline:
    S('M-12,-4 A15,15 0 0 1 12,-4', 2.4) + CF(0, -12, 2.2) +
    F('M-23,22 V4 H-11 V22Z M-9,22 V-6 H3 V22Z M-3,-6 V-17 H0 V-6Z M5,22 V0 H13 V22Z M15,22 V8 H23 V22Z') +
    KS('M-6,0 V4 M-6,9 V13 M9,6 V10 M9,14 V18', 2.2),
  glasses: CS(-10, 3, 9, 3.6) + CS(10, 3, 9, 3.6) + S('M-1,1 H1', 3) + F('M4,-23 L-3,-14 H1 L-2,-8 L6,-17 H2Z'),
  starshield: CS(0, 0, 22, 3) + CS(0, 0, 15, 1.8) + F(star(5, 12, 5)),
  vinyl: CS(0, 0, 22, 3) + CS(0, 0, 15, 1.6) + F('M0,-9 L6.5,0 L0,9 L-6.5,0Z') + S('M-17,-9 A19,19 0 0 1 -9,-17', 2),
  note: CF(-10, 15, 6) + CF(10, 11, 6) + S('M-4,15 V-14 M16,11 V-18', 3.4) + F('M-4,-14 L16,-18 V-10 L-4,-6Z'),
  mic: F('M-8,-21 a8,8 0 0 1 16,0 V0 a8,8 0 0 1 -16,0Z') + KS('M-8,-13 H8 M-8,-7 H8', 1.6) + S('M-14,-4 V0 A14,14 0 0 0 14,0 V-4', 3) + S('M0,14 V22 M-7,22 H7', 3),
  gramophone:
    F('M5.8,-23.2 L24.2,-4.8 L-7,6Z') + rot(45, EF(15, -14, 13, 5.6), 15, -14) + rot(45, K(`M6,-14 a9,3 0 1 0 18,0 a9,3 0 1 0 -18,0Z`), 15, -14) +
    S('M-7,6 V13', 4) + F('M-19,14 H5 V22 H-19Z'),
  statuette: CF(0, -18, 5.2) + F('M-7,-11 H7 C10,-4 6,2 5,7 L8,14 H-8 L-5,7 C-6,2 -10,-4 -7,-11Z M-11,14 H11 V18 H-11Z M-16,18.5 H16 V23 H-16Z') + KS('M-3,-6 V3 M3,-6 V3', 1.6),
  // --- sports de combat
  glove: F('M-16,-4 C-16,-18 -4,-22 6,-20 C16,-18 20,-8 18,2 C17,8 12,10 6,10 H-12Z M-14,13 H8 V22 H-14Z') + KS('M-6,-6 C0,-6 6,-4 8,2', 2.6),
  belt: F('M-24,-7 H-10 V7 H-24Z M10,-7 H24 V7 H10Z') + EF(0, 0, 13, 19) + CK(0, 0, 8) + CS(0, 0, 4.5, 2.2) + KS('M-17,0 H-24 M17,0 H24', 1),
  octagon: S('M-8,-22 H8 L22,-8 V8 L8,22 H-8 L-22,8 V-8Z', 3.5) + F('M-4,-11 H4 L11,-4 V4 L4,11 H-4 L-11,4 V-4Z'),
  // --- football
  boot: F('M-22,-14 H-8 L-6,-6 C0,-4 8,-8 14,-4 C20,0 24,4 24,8 V12 H-22Z M-19,12 v7 h4 v-7Z M-9,12 v7 h4 v-7Z M9,12 v7 h4 v-7Z M18,12 v7 h4 v-7Z') + KS('M2,-3 L6,1 M7,-5 L11,-1', 2),
  soccer: CS(0, 0, 21, 3) + F(poly(5, 8)) + S(Array.from({ length: 5 }, (_, i) => { const a = ((-90 + 72 * i) * Math.PI) / 180; return `M${(8 * Math.cos(a)).toFixed(1)},${(8 * Math.sin(a)).toFixed(1)} L${(21 * Math.cos(a)).toFixed(1)},${(21 * Math.sin(a)).toFixed(1)}`; }).join(' '), 2.4),
  shield: F('M0,-24 L20,-17 V2 C20,14 10,21 0,24 C-10,21 -20,14 -20,2 V-17Z') + KS('M0,-14 V16 M-11,-3 H11', 3),
  keeper:
    F('M-14,-4 V-16 a3,3 0 0 1 6,0 V-4Z M-6,-4 V-22 a3,3 0 0 1 6,0 V-4Z M2,-4 V-20 a3,3 0 0 1 6,0 V-4Z M10,-4 V-15 a3,3 0 0 1 6,0 V-4Z M-16,-6 H16 V8 C16,16 8,21 0,21 C-8,21 -16,16 -16,8Z M-16,3 L-23,-6 L-20,-9 L-12,-2Z') + KS('M-11,8 H11 M-9,14 H9', 2),
  // --- sports
  snowflake: Array.from({ length: 6 }, (_, k) => rot(k * 60, S('M0,0 V-23 M0,-13 L-6,-19 M0,-13 L6,-19', 3))).join('') + CF(0, 0, 3.5),
  // Champion Paralympique : les trois agitos, croissants en rotation autour du centre (la clé « wheelchair » est gardée)
  wheelchair: [0, 120, 240].map((a) => rot(a, F('M-7,-5 C-6,-21 13,-26 23,-9 C13,-15 2,-14 -7,-5Z'))).join(''),
  track: S('M-4,-21 H4 A21,21 0 0 1 4,21 H-4 A21,21 0 0 1 -4,-21Z', 3) + S('M-4,-12 H4 A12,12 0 0 1 4,12 H-4 A12,12 0 0 1 -4,-12Z', 2.4) + F('M-4,-5 H4 A5,5 0 0 1 4,5 H-4 A5,5 0 0 1 -4,-5Z'),
  jersey: F('M-8,-22 L-24,-12 L-18,0 L-12,-4 V22 H12 V-4 L18,0 L24,-12 L8,-22 Q0,-15 -8,-22Z') + KS('M0,-16 V22 M-9,10 H9', 2),
  waves: S('M-22,-10 q5.5,-6 11,0 t11,0 t11,0 t11,0 M-22,2 q5.5,-6 11,0 t11,0 t11,0 t11,0 M-22,14 q5.5,-6 11,0 t11,0 t11,0 t11,0', 3.2),
  king: F('M-2,-24 H2 V-20 H6 V-16 H2 V-12 H-2 V-16 H-6 V-20 H-2Z M-9,-9 C-9,-4 -5,-3 -7,8 H7 C5,-3 9,-4 9,-9Z M-14,8 H14 V13 H-14Z M-17,15 H17 V22 H-17Z'),
  golf: S('M-6,-22 V14', 3) + F('M-6,-22 L13,-15 L-6,-8Z') + S('M-20,17 a16,4.5 0 0 0 32,0', 3) + CS(13, 8, 4.5, 2.6),
  racket: rot(35, `<ellipse cx="0" cy="-8" rx="12" ry="15" stroke-width="3.4"/>` + S('M-11,-8 H11 M-6,-20 V4 M0,-23 V7 M6,-20 V4', 1.4) + S('M0,7 V23', 4.6) + S('M-5,6 L0,11 L5,6', 3)) + CF(-17, 17, 4.5),
  basket: CS(0, 0, 21, 3) + S('M0,-21 V21 M-21,0 H21 M-15,-15 C-6,-6 -6,6 -15,15 M15,-15 C6,-6 6,6 15,15', 2.4),
  goal: S('M-22,20 V-12 H22 V20', 3.6) + S('M-14,-12 V20 M-6,-12 V20 M2,-12 V20 M10,-12 V20 M-22,-3 H22 M-22,6 H22 M-22,14 H22', 1.2) + CF(6, 10, 7) + CK(6, 10, 2.2),
  rugby: rot(-35, EF(0, 0, 23, 13.5) + KS('M-8,0 H8 M-5,-4 V4 M-1.6,-4 V4 M1.6,-4 V4 M5,-4 V4', 1.8) + KS('M-15,-8 Q-17,0 -15,8 M15,-8 Q17,0 15,8', 1.6)),
  net: S('M-22,-12 H22', 4) + S('M-22,-12 V22 M22,-12 V22', 3) + S('M-14,-12 V22 M-6,-12 V22 M2,-12 V22 M10,-12 V22 M-22,-3 H22 M-22,6 H22 M-22,15 H22', 1.2) + CF(0, -19, 4.5),
  // --- sports mécaniques
  flag: S('M-16,-24 V24', 3.5) +
    Array.from({ length: 15 }, (_, n) => { const i = n % 5, j = Math.floor(n / 5); return (i + j) % 2 === 0 ? F(`M${-13 + 7 * i},${-22 + 9 * j} h7 v9 h-7Z`) : ''; }).join('') + S('M-13,-22 H22 V5 H-13Z', 1.8),
  helmet: F('M-22,6 C-22,-12 -10,-22 4,-20 C16,-18 24,-8 24,4 V12 H-8 C-14,12 -22,12 -22,6Z M-8,15 H20 V21 H-8Z') + K('M6,-10 C14,-10 20,-6 22,0 V4 H2 C-2,4 -2,-10 6,-10Z') + KS('M-19,0 H-4', 2.6),
  tire: `<circle r="20" stroke-width="7" stroke-dasharray="5 4.2"/>` + CS(0, 0, 12, 2.2) + CS(0, 0, 6, 2.4) + CF(0, 0, 2.2),
  // --- nature et animaux
  dino:
    F('M-23,-2 C-23,-16 -9,-21 3,-19 C15,-17 24,-10 24,-2 V3 H-23Z') +
    F('M-23,8 H21 C21,13 19,17 14,17 H-17 C-21,17 -23,13 -23,8Z') +
    F('M-1,3 L2,9.5 L5,3Z M8,3 L11,9.5 L14,3Z M17,3 L19.5,8.5 L22,3Z') + CK(5, -9, 3.2) + CK(19, -8, 1.5),
  beetle: EF(0, 6, 12, 16) + CF(0, -14, 6) + KS('M0,-10 V22', 2) + S('M-12,0 L-22,-6 M-12,8 L-22,12 M-11,15 L-20,22 M12,0 L22,-6 M12,8 L22,12 M11,15 L20,22 M-3,-19 L-8,-24 M3,-19 L8,-24', 2.8),
  antlers: S('M-5,10 C-10,2 -16,-6 -15,-22 M-12,-3 L-22,-7 M-14,-13 L-8,-18', 3.4) + S('M5,10 C10,2 16,-6 15,-22 M12,-3 L22,-7 M14,-13 L8,-18', 3.4) + F('M-6,9 H6 L4,22 H-4Z'),
  bird: S('M-24,-8 C-14,-20 -5,-14 0,2 C5,-14 14,-20 24,-8', 4.6) + F('M-4.5,0 C-4.5,-6 4.5,-6 4.5,0 L0,23Z') + F('M-9,10 L0,18 L9,10 L0,22Z'),
  snake: S('M-14,-18 C8,-24 14,-6 -2,-2 C-18,2 -14,18 10,16', 5.4) + EF(14, 16, 5.5, 4.2) + S('M19,16 L24,18', 1.8) + CK(14, 15, 1.2),
  fish: F('M-22,0 C-12,-14 8,-14 14,0 C8,14 -12,14 -22,0Z M12,0 L24,-12 V12Z') + CK(-13, -2, 2.4) + KS('M-4,-10 C-1,-4 -1,4 -4,10', 2),
  burr: Array.from({ length: 12 }, (_, k) => rot(k * 30, S('M0,-12 V-23', 3.2))).join('') + CF(0, 0, 14) + CK(0, 2, 6.5) + EF(0, 3, 3.6, 4.4),
  // --- voyage
  globe: CS(0, 0, 21, 3) + S('M-21,0 H21 M0,-21 V21', 2) + `<ellipse rx="9" ry="21" stroke-width="2"/>` + S('M-17,-11 H17 M-17,11 H17', 1.6),
  pin: F('M0,24 C-12,10 -18,2 -18,-6 C-18,-16 -10,-23 0,-23 C10,-23 18,-16 18,-6 C18,2 12,10 0,24Z') + CK(0, -7, 6.5),
  trident: S('M0,-8 V24', 3.6) + S('M-12,-18 V-8 C-12,-1 12,-1 12,-8 V-18', 3.2) + S('M0,-22 V-8', 3.2) + F('M-12,-24 L-16,-16 H-8Z M0,-24 L-4,-16 H4Z M12,-24 L8,-16 H16Z'),
  temple: F('M-22,-8 L0,-22 L22,-8Z M-20,-6 H20 V-2 H-20Z M-16,0 V16 H-12 V0Z M-6,0 V16 H-2 V0Z M2,0 V16 H6 V0Z M12,0 V16 H16 V0Z M-22,18 H22 V22 H-22Z'),
  mountains: F('M-24,22 L-8,-10 L2,6 L10,-6 L24,22Z') + KS('M-13,0 L-8,-4 L-4,0 M6,2 L10,-2 L14,3', 2) + CF(16, -17, 4.8),
  // --- cuisine
  cupcake: F('M-14,-2 C-18,-8 -10,-12 -8,-14 C-8,-20 6,-20 6,-14 C12,-14 18,-8 14,-2Z M-15,1 H15 L11,22 H-11Z') + KS('M-5,4 L-3,20 M5,4 L3,20', 2) + CF(0, -22, 3),
  cloche: F('M-22,10 C-22,-10 -8,-16 0,-16 C8,-16 22,-10 22,10Z M-24,13 H24 V17.5 H-24Z') + CF(0, -19, 3.6) + KS('M-14,3 C-14,-4 -10,-8 -6,-10', 2),
  toque: F('M-14,10 C-24,10 -24,-8 -12,-8 C-10,-18 10,-18 12,-8 C24,-8 24,10 14,10Z M-13,13 H13 V22 H-13Z') + KS('M-5,-2 V8 M0,-4 V8 M5,-2 V8', 1.8),
  burger: F('M-20,-4 C-20,-20 20,-20 20,-4Z M-20,6 H20 V12 H-20Z M-20,15 H20 V17 C20,23 -20,23 -20,17Z') + S('M-22,1 q4,-4 8,0 t8,0 t8,0 t8,0 t8,0', 2.6) + CK(-8, -12, 1.6) + CK(2, -14, 1.6) + CK(9, -10, 1.6),
  // --- automobile
  stopwatch: CS(0, 2, 18, 3.6) + S('M0,2 L7,-6', 3.2) + S('M-4,-21 H4 M0,-21 V-16', 3.4) + CF(0, 2, 2.6) + CF(0, -10, 1.6) + CF(0, 14, 1.6) + CF(-12, 2, 1.6) + CF(12, 2, 1.6),
  speedo: S('M-20,12 A21,21 0 1 1 20,12', 3.6) + S('M0,5 L10,-11', 3.6) + CF(0, 5, 4.2) + S('M0,-17 V-20 M-14,-12 L-16,-14 M14,-12 L16,-14', 2.4),
  route66:
    F('M-12,-22 H12 L21,-14 V6 L0,24 L-21,6 V-14Z') + `<g transform="translate(-8,-3) scale(.62)">${KS(SIX, 4.6)}</g><g transform="translate(8,-3) scale(.62)">${KS(SIX, 4.6)}</g>`,
  drift: S('M-18,22 C-18,-6 4,-6 18,-22', 4) + S('M-7,22 C-7,3 9,2 23,-13', 4) + CF(-18, 22, 0.1),

  // ===== (17/12, Tom) les 108 insignes des titres des thèmes refaits (avant : « ? ») =====
  // --- jeux vidéo
  // Porteur de la Triforce (Zelda) : trois triangles d'or
  triforce: F('M0,-21 L11.5,-1 H-11.5Z M-11.5,-1 L0,19 H-23Z M11.5,-1 L23,19 H0Z') + KS('M-11.5,-1 H11.5 L0,19Z', 1.6),
  // Légende de Nintendo : la cartouche
  cartridge:
    F('M-17,-22 H17 V14 H-17Z M-13,14 H13 V22 H-13Z') + K('M-12,-17 H12 V5 H-12Z') + at(0, -6, 1, F(star(5, 7.5, 3.2))) +
    KS('M-12,9.5 H12', 1.6) + KS('M-8,17 V21 M-3,17 V21 M2,17 V21 M7,17 V21', 1.6),
  // Dompteur de monstres : trois griffures
  claws: [-9, 0, 9].map((dx) => at(dx, dx * 0.25, 1, F('M7,-23 C7,-8 0,6 -10,21 C-5,5 0,-9 7,-23Z'))).join(''),
  // Plus rapide que le son (SEGA) : l'anneau lancé, traits de vitesse
  speedring: CS(8, 0, 13.5, 5.5) + S('M-24,-9 H-12 M-22,0 H-10 M-24,9 H-12', 3) + at(17, -15, 1, F(star(4, 5, 1.3))),
  // Guerrier de la Lumière (Final Fantasy) : le cristal, rayons de lumière
  lightcrystal:
    F('M0,-23 L10,-6 L0,22 L-10,-6Z') + KS('M-10,-6 L0,-1 L10,-6 M0,-1 V22', 1.4) +
    S('M-21,-16 L-15,-12 M21,-16 L15,-12 M-23,2 H-16 M23,2 H16 M-18,17 L-13,13 M18,17 L13,13', 2.4),
  // Élu de la prophétie (JRPG) : le bâton de mage, l'orbe, deux éclats
  staff: S('M-13,23 L3.5,-5', 3.6) + CS(8, -13, 8.5, 3) + CF(8, -13, 4) + at(-12, -13, 1, F(star(4, 7, 2))) + at(17, 8, 1, F(star(4, 5, 1.5))),
  // Roi de l'Arène (mobile) : le téléphone couronné
  phonecrown:
    `<rect x="-12" y="-23" width="24" height="46" rx="4.5" fill="currentColor" stroke="none"/>` + K('M-8.5,-17 H8.5 V14 H-8.5Z') +
    F('M-6.5,6 V-5 L-3,-0.5 L0,-8 L3,-0.5 L6.5,-5 V6Z') + CK(0, 18.5, 2),
  // Pionnier de l'Astral (Honkai Star Rail) : le train entre les étoiles
  startrain:
    F('M-14,-12 C-14,-21 14,-21 14,-12 V12 H-14Z') + K('M-10,-13 H10 V-2 H-10Z') + CK(-8, 5, 2.6) + CK(8, 5, 2.6) + KS('M-3.5,5 H3.5', 2) +
    S('M-9,12 L-14,23 M9,12 L14,23', 3) + S('M-11.5,18 H11.5', 2) + at(20, -17, 1, F(star(4, 4.5, 1.2))) + at(-20, -9, 1, F(star(4, 3.6, 1))),
  // Proxy légendaire (Zenless / Wuthering) : le casque audio
  headphones:
    S('M-17,5 C-17,-25 17,-25 17,5', 3.6) +
    F('M-23,2 C-23,-2 -12,-2 -12,2 V17 C-12,21 -23,21 -23,17Z M12,2 C12,-2 23,-2 23,2 V17 C23,21 12,21 12,17Z') + KS('M-17.5,3 V16 M17.5,3 V16', 1.6),
  // Champion d'Azeroth (Blizzard) : la hache à double lame
  axe:
    S('M0,-20 V24', 3.6) + F('M0,-25 L3,-19 H-3Z') +
    [1, -1].map((m) => `<g transform="scale(${m},1)">${F('M2,-12 L15,-21 C23,-14 23,1 15,8 L2,-1Z') + KS('M13,-16 C18,-10 18,-2 13,4', 1.4)}</g>`).join(''),
  // Roi du Poing de Fer (Tekken / Soulcalibur) : le poing serré
  fist:
    F('M-14,-10 C-14,-18 -6,-18 -6,-12 C-6,-19 2,-19 2,-12 C2,-19 10,-19 10,-12 C10,-17 17,-16 17,-9 V8 C17,16 10,22 2,22 H-6 C-14,22 -17,16 -17,10 V-2Z') +
    KS('M-6,-13 V-4 M2,-13 V-4 M10,-12 V-4', 1.8) + KS('M-17,2 C-10,0 -2,0 4,4 C6,6 6,9 4,10', 2.2),
  // Maître de la Fatalité (Street Fighter / Mortal Kombat) : le crâne
  skull:
    F('M0,-22 C12,-22 19,-13 19,-3 C19,5 14,8 12,10 V19 H-12 V10 C-14,8 -19,5 -19,-3 C-19,-13 -12,-22 0,-22Z') +
    CK(-7, -2, 5) + CK(7, -2, 5) + K('M0,3 L-3,8.5 H3Z') + KS('M-12,12.5 H12 M-6,12.5 V19 M0,12.5 V19 M6,12.5 V19', 1.6),
  // Roi des combattants : « VS », l'éclair entre les deux
  versus:
    S('M-23,-13 L-16,12 L-9,-13', 3.8) + S('M20,-9 C17,-14 7,-14 7,-6 C7,2 21,-2 21,7 C21,15 9,16 5,10', 3.8) +
    F('M2,-23 L-5,-1 H0 L-4,22 L6,-4 H1Z'),
  // Roi de Vice City (GTA / Mafia) : le palmier au soleil couchant
  palm:
    F('M-24,20 A15,15 0 0 1 6,20Z') + KS('M-24,15 H6 M-24,10 H6', 1.4) +
    KS('M5,23 C6,10 4,0 0,-9', 7) + S('M5,23 C6,10 4,0 0,-9', 4) +
    F('M0,-9 C-8,-17 -18,-15 -23,-7 C-15,-11 -7,-11 0,-9Z M0,-9 C-3,-19 5,-24 13,-22 C5,-19 1,-15 0,-9Z M0,-9 C8,-15 19,-13 23,-5 C15,-9 7,-9 0,-9Z M0,-9 C-6,-7 -12,1 -12,9 C-7,1 -3,-3 0,-9Z') +
    CF(2, -7, 2.4),
  // Chef de Rainbow (Tom Clancy) : le masque à gaz
  gasmask:
    CF(-17, 12, 4.8) + CF(17, 12, 4.8) +
    F('M-14,-16 C-6,-22 6,-22 14,-16 L17,0 C15,10 8,17 0,19 C-8,17 -15,10 -17,0Z') +
    CK(-7, -6, 5.2) + CK(7, -6, 5.2) + CK(0, 9, 5.4) + CF(0, 9, 2) + KS('M-17,12 H-13 M17,12 H13', 1.4),
  // Top 1 (battle royale) : le parachute et sa caisse
  parachute:
    F('M-22,-6 C-22,-21 22,-21 22,-6 Q16.5,-10 11,-6 Q5.5,-10 0,-6 Q-5.5,-10 -11,-6 Q-16.5,-10 -22,-6Z') + KS('M0,-19 V-7 M-11,-17 V-7 M11,-17 V-7', 1.2) +
    S('M-22,-6 L-3,14 M-11,-6 L-2,14 M11,-6 L2,14 M22,-6 L3,14', 1.4) + F('M-5,14 H5 V23 H-5Z') + KS('M-5,18.5 H5', 1.2),
  // Spartan d'élite (Halo, CoD…) : le casque à visière
  visor:
    F('M-16,-4 C-16,-17 -8,-22 0,-22 C8,-22 16,-17 16,-4 V13 L8,20 H-8 L-16,13Z') + K('M-12,-8 C-12,-13 12,-13 12,-8 L10,3 H-10Z') +
    F('M-8,-9 C-5,-11 0,-11 2,-10 L-7,-4Z') + KS('M-6,10 H6 M-4,14 H4', 1.8),
  // Doom Slayer (FPS) : le réticule
  crosshair: CS(0, 0, 15, 3) + CS(0, 0, 7, 1.6) + S('M0,-24 V-9 M0,9 V24 M-24,0 H-9 M9,0 H24', 3) + CF(0, 0, 2.4),
  // Gardien du Multivers (super-héros) : la cape au vent
  cape:
    F('M-9,-20 H9 L13,-12 C15,4 19,14 24,22 C15,18 7,22 0,18 C-7,22 -15,18 -24,22 C-19,14 -15,4 -13,-12Z') +
    KS('M-9,-20 C-4,-14 4,-14 9,-20', 2) + KS('M-6,-9 C-6,4 -9,12 -12,19 M6,-9 C6,4 9,12 12,19 M0,-8 V17', 1.5) + CK(0, -15, 2.8),
  // Seigneur d'Elden (souls) : l'épée plantée dans le feu de camp
  bonfire:
    S('M-20,22 L15,14 M20,22 L-15,14', 3.4) + at(0, 5, 0.68, F(FLAMME)) +
    KS('M-1.8,-16 H1.8 V13 L0,17 L-1.8,13Z', 3) + F('M-1.8,-16 H1.8 V13 L0,17 L-1.8,13Z') + S('M-7,-16 H7', 3) + S('M0,-22 V-17', 3.4) + CF(0, -23.5, 1.8),
  // Enfant de dragon (Skyrim / Witcher) : la tête de dragon
  dragon:
    F('M-20,22 C-19,12 -16,4 -11,-2 L-21,-13 L-8,-8 L-13,-23 L-3,-10 C2,-12 8,-12 12,-9 L23,-6 L21,-1 L11,0 L18,6 L17,9 L6,7 C1,11 -3,17 -4,22Z') +
    K('M2,-8 L8,-7 L3,-4Z') + CK(19, -4, 1) + F('M13,0 L14,2.6 L15,0.2Z M16,6.6 L16.2,4 L14,5Z') +
    K('M-12,1 L-18,1 L-13,5Z M-15,8 L-21,9 L-16,12Z M-17,15 L-22,17 L-18,19Z') + KS('M-6,0 C-4,6 -5,12 -8,18', 1.4),
  // Maître du jeu (RPG) : le dé à 20 faces
  d20:
    F(poly(6, 23)) + KS('M0,-11 L10,6 H-10Z', 1.8) +
    KS('M0,-11 V-23 M0,-11 L-19.9,-11.5 M0,-11 L19.9,-11.5 M10,6 L19.9,-11.5 M10,6 L19.9,11.5 M10,6 L0,23 M-10,6 L-19.9,-11.5 M-10,6 L-19.9,11.5 M-10,6 L0,23', 1.4) +
    KS('M-2.5,-4 L0,-6 V3 M-2.5,3 H2.5', 1.4),
  // Dernier survivant (horreur) : la lanterne dans le noir
  flashlight:
    `<path d="M-9,-11 H9 V13 H-9Z" fill="currentColor" fill-opacity=".3" stroke="none"/>` + S('M-7,-16 C-7,-24 7,-24 7,-16', 2.4) +
    F('M-11,-16 H11 L8,-11 H-8Z M-12,13 H12 V19 H-12Z') + S('M-9,-11 V13 M9,-11 V13', 2.4) + at(0, 4, 0.3, F(FLAMME)) +
    S('M-21,-4 L-16,-2 M21,-4 L16,-2 M-21,8 L-16,7 M21,8 L16,7', 2),
  // As de la plateforme : le saut d'une plateforme à l'autre, la pièce au bout
  platforms:
    F('M-23,22 V14 H-11 V22Z M-6,22 V5 H6 V22Z M11,22 V-4 H23 V22Z') +
    `<path d="M-17,10 C-16,-8 -6,-10 0,1" stroke-width="2.4" stroke-dasharray="3 3.5"/>` + CF(17, -14, 5) + KS('M17,-17 V-11', 1.8),
  // Dieu de la Guerre (PlayStation) : le casque grec à cimier
  spartan:
    F('M-15,-14 C-11,-25 11,-25 15,-14 C9,-18 -9,-18 -15,-14Z') +
    F('M-16,21 V-2 C-16,-14 -8,-18 0,-18 C8,-18 16,-14 16,-2 V21Z') + K('M-12,-4 H12 V2 H3 V21 H-3 V2 H-12Z') + F('M-1.7,-4 H1.7 V6 H-1.7Z'),
  // Maître Assassin (aventure) : la capuche
  hood:
    F('M0,-24 C-12,-18 -18,-6 -18,8 L-22,22 H22 L18,8 C18,-6 12,-18 0,-24Z') + K('M0,-12 C-8,-8 -10,2 -8,12 L0,16 L8,12 C10,2 8,-8 0,-12Z') +
    KS('M0,-24 C-4,-18 -4,-14 0,-12', 1.4),
  // Big Boss (Metal Gear / DMC) : la boîte en carton, le « ! »
  cardboard:
    F('M-20,-4 L0,-12 L20,-4 V16 L0,24 L-20,16Z') + KS('M-20,-4 L0,4 L20,-4 M0,4 V24', 1.8) + KS('M-10,-8 L10,0', 1.4) +
    S('M15,-24 V-17', 3.2) + CF(15, -12.5, 1.9),
  // Roi de l'Arcade (rétro) : la manette d'arcade
  joystick: F('M-21,10 H21 L18,22 H-18Z') + S('M-5,10 L-8,-7', 3.6) + CF(-9, -13, 7.5) + EF(8, 5, 4, 2.4) + EF(17, 5, 3.4, 2.1) + KS('M-18,15 H18', 1.4),
  // Ballon d'Or virtuel (sports) : le ballon en pixels
  pixelball: pixels([
    '..XXXXX..',
    '.XXXXXXX.',
    'X.XXXXX.X',
    'XXXX.XXXX',
    'XXX...XXX',
    'XXXX.XXXX',
    'X.XXXXX.X',
    '.XXXXXXX.',
    '..XX.XX..',
  ], 5) + at(20, -19, 1, F(star(4, 5, 1.3))),
  // Roi du Bitume (courses) : le volant
  wheel: CS(0, 0, 20, 4.6) + S('M-18,4 H-7 M7,4 H18 M0,10 V18', 4.2) + CF(0, 3, 7) + CK(0, 3, 2.4),
  // Empereur suprême (stratégie) : le globe impérial
  orb: CF(0, 7, 15) + KS('M-15,7 H15', 2.4) + KS('M0,-8 V7', 2.4) + S('M0,-9 V-23 M-6,-17 H6', 3.4) + CK(-7, 13, 1.8) + CK(7, 13, 1.8),
  // Maire de la ville (gestion) : la clé de la ville
  citykey:
    CS(-11, -11, 9, 4.2) + CF(-11, -11, 3) + S('M-4.6,-4.6 L21,21', 4.4) + S('M13,13 L8,18 M18,18 L13,23', 3.6) + CF(-11, -23, 0.1),
  // Maître des Blocs (entre amis) : le cube
  cube:
    F('M0,-22 L20,-11 L0,0 L-20,-11Z') + S('M-20,-11 V12 L0,23 V0', 3) + F('M0,0 L20,-11 V12 L0,23Z') +
    S('M-14,-3 V10 M-7,1 V16', 1.6) + KS('M4,-2 V4 M10,-5 V-1 M15,-8 V0', 2),
  // Esprit indépendant (indés) : le cœur en pixels
  pixelheart: pixels([
    '.XX...XX.',
    'XXXX.XXXX',
    'XXXXXXXXX',
    'XXXXXXXXX',
    '.XXXXXXX.',
    '..XXXXX..',
    '...XXX...',
    '....X....',
  ], 5),
  // Conteur d'histoires (narration) : la plume
  quill:
    F('M21,-24 C4,-24 -10,-8 -12,10 L-9,12 C2,8 14,-6 21,-24Z') + KS('M18,-21 C6,-12 -4,0 -10,11', 1.3) +
    S('M-11,11 L-15,19', 2.4) + S('M-6,21 q3,-4 6,0 t6,0 t6,0', 2),
  // --- monde
  // Citoyen d'Europe : la tour Eiffel
  eiffel:
    F('M-1.5,-24 H1.5 L3,-12 H6 L9,2 H12 L19,22 H9 C8,15 4,11 0,11 C-4,11 -8,15 -9,22 H-19 L-12,2 H-9 L-6,-12 H-3Z') +
    F('M-8.5,-13 H8.5 V-10 H-8.5Z M-14,1 H14 V4 H-14Z') + KS('M-3,-6 L3,0 M3,-6 L-3,0', 1.2),
  // Grand Voyageur : l'avion
  plane: F('M0,-24 C3,-24 3,-18 3,-14 V-4 L22,6 V10 L3,4 V14 L9,19 V22 L0,20 L-9,22 V19 L-3,14 V4 L-22,10 V6 L-3,-4 V-14 C-3,-18 -3,-24 0,-24Z'),
  // Ami des Bêtes (chiens et chats) : la tête de chat
  cat:
    F('M-20,-20 L-11,-9 C-5,-12 5,-12 11,-9 L20,-20 L21,2 C21,14 12,21 0,21 C-12,21 -21,14 -21,2Z') +
    K('M-12,0 C-10,-4 -5,-4 -4,0 C-5,3 -10,3 -12,0Z M12,0 C10,-4 5,-4 4,0 C5,3 10,3 12,0Z M-2.5,6 H2.5 L0,9Z') +
    KS('M-6,11 L-17,9 M-6,13 L-16,15 M6,11 L17,9 M6,13 L16,15', 1.2),
  // Barman Légendaire (boissons) : le cocktail et son olive
  cocktail:
    F('M-20,-16 H20 L2,3 V17 H9 V21 H-9 V17 H-2 V3Z') + S('M14,-24 L9,-16', 2) + KS('M9,-16 L4,-8', 1.6) + CK(4, -8, 4) + CF(4, -8, 1.5),
  // Roi du Marché (terroir) : le panier garni
  panier:
    S('M-14,-2 C-14,-21 14,-21 14,-2', 3) + CF(-8, -5, 5.5) + CF(4, -6, 6) + F('M4,-11 C6,-17 11,-18 13,-15 C10,-13 7,-11 4,-11Z') +
    F('M-22,-2 H22 L17,22 H-17Z') + KS('M-20,6 H20 M-19,14 H19 M-8,-2 L-6,22 M8,-2 L6,22', 1.6),
  // Explorateur (nature) : les jumelles
  binoculars:
    F('M-18,-16 H-5 V6 H-18Z M5,-16 H18 V6 H5Z M-5,-9 H5 V-1 H-5Z') + CF(-11.5, 10, 10) + CF(11.5, 10, 10) +
    CK(-11.5, 10, 5.5) + CK(11.5, 10, 5.5) + KS('M-18,-11 H-5 M5,-11 H18', 1.4),
  // Arche de Noé (animaux) : l'arche sous l'arc-en-ciel
  ark:
    S('M-22,0 A22,22 0 0 1 22,0', 2) + S('M-18.5,0 A18.5,18.5 0 0 1 18.5,0', 1.6) +
    F('M-16,-6 L0,-15 L16,-6Z M-12,-6 H12 V5 H-12Z M-24,4 H24 L17,18 H-17Z') + K('M-8,-3 H-3 V1 H-8Z M3,-3 H8 V1 H3Z') + KS('M-20,10 H20', 1.6),
  // Chef Étoilé (nourriture) : la fourchette, le couteau, l'étoile
  cutlery:
    S('M-15,-22 V-13 C-15,-8 -5,-8 -5,-13 V-22 M-10,-22 V-11', 2.4) + S('M-10,-8 V22', 3.6) +
    F('M8,-22 C16,-18 16,-4 12,0 H8Z') + S('M10,0 V22', 3.6) + at(0, 13, 1, F(star(5, 5.5, 2.3))),
  // Pilote de Légende (voitures) : la voiture de sport
  car:
    F('M-24,8 V1 C-24,-3 -19,-5 -13,-5 L-5,-13 H7 L15,-5 C20,-5 24,-3 24,1 V8Z') + K('M-11,-5 L-5,-10 H-0.5 V-5Z M2,-5 V-10 H6 L11,-5Z') +
    CK(-13, 9, 7.6) + CK(13, 9, 7.6) + CF(-13, 9, 5.8) + CF(13, 9, 5.8) + CK(-13, 9, 2) + CK(13, 9, 2),
  // Tour du Monde (lieux) : la montgolfière
  balloon:
    F('M0,-24 C12,-24 18,-15 18,-7 C18,2 8,8 5,12 H-5 C-8,8 -18,2 -18,-7 C-18,-15 -12,-24 0,-24Z') +
    KS('M0,-24 C-8,-16 -8,0 -3,12 M0,-24 C8,-16 8,0 3,12 M-18,-7 H18', 1.6) + S('M-5,12 L-4,17 M5,12 L4,17', 1.4) + F('M-5.5,17 H5.5 V23 H-5.5Z'),
  // --- sport
  // Special One (entraîneurs) : le tableau tactique
  tactics:
    F('M-17,-18 H17 V22 H-17Z') + F('M-7,-23 H7 V-15 H-7Z') + KS('M-7,-15 H7', 1.4) +
    KS('M-12,-11 L-6,-5 M-6,-11 L-12,-5', 2.2) + `<circle cx="7" cy="13" r="3.6" stroke="${NOIR}" stroke-width="2.2"/>` +
    KS('M-9,0 C-6,12 4,4 8,-6 M3,-5 L8,-6 L9,-1', 1.8),
  // Président d'Honneur (clubs) : l'écharpe du club
  scarf: rot(-28,
    F('M-19,-7 H19 V7 H-19Z') + K('M-12,-7 H-7 V7 H-12Z M-2.5,-7 H2.5 V7 H-2.5Z M7,-7 H12 V7 H7Z') +
    S('M-19,-5 H-24 M-19,-1.7 H-24 M-19,1.7 H-24 M-19,5 H-24 M19,-5 H24 M19,-1.7 H24 M19,1.7 H24 M19,5 H24', 1.5)),
  // Quarterback de Légende (football américain) : le casque et sa grille
  fbhelmet:
    F('M-18,6 C-19,-10 -8,-20 4,-20 C14,-20 20,-12 20,-4 L19,2 H6 L3,12 H-12 C-16,12 -18,10 -18,6Z') + CK(-4, 0, 3.2) +
    KS('M-6,-19 C2,-21 10,-19 14,-14', 2.2) + S('M9,-2 H24 M9,6 H23 M17,-2 V13 L8,13', 2.4),
  // Roi du Home Run (baseball) : la batte et la balle
  batball:
    F('M-19,19 L-16,22 L14,-6 C19,-11 22,-17 20,-20 C17,-22 11,-19 6,-14Z') + CF(-19.5, 21, 3) +
    CF(12, 12, 7.5) + KS('M7,7 C9.5,10 9.5,14 7,17 M17,7 C14.5,10 14.5,14 17,17', 1.3),
  // Roi de la Patinoire (hockey) : les crosses croisées, le palet
  hockey:
    S('M-16,-23 L5,13 C6,15 8,16 11,16 H18', 3.6) + KS('M16,-23 L-5,13 C-6,15 -8,16 -11,16 H-18', 7) + S('M16,-23 L-5,13 C-6,15 -8,16 -11,16 H-18', 3.6) +
    EF(0, 20, 7.5, 3.4),
  // Sensei (judo) : le nœud de la ceinture
  obi:
    S('M-24,-6 H24', 7) + KS('M-3,-2 L-13,21 H-6 L1,0Z M3,-2 L13,21 H6 L-1,0Z', 2.4) + F('M-3,-2 L-13,21 H-6 L1,0Z M3,-2 L13,21 H6 L-1,0Z') +
    KS('M0,-12.5 L6.5,-6 L0,0.5 L-6.5,-6Z', 2.6) + F('M0,-12.5 L6.5,-6 L0,0.5 L-6.5,-6Z') + KS('M-12,17 H-6.5 M6.5,17 H12', 1.6),
  // Roi du Nordique (ski de fond) : les skis croisés, le flocon
  skis:
    S('M-18,22 L15,-13 C17,-16 20,-17 22,-15', 3.6) + KS('M18,22 L-15,-13 C-17,-16 -20,-17 -22,-15', 7) + S('M18,22 L-15,-13 C-17,-16 -20,-17 -22,-15', 3.6) +
    at(0, -17, 1, S('M0,-6 V6 M-5.2,-3 L5.2,3 M-5.2,3 L5.2,-3', 1.8)),
  // Note Parfaite (gymnastique) : le 10
  ten: S('M-18,-10 L-11,-17 V17', 3.8) + `<ellipse cx="8" cy="0" rx="9" ry="17" stroke-width="3.8"/>` + at(20, -19, 1, F(star(4, 5, 1.3))) + S('M-17,22 H17', 2),
  // Loup de Mer (aviron) : les avirons croisés
  oars:
    rot(-35, S('M0,-24 V4', 3) + F('M0,2 C5,4 6,10 5,22 C3,25 -3,25 -5,22 C-6,10 -5,4 0,2Z')) +
    rot(35, KS('M0,-24 V4', 6.5) + S('M0,-24 V4', 3) + F('M0,2 C5,4 6,10 5,22 C3,25 -3,25 -5,22 C-6,10 -5,4 0,2Z')),
  // Cavalier d'Or (hippisme) : le fer à cheval
  horseshoe:
    S('M-13,-21 L-16,-2 C-18,14 -8,21 0,21 C8,21 18,14 16,-2 L13,-21', 7) +
    CK(-14.6, -13, 1.5) + CK(-16.2, -2, 1.5) + CK(-12.5, 11, 1.5) + CK(14.6, -13, 1.5) + CK(16.2, -2, 1.5) + CK(12.5, 11, 1.5),
  // Chasseur de Trophées : la coupe
  trophy:
    F('M-12,-20 H12 V-7 C12,3 6,8 0,8 C-6,8 -12,3 -12,-7Z M-3,8 H3 V14 H-3Z M-10,14 H10 V22 H-10Z') +
    S('M-12,-15 H-18 C-21,-15 -20,-4 -11,-1 M12,-15 H18 C21,-15 20,-4 11,-1', 2.6) + at(0, -7, 1, K(star(5, 5.5, 2.4))),
  // Ballon d'Or (foot) : le ballon qui rayonne
  goldball:
    CF(0, 3, 18) +
    at(0, 3, 1,
      K(poly(5, 6.5)) +
      [0, 1, 2, 3, 4].map((i) => rot(72 * i, KS('M0,-6.5 V-12', 1.6) + at(0, -16.5, 1, K(poly(5, 5, 90))))).join('')) +
    S('M0,-24 V-19.5 M-14,-20 L-11,-16.5 M14,-20 L11,-16.5 M-22,-8 L-18,-6 M22,-8 L18,-6', 2.4),
  // Esprit d'Équipe (sports collectifs) : trois coéquipiers
  team:
    CF(-14, -12, 5) + F('M-23,10 C-23,-2 -5,-2 -5,10Z') + CF(14, -12, 5) + F('M5,10 C5,-2 23,-2 23,10Z') +
    CK(0, -9, 8) + KS('M-11,14 C-11,1 11,1 11,14Z', 3) + CF(0, -9, 6) + F('M-11,14 C-11,1 11,1 11,14Z') + S('M-22,20 H22', 3),
  // Roi de la Raquette : le volant de badminton
  shuttle:
    F('M-6,12 L-15,-20 H15 L6,12Z') + KS('M-2.5,12 L-6,-20 M2.5,12 L6,-20', 1.4) + KS('M-11,-6 H11', 1.8) +
    KS('M-7,12 H7', 2.4) + F('M-7,12 H7 C7,22 -7,22 -7,12Z'),
  // Invaincu (combat) : les bras levés
  victory:
    CF(0, -13, 5) + F('M-6,-6 H6 L5,10 H-5Z') + S('M-5,-4 L-13,-11 L-15,-22 M5,-4 L13,-11 L15,-22', 4) + S('M-3,10 L-7,23 M3,10 L7,23', 4.4),
  // Champion des Pilotes (sports mécaniques) : le podium
  podium:
    F('M-8,-3 H8 V22 H-8Z M-24,5 H-9 V22 H-24Z M9,11 H24 V22 H9Z') + KS('M-2,3 L1,1 V12', 2) + at(0, -14, 1, F(star(5, 7.5, 3.2))),
  // Olympien : la torche
  torch: F('M-10,-6 H10 L6,1 H-6Z') + F('M-5,2 H5 L2.5,23 H-2.5Z') + KS('M-4,8 H4', 1.6) + at(0, -14, 0.42, F(FLAMME)),
  // Roi de la Glisse (sports d'hiver) : le snowboard dans la pente
  surf:
    S('M-24,18 C-14,14 0,16 10,10 C16,6 20,4 24,4', 2.2) + CF(17, 14, 1.6) + CF(21, 11, 1.2) + CF(13, 17, 1.2) +
    rot(-25, F('M-22,-5 C-25,-5 -25,5 -22,5 H22 C25,5 25,-5 22,-5Z') + K('M-11,-5 H-5 V5 H-11Z M5,-5 H11 V5 H5Z'), 0, -4),
  // Œil de Lynx (précision) : la cible et la flèche
  bullseye:
    CS(-3, 4, 18, 2.6) + CS(-3, 4, 11, 2.6) + CF(-3, 4, 4.5) + KS('M-3,4 L17,-16', 6) + S('M-3,4 L17,-16', 2.6) +
    F('M14,-13 L13,-23 L18,-18Z M14,-13 L24,-12 L19,-17Z'),
  // Homme de l'Ombre (coulisses) : le sifflet
  whistle: S('M-17,8 C-25,-2 -20,-16 -8,-22', 1.8) + F('M-4,-9 H23 V-1 H6Z') + CF(-6, 5, 13) + CK(-6, 5, 4) + KS('M14,-9 V-5', 1.6),
  // --- pop culture
  // Maître Jedi (Star Wars) : le sabre laser
  lightsaber: rot(40,
    `<path d="M-5,-24 C-5,-27 5,-27 5,-24 V7 H-5Z" fill="currentColor" fill-opacity=".28" stroke="none"/>` +
    F('M-2.2,-23 C-2.2,-25 2.2,-25 2.2,-23 V7 H-2.2Z') + F('M-5,6 H5 V9 H-5Z M-3.6,9 H3.6 V24 H-3.6Z') + KS('M-3.6,13 H3.6 M-3.6,16.5 H3.6', 1.2)),
  // Élu des Sagas (fantasy) : l'anneau
  onering:
    F('M-20,4 A20,13 0 1 0 20,4 A20,13 0 1 0 -20,4Z') + K('M-14,2 A14,8 0 1 0 14,2 A14,8 0 1 0 -14,2Z') +
    KS('M-15,10 C-8,14 8,14 15,10', 1) + at(17, -15, 1, F(star(4, 6, 1.6))),
  // Il était une fois (Disney classiques) : le château de conte
  castle:
    F('M-9,-6 L0,-24 L9,-6Z M-8,-6 H8 V22 H-8Z M-21,22 V-2 H-13 V22Z M13,22 V-2 H21 V22Z M-22,-2 L-17,-16 L-12,-2Z M12,-2 L17,-16 L22,-2Z M-13,22 V6 H-8 V22Z M8,22 V6 H13 V22Z') +
    K('M-4,22 V14 C-4,9 4,9 4,14 V22Z M-1.5,-1 H1.5 V4 H-1.5Z M-18,4 H-16 V8 H-18Z M16,4 H18 V8 H16Z'),
  // Vers l'infini et au-delà (Pixar) : l'infini, l'étoile
  infinity: S('M0,2 C-6,-7 -21,-9 -21,2 C-21,13 -6,11 0,2 C6,-7 21,-9 21,2 C21,13 6,11 0,2Z', 3.8) + at(0, -15, 1, F(star(5, 7, 3))),
  // Roi de l'Animation : le crayon magique
  pencil:
    rot(45, F('M-4.5,-22 H4.5 V12 L0,22 L-4.5,12Z') + K('M-4.5,12 H4.5 L0,22Z') + F('M-1.6,18.4 H1.6 L0,22Z') + KS('M-4.5,-16 H4.5', 1.8)) +
    at(-14, -14, 1, F(star(4, 6, 1.6))) + at(15, 15, 1, F(star(4, 4.5, 1.2))) + at(-19, 2, 1, F(star(4, 3.5, 1))),
  // Survivant (horreur) : le masque de hockey
  hockeymask:
    F('M0,-23 C12,-23 18,-12 17,2 C16,14 9,22 0,22 C-9,22 -16,14 -17,2 C-18,-12 -12,-23 0,-23Z') +
    K('M-12,-5 C-10,-9 -4,-9 -3,-4 C-5,-1 -10,-1 -12,-5Z M12,-5 C10,-9 4,-9 3,-4 C5,-1 10,-1 12,-5Z') +
    CK(-4, 8, 1.4) + CK(4, 8, 1.4) + CK(0, 13, 1.4) + CK(-8, 13, 1.4) + CK(8, 13, 1.4) + CK(-4, 17, 1.4) + CK(4, 17, 1.4) +
    KS('M-10,-17 L-7,-13 L-4,-17 M10,-17 L7,-13 L4,-17', 1.6),
  // Voyageur des Étoiles (SF) : la soucoupe volante
  ufo:
    `<path d="M-8,10 L-17,24 H17 L8,10Z" fill="currentColor" fill-opacity=".3" stroke="none"/>` +
    F('M-10,0 C-10,-14 10,-14 10,0Z') + K('M-5,-7 C-3,-10 3,-10 5,-7Z') + EF(0, 4, 24, 7) +
    CK(-14, 5, 1.8) + CK(-5, 6.5, 1.8) + CK(5, 6.5, 1.8) + CK(14, 5, 1.8),
  // Aventurier (blockbusters) : le chapeau et le fouet
  fedora:
    F('M-24,4 C-20,0 -16,0 -14,0 L-12,-16 C-9,-21 -4,-19 0,-16 C4,-19 9,-21 12,-16 L14,0 C16,0 20,0 24,4 C18,9 -18,9 -24,4Z') +
    KS('M-13.5,-5 H13.5', 3.4) + S('M-22,20 C-10,12 6,22 17,15 C21,12 19,9 15,11', 2),
  // Agent Double Zéro (espions) : le pistolet au silencieux
  pistol:
    F('M-20,-12 H14 V-4 H-2 L-3,0 C-4,4 -7,5 -10,3 L-14,18 C-15,21 -20,21 -22,18 L-17,-4 H-20Z M14,-11 H24 V-5 H14Z') +
    S('M-3,-1 C-3,6 -8,7 -9,2', 1.8) + KS('M-18,-8 H12', 1.2),
  // Le Parrain (gangsters) : la rose
  rose:
    S('M0,0 C-1,8 1,14 0,24', 2.6) + F('M0,10 C6,4 14,6 16,8 C10,12 4,13 0,10Z M0,15 C-6,10 -13,12 -15,14 C-9,18 -4,18 0,15Z') +
    F('M0,-22 C8,-22 12,-16 12,-10 C12,-3 6,0 0,0 C-6,0 -12,-3 -12,-10 C-12,-16 -8,-22 0,-22Z') +
    KS('M-6,-14 C-4,-18 4,-18 6,-13 C4,-9 -2,-9 -3,-12 M-12,-10 C-8,-5 8,-5 12,-10', 1.6),
  // Palme d'Or (grands classiques) : la palme
  palme: palme(),
  // César d'Honneur (cinéma français) : le clap
  clapper:
    rot(-14, F('M-20,-15 H20 V-8 H-20Z') + K('M-14,-15 L-9,-8 H-5 L-10,-15Z M-2,-15 L3,-8 H7 L2,-15Z M10,-15 L15,-8 H19 L14,-15Z'), -20, -7) +
    F('M-20,-5 H20 V21 H-20Z') + K('M-14,-5 L-10,1 H-6 L-10,-5Z M-2,-5 L2,1 H6 L2,-5Z M10,-5 L14,1 H18 L14,-5Z') +
    KS('M-20,2.5 H20', 1.6) + KS('M-14,9 H4 M-14,15 H10', 1.6),
  // Roi de la Comédie (comédies françaises) : le masque qui rit
  comedy:
    F('M-18,-18 C-6,-22 6,-22 18,-18 C20,-2 14,18 0,22 C-14,18 -20,-2 -18,-18Z') +
    K('M-13,-5 Q-8.5,-12 -4,-5Z M13,-5 Q8.5,-12 4,-5Z M-11,5 Q0,19 11,5 Q0,10 -11,5Z') + KS('M-13,-11 Q-8.5,-15 -4,-12 M13,-11 Q8.5,-15 4,-12', 1.4),
  // Rire Enregistré (sitcoms) : le canapé
  sofa:
    F('M-18,-6 C-18,-14 18,-14 18,-6 V3 H-18Z M-24,-1 C-24,-6 -16,-6 -16,-1 V16 H-24Z M16,-1 C16,-6 24,-6 24,-1 V16 H16Z M-16,4 H16 V16 H-16Z') +
    KS('M-16,4 H16 M0,4 V15 M-16,0 V16 M16,0 V16', 1.6) + S('M-21,16 V21 M21,16 V21', 3),
  // Reine du Lycée (séries ados) : le diadème
  tiara:
    F('M-22,12 C-12,6 12,6 22,12 L20,17 C10,12 -10,12 -20,17Z M-17,10 L-13,-4 L-7,8 L0,-16 L7,8 L13,-4 L17,10Z') +
    CK(0, -1, 3.2) + CF(-13, -8, 2.3) + CF(13, -8, 2.3) + CF(0, -20, 2.7),
  // Enfant de Disney Channel : la baguette magique
  wand:
    S('M-20,22 L5,-3', 3.4) + at(10, -8, 1, F(star(5, 11, 4.6))) + at(-8, -16, 1, F(star(4, 4.5, 1.2))) + at(20, 10, 1, F(star(4, 4, 1.1))) + at(-17, 2, 1, F(star(4, 3.5, 1))),
  // Commissaire (polars) : la pipe
  pipe:
    S('M3,7 C-6,7 -14,3 -23,-1', 4) + F('M2,-5 H18 V5 C18,13 13,17 10,17 C6,17 2,13 2,5Z') + KS('M2,-1.5 H18', 1.6) +
    S('M9,-9 C5,-13 13,-16 9,-21', 2) + S('M15,-10 C12,-13 19,-16 16,-20', 1.6),
  // Heisenberg (crime) : le chapeau et les lunettes
  porkpie:
    F('M-22,-3 C-22,-6 -15,-7 -12,-7 V-17 C-12,-22 12,-22 12,-17 V-7 C15,-7 22,-6 22,-3 C22,0 -22,0 -22,-3Z') + KS('M-12,-10 H12', 2.6) +
    S('M-16,7 H-3 V13 C-3,17 -16,17 -16,13Z M3,7 H16 V13 C16,17 3,17 3,13Z', 2.4) + S('M-3,9 H3', 2),
  // Showrunner (drames) : la chaise de réalisateur
  dirchair:
    S('M-14,-22 V4 M14,-22 V4', 2.6) + F('M-14,-20 H14 V-10 H-14Z') + S('M-19,-4 H-10 M10,-4 H19', 2.4) + F('M-16,2 H16 V6 H-16Z') +
    S('M-13,6 L13,22 M13,6 L-13,22', 2.6) + S('M-17,22 H-10 M10,22 H17', 2.6),
  // Voyageur du Temps (SF) : le sablier
  hourglass:
    F('M-14,-22 H14 V-19 H-14Z M-14,19 H14 V22 H-14Z') +
    S('M-11,-19 C-11,-8 -2,-4 -2,0 C-2,4 -11,8 -11,19 M11,-19 C11,-8 2,-4 2,0 C2,4 11,8 11,19', 2.6) +
    F('M-8,-13 H8 C6,-7 2,-3 0,-1 C-2,-3 -6,-7 -8,-13Z M0,4 L-8,17 H8Z') + S('M0,-1 V9', 1.2),
  // Justicier (super-héros) : le loup
  domino:
    F('M-24,-6 C-18,-12 -8,-10 0,-6 C8,-10 18,-12 24,-6 C24,4 16,10 8,8 C4,7 2,4 0,4 C-2,4 -4,7 -8,8 C-16,10 -24,4 -24,-6Z') +
    K('M-16,-3 C-13,-7 -7,-6 -5,-1 C-8,2 -14,1 -16,-3Z M16,-3 C13,-7 7,-6 5,-1 C8,2 14,1 16,-3Z') + S('M-24,-4 L-23,8 M24,-4 L23,8', 1.6),
  // Roi des Sept Couronnes (fantasy) : la couronne à sept pointes
  crown7:
    F('M-22,16 L-21,-8 L-17.5,0 L-14,-12 L-10.5,0 L-7,-14 L-3.5,0 L0,-18 L3.5,0 L7,-14 L10.5,0 L14,-12 L17.5,0 L21,-8 L22,16Z') +
    KS('M-21.5,6 H21.5', 2) + CK(-11, 11, 1.8) + CK(0, 11, 1.8) + CK(11, 11, 1.8) +
    [[-21, -11], [-14, -15], [-7, -17], [0, -21], [7, -17], [14, -15], [21, -11]].map(([x, y]) => CF(x, y, 1.8)).join(''),
  // Chasseur de Vampires : la chauve-souris devant la pleine lune
  vampbat:
    CF(0, 0, 21) +
    K('M0,-4 L-2.5,-10 L-4,-3 C-9,-11 -18,-12 -24,-5 C-19,-3 -18,2 -17,6 C-13,2 -9,3 -7,7 C-5,4 -2,5 0,10 C2,5 5,4 7,7 C9,3 13,2 17,6 C18,2 19,-3 24,-5 C18,-12 9,-11 4,-3 L2.5,-10Z'),
  // Conquérant (séries historiques) : le drakkar
  drakkar:
    S('M0,-24 V6', 2.4) + F('M-14,-20 C-6,-18 6,-18 14,-20 L15,1 C6,-1 -6,-1 -15,1Z') + K('M-15,-12 C-6,-14 6,-14 15,-12 V-8 C6,-10 -6,-10 -15,-8Z') +
    F('M-23,5 C-17,18 17,18 22,5Z') + S('M21,6 C26,-3 21,-12 15,-10', 3) + S('M-22,6 C-25,0 -23,-6 -18,-6', 3) +
    CK(-13, 9, 2.6) + CK(-4.5, 10, 2.6) + CK(4.5, 10, 2.6) + CK(13, 9, 2.6),
  // Nostalgique (séries 80-90) : la cassette vidéo
  vhs:
    `<rect x="-23" y="-15" width="46" height="30" rx="2.5" fill="currentColor" stroke="none"/>` + K('M-14,-8 H14 V5 H-14Z') +
    CF(-6.5, -1.5, 4) + CF(6.5, -1.5, 4) + CK(-6.5, -1.5, 1.4) + CK(6.5, -1.5, 1.4) + KS('M-17,10 H17', 1.6),
  // Roi Arthur (séries françaises) : l'épée dans le rocher
  excalibur:
    F('M-2.6,-12 H2.6 V9 H-2.6Z') + F('M-21,22 L-17,10 L-8,5 L7,6 L16,10 L20,22Z') + KS('M-8,14 L-3,18 M8,12 L11,17', 1.6) + KS('M-6,6 H6', 1.8) +
    F('M-11,-15 H11 V-11 H-11Z') + S('M0,-15 V-20', 3.6) + CF(0, -22.5, 2.6) + S('M-17,-21 L-13,-18 M17,-21 L13,-18', 2),
  // D'oh ! (Simpson) : le donut
  donut:
    CF(0, 0, 22) + KS('M-17,-2 C-15,-14 -4,-19 6,-17 C14,-15 19,-8 18,0 C19,4 15,6 14,3 C12,9 6,12 0,11 C-6,12 -10,9 -12,5 C-14,8 -18,6 -17,-2Z', 2) +
    CK(0, 0, 6.5) + KS('M-11,-10 L-8,-12 M4,-13 L7,-11 M10,-4 L13,-6 M-13,-1 L-12,-5 M-4,-15 L-1,-15 M7,5 L10,6 M-8,7 L-5,8', 1.6),
  // That's All Folks (cartoons) : l'enclume qui tombe
  anvil:
    F('M-23,-8 H14 C20,-8 24,-5 24,-2 H14 V3 C10,5 7,8 7,12 H11 V18 H-11 V12 H-7 C-7,8 -10,4 -16,2 C-20,0 -23,-4 -23,-8Z') +
    S('M-13,-23 V-14 M-3,-24 V-14 M7,-23 V-14', 2) + S('M-19,22 H-13 M13,22 H19', 2),
  // Enfant du Câble (Cartoon Network / Nickelodeon) : la tache de slime
  splat:
    F('M-22,-4 C-22,-17 -11,-22 0,-21 C11,-22 22,-17 22,-4 V0 C22,4 17,4 17,0 V-1 C17,-3 13,-3 13,0 V14 C13,19 7,19 7,14 V3 C7,1 3,1 3,3 V6 C3,10 -3,10 -3,6 V2 C-3,0 -8,0 -8,2 V18 C-8,23 -14,23 -14,18 V2 C-14,0 -18,0 -18,2 V4 C-18,8 -22,8 -22,4Z') +
    KS('M-15,-13 C-12,-16 -8,-17 -5,-17', 2) + CF(19, 12, 2.2),
  // Club Dorothée (dessins animés français) : les ballons
  balloons:
    S('M-9,2 C-8,10 -2,14 0,22 M10,0 C9,10 2,14 0,22 M0,9 V22', 1.4) +
    EF(-10, -8, 8, 10) + EF(10, -10, 8, 10) + F('M-12,2 H-8 L-10,-1Z M8,0 H12 L10,-3Z') +
    `<ellipse cx="0" cy="-2" rx="8.5" ry="10.5" fill="${NOIR}" stroke="${NOIR}" stroke-width="3"/>` + EF(0, -2, 8.5, 10.5) + F('M-2,9 H2 L0,6Z') +
    KS('M-5,-8 C-5,-10 -3,-12 -1,-12', 1.4),
  // Rêveur (animation japonaise) : le nuage et les étoiles
  cloud:
    F('M-18,13 C-25,13 -25,2 -18,1 C-18,-8 -8,-12 -2,-6 C2,-14 15,-12 15,-2 C23,-2 24,13 16,13Z') +
    at(-13, -16, 1, F(star(4, 4.5, 1.2))) + at(19, -15, 1, F(star(5, 5, 2))) + at(4, 20, 1, F(star(4, 3.5, 1))),
  // Vétéran de l'Animé : la tête de robot géant, l'antenne en V
  mecha:
    F('M-21,-22 L-2,-9 H2 L21,-22 L4,-6 H-4Z') + F('M-13,-7 H13 V8 L8,20 H-8 L-13,8Z') + CF(-15, 2, 3.5) + CF(15, 2, 3.5) +
    K('M-9,-1 H9 V8 L5,15 H-5 L-9,8Z') + F('M-7.5,1 L-2,3.5 L-7.5,5Z M7.5,1 L2,3.5 L7.5,5Z') + KS('M-13,-7 H13', 1.6) + S('M-2.5,10 H2.5 M-2,13 H2', 1.4),
  // Senpai (romance) : la fleur de cerisier
  sakura:
    [0, 72, 144, 216, 288].map((a) => rot(a, F('M0,-4 C-7,-9 -9,-18 -4,-22 L0,-19 L4,-22 C9,-18 7,-9 0,-4Z'))).join('') +
    CK(0, 0, 4.5) + [0, 72, 144, 216, 288].map((a) => rot(a + 36, CF(0, -6, 1.2))).join(''),
  // Survivant des Ténèbres (dark fantasy) : le corbeau
  raven:
    F('M-22,-8 L-12,-10 C-10,-16 -2,-18 2,-14 C10,-10 14,-2 22,4 L16,4 L22,12 L10,8 C6,12 0,13 -4,12 L-2,20 L-4,20 L-7,13 C-10,11 -12,6 -12,0 C-12,-4 -14,-6 -22,-8Z') +
    CK(-6, -12, 1.6) + KS('M-6,-2 C0,2 8,4 14,6', 1.6) + S('M-12,21 H10', 2),
  // Cinéphile (films) : la bobine
  reel: CF(0, 0, 21) + [0, 60, 120, 180, 240, 300].map((a) => rot(a, CK(0, -11.5, 4.8))).join('') + CK(0, 0, 2.6),
  // Binge-Watcher (séries) : la télécommande
  remote: rot(-20,
    `<rect x="-9" y="-23" width="18" height="46" rx="5" fill="currentColor" stroke="none"/>` + CK(0, -16, 2.6) + K('M-3,-8 L4.5,-4 L-3,0Z') +
    CK(-4, 8, 1.8) + CK(4, 8, 1.8) + CK(-4, 14, 1.8) + CK(4, 14, 1.8)),
  // Âme d'Enfant (dessins animés) : l'ourson
  teddy:
    CF(-13, -12, 7) + CF(13, -12, 7) + CK(-13, -12, 3) + CK(13, -12, 3) + CF(0, 3, 18) + CK(-6, -2, 2.2) + CK(6, -2, 2.2) +
    K('M-7,10 a7,5.5 0 1 0 14,0 a7,5.5 0 1 0 -14,0Z') + CF(0, 7.5, 2.4) + KS('M0,9.5 V12', 1.2),
  // Otaku Suprême (anime) : l'onigiri
  onigiri:
    F('M0,-21 C5,-21 22,9 20,15 C18,21 -18,21 -20,15 C-22,9 -5,-21 0,-21Z') + K('M-9,7 H9 V19.8 H-9Z') +
    CK(-5, -3, 1.6) + CK(5, -3, 1.6) + KS('M-2,0.5 Q0,2.5 2,0.5', 1.2),
  // Roi du PAF (télé) : le vieux poste
  tv:
    S('M-6,-10 L-14,-23 M4,-10 L12,-23', 2) + `<rect x="-22" y="-11" width="44" height="29" rx="3" fill="currentColor" stroke="none"/>` +
    K('M-18,-7 H9 V14 H-18Z') + CK(15.5, -2, 2.6) + CK(15.5, 7, 2.6) + at(-4.5, 3.5, 1, F(star(4, 5, 1.3))) + S('M-15,18 L-17,23 M15,18 L17,23', 2.4),
};

// Les « Légende du … » (un thème entier) : le symbole du thème dans une couronne de laurier.
Object.assign(SYMBOLES, {
  laurelpad: laurier(SYMBOLES.gamepad),
  laurelglobe: laurier(SYMBOLES.globe),
  laurelmedal: laurier(CF(0, 8, 13) + F('M-10,-22 L-4,-4 H4 L10,-22 H4 L0,-11 L-4,-22Z') + at(0, 8, 1, K(star(5, 8, 3.4)))),
  laurelstar: laurier(F(star(5, 23, 10))),
});

/** Titre unique (id de src/core/uniqueTitles.ts) → symbole. Même table que le labo 048 (data.ts, champ sym). */
export const TITLE_SYM: Record<string, string> = {
  'radiant': 'sunburst',
  'hokage': 'leaf',
  'maitre-pokemon': 'ball',
  'challenger': 'crown',
  'maitre-des-pals': 'paw',
  'souverain-de-teyvat': 'compass',
  'elu-des-douze': 'egg',
  'maitre-des-cieux': 'crystal',
  'super-plombier': 'mushroom',
  'trophee-de-diamant': 'gem',
  'empereur-mage': 'clover',
  'maitre-du-bankai': 'katana',
  'pilier': 'flame',
  'grand-detective': 'magnifier',
  'super-saiyan': 'spikes',
  'mage-de-rang-s': 'magiccircle',
  'demon-blanc': 'oni',
  'petit-geant': 'volley',
  'maitre-du-nen': 'spiral',
  'legende-dinazuma': 'bolt',
  'stand-requiem': 'arrow',
  'maitre-du-territoire': 'torii',
  'titan-originel': 'rampart',
  'symbole-de-la-paix': 'smile',
  'roi-des-pirates': 'strawhat',
  'roi-des-demons': 'horns',
  'princesse-de-la-lune': 'crescent',
  'monarque-des-ombres': 'daggers',
  'roi-a-lil-ecarlate': 'eye',
  'conquerant-de-laincrad': 'sword',
  'maitre-des-duels': 'cards',
  'legende-de-metropolis': 'skyline',
  'elu-de-poudlard': 'glasses',
  'avenger': 'starshield',
  'disque-de-diamant': 'vinyl',
  'single-de-diamant': 'note',
  'victoire-de-la-musique': 'mic',
  'grammy-winner': 'gramophone',
  'oscar': 'statuette',
  'champion-poids-lourds': 'glove',
  'icone-de-wrestlemania': 'belt',
  'champion-ufc': 'octagon',
  'mvp': 'gamepad',
  'soulier-dor': 'boot',
  'maestro': 'soccer',
  'catenaccio': 'shield',
  'trophee-yachine': 'keeper',
  'roi-des-pistes': 'snowflake',
  'champion-paralympique': 'wheelchair',
  'roi-du-stade': 'track',
  'maillot-jaune': 'jersey',
  'maitre-des-bassins': 'waves',
  'grand-maitre': 'king',
  'maitre-du-green': 'golf',
  'grand-chelem': 'racket',
  'nba-hall-of-famer': 'basket',
  'lexpert': 'goal',
  'all-black': 'rugby',
  'roi-du-filet': 'net',
  'roi-de-monaco': 'flag',
  'roi-du-paddock': 'helmet',
  'pilote-tout-terrain': 'tire',
  'roi-du-cretace': 'dino',
  'scarabee-dor': 'beetle',
  'seigneur-de-la-faune': 'antlers',
  'seigneur-des-cieux': 'bird',
  'souverain-des-marais': 'snake',
  'seigneur-des-abysses': 'fish',
  'maitre-de-la-chataigne': 'burr',
  'citoyen-du-monde': 'globe',
  'globetrotteur': 'pin',
  'poseidon': 'trident',
  'legende-de-lunesco': 'temple',
  'tresor-de-la-planete': 'mountains',
  'roi-du-sucre': 'cupcake',
  'fin-gourmet': 'cloche',
  'meilleur-ouvrier-de-france': 'toque',
  'gourmand-ultime': 'burger',
  'esprit-de-la-foret': 'kodama',
  'legende-du-mans': 'stopwatch',
  'roi-de-lautobahn': 'speedo',
  'route-66': 'route66',
  'drift-king': 'drift',
  // (17/12) titres des thèmes refaits
  'porteur-de-la-triforce': 'triforce',
  'legende-de-nintendo': 'cartridge',
  'dompteur-de-monstres': 'claws',
  'plus-rapide-que-le-son': 'speedring',
  'guerrier-de-la-lumiere': 'lightcrystal',
  'elu-de-la-prophetie': 'staff',
  'roi-de-larene': 'phonecrown',
  'pionnier-de-lastral': 'startrain',
  'proxy-legendaire': 'headphones',
  'champion-dazeroth': 'axe',
  'roi-du-poing-de-fer': 'fist',
  'maitre-de-la-fatalite': 'skull',
  'roi-des-combattants': 'versus',
  'roi-de-vice-city': 'palm',
  'chef-de-rainbow': 'gasmask',
  'top-1': 'parachute',
  'spartan-delite': 'visor',
  'doom-slayer': 'crosshair',
  'gardien-du-multivers': 'cape',
  'seigneur-delden': 'bonfire',
  'enfant-de-dragon': 'dragon',
  'maitre-du-jeu': 'd20',
  'dernier-survivant': 'flashlight',
  'as-de-la-plateforme': 'platforms',
  'dieu-de-la-guerre': 'spartan',
  'maitre-assassin': 'hood',
  'big-boss': 'cardboard',
  'roi-de-larcade': 'joystick',
  'ballon-dor-virtuel': 'pixelball',
  'roi-du-bitume': 'wheel',
  'empereur-supreme': 'orb',
  'maire-de-la-ville': 'citykey',
  'maitre-des-blocs': 'cube',
  'esprit-independant': 'pixelheart',
  'conteur-dhistoires': 'quill',
  'legende-du-gaming': 'laurelpad',
  'citoyen-d-europe': 'eiffel',
  'grand-voyageur': 'plane',
  'ami-des-betes': 'cat',
  'barman-legendaire': 'cocktail',
  'roi-du-marche': 'panier',
  'explorateur': 'binoculars',
  'arche-de-noe': 'ark',
  'chef-etoile': 'cutlery',
  'pilote-de-legende': 'car',
  'tour-du-monde': 'balloon',
  'maitre-du-monde': 'laurelglobe',
  'special-one': 'tactics',
  'president-d-honneur': 'scarf',
  'quarterback-de-legende': 'fbhelmet',
  'roi-du-home-run': 'batball',
  'roi-de-la-patinoire': 'hockey',
  'sensei': 'obi',
  'roi-du-nordique': 'skis',
  'note-parfaite': 'ten',
  'loup-de-mer': 'oars',
  'cavalier-d-or': 'horseshoe',
  'chasseur-de-trophees': 'trophy',
  'ballon-d-or': 'goldball',
  'esprit-d-equipe': 'team',
  'roi-de-la-raquette': 'shuttle',
  'invaincu': 'victory',
  'champion-des-pilotes': 'podium',
  'olympien': 'torch',
  'roi-de-la-glisse': 'surf',
  'oeil-de-lynx': 'bullseye',
  'homme-de-l-ombre': 'whistle',
  'legende-du-sport': 'laurelmedal',
  'maitre-jedi': 'lightsaber',
  'elu-des-sagas': 'onering',
  'il-etait-une-fois': 'castle',
  'vers-l-infini': 'infinity',
  'roi-de-l-animation': 'pencil',
  'survivant': 'hockeymask',
  'voyageur-des-etoiles': 'ufo',
  'aventurier': 'fedora',
  'agent-double-zero': 'pistol',
  'le-parrain': 'rose',
  'palme-d-or': 'palme',
  'cesar-d-honneur': 'clapper',
  'roi-de-la-comedie': 'comedy',
  'rire-enregistre': 'sofa',
  'reine-du-lycee': 'tiara',
  'enfant-de-disney-channel': 'wand',
  'commissaire': 'pipe',
  'heisenberg': 'porkpie',
  'showrunner': 'dirchair',
  'voyageur-du-temps': 'hourglass',
  'justicier': 'domino',
  'roi-des-sept-couronnes': 'crown7',
  'chasseur-de-vampires': 'vampbat',
  'conquerant': 'drakkar',
  'nostalgique': 'vhs',
  'roi-arthur': 'excalibur',
  'd-oh': 'donut',
  'that-s-all-folks': 'anvil',
  'enfant-du-cable': 'splat',
  'club-dorothee': 'balloons',
  'reveur': 'cloud',
  'veteran-de-l-anime': 'mecha',
  'senpai': 'sakura',
  'survivant-des-tenebres': 'raven',
  'cinephile': 'reel',
  'binge-watcher': 'remote',
  'ame-d-enfant': 'teddy',
  'otaku-supreme': 'onigiri',
  'roi-du-paf': 'tv',
  'legende-de-la-pop': 'laurelstar',
};

/** (16/12, Hugo) insigne pas encore dessiné (nouveaux titres des thèmes refaits) : un « ? » en attendant le vrai symbole */
const MYSTERE = S('M-9,-9 C-9,-20 9,-20 9,-9 C9,-2 0,-1 0,7', 3.6) + CF(0, 17, 3);
/** Médaillon d'un titre unique, dans sa teinte (`tint` de uniqueTitles.ts). `px` : taille (sinon 100 % du parent). */
export const titleBadge = (id: string, tint: string, px?: number, cls = 'bd'): string =>
  medaillon(SYMBOLES[TITLE_SYM[id]] ?? MYSTERE, tint, px, cls);
