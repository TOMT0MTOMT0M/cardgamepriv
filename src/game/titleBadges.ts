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
};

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
};

/** (16/12, Hugo) insigne pas encore dessiné (nouveaux titres des thèmes refaits) : un « ? » en attendant le vrai symbole */
const MYSTERE = S('M-9,-9 C-9,-20 9,-20 9,-9 C9,-2 0,-1 0,7', 3.6) + CF(0, 17, 3);
/** Médaillon d'un titre unique, dans sa teinte (`tint` de uniqueTitles.ts). `px` : taille (sinon 100 % du parent). */
export const titleBadge = (id: string, tint: string, px?: number, cls = 'bd'): string =>
  medaillon(SYMBOLES[TITLE_SYM[id]] ?? MYSTERE, tint, px, cls);
