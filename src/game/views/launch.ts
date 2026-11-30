import '../../core/i18n/fr/game.views.launch'; // (textes de ce module, version anglaise)
import '../launch.css';
import { locale, t as tr } from '../../core/i18n';
import type { Sfx } from '../../core/audio';
import { BUILD_ID } from '../../core/canal';
import { SITE_ROOT } from '../../core/siteRoot';
import type { GameBackend } from '../backend';
import { h, toast } from '../ui';
import { CS, F, medaillon, star } from '../badgeArt';
import { createAventMusic, type AventMusic } from '../aventMusic';
import { hardUpdate } from '../maj';

/**
 * ÉCRAN D'OUVERTURE (07/11) — couvre tout le jeu tant que l'heure posée par `launch:setLaunch` n'est pas passée (le jeu
 * continue de se charger dessous : à l'heure pile, il est prêt), sauf pour l'équipe (admin / modérateur : Tom et Hugo
 * jouent et vérifient avant tout le monde). À zéro : « C'est ouvert », l'écran s'efface.
 *
 * (30/11, v2.1.60) SORTIE DE LA MAJ DE NOËL (V3) — pause de 20 h à 22 h (`launch:planLaunch` pose l'heure à 20 h) :
 * compte à rebours, Pack Télé (booster du moment d'une semaine, son principe et ses taux), nouveaux boosters, nouveaux
 * succès et titres uniques (exemple : « Avenger », Marvel MCU). Neige et musique du calendrier de l'Avent
 * (`aventMusic.ts`, bouton « Musique », retenu sur l'appareil). Pendant la pause, une nouvelle version du site
 * (la V3 mise en ligne avant 22 h) recharge la page toute seule : à l'ouverture, chacun a déjà la V3.
 */

/**
 * Taux par carte (en %) du booster normal et du booster d'événement de la V3 — tirés de src/core/dropRates.ts de la V3
 * (`SLOT_WEIGHTS` / `GUARANTEED_WEIGHTS`, `EVENT_SLOT_WEIGHTS` / `EVENT_GUARANTEED_WEIGHTS` : 4 emplacements + 1 garanti,
 * part = (4 × emplacement + garanti) / 5). Recopiés ici : la version en ligne n'a pas encore les taux d'événement.
 */
const ODDS: Array<[stars: number, hex: string, normal: number, event: number]> = [
  [6, '#ece5d6', 0.5, 2],
  [5, '#d9982a', 2, 4],
  [4, '#b5344f', 7, 10],
  [3, '#4c7cc2', 22.3, 23.4],
  [2, '#6f9a74', 21.6, 21.6],
  [1, '#a39d91', 46.6, 39],
];
/** Durée du Pack Télé (booster du moment, une semaine à partir de l'ouverture) */
const EVENT_DAYS = 7;
/** Exemple de titre unique : « Avenger » (Marvel MCU, `sub:marvel`), insigne du labo 048 (`starshield`) */
const AVENGER = { tint: '#ff8a7a', sym: CS(0, 0, 22, 3) + CS(0, 0, 15, 1.8) + F(star(5, 12, 5)) };
/** Teintes des sachets par thème de la V3 (`EVENT_THEMES` de src/core/events.ts : Télé, Noël, Ciné, Jeux, Foot, Voyage) */
const PACK_TINTS = ['#8d919b', '#c8232c', '#8c1d3f', '#3b3fd8', '#1f5fd0', '#ff5a4d'];
/** Silhouette d'un sachet, bords dentelés en haut et en bas (repère 24 × 34) */
const SACHET = 'M2 3l2.5-2 2.5 2 2.5-2 2.5 2 2.5-2 2.5 2 2.5-2 2.5 2V31l-2.5 2-2.5-2-2.5 2-2.5-2-2.5 2-2.5-2-2.5 2-2.5-2Z';
const MUS_KEY = 'lc-music';
const VERSION_EVERY = 60_000;

export function createLaunchGate(backend: GameBackend, getSfx: () => Sfx | null = () => null) {
  let el: HTMLElement | null = null;
  let timer = 0;
  let verTimer = 0;
  let snowRaf = 0;
  let music: AventMusic | null = null;
  let target = 0;
  const parts: Record<string, string> = {};
  const two = (n: number) => String(n).padStart(2, '0');
  const pct = (n: number) => `${n.toLocaleString(locale(), { maximumFractionDigits: 1 })} %`;
  const day = (ms: number) => new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(ms);
  const hour = (ms: number) => new Intl.DateTimeFormat(locale(), { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(ms).replace(':', ' h ');
  const when = (ms: number) => `${day(ms)} · ${hour(ms)}`;

  const shouldShow = () => {
    const s = backend.state;
    const at = s.launch?.launchAt ?? 0;
    return s.mode === 'online' && at > Date.now() && !s.user?.staff;
  };

  const tv = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M17 6l7 8 7-8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><rect x="5" y="14" width="38" height="26" rx="5" fill="none" stroke="currentColor" stroke-width="2.4"/><rect x="10" y="19" width="22" height="16" rx="2.5" fill="currentColor" fill-opacity=".22"/><circle cx="37.5" cy="22" r="1.9" fill="currentColor"/><circle cx="37.5" cy="29" r="1.9" fill="currentColor"/><path d="M13 44h22" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`;

  function mount() {
    el = h('div', 'lc lc-noel');
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'lc-nt');
    const rows = ODDS.map(
      ([n, hex, a, b]) =>
        `<tr style="--st:${hex}"><th scope="row"><span class="lc-star">${n}★</span></th><td>${pct(a)}</td><td><b>${pct(b)}</b>${b > a ? '<i aria-hidden="true">▲</i>' : ''}</td></tr>`,
    ).join('');
    el.innerHTML = `<canvas class="lc-snow" aria-hidden="true"></canvas>
      <i class="lc-scan" aria-hidden="true"></i>
      <div class="lc-in">
        <div class="lc-logo" aria-hidden="true">${tr('boot.logo')}</div>
        <p class="lc-kick">${tr('launch.kick')}</p>
        <h1 class="lc-nt" id="lc-nt">${tr('launch.title')}</h1>
        <p class="lc-k">${tr('launch.reopen')}</p>
        <div class="lc-time" role="timer" aria-live="off"><span class="lc-a"></span><i class="lc-u"></i><span class="lc-b"></span><small class="lc-c"></small></div>
        <p class="lc-when"></p>
        <p class="lc-pause">${tr('launch.pause')}</p>
        <button class="lc-mus" type="button"></button>

        <section class="lc-card lc-tv" aria-labelledby="lc-tv-t">
          <header class="lc-tv-h">
            <span class="lc-tv-ic">${tv}</span>
            <div>
              <p class="lc-tag">${tr('launch.tvTag', { n: EVENT_DAYS })}</p>
              <h2 id="lc-tv-t">${tr('launch.tvT')}</h2>
            </div>
          </header>
          <p class="lc-tv-d"></p>
          <ol class="lc-rules">
            <li><b>${tr('launch.tvR1')}</b><span>${tr('launch.tvR1d')}</span></li>
            <li><b>${tr('launch.tvR2')}</b><span>${tr('launch.tvR2d')}</span></li>
            <li><b>${tr('launch.tvR3')}</b><span>${tr('launch.tvR3d')}</span></li>
          </ol>
          <table class="lc-odds">
            <caption>${tr('launch.odds')}</caption>
            <thead><tr><td></td><th scope="col">${tr('launch.oddsN')}</th><th scope="col">${tr('launch.oddsE')}</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
          <p class="lc-foot">${tr('launch.oddsFoot')}</p>
        </section>

        <div class="lc-duo">
          <section class="lc-card">
            <div class="lc-packs" aria-hidden="true">${PACK_TINTS.map((c, i) => `<svg viewBox="0 0 24 34" style="--pk:${c};--i:${i}"><path d="${SACHET}" /><rect x="4" y="12" width="16" height="9" rx="1.5" /></svg>`).join('')}</div>
            <p class="lc-tag">${tr('launch.new')}</p>
            <h2>${tr('launch.pkT')}</h2>
            <p>${tr('launch.pkD')}</p>
          </section>
          <section class="lc-card">
            <div class="lc-lv" aria-hidden="true">${[1, 2, 3, 4, 5].map((n) => `<span style="--n:${n}">${n}</span>`).join('')}</div>
            <p class="lc-tag">${tr('launch.new')}</p>
            <h2>${tr('launch.scT')}</h2>
            <p>${tr('launch.scD')}</p>
          </section>
        </div>

        <section class="lc-card lc-ut" aria-labelledby="lc-ut-t">
          <p class="lc-tag">${tr('launch.utTag')}</p>
          <h2 id="lc-ut-t">${tr('launch.utT')}</h2>
          <p>${tr('launch.utD')}</p>
          <figure class="lc-ut-ex" style="--ut:${AVENGER.tint}">
            <span class="lc-ut-m">${medaillon(AVENGER.sym, AVENGER.tint)}</span>
            <figcaption>
              <small>${tr('launch.utEx')}</small>
              <b>${tr('launch.utExT')}</b>
              <span>${tr('launch.utExS')}</span>
            </figcaption>
          </figure>
          <p class="lc-foot">${tr('launch.utN')}</p>
        </section>

        <p class="lc-more">${tr('launch.more')}</p>
        <button class="lc-staff" type="button">${tr('launch.team')}</button>
      </div>`;
    el.querySelector('.lc-staff')!.addEventListener('click', () => backend.login());
    el.querySelector('.lc-mus')!.addEventListener('click', toggleMusic);
    document.body.append(el);
    const app = document.getElementById('app');
    if (app) app.inert = true;
    requestAnimationFrame(() => el?.classList.add('on'));
    for (const k of Object.keys(parts)) delete parts[k];
    paintMusic();
    if (musicOn()) startMusic();
    startSnow();
    tick();
    timer = window.setInterval(tick, 250);
    verTimer = window.setInterval(() => void checkVersion(), VERSION_EVERY);
  }

  // ── musique du calendrier de l'Avent (part au premier toucher : le navigateur bloque le son avant)
  const musicOn = () => {
    try {
      return localStorage.getItem(MUS_KEY) !== '0';
    } catch {
      return true;
    }
  };
  function startMusic() {
    const sfx = getSfx();
    if (!sfx) return void setTimeout(() => el && musicOn() && !music && startMusic(), 1000); // jeu pas encore prêt
    music ??= createAventMusic(sfx);
    music.start();
  }
  function paintMusic() {
    const b = el?.querySelector<HTMLButtonElement>('.lc-mus');
    if (!b) return;
    const on = musicOn();
    b.setAttribute('aria-pressed', String(on));
    b.classList.toggle('on', on);
    b.innerHTML = `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><path d="M6 12.2V3.4l7-1.6v8.6" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round"/><circle cx="4.4" cy="12.3" r="1.9" fill="currentColor"/><circle cx="11.4" cy="10.6" r="1.9" fill="currentColor"/>${on ? '' : '<path d="M2 2l12 12" stroke="currentColor" stroke-width="1.4"/>'}</svg><span>${tr(on ? 'launch.musOn' : 'launch.musOff')}</span>`;
  }
  function toggleMusic() {
    const on = !musicOn();
    try {
      localStorage.setItem(MUS_KEY, on ? '1' : '0');
    } catch {
      /* stockage indisponible : réglage de la visite */
    }
    if (on) startMusic();
    else music?.stop();
    paintMusic();
  }

  // ── neige : flocons sur un canevas 2D plein écran, seulement tant que l'écran est là
  function startSnow() {
    const cv = el?.querySelector<HTMLCanvasElement>('.lc-snow');
    const ctx = cv?.getContext('2d');
    if (!cv || !ctx || snowRaf) return;
    // animations réduites (réglage du téléphone) : la neige est posée, immobile
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dpr = Math.min(2, devicePixelRatio || 1);
    let W = 0;
    let H = 0;
    const size = () => {
      W = innerWidth;
      H = innerHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    };
    size();
    addEventListener('resize', size);
    if (still) addEventListener('resize', () => el && requestAnimationFrame(frame));
    const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 2, v: 0.01 + Math.random() * 0.028, w: Math.random() * Math.PI * 2, a: 0.15 + Math.random() * 0.55 }));
    let last = performance.now();
    const frame = (now: number) => {
      if (!el) {
        removeEventListener('resize', size);
        return void (snowRaf = 0);
      }
      snowRaf = still ? 0 : requestAnimationFrame(frame);
      const dt = still ? 0 : Math.min(0.05, (now - last) / 1000);
      last = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = '#fff';
      for (const f of flakes) {
        f.y += f.v * dt * (0.6 + f.r * 0.5);
        f.w += dt * (0.4 + f.r * 0.3);
        if (f.y > 1.03) (f.y = -0.03), (f.x = Math.random());
        ctx.globalAlpha = f.a;
        ctx.beginPath();
        ctx.arc((f.x + Math.sin(f.w) * 0.012) * W, f.y * H, f.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    };
    snowRaf = requestAnimationFrame(frame);
  }

  /** Nouvelle version du site (la V3 mise en ligne pendant la pause) : on recharge tout de suite, une fois par version. */
  async function checkVersion() {
    if (import.meta.env.DEV || !navigator.onLine) return false;
    try {
      const r = await fetch(`${SITE_ROOT}version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return false;
      const v = (await r.json()) as { id?: string };
      if (!v.id || v.id === BUILD_ID) return false;
      const key = `lc-maj-${v.id}`;
      if (sessionStorage.getItem(key)) return false; // déjà rechargé pour cette version : pas de boucle
      sessionStorage.setItem(key, '1');
      void hardUpdate(v.id);
      return true;
    } catch {
      return false;
    }
  }

  function set(cls: string, v: string) {
    if (parts[cls] === v || !el) return;
    parts[cls] = v;
    const n = el.querySelector<HTMLElement>(`.${cls}`)!;
    n.textContent = v;
    // le chiffre qui change entre en douceur (flou → net) ; les autres ne bougent pas
    n.classList.remove('tk');
    void n.offsetWidth;
    n.classList.add('tk');
  }

  function tick() {
    if (!el) return;
    const left = Math.max(0, target - Date.now());
    const s = Math.ceil(left / 1000);
    const d = Math.floor(s / 86400);
    const hh = Math.floor((s % 86400) / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    el.classList.toggle('lc-last', s <= 10 && s > 0);
    if (d > 0) {
      set('lc-a', String(d));
      set('lc-u', 'j');
      set('lc-b', two(hh));
      set('lc-c', `h ${two(mm)}`);
    } else if (hh > 0) {
      set('lc-a', two(hh));
      set('lc-u', 'h');
      set('lc-b', two(mm));
      set('lc-c', two(ss));
    } else {
      set('lc-a', two(mm));
      set('lc-u', ':');
      set('lc-b', two(ss));
      set('lc-c', '');
    }
    const label = d > 0 ? `${d} j ${hh} h ${mm} min` : hh > 0 ? `${hh} h ${mm} min` : `${mm} min ${ss} s`;
    el.querySelector('.lc-time')!.setAttribute('aria-label', tr('launch.reopenIn', { label }));
    if (left <= 0) opened();
  }

  /** l'heure est passée : on le dit, on s'efface (ou on recharge si la V3 est sortie entre-temps) */
  function opened() {
    if (!el) return;
    clearInterval(timer);
    clearInterval(verTimer);
    const gate = el;
    gate.classList.add('lc-open');
    gate.querySelector('.lc-k')!.textContent = tr('launch.open');
    setTimeout(async () => {
      if (await checkVersion()) return;
      el = null;
      music?.stop();
      gate.classList.add('out');
      const app = document.getElementById('app');
      if (app) app.inert = false;
      setTimeout(() => gate.remove(), 700);
      if (!backend.state.user) backend.login();
      else toast(tr('launch.reopened'), 'ok');
    }, 1400);
  }

  function unmount() {
    if (!el) return;
    clearInterval(timer);
    clearInterval(verTimer);
    music?.stop();
    el.remove();
    el = null;
    const app = document.getElementById('app');
    if (app) app.inert = false;
  }

  backend.onChange((s) => {
    const at = s.launch?.launchAt ?? 0;
    if (shouldShow()) {
      target = at;
      if (!el) mount();
      el!.querySelector('.lc-when')!.textContent = when(at);
      el!.querySelector('.lc-tv-d')!.textContent = tr('launch.tvD', { from: hour(at), until: when(at + EVENT_DAYS * 86_400_000) });
    } else if (el && !el.classList.contains('lc-open') && !(at > Date.now() && !s.user?.staff && s.mode === 'online')) {
      // date retirée / avancée, ou un compte équipe vient de se connecter
      unmount();
    }
  });
}
