import { WebGPURenderer, NeutralToneMapping, SRGBColorSpace } from 'three/webgpu';

export type Backend = 'webgpu' | 'webgl';
export type DprMode = 'auto' | '1' | '1.5' | '2' | 'native';

const LS_BACKEND = 'cardlab.backend';
const LS_DPR = 'cardlab.dpr';
const LS_QUALITY = 'cardlab.quality';

export function preferredBackend(): Backend {
  const q = new URLSearchParams(location.search).get('backend');
  if (q === 'webgl' || q === 'webgpu') return q;
  try {
    const v = localStorage.getItem(LS_BACKEND);
    if (v === 'webgl' || v === 'webgpu') return v;
  } catch {
    /* ignore */
  }
  return 'webgpu';
}

export function setPreferredBackend(b: Backend) {
  try {
    localStorage.setItem(LS_BACKEND, b);
  } catch {
    /* ignore */
  }
}

export function isTouch(): boolean {
  return matchMedia('(pointer: coarse)').matches;
}

export function preferredDpr(): DprMode {
  try {
    const v = localStorage.getItem(LS_DPR) as DprMode | null;
    if (v && ['auto', '1', '1.5', '2', 'native'].includes(v)) return v;
  } catch {
    /* ignore */
  }
  return 'auto';
}

export function savePref(key: 'dpr' | 'quality', v: string) {
  try {
    localStorage.setItem(key === 'dpr' ? LS_DPR : LS_QUALITY, v);
  } catch {
    /* ignore */
  }
}

export function preferredQuality(): 'high' | 'mobile' {
  const q = new URLSearchParams(location.search).get('quality');
  if (q === 'mobile' || q === 'high') return q;
  try {
    const v = localStorage.getItem(LS_QUALITY);
    if (v === 'mobile' || v === 'high') return v;
  } catch {
    /* ignore */
  }
  return isTouch() ? 'mobile' : 'high';
}

/** DPR effectif, plafonné (2 max sur desktop, 1.5 en preset mobile — le jeu, lui, monte à 2 : voir game/shell.ts). */
export function resolveDpr(mode: DprMode, quality: 'high' | 'mobile'): number {
  const d = window.devicePixelRatio || 1;
  switch (mode) {
    case '1':
      return 1;
    case '1.5':
      return Math.min(d, 1.5);
    case '2':
      return Math.min(d, quality === 'mobile' ? 1.5 : 2);
    case 'native':
      return d;
    default:
      return Math.min(d, quality === 'mobile' ? 1.5 : 2);
  }
}

/**
 * (01/12, retour joueur : face des cartes et sachets invisibles dans Firefox) Le compilateur WGSL de Firefox (naga) refuse un
 * appel dont TOUS les arguments sont des littéraux non typés, `mix( 0.82, 0.38, 0.45 )` ou `smoothstep( 0.0, 0.02, 1.0 )` :
 * « Abstract types may only appear in constant expressions », et le matériau entier n'est pas dessiné. Là seulement,
 * three écrit ses flottants constants typés (`0.82f`) : même valeur f32, même rendu. Autres navigateurs : shader inchangé.
 */
function fixFirefoxConstants(renderer: WebGPURenderer) {
  if (backendName(renderer) !== 'WebGPU' || !/Firefox\//.test(navigator.userAgent)) return;
  type Builder = { generateConst(type: string, value?: unknown): string };
  const backend = renderer.backend as unknown as { createNodeBuilder(...a: unknown[]): Builder };
  const create = backend.createNodeBuilder.bind(backend);
  backend.createNodeBuilder = (...a) => {
    const b = create(...a);
    const gen = b.generateConst.bind(b);
    b.generateConst = (type, value = null) => {
      const out = gen(type, value);
      return type === 'float' && /^-?[\d.]+(e[+-]?\d+)?$/i.test(out) ? `${out}f` : out;
    };
    return b;
  };
}

export async function createRenderer(backend: Backend, opts: { mobile?: boolean; timestamps?: boolean } = {}): Promise<WebGPURenderer> {
  const renderer = new WebGPURenderer({
    antialias: true,
    forceWebGL: backend === 'webgl',
    // requêtes de temps GPU : seulement pour le labo (mesures de 043). (07/11, console de Tom) dans le jeu, en WebGL2,
    // une passe rendue DANS une autre (portail des Merveilles, passes de post-traitement) ouvrait une 2e requête de temps
    // pendant que la 1re était active → « beginQuery: a query is already active » à chaque image (et des requêtes
    // jamais relues qui s'accumulent). Le jeu ne les lisait pas : coupées.
    trackTimestamp: !!opts.timestamps && !opts.mobile,
    powerPreference: 'high-performance',
  });
  await renderer.init();
  fixFirefoxConstants(renderer);
  DEFAULT_LIGHTING.set(renderer, renderer.lighting);
  applyRendererDefaults(renderer);
  return renderer;
}

/** Système d'éclairage d'origine (une expérience peut le remplacer, ex. ClusteredLighting en 026). */
const DEFAULT_LIGHTING = new WeakMap<WebGPURenderer, WebGPURenderer['lighting']>();

/** État par défaut restauré avant chaque expérience. */
export function applyRendererDefaults(renderer: WebGPURenderer) {
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x121110, 1);
  renderer.autoClear = true;
  renderer.shadowMap.enabled = false;
  renderer.shadowMap.transmitted = false;
  const L = DEFAULT_LIGHTING.get(renderer);
  if (L && renderer.lighting !== L) renderer.lighting = L;
}

export function backendName(renderer: WebGPURenderer): string {
  const b = renderer.backend as unknown as { isWebGPUBackend?: boolean };
  return b.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
}

/**
 * Mobile : résolution des calques d'une carte (1 = 768 px de large) calée sur sa taille réelle à l'écran, au lieu d'un
 * facteur fixe trop bas (0,62 → texte et illustration flous à ×2). `screenFrac` = part de la largeur d'écran occupée
 * par la carte au plus grand. Bornée : la mémoire des canvas est limitée sur iPhone.
 */
export function mobileArtScale(cssWidth: number, cssHeight: number, screenFrac: number, max = 0.85, dprMax = 2): number {
  const dpr = Math.min(window.devicePixelRatio || 1, dprMax);
  const px = Math.min(cssWidth, cssHeight * 0.72) * screenFrac * dpr;
  return Math.round(Math.min(max, Math.max(0.6, px / 768)) * 20) / 20;
}
