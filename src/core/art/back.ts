import { type Ctx, roundRect } from './canvas';
import { BASE_H, BASE_W } from './subjects';

const TAU = Math.PI * 2;

/**
 * (V3, 30/11) DOS UNIQUE « AUTOCOLLANT » — le même pour toutes les cartes, dans la langue des sachets (core/packSticker.ts) :
 * une encre à plat (le turquoise du Bébou pack), des rayures ton sur ton, un filet, et UN autocollant découpé au centre
 * (macaron à l'encre noire, liseré de découpe clair, patte Bébou). Plus de thème, plus de métal, plus de gravure : une
 * seule toile de couleur, aucune police (rien à attendre avant de peindre), aucun flou, aucun grain.
 */
export const BACK = {
  /** encre du fond (le turquoise du Bébou pack) */
  ground: '#10d0d8',
  /** rayures ton sur ton */
  stripe: '#0fc2ca',
  /** filet du bord */
  line: '#0a9aa3',
  /** macaron de l'autocollant (l'encre des autocollants des sachets) */
  ink: '#141016',
  /** liseré de découpe et patte (papier) */
  cut: '#f4f1ea',
} as const;

/** macaron cranté de l'autocollant, centré sur l'origine */
function burst(g: Ctx, r0: number, r1: number, n: number) {
  g.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU, r = i % 2 ? r0 : r1;
    if (i === 0) g.moveTo(r * Math.cos(a), r * Math.sin(a));
    else g.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  g.closePath();
}

/** patte Bébou (un coussinet, quatre doigts), centrée sur l'origine, ≈ 190 de large */
function paw(g: Ctx) {
  g.beginPath();
  g.ellipse(0, 38, 62, 50, 0, 0, TAU);
  for (const [x, y, rot] of [[-72, -22, -0.5], [-28, -68, -0.16], [28, -68, 0.16], [72, -22, 0.5]] as const) {
    g.moveTo(x + 24, y);
    g.ellipse(x, y, 23, 30, rot, 0, TAU);
  }
  g.fill();
}

/** Peint le dos (repère 768 × 1072). Une seule toile : la couleur. */
export function paintBack(g: Ctx) {
  const cx = BASE_W / 2, cy = BASE_H / 2;
  g.save();
  g.fillStyle = BACK.ground;
  g.fillRect(0, 0, BASE_W, BASE_H);
  // rayures diagonales ton sur ton (un seul tracé)
  g.strokeStyle = BACK.stripe;
  g.lineWidth = 34;
  g.beginPath();
  for (let x = -BASE_H; x < BASE_W + 40; x += 96) {
    g.moveTo(x, BASE_H + 20);
    g.lineTo(x + BASE_H + 40, -20);
  }
  g.stroke();
  // filet qui suit le bord
  g.strokeStyle = BACK.line;
  g.lineWidth = 4;
  roundRect(g, 34, 34, BASE_W - 68, BASE_H - 68, 26);
  g.stroke();
  // autocollant : ombre portée nette, liseré de découpe, macaron, patte
  g.translate(cx, cy);
  g.rotate(-0.14);
  g.lineJoin = 'round';
  g.save();
  g.translate(5, 9);
  g.fillStyle = g.strokeStyle = 'rgba(0, 40, 48, 0.32)';
  g.lineWidth = 30;
  burst(g, 172, 206, 14);
  g.fill();
  g.stroke();
  g.restore();
  g.fillStyle = g.strokeStyle = BACK.cut;
  g.lineWidth = 30;
  burst(g, 172, 206, 14);
  g.fill();
  g.stroke();
  g.fillStyle = BACK.ink;
  g.fill();
  g.fillStyle = BACK.cut;
  g.translate(0, 6);
  paw(g);
  g.restore();
}
