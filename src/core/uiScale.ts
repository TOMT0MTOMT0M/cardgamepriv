/**
 * (18/12, Hugo) TAILLE DU TEXTE : réglage du joueur, au téléphone seulement (Profil › Paramètres › Affichage).
 * Tout le jeu est écrit en px : on grossit l'interface entière comme le réglage « taille d'affichage » du téléphone,
 * en déclarant une page plus étroite (`<meta name="viewport" content="width=…">`) que le navigateur agrandit pour
 * remplir l'écran. Textes, boutons, marges, vh et éléments fixes grossissent ensemble : aucune mise en page à reprendre.
 * La 3D garde sa finesse : `scale3d()` remonte d'autant sa définition (shell.ts). Mémorisé sur l'appareil
 * (`bebou.texte`) ; appliqué avant le premier affichage par le script de jeu/index.html (même calcul).
 */
const KEY = 'bebou.texte';
export const TEXT_SIZES = { n: 1, l: 1.12, xl: 1.25 } as const;
export type TextSize = keyof typeof TEXT_SIZES;

const coarse = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
/** le réglage existe sur cet appareil (téléphone, tablette) ; sur ordinateur, le zoom du navigateur (Ctrl +) fait déjà ça */
export const textSizeDispo = (): boolean => coarse();

export function textSizePref(): TextSize {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'l' || v === 'xl' ? v : 'n';
  } catch {
    return 'n';
  }
}

/** agrandissement en cours (1 = normal) */
export const textScale = (): number => (textSizeDispo() ? TEXT_SIZES[textSizePref()] : 1);

/** largeur de l'écran dans l'orientation courante, en px CSS « normaux » (indépendante du réglage déjà appliqué) */
function screenWidth(): number {
  const a = screen.width, b = screen.height;
  return window.innerHeight >= window.innerWidth ? Math.min(a, b) : Math.max(a, b);
}

const BASE = 'initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content';
/** pose la largeur de page qui correspond au réglage */
export function applyTextSize(): void {
  const m = document.querySelector<HTMLMetaElement>('meta[name=viewport]');
  if (!m) return;
  const k = textScale();
  m.content = k === 1 ? `width=device-width, ${BASE}` : `width=${Math.round(screenWidth() / k)}, ${BASE.replace('initial-scale=1', `initial-scale=${k}`)}`;
}

const listeners = new Set<() => void>();
export function onTextSizeChange(f: () => void): () => void {
  listeners.add(f);
  return () => listeners.delete(f);
}

export function setTextSizePref(v: TextSize): void {
  try {
    if (v === 'n') localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, v);
  } catch {
    /* stockage bloqué : réglage pour la session seulement */
  }
  applyTextSize();
  for (const f of listeners) f();
  // la page change de largeur : les vues et la 3D se recalent comme après une rotation
  requestAnimationFrame(() => window.dispatchEvent(new Event('resize')));
}

let wired = false;
/** au démarrage : recale la largeur à chaque rotation de l'écran */
export function initTextSize(): void {
  if (wired) return;
  wired = true;
  applyTextSize();
  window.addEventListener('orientationchange', () => setTimeout(applyTextSize, 250));
}
