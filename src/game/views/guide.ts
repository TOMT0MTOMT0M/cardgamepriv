import { t } from '../../core/i18n';
import '../../core/i18n/fr/game.views.guide'; // (textes de ce module, version anglaise)
import type { GameBackend } from '../backend';
import { closeLayers, closePanels, esc, h, navigate } from '../ui';
import { REFERRAL } from '../../core/referral';

/**
 * VISITE GUIDÉE AUTOMATIQUE (ouverture 07/11) — à la première visite d'un compte, un curseur (flèche à l'ordinateur,
 * doigt au téléphone) fait seul et vite le tour du jeu : réserve, boosters, collection, échanges, jeux, amis, missions.
 * UNE SEULE FOIS par compte (marquée côté serveur dès qu'elle démarre — `users.markGuideSeen`) ; « Passer » à tout
 * moment. `?guide` dans l'adresse la rejoue sans rien marquer (tests, démo) ; `admin:resetGuide` la rend à un joueur.
 * (13/11) TOUR DES NOUVEAUTÉS V2 — même mécanique, pour les joueurs d'avant la V2 (visite guidée déjà vue) : joué
 * d'office une seule fois par compte (`users.markV2TourSeen`), sans « Passer », et il finit sur la page des mises à
 * jour (il remplace l'annonce, announce.ts). `?tourv2` le rejoue sans rien marquer ; `admin:resetV2Tour` le rend.
 */
type Step = {
  /** onglet à toucher d'abord (data-r de la navigation, '' = boutique) */
  nav?: string;
  /** (30/11) bouton à toucher ensuite dans la page (sous-onglet…) : le premier présent de la liste */
  click?: string[];
  /** élément montré (projecteur + curseur) : le premier visible de la liste (téléphone / ordinateur diffèrent) */
  target?: string[];
  label: string;
  text: string;
  /** dernier écran : bouton pour finir */
  end?: boolean;
};

const STEPS = (name: string): Step[] => [
  { label: t('gd.express'), text: t('gd.hello', { name }) },
  { target: ['.me .packs'], label: t('gd.reserve'), text: t('gd.reserveD') },
  { target: ['.packs-row', '.open-btn'], label: t('gd.boosters'), text: t('gd.boostersD') },
  { nav: 'collection', label: t('gd.coll'), text: t('gd.collDb') }, // (v2.1.40) sans les contrats
  { nav: 'echanges', label: t('gd.trades'), text: t('gd.tradesD') },
  { nav: 'jeux', label: t('gd.games'), text: t('gd.gamesD') },
  { nav: 'amis', label: t('gd.friends'), text: t('gd.friendsD', { n: REFERRAL.packs, m: REFERRAL.packs }) },
  { nav: '', target: ['.me .msn-btn', '.me .st-btn'], label: t('gd.daily'), text: t('gd.dailyD') },
  { target: ['.open-btn', '.packs-row'], label: t('gd.yours'), text: t('gd.yoursD'), end: true },
];

/** (13/11) nouveautés et gros changements de la V2 (updates.data.ts, « 14 nov. — Version 2 ») */
const V2_STEPS = (name: string): Step[] => [
  { label: t('gd.v2'), text: t('gd.v2D', { name }) },
  { nav: '', target: ['.ev-pill'], label: t('gd.event'), text: t('gd.eventD') },
  { target: ['.chat-launch', '.nav-dock [data-k="chat"]'], label: t('gd.chat'), text: t('gd.chatD') },
  { nav: 'echanges', target: ['button[role="tab"][data-z="echanges"]'], label: t('gd.simple'), text: t('gd.simpleD') },
  { target: ['button[role="tab"][data-z="acheter"]'], label: t('gd.market'), text: t('gd.marketD') },
  { nav: 'collection', label: t('gd.new'), text: t('gd.newD') },
  { label: t('gd.six'), text: t('gd.sixD') },
  { nav: 'classement', target: ['.lb-boards [data-b="season"]'], label: t('gd.seasons'), text: t('gd.seasonsD') },
  { nav: 'profil', target: ['.nf-box'], label: t('gd.notifs'), text: t('gd.notifsD') },
  { nav: 'maj', label: t('gd.all'), text: t('gd.allD'), end: true },
];

/**
 * (30/11, sortie de la V3) TOUR DES NOUVEAUTÉS V3 — les plus gros changements ET comment s'en servir, pour que les joueurs
 * les moins à l'aise apprennent : chaque bulle reste jusqu'au toucher de « Suivant » (lecture à son rythme).
 */
const V3_STEPS = (name: string): Step[] => [
  { label: t('gd.v3'), text: t('gd.v3D', { name }) },
  { nav: '', target: ['.ev-pill'], label: t('gd.tv'), text: t('gd.tvD') },
  { target: ['.packs-row', '.open-btn'], label: t('gd.packs'), text: t('gd.packsD') },
  { nav: 'succes', target: ['.sc-grid'], label: t('gd.sc'), text: t('gd.scD') },
  { target: ['.sc-op-mark', '.sc-grid'], label: t('gd.op'), text: t('gd.opD') },
  { click: ['.sc-tabs [data-tab="albums"]'], target: ['.ut-sec', '.sc-tabs [data-tab="albums"]'], label: t('gd.ut'), text: t('gd.utD') },
  { nav: 'echanges', click: ['button[role="tab"][data-z="acheter"]'], target: ['button[role="tab"][data-z="acheter"]'], label: t('gd.buy'), text: t('gd.buyD') },
  { target: ['button[role="tab"][data-z="vendre"]'], label: t('gd.sell'), text: t('gd.sellD') },
  { target: ['button[role="tab"][data-z="activite"]'], label: t('gd.act'), text: t('gd.actD') },
  { nav: 'amis', label: t('gd.fr'), text: t('gd.frD') },
  { nav: 'evenement', label: t('gd.av'), text: t('gd.avD') },
  { nav: 'maj', label: t('gd.v3All'), text: t('gd.v3AllD'), end: true },
];

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
const coarse = () => matchMedia('(pointer: coarse)').matches;
const ARROW = '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M4 2.5v17l4.6-4.3 3.1 7 2.9-1.3-3-6.9h6.3z" fill="#fff" stroke="#000" stroke-width="1.4" stroke-linejoin="round"/></svg>';

/** Branchée une fois le jeu affiché : démarre dès que le compte y a droit (et que rien n'est ouvert par-dessus). */
export function armGuide(backend: GameBackend) {
  const forced = new URLSearchParams(location.search).has('guide');
  let started = false;
  let timer = 0;
  const check = () => {
    if (started) return;
    const s = backend.state;
    if (!forced && !(s.mode === 'online' && s.user && !s.user.guideSeen)) return;
    // compte à rebours, fenêtre de connexion ou ouverture d'un booster en cours : on réessaie un peu plus tard
    if (document.querySelector('.lc, .lg-veil') || document.body.classList.contains('opening')) {
      clearTimeout(timer);
      timer = window.setTimeout(check, 1000);
      return;
    }
    started = true;
    if (!forced) void backend.markGuideSeen?.();
    setTimeout(() => void run(STEPS(firstName(s.user?.name)), { skippable: true, go: t('gd.go'), label: t('gd.tour') }), 900);
  };
  backend.onChange(check);
  check();
}

/**
 * (13/11) Tour des nouveautés V2, d'office, une fois : comptes qui ont déjà eu la visite guidée (joueurs d'avant la V2)
 * et pas encore ce tour. Un compte tout neuf a la visite guidée à la place (le serveur marque alors les deux).
 */
export function armV2Tour(backend: GameBackend) {
  const forced = new URLSearchParams(location.search).has('tourv2');
  let started = false;
  let timer = 0;
  const check = () => {
    if (started) return;
    const s = backend.state;
    if (!forced && !(s.mode === 'online' && s.user && s.user.guideSeen && !s.user.v2TourSeen)) return;
    if (document.querySelector('.lc, .lg-veil, .gd') || document.body.classList.contains('opening')) {
      clearTimeout(timer);
      timer = window.setTimeout(check, 1000);
      return;
    }
    started = true;
    if (!forced) void backend.markV2TourSeen?.();
    setTimeout(() => void run(V2_STEPS(firstName(s.user?.name)), { skippable: false, go: t('gd.done'), label: t('gd.v2Tour') }), 900);
  };
  backend.onChange(check);
  check();
}

/**
 * (30/11) Tour des nouveautés V3, d'office, une fois : comptes qui ont déjà eu la visite guidée et pas encore ce tour
 * (`v3TourSeen === false` : un serveur d'avant la V3 ne l'envoie pas, rien n'est forcé). Il remplace celui de la V2 (le
 * serveur marque les deux). Attend la fin de l'écran de sortie (.lc). `?tourv3` le rejoue sans rien marquer (démo comprise).
 */
export function armV3Tour(backend: GameBackend) {
  const forced = new URLSearchParams(location.search).has('tourv3');
  let started = false;
  let timer = 0;
  const check = () => {
    if (started) return;
    const s = backend.state;
    if (!forced && !(s.mode === 'online' && s.user && s.user.guideSeen && s.user.v3TourSeen === false)) return;
    if (document.querySelector('.lc, .lg-veil, .gd') || document.body.classList.contains('opening')) {
      clearTimeout(timer);
      timer = window.setTimeout(check, 1000);
      return;
    }
    started = true;
    // (announce.ts) l'annonce de la V3 ne passe pas devant : le tour finit lui-même sur la page des mises à jour
    document.body.classList.add('gd-run');
    if (!forced) void backend.markV3TourSeen?.();
    setTimeout(() => void run(V3_STEPS(firstName(s.user?.name)), { skippable: false, manual: true, go: t('gd.v3Go'), label: t('gd.v3Tour') }), 900);
  };
  backend.onChange(check);
  check();
}

const firstName = (name?: string) => (name ?? '').replace(/^Bébou\s+/i, '').split(/\s+/)[0] || 'toi';

/** `manual` (30/11, tour V3) : chaque bulle attend le toucher de « Suivant » (ou Entrée / →) au lieu d'avancer seule. */
async function run(steps: Step[], opts: { skippable: boolean; go: string; label: string; manual?: boolean }) {
  closePanels();
  closeLayers();
  if (location.hash.replace(/^#\/?/, '') !== '') navigate('#/');
  const root = h('div', 'gd');
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-label', opts.label);
  root.innerHTML = `<i class="gd-spot off"></i>
    <div class="gd-tip" aria-live="polite"><small class="gd-l"></small><p class="gd-t"></p><div class="gd-dots"></div><button class="btn-primary gd-go" hidden>${esc(opts.go)}</button></div>
    ${opts.skippable ? '<button class="gd-skip" type="button">' + t('gd.skip') + '</button>' : ''}
    <i class="gd-cur ${coarse() ? 'finger' : 'arrow'}">${coarse() ? '' : ARROW}</i>`;
  document.body.append(root);
  const spot = root.querySelector<HTMLElement>('.gd-spot')!;
  const tip = root.querySelector<HTMLElement>('.gd-tip')!;
  const cur = root.querySelector<HTMLElement>('.gd-cur')!;
  root.querySelector('.gd-dots')!.innerHTML = steps.map(() => '<i></i>').join('');
  let alive = true;
  let finish: () => void = () => {};
  const done = new Promise<void>((r) => (finish = r));
  // bouton du bas : « Suivant » (mode manuel) puis, au dernier écran, le bouton de fin
  let onGo: () => void = () => stop();
  const stop = () => {
    if (!alive) return;
    alive = false;
    document.body.classList.remove('gd-run');
    root.classList.add('out');
    setTimeout(() => root.remove(), 380);
    window.removeEventListener('keydown', onKey);
    document.removeEventListener('pointerdown', onDown, { capture: true });
    finish();
  };
  // (13/11) tour V2 : pas d'Échap, pas de « Passer » — seul le dernier écran se ferme (bouton ou toucher)
  const onKey = (e: KeyboardEvent) => {
    if (opts.skippable && e.key === 'Escape') stop();
    else if (opts.manual && (e.key === 'Enter' || e.key === 'ArrowRight') && !goBtn.hidden) {
      e.preventDefault();
      onGo();
    }
  };
  const onDown = (e: PointerEvent) => !tip.contains(e.target as Node) && stop();
  window.addEventListener('keydown', onKey);
  root.querySelector('.gd-skip')?.addEventListener('click', () => {
    stop();
    navigate('#/');
  });
  const goBtn = root.querySelector<HTMLButtonElement>('.gd-go')!;
  goBtn.addEventListener('click', () => onGo());
  requestAnimationFrame(() => root.classList.add('on'));

  // le curseur part du coin bas-droit
  let cx = innerWidth - 40;
  let cy = innerHeight - 60;
  cur.style.transform = `translate(${cx}px, ${cy}px)`;
  const moveTo = async (x: number, y: number) => {
    const d = Math.hypot(x - cx, y - cy);
    const ms = Math.round(Math.min(460, 200 + d * 0.4));
    cur.style.transitionDuration = `${ms}ms`;
    cur.style.transform = `translate(${x}px, ${y}px)`;
    cx = x;
    cy = y;
    await sleep(ms);
  };
  const tap = async () => {
    cur.classList.add('tap');
    const r = h('i', 'gd-rip');
    r.style.left = `${cx}px`;
    r.style.top = `${cy}px`;
    root.append(r);
    setTimeout(() => r.remove(), 650);
    await sleep(170);
    cur.classList.remove('tap');
  };
  const visible = (el: Element | null): el is HTMLElement => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  };
  const place = (rect: DOMRect | null) => {
    const W = innerWidth;
    const H = innerHeight;
    const tw = Math.min(330, W - 24);
    tip.style.width = `${tw}px`;
    const th = tip.offsetHeight || 120;
    let x = W / 2 - tw / 2;
    let y = H * 0.55 - th / 2;
    if (rect) {
      x = Math.min(W - tw - 12, Math.max(12, rect.left + rect.width / 2 - tw / 2));
      y = rect.bottom + 18 + th < H - 12 ? rect.bottom + 18 : Math.max(12, rect.top - th - 18);
    }
    tip.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  const light = (rect: DOMRect | null) => {
    spot.classList.toggle('off', !rect);
    if (!rect) return;
    const pad = 8;
    Object.assign(spot.style, { left: `${rect.left - pad}px`, top: `${rect.top - pad}px`, width: `${rect.width + pad * 2}px`, height: `${rect.height + pad * 2}px` });
  };

  for (let i = 0; i < steps.length && alive; i++) {
    const st = steps[i];
    tip.classList.remove('in');
    root.querySelectorAll('.gd-dots i').forEach((d, k) => d.classList.toggle('on', k <= i));
    // 1. onglet à toucher
    if (st.nav !== undefined) {
      // (14/12) téléphone : l'onglet est dans le menu du bas ; Événement, Classement et Succès derrière « Plus »
      const a =
        [...document.querySelectorAll<HTMLElement>(`.topbar nav a[data-r="${st.nav}"], .nav-dock a[data-r="${st.nav}"]`)].find(visible) ??
        (document.querySelector(`.nav-dock-more a[data-r="${st.nav}"]`) ? document.querySelector<HTMLElement>('.nav-dock [data-k="more"]') : null);
      if (a) {
        a.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
        await sleep(120);
      }
      if (!alive) break;
      if (visible(a)) {
        const r = a.getBoundingClientRect();
        light(r);
        await moveTo(r.left + r.width / 2, r.top + r.height / 2);
        await tap();
      }
      navigate(st.nav ? `#/${st.nav}` : '#/');
      await sleep(450);
      if (!alive) break;
    }
    // 1 bis. (30/11) bouton à toucher dans la page (sous-onglet) : le curseur y va, le touche
    if (st.click) {
      const c = st.click.map((q) => document.querySelector<HTMLElement>(q)).find(Boolean) ?? null;
      if (c && !visible(c)) {
        (c as HTMLElement).scrollIntoView({ block: 'center', behavior: 'smooth' });
        await sleep(450);
      }
      if (!alive) break;
      if (c && visible(c)) {
        const r = c.getBoundingClientRect();
        light(r);
        await moveTo(r.left + r.width / 2, r.top + r.height / 2);
        await tap();
        c.click();
        await sleep(450);
        if (!alive) break;
      }
    }
    // 2. élément montré (ou bulle seule) ; (13/11) présent mais hors de l'écran (fiche plus bas) : on y fait défiler
    const off = (st.target ?? []).map((q) => document.querySelector<HTMLElement>(q)).find((e) => e && !visible(e));
    if (off && !(st.target ?? []).some((q) => visible(document.querySelector(q)))) {
      off.scrollIntoView({ block: 'center', behavior: 'smooth' });
      await sleep(450);
      if (!alive) break;
    }
    const el = (st.target ?? []).map((q) => document.querySelector(q)).find(visible) ?? null;
    const rect = el ? el.getBoundingClientRect() : null;
    light(rect);
    tip.querySelector('.gd-l')!.textContent = st.label;
    tip.querySelector('.gd-t')!.innerHTML = esc(st.text);
    goBtn.hidden = !st.end && !opts.manual;
    goBtn.textContent = st.end ? opts.go : t('gd.next');
    place(rect);
    if (rect) await moveTo(rect.left + rect.width / 2, rect.top + rect.height / 2);
    else await moveTo(innerWidth / 2 + 60, innerHeight * 0.55 + 70);
    if (!alive) break;
    tip.classList.add('in');
    if (rect && i > 0) await tap();
    if (st.end) {
      // dernier écran : la page redevient touchable — toucher « Ouvrir » (ou n'importe où) termine la visite
      onGo = () => stop();
      root.classList.add('last');
      setTimeout(() => alive && document.addEventListener('pointerdown', onDown, { capture: true }), 50);
      // (tour V3, à son rythme) pas de fermeture d'office au bout de 12 s : le joueur termine lui-même
      await Promise.race([done, ...(opts.manual ? [] : [sleep(12000)])]);
      break;
    }
    if (opts.manual) {
      // (30/11) à son rythme : la bulle reste jusqu'au toucher de « Suivant »
      await Promise.race([done, new Promise<void>((r) => (onGo = r))]);
      onGo = () => stop();
    } else await sleep(Math.min(2900, 900 + st.text.length * 20));
  }
  stop();
}
