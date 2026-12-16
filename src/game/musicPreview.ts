import { lang, t as tr } from '../core/i18n';
import { siteUrl } from '../core/siteRoot';
import { DUR } from '../core/motion';
import type { MusicPreview } from './musicPreviews.data';
import { catalogEntry, subthemeById } from '../core/sets/themes';
import type { Shell } from './shell';
import type { ViewerScene } from './scenes/viewer';

/**
 * EXTRAIT MUSICAL des cartes Musique 6★ (retours 05/11) — et, depuis les retours de Hugo (10/11), OPENING de l'animé
 * pour les 6★ d'animés : quand une 6★ du bloc Musique (artiste, chanson, album) est
 * révélée à l'ouverture ou regardée dans la visionneuse, son aperçu officiel de 30 s (iTunes, lu depuis Apple) monte en
 * fondu, avec une petite étiquette « ♪ titre — artiste » et un bouton pour couper. Il s'arrête en fondu à la carte
 * suivante ou à la fermeture ; (15/11) tant qu'on reste sur la carte, il tourne en boucle. Rien à précharger : la table (≈ 200 cartes) arrive à la 1re 6★.
 * Muet si le volume du jeu est à 0 ; suit le volume général.
 */
type Tables = { cards: Record<string, MusicPreview>; anime: Record<string, MusicPreview>; cartoon: Record<string, MusicPreview>; cartoonEn: Record<string, MusicPreview>; screen: Record<string, MusicPreview>; ambience: Record<string, MusicPreview>; family: Record<string, MusicPreview> };
let table: Promise<Tables> | null = null;
const load = () =>
  (table ??= import('./musicPreviews.data')
    .then((m) => ({ cards: m.MUSIC_PREVIEWS, anime: m.ANIME_OPENINGS, cartoon: m.CARTOON_THEMES, cartoonEn: m.CARTOON_THEMES_EN, screen: m.SCREEN_THEMES, ambience: m.AMBIENCE_PREVIEWS, family: m.FAMILY_THEMES }))
    .catch(() => ({ cards: {}, anime: {}, cartoon: {}, cartoonEn: {}, screen: {}, ambience: {}, family: {} }) as Tables));

/**
 * (retours Hugo 10/11) Extrait d'une carte : le sien (cartes Musique), sinon — 6★ d'un ANIMÉ — l'opening de son animé,
 * en fond. Berserk (ambiance « Éclipse ») et Yu-Gi-Oh (invocation) gardent leur propre musique : absents de la table.
 * (15/11, Tom) 6★ d'un DESSIN ANIMÉ (Marge Simpson…) : le générique de son dessin animé — la version anglaise dans le
 * jeu en anglais quand elle diffère de la française.
 * (17/11, Hugo) 6★ d'une SÉRIE : son générique ; 6★ d'un FILM : sa musique (Marvel MCU : Avengers d'Alan Silvestri).
 * (20/11, Hugo) 6★ d'un JEU VIDÉO : le thème de son jeu (même table, clé = famille `jv-…`).
 * (24/11, Hugo) 6★ LEAGUE OF LEGENDS (champions et skins, ids `lol-…`) : « Classic Summoner's Rift Pt. 1 » (clé `lol`),
 * pour toutes en attendant des exceptions par lignée ; catcheurs, joueurs et compétitions : par carte (`cards`).
 */
async function previewOf(cardId: string): Promise<MusicPreview | null> {
  const t = await load();
  if (t.cards[cardId]) return t.cards[cardId];
  if (cardId.startsWith('lol-')) return t.screen.lol ?? null;
  const e = catalogEntry(cardId);
  const g = e && subthemeById(e.subthemeId)?.group?.id;
  // (15/12) gros albums Pop : la licence (Fate, Akira…) garde son opening — clé = licence, sinon l'album
  const key = e?.licence ?? e?.subthemeId ?? '';
  let p: MusicPreview | undefined;
  if (g === 'anime') p = t.anime[key];
  else if (g === 'dessins') p = (lang() === 'en' ? t.cartoonEn[key] : undefined) ?? t.cartoon[key];
  else if (g === 'series' || g === 'films' || g === 'tele' || g === 'jeux-video') p = t.screen[key];
  // (15/12, Hugo) sinon la musique de sa FAMILLE (foot → hymne de la Ligue des champions, olympiques → « Parade », CS / Valorant…)
  return p ?? (e ? t.family[e.subthemeId] : undefined) ?? null;
}

/**
 * Morceaux trouvés seulement chez Deezer : leur adresse d'aperçu est signée et expire au bout de quelques heures —
 * on la redemande à l'API publique (JSONP : elle n'autorise pas les appels depuis un autre site), gardée 20 min.
 */
const DEEZER_TTL = 20 * 60_000;
const deezerUrls = new Map<number, { at: number; url: Promise<string | null> }>();
function deezerUrl(id: number): Promise<string | null> {
  const hit = deezerUrls.get(id);
  if (hit && Date.now() - hit.at < DEEZER_TTL) return hit.url;
  const url = new Promise<string | null>((resolve) => {
    const cb = `__dzPreview${id}_${Date.now().toString(36)}`;
    const w = window as unknown as Record<string, unknown>;
    const el = document.createElement('script');
    const end = (v: string | null) => {
      clearTimeout(timer);
      delete w[cb];
      el.remove();
      resolve(v);
    };
    const timer = setTimeout(() => end(null), 6000);
    w[cb] = (d: { preview?: string }) => end(typeof d?.preview === 'string' && d.preview ? d.preview : null);
    el.src = `https://api.deezer.com/track/${id}?output=jsonp&callback=${cb}`;
    el.onerror = () => end(null);
    document.head.append(el);
  });
  deezerUrls.set(id, { at: Date.now(), url });
  void url.then((u) => u || deezerUrls.delete(id));
  return url;
}
/** (15/11) `url` sans « https: » = extrait servi par le site lui-même (public/audio/generiques/, fourni par Tom) */
const isLocal = (u: string) => !!u && !/^https?:/.test(u);
const urlOf = (p: MusicPreview) => (p.url ? Promise.resolve(isLocal(p.url) ? siteUrl(p.url) : p.url) : p.deezer ? deezerUrl(p.deezer) : Promise.resolve(null));

/** À l'ouverture d'un booster : l'adresse Deezer d'une 6★ du booster est demandée pendant la déchirure (pas d'attente à la révélation). */
export function prefetchMusicPreview(cardId: string, rarity: string): void {
  if (rarity !== 'mythic') return;
  void previewOf(cardId).then((p) => {
    if (p && !p.url && p.deezer) void deezerUrl(p.deezer);
  });
}

let audio: HTMLAudioElement | null = null;
let chip: HTMLElement | null = null;
let current = '';
let fadeRaf = 0;
let token = 0;
/** qui a lancé l'extrait : la visionneuse le coupe quand elle se ferme, pas l'ouverture de boosters */
let owner: 'opening' | 'viewer' = 'opening';
/** (v2.0.2, retours de Tom) VOLUME DES EXTRAITS : curseur dans l'étiquette, retenu sur l'appareil (multiplie le volume du jeu) */
const MV_KEY = 'bebou.musicVol';
let musicVol = (() => {
  try {
    const v = Number(localStorage.getItem(MV_KEY));
    return localStorage.getItem(MV_KEY) !== null && Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : 1;
  } catch {
    return 1;
  }
})();
let pvBase = 1;
let ambBase = 1;

function fade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  cancelAnimationFrame(fadeRaf);
  const from = a.volume;
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / ms);
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) fadeRaf = requestAnimationFrame(step);
    else done?.();
  };
  fadeRaf = requestAnimationFrame(step);
}

/**
 * (retours live 6, B5) le lecteur ne recouvre plus la carte : à l'ouverture il prend sa place SOUS le texte de la 6★
 * (`host` = le voile mythique, zone réservée en bas) ; dans la visionneuse, sa zone en haut à gauche (style.css).
 */
/** étiquette « ♪ titre — artiste · extrait » + bouton pour couper */
function makeChip(p: MusicPreview, onClose: () => void, host?: HTMLElement | null): HTMLElement {
  const c = document.createElement('div');
  c.className = host ? 'mp-chip mp-inline' : 'mp-chip';
  c.setAttribute('role', 'status');
  const esc = (s: string) => s.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
  c.innerHTML = `<span class="mp-eq" aria-hidden="true"><i></i><i></i><i></i></span><span class="mp-t"><b>${esc(p.track)}</b> — ${esc(p.artist)}<small>extrait${isLocal(p.url) ? '' : ` · ${p.deezer && !p.url ? 'Deezer' : 'Apple Music'}`}</small></span><input class="mp-vol" type="range" min="0" max="100" step="1" value="${Math.round(musicVol * 100)}" aria-label="${tr('mp.vol')}"><button class="mp-x" aria-label="${tr('mp.mute')}">✕</button>`; // i18n-ok
  const vol = c.querySelector<HTMLInputElement>('.mp-vol')!;
  for (const ev of ['pointerdown', 'touchstart', 'wheel', 'click'] as const) vol.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
  vol.addEventListener('input', () => {
    musicVol = Number(vol.value) / 100;
    try {
      localStorage.setItem(MV_KEY, String(musicVol));
    } catch {
      /* stockage indisponible */
    }
    cancelAnimationFrame(fadeRaf);
    cancelAnimationFrame(ambRaf);
    if (audio) audio.volume = Math.min(1, 0.6 * pvBase * musicVol);
    if (amb) amb.volume = Math.min(1, 0.5 * ambBase * musicVol);
  });
  c.querySelector('.mp-x')!.addEventListener('click', (e) => {
    e.stopPropagation();
    onClose();
  });
  (host ?? document.body).append(c);
  host?.classList.add('has-mp');
  requestAnimationFrame(() => c.classList.add('in'));
  // (24/11, Hugo) graves / médiums / aigus en direct ; sans vrai spectre, l'animation régulière d'avant
  const eq = c.querySelector<HTMLElement>('.mp-eq')!;
  const bars = eq.querySelectorAll<HTMLElement>('i');
  const sm = [0, 0, 0];
  const tick = () => {
    if (!c.isConnected) return;
    const live = readSpectrum();
    eq.classList.toggle('live', live);
    if (live) {
      const v = [musicBands.bass, musicBands.mid, musicBands.treble];
      for (let i = 0; i < 3; i++) {
        sm[i] += (v[i] - sm[i]) * (v[i] > sm[i] ? 0.6 : 0.18);
        bars[i].style.transform = `scaleY(${(0.18 + 0.82 * Math.min(1, sm[i])).toFixed(3)})`;
      }
    } else if (bars[0].style.transform) for (const b of bars) b.style.transform = '';
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return c;
}
function showChip(p: MusicPreview, host?: HTMLElement | null) {
  chip?.remove();
  chip = makeChip(p, () => stopMusicPreview(), host);
}

/** La carte a-t-elle un extrait ? (6★ du bloc Musique trouvée sur iTunes) */
export async function hasMusicPreview(cardId: string, rarity: string): Promise<boolean> {
  if (rarity !== 'mythic') return false;
  return !!(await previewOf(cardId));
}

/** Lance l'extrait de la carte (rien si ce n'est pas une 6★ musique, ou si c'est déjà elle). `volume` : 0..1 du jeu. */
export async function playMusicPreview(cardId: string, rarity: string, volume = 1, by: 'opening' | 'viewer' = 'opening', host?: HTMLElement | null): Promise<void> {
  if (rarity !== 'mythic' || volume <= 0) return;
  owner = by;
  if (current === cardId && audio && !audio.paused) return;
  const my = ++token;
  const p = await previewOf(cardId);
  if (!p || my !== token) return;
  const src = await urlOf(p);
  if (!src || my !== token) return;
  stopMusicPreview(0.2);
  current = cardId;
  const a = new Audio();
  // (13/11) les aperçus Apple autorisent la lecture depuis un autre site (CORS) : on peut en lire le spectre (barres
  // de la visionneuse). Deezer : lecture simple, barres animées sans analyse.
  if (/\.itunes\.apple\.com\//.test(src) || isLocal(p.url)) a.crossOrigin = 'anonymous';
  // (15/11, Tom) cartes Musique : départ au refrain (`start`, fragment #t=) ; openings et génériques : du début
  a.src = p.start ? `${src}#t=${p.start}` : src;
  a.preload = 'auto';
  a.volume = 0;
  audio = a;
  // (15/11, Tom) la musique tourne tant qu'on reste sur la 6★ : fondu de sortie juste avant la fin des 30 s, puis l'extrait
  // repart du début en fondu d'entrée (au 2e tour, l'extrait entier, couplet compris)
  let tail = false;
  a.addEventListener('timeupdate', () => {
    if (audio !== a || tail || !Number.isFinite(a.duration)) return;
    if (a.duration - a.currentTime < DUR.dramatique / 1000) {
      tail = true;
      fade(a, 0, DUR.dramatique);
    }
  });
  a.addEventListener('ended', () => {
    if (audio !== a) return;
    tail = false;
    a.currentTime = 0;
    void a
      .play()
      .then(() => audio === a && fade(a, 0.6 * pvBase * musicVol, DUR.dramatique))
      .catch(() => audio === a && stopMusicPreview(0));
  });
  try {
    await a.play();
  } catch {
    // lecture refusée (pas de geste récent, réseau) : on n'insiste pas
    if (audio === a) stopMusicPreview(0);
    return;
  }
  if (audio !== a) return void a.pause();
  tapSpectrum(a);
  stopAmbience(0.4); // l'extrait d'une carte passe devant la musique d'ambiance
  showChip(p, host);
  pvBase = Math.min(1, volume);
  fade(a, 0.6 * pvBase * musicVol, 1400);
}

// ───────────────────────────────────────────── musique d'AMBIANCE d'une ouverture (Éclipse — game/eclipse.ts)
/**
 * Contrairement à l'extrait d'une carte, elle n'est pas coupée d'une carte à l'autre : elle court en fond du sachet
 * descellé jusqu'à la fin du booster (le jeu appelle `stopAmbience`), ou jusqu'au bout de ses 30 s. Son propre lecteur,
 * sa propre étiquette (en haut à gauche). `fadeInS` : montée en fondu, calée sur l'animation qui l'accompagne.
 */
let amb: HTMLAudioElement | null = null;
let ambChip: HTMLElement | null = null;
let ambKey = '';
let ambTok = 0;
let ambRaf = 0;
function ambFade(a: HTMLAudioElement, to: number, ms: number, done?: () => void) {
  cancelAnimationFrame(ambRaf);
  const from = a.volume;
  const t0 = performance.now();
  const step = (t: number) => {
    const k = Math.min(1, (t - t0) / Math.max(1, ms));
    a.volume = Math.max(0, Math.min(1, from + (to - from) * k));
    if (k < 1) ambRaf = requestAnimationFrame(step);
    else done?.();
  };
  ambRaf = requestAnimationFrame(step);
}
export async function playAmbience(key: string, volume = 1, fadeInS = 1.4): Promise<void> {
  if (volume <= 0 || (ambKey === key && amb && !amb.paused)) return;
  const my = ++ambTok;
  const p = (await load()).ambience[key];
  if (!p || my !== ambTok) return;
  const src = await urlOf(p);
  if (!src || my !== ambTok) return;
  stopAmbience(0);
  const mine = ++ambTok;
  ambKey = key;
  const a = (amb = new Audio(src));
  a.preload = 'auto';
  a.volume = 0;
  a.addEventListener('ended', () => amb === a && stopAmbience(0));
  try {
    await a.play();
  } catch {
    // lecture refusée (pas de geste récent, réseau) : on n'insiste pas
    if (amb === a) stopAmbience(0);
    return;
  }
  if (amb !== a || mine !== ambTok) return void a.pause();
  ambChip?.remove();
  ambChip = makeChip(p, () => stopAmbience());
  ambBase = Math.min(1, volume);
  ambFade(a, 0.5 * ambBase * musicVol, fadeInS * 1000);
}
/** L'adresse de la musique d'ambiance est demandée d'avance (sachet encore fermé) : pas d'attente au moment de la lancer. */
export function prefetchAmbience(key: string): void {
  void load().then((t) => {
    const p = t.ambience[key];
    if (p && !p.url && p.deezer) void deezerUrl(p.deezer);
  });
}
/** Coupe la musique d'ambiance en fondu (`fadeS` secondes). */
export function stopAmbience(fadeS = 0.6): void {
  ambTok++;
  ambKey = '';
  const a = amb;
  amb = null;
  const c = ambChip;
  ambChip = null;
  if (c) {
    c.classList.remove('in');
    setTimeout(() => c.remove(), 400);
  }
  if (!a) return;
  if (fadeS <= 0) {
    cancelAnimationFrame(ambRaf);
    a.pause();
    return;
  }
  ambFade(a, 0, fadeS * 1000, () => a.pause());
}

/** Coupe l'extrait en fondu (`fadeS` secondes). */
/** (audit 12/11, E3-09) extrait arrêté ET rendu : sans cela l'élément audio gardait son tampon jusqu'au ramasse-miettes */
function release(a: HTMLAudioElement) {
  a.pause();
  try {
    a.removeAttribute('src');
    a.load();
  } catch {
    /* rien */
  }
}

// ───────────────────────────────────────────── (13/11, retours Hugo) SPECTRE pour les barres de la visionneuse
/**
 * Le son de l'extrait n'est PAS détourné : on écoute une copie du flux (`captureStream`, Chrome / Firefox / Android)
 * dans un contexte d'analyse à part, sans sortie. Safari, Deezer, contexte audio pas encore autorisé : pas de spectre,
 * `musicLevels` anime alors les barres sur un battement régulier (≈ 118 bpm) — jamais de silence ni de coupure.
 */
let anCtx: AudioContext | null = null;
let an: { el: HTMLAudioElement; node: AnalyserNode; bins: Uint8Array<ArrayBuffer> } | null = null;
function tapSpectrum(a: HTMLAudioElement) {
  an = null;
  if (!a.crossOrigin) return;
  const cap = (a as HTMLAudioElement & { captureStream?(): MediaStream; mozCaptureStream?(): MediaStream }).captureStream?.bind(a) ?? (a as HTMLAudioElement & { mozCaptureStream?(): MediaStream }).mozCaptureStream?.bind(a);
  if (!cap || typeof AudioContext === 'undefined') return;
  const hook = () => {
    try {
      if (audio !== a || an?.el === a) return;
      const stream = cap();
      if (!stream.getAudioTracks().length) return;
      anCtx ??= new AudioContext();
      void anCtx.resume().catch(() => undefined);
      const node = anCtx.createAnalyser();
      // (24/11) 512 : ≈ 86 Hz par case — les graves (grosse caisse, basse) ont leurs propres barres
      node.fftSize = 512;
      node.smoothingTimeConstant = 0.72;
      anCtx.createMediaStreamSource(stream).connect(node);
      an = { el: a, node, bins: new Uint8Array(node.frequencyBinCount) };
    } catch {
      an = null;
    }
  };
  hook();
  if (!an) a.addEventListener('playing', hook, { once: true });
}
/**
 * (24/11, Hugo) BANDES du spectre réel de l'extrait, 0..1 : graves (40–260 Hz), médiums (300–2 000 Hz), aigus
 * (4–12 kHz) et `kick` = coup de graves au-dessus de leur moyenne récente (grosse caisse). `live` = vrai spectre lu ;
 * sinon (Safari, Deezer, contexte audio pas encore autorisé) tout reste à 0 : rien ne réagit à un faux signal.
 */
export const musicBands = { bass: 0, mid: 0, treble: 0, kick: 0, live: false };
let bandsAt = -1, bassAvg = 0;
function band(bins: Uint8Array, hz: number, lo: number, hi: number): number {
  const f0 = Math.max(1, Math.floor(lo / hz)), f1 = Math.min(bins.length - 1, Math.ceil(hi / hz));
  let s = 0;
  for (let f = f0; f <= f1; f++) s += bins[f];
  return f1 >= f0 ? s / (f1 - f0 + 1) / 255 : 0;
}
/** lit le spectre une fois par image (la visionneuse et l'étiquette le partagent) ; false si pas de vrai spectre */
function readSpectrum(): boolean {
  const a = audio;
  const now = performance.now();
  if (now - bandsAt < 8) return musicBands.live;
  const dt = bandsAt < 0 ? 0 : Math.min(0.1, (now - bandsAt) / 1000);
  bandsAt = now;
  musicBands.live = false;
  if (!a || a.paused || !an || an.el !== a || !anCtx) {
    musicBands.bass = musicBands.mid = musicBands.treble = musicBands.kick = 0;
    return false;
  }
  an.node.getByteFrequencyData(an.bins);
  let sum = 0;
  for (let i = 0; i < an.bins.length; i++) sum += an.bins[i];
  if (sum <= 0) return false;
  const hz = anCtx.sampleRate / an.node.fftSize;
  const bass = band(an.bins, hz, 40, 260);
  musicBands.bass = bass;
  musicBands.mid = band(an.bins, hz, 300, 2000);
  // les aigus d'un aperçu compressé sont faibles : remis à l'échelle
  musicBands.treble = Math.min(1, band(an.bins, hz, 4000, 12000) * 2.4);
  bassAvg += (bass - bassAvg) * (1 - Math.exp(-dt * 2.5));
  musicBands.kick = Math.max(0, Math.min(1, (bass - bassAvg) * 4.5));
  musicBands.live = true;
  return true;
}

/** un extrait joue (avec sa courbe de volume, 0..1) : la visionneuse montre ses barres */
export function musicLevel(): number {
  const a = audio;
  return a && !a.paused ? Math.min(1, a.volume / 0.6) : 0;
}
/**
 * Remplit `out` (N barres, 0..1) : le spectre de l'extrait en cours, graves au centre, aigus vers les bords (en miroir),
 * ou un battement de repli. Retourne false si rien ne joue.
 */
export function musicLevels(out: Float32Array, t: number): boolean {
  const a = audio;
  if (!a || a.paused) return false;
  const n = out.length, half = n / 2;
  const live = readSpectrum();
  if (live && an) {
    // 2/3 bas du spectre (au-delà : presque rien dans un aperçu compressé), répartis comme l'oreille : une case par
    // barre dans les graves, de plus en plus larges vers les aigus — chaque barre a au moins sa case, aucune en double
    const nb = Math.floor(an.bins.length * 0.66), span = nb - 1 - half;
    const at = (k: number) => 1 + k + Math.floor(span * Math.pow(k / half, 2.2));
    for (let k = 0; k < half; k++) {
      const f0 = at(k), f1 = at(k + 1);
      let m = 0;
      for (let f = f0; f < f1 && f < nb; f++) m = Math.max(m, an.bins[f]);
      // les aigus, toujours plus faibles, un peu relevés pour que les bords vivent aussi
      const v = Math.min(1, Math.pow(m / 255, 1.6) * (0.85 + (0.55 * k) / half));
      out[half - 1 - k] = v;
      out[half + k] = v;
    }
  }
  if (!live) {
    const beat = Math.pow(Math.max(0, Math.cos(((t * 118) / 60) * Math.PI)), 6);
    for (let k = 0; k < half; k++) {
      const w = 0.25 + 0.2 * Math.sin(t * (2.1 + k * 0.37) + k * 1.7) + 0.15 * Math.sin(t * (5.3 + k * 0.11) + k);
      const v = Math.max(0.04, Math.min(1, (w + beat * (0.55 - k * 0.012)) * (1 - k / (half * 1.4))));
      out[half - 1 - k] = v;
      out[half + k] = v;
    }
  }
  return true;
}

export function stopMusicPreview(fadeS = 0.6): void {
  token++;
  current = '';
  const a = audio;
  audio = null;
  const c = chip;
  chip = null;
  if (c) {
    c.parentElement?.classList.remove('has-mp');
    c.classList.remove('in');
    setTimeout(() => c.remove(), 400);
  }
  if (!a) return;
  if (fadeS <= 0) return release(a);
  fade(a, 0, fadeS * 1000, () => release(a));
}

/**
 * Visionneuse (collection, gros tirages, échanges…) : une 6★ musique ouverte lance son extrait, une autre carte le
 * coupe, et la visionneuse qui se ferme (une autre scène, ou aucune) aussi.
 */
export function withMusicPreview(shell: Shell, viewer: ViewerScene): ViewerScene {
  const show = viewer.show.bind(viewer);
  viewer.show = async (cardId, rarityId, opts) => {
    const r = show(cardId, rarityId, opts);
    if (await hasMusicPreview(cardId, rarityId)) void playMusicPreview(cardId, rarityId, shell.sfx.volume, 'viewer');
    else if (owner === 'viewer') stopMusicPreview(0.3);
    return r;
  };
  const showScene = shell.show.bind(shell);
  shell.show = (key) => {
    if (key !== 'viewer' && owner === 'viewer' && current) stopMusicPreview(0.4);
    showScene(key);
  };
  return viewer;
}
