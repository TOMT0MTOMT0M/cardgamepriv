import { type Ctx, roundRect } from './canvas';
import { BASE_H, BASE_W } from './subjects';
import { FONT_PACK } from '../fonts';

/**
 * (V3, 30/11) DOS UNIQUE « AUTOCOLLANT » — le même pour toutes les cartes du jeu, dans la langue des sachets
 * (core/packSticker.ts) : une encre à plat, des rayures ton sur ton, un filet, et UN autocollant au centre, la pastille
 * noire « Bébou » que portent tous les sachets. La couleur n'est celle d'AUCUN sachet (Gaming noir, Pop orange, Sport
 * jaune, World vert citron, Bébou turquoise, boosters du moment gris / rouge / bordeaux / indigo / bleu / corail) :
 * c'est le papier crème de leurs autocollants, commun à tous. Plus de thème, plus de métal, plus de gravure : une seule
 * toile de couleur, aucun flou, aucun grain.
 */
export const BACK = {
  /** encre du fond (le papier des autocollants) */
  ground: '#fbf4e2',
  /** rayures ton sur ton */
  stripe: '#f1e7cf',
  /** filet du bord */
  line: '#d6c8aa',
  /** pastille de la marque (l'encre des autocollants des sachets) */
  ink: '#141016',
} as const;

const BRAND = 'Bébou'; // i18n-ok (marque)
const BRAND_PX = 150;
/** police de la marque (Matcha World, celle du nom moulé des sachets) : `generateBackArt` repeint le dos à son arrivée */
export const BACK_FONT = `400 ${BRAND_PX}px "Matcha World"`;

/** Peint le dos (repère 768 × 1072). Une seule toile : la couleur. */
export function paintBack(g: Ctx) {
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
  // autocollant : la pastille noire de la marque, avec son ombre portée nette. (30/11, Tom) posée DROITE (avant :
  // légèrement de travers, −0,1 rad)
  g.translate(BASE_W / 2, BASE_H / 2);
  g.font = `400 ${BRAND_PX}px ${FONT_PACK}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = Math.min(600, g.measureText(BRAND).width + 150), h = 236;
  g.fillStyle = 'rgba(60, 44, 20, 0.28)';
  roundRect(g, -w / 2 + 5, -h / 2 + 9, w, h, h / 2);
  g.fill();
  g.fillStyle = BACK.ink;
  roundRect(g, -w / 2, -h / 2, w, h, h / 2);
  g.fill();
  g.fillStyle = BACK.ground;
  g.fillText(BRAND, 0, 8, w - 110);
  g.restore();
}
