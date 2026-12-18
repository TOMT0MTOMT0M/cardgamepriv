import '../../core/i18n/fr/game.views.succes'; // (textes de ce module, version anglaise)
import { locale, t, type MsgKey, t as tr } from '../../core/i18n';
/** (version anglaise) genre de cosmétique affiché (« Cadre » → « Frame ») ; le genre lui-même reste l'identifiant français */
const kindLabel = (k: string) => t(`cos.kind.${k}` as MsgKey);
import type { GameBackend, LeaderRow } from '../backend';
import { LUCK_MIN, luckScore } from '../../core/luck';
import type { Shell } from '../shell';
import { ACHIEVEMENTS, ACHIEVEMENT_TIERS, achievementDone, achievementPacks, achievementReward, fmtCoins, ladderLevel, visibleAchievements, visibleLadders, type Achievement, type AchievementLadder, type AchievementStats } from '../../core/economy';
import type { FriendAch } from '../eco';
import { OPENINGS, cosmeticsOf, openingOf, openingSoon, type OpeningId } from '../../core/cosmetics';
import { badgeIcon } from '../cosmeticArt';
import { openingPreview } from './openingPreview';
import '../progression.css'; // (V3) styles des aperçus d'ouverture (`.pv`)
import '../succes.css';
import { COIN_ICON } from './wallet';
import { DUR, EASING, reducedMotion } from '../../core/motion';
import { busyButton, errMsg, esc, h, plural, toast } from '../ui';
import { guarded, isPending } from './safety';
import { OPEN_COSM } from '../atelierOnce';
import { UNIQUE_TITLES, uniqueTitleLabel, uniqueTitleProgress, uniqueTitleSet, type UniqueTitle } from '../../core/uniqueTitles';
import { celebrateUniqueTitle, holderOf, onUniqueTitles } from '../uniqueTitle';
import { fmtDate } from '../../core/i18n';
import { titleBadge } from '../titleBadges';
import { BADGE_ART, CS, medaillon } from '../badgeArt';
import type { TitleRaceRow } from '../ecoExtras';
import { famCards } from '../../core/wishFams';

/**
 * (V3, 30/11, retours Hugo) médaillon d'une échelle de succès : le symbole du badge du jeu le plus proche de sa
 * mécanique (src/game/badgeArt.ts), dans la couleur d'avancement de la tuile (`--st`, information) ; sinon un cercle.
 */
const LADDER_SYM: Record<string, string> = {
  packsOpened: 'p100', uniques: 'half', worldUniques: 'half', gamingUniques: 'half', popUniques: 'half', sportUniques: 'half', allThemes: 'half',
  mythics: 'mythic', legendaries: 'mythic', secrets: 'secret', fullSubthemes: 'full', tradesDone: 'trade', contractsSigned: 'contract', streak: 'streak',
  gamesPlayed: 'p1000', gamesWon: 'p1000', rouletteWins: 'p1000', wasTop: 'p1000', seasonPodiums: 'p1000', seasonWins: 'p1000', season0Top: 'p1000', season0Player: 'p1000',
  bebouLevel: 'first',
};
const ladderMedal = (stat: string) => medaillon(BADGE_ART[LADDER_SYM[stat]]?.sym ?? CS(0, 0, 14, 3), 'var(--st)', undefined, 'bd sc-md');
/** pourcentage affiché : arrondi vers le bas (100 % seulement quand tout y est) */
const pctOf = (have: number, total: number) => (total > 0 ? Math.floor((have / total) * 100) : 0);

/**
 * SUCCÈS (#/succes, onglet de la navigation — retours live n°1) : les 36 succès de l'espace Jeux (src/core/economy.ts),
 * avec leur progression, leur prime en pièces (paliers 50 / 150 / 500 / 2 000) et les COSMÉTIQUES qu'ils débloquent
 * (bannières, cadres, titres, badges du profil : tout se débloque via les succès, rien ne s'achète).
 * Retours live 02 (§8, §9) : SUCCÈS À PALIERS — une carte par mécanique (« Ouvrir des boosters » : 10 → 100 → 500 →
 * 2 000), chaque palier avec sa récompense mixte (pièces + boosters, cosmétiques aux gros seuils) — et la bascule
 * « AMIS » : pour chaque mécanique, qui est le premier / le plus avancé parmi mes amis.
 * + les PRIMES DE COMPLÉTION (retours live 02 : sorties de l'espace Jeux, ce n'est pas un jeu) — #/succes/primes y mène
 * (#/jeux/primes redirige ici) ; elles restent aussi encaissables depuis le portefeuille.
 */
export interface SuccesView {
  el: HTMLElement;
  enter(sub?: string): void;
  leave(): void;
}

type Filter = 'all' | 'ready' | 'got' | 'todo';

/** Déplie / replie un bloc : la hauteur (avec ses marges internes) coulisse, le contenu fond ; reprend là où en est une animation en cours. */
const slides = new WeakMap<HTMLElement, Animation>();
function slide(el: HTMLElement, open: boolean): void {
  const prev = slides.get(el);
  const from = prev ? el.getBoundingClientRect().height : open ? 0 : el.getBoundingClientRect().height;
  prev?.cancel();
  if (open) el.hidden = false;
  if (reducedMotion() || !el.isConnected || (!open && el.hidden)) return void (el.hidden = !open);
  const cs = getComputedStyle(el);
  const box = (h: number, k: number) => ({ height: `${h}px`, paddingTop: `${parseFloat(cs.paddingTop) * k}px`, paddingBottom: `${parseFloat(cs.paddingBottom) * k}px`, borderTopWidth: `${parseFloat(cs.borderTopWidth) * k}px`, opacity: k });
  const H = el.getBoundingClientRect().height; // hauteur naturelle (ouverte)
  const target = open ? box(H, 1) : box(0, 0);
  const start = open ? box(from, H > 0 ? Math.min(1, from / H) : 0) : box(from, H > 0 ? Math.min(1, from / H) : 1);
  const a = el.animate([start, target], { duration: DUR.standard(), easing: open ? EASING.entree : EASING.sortie });
  el.style.overflow = 'hidden';
  slides.set(el, a);
  a.addEventListener('finish', () => {
    if (slides.get(el) !== a) return;
    slides.delete(el);
    el.style.overflow = '';
    el.hidden = !open;
  });
  a.addEventListener('cancel', () => {
    if (slides.get(el) === a) slides.delete(el);
    el.style.overflow = '';
  });
}

export function createSuccesView(backend: GameBackend, shell: Shell): SuccesView {
  const el = h('section', 'view succes');
  el.innerHTML = `
    <div class="sc-wrap">
      <header class="sc-head">
        <div><span class="kicker">${t('sc.kicker')}</span><h1>${t('sc.title')}</h1>
        <p class="muted">${t('sc.intro')}</p></div>
        <div class="sc-score"></div>
      </header>
      <div class="sc-row">
        <div class="seg sc-tabs" role="tablist" aria-label="${t('sc.tabsA')}"><button role="tab" data-tab="normal" class="on" aria-selected="true">${t('sc.tabNormal')}</button><button role="tab" data-tab="albums" aria-selected="false">${t('sc.tabAlbums')}</button><button role="tab" data-tab="chance" aria-selected="false">${t('lk.tab')}</button></div>
        <select class="sc-sel" data-in="normal" aria-label="${t('sc.filterA')}"><option value="f:all">${t('sc.all')}</option><option value="f:ready">${t('sc.toCollect')}</option><option value="f:got">${t('sc.earned')}</option><option value="f:todo">${t('sc.ongoing')}</option><option value="w:friends">${t('nav.friends.aria')}</option></select>
        <select class="sc-sel" data-in="albums" aria-label="${t('ut.filterA')}" hidden><option value="uf:all">${t('sc.all')}</option><option value="uf:lead">${t('ut.fLead')}</option><option value="uf:want">${t('ut.fWant')}</option></select>
      </div>
      <div class="sc-bar" data-in="normal">
        <div class="seg sc-who" aria-label="${t('sc.see')}"><button data-w="me" class="on" aria-pressed="true">${t('sc.me')}</button><button data-w="friends" aria-pressed="false">${t('nav.friends.aria')}</button></div>
        <div class="seg sc-filters" aria-label="${t('sc.filterA')}"><button data-f="all" class="on" aria-pressed="true">${t('sc.all')}</button><button data-f="ready" aria-pressed="false">${t('sc.toCollect')}</button><button data-f="got" aria-pressed="false">${t('sc.earned')}</button><button data-f="todo" aria-pressed="false">${t('sc.ongoing')}</button></div>
        <button class="btn-primary sc-claim" hidden></button>
      </div>
      <div class="sc-recap" role="status" hidden></div>
      <div class="sc-bar" data-in="albums" hidden><div class="seg ut-filters" aria-label="${t('ut.filterA')}"><button data-uf="all" class="on" aria-pressed="true">${t('sc.all')}</button><button data-uf="lead" aria-pressed="false">${t('ut.fLead')}</button><button data-uf="want" aria-pressed="false">${t('ut.fWant')}</button></div></div>
      <section class="ut-sec" data-in="albums" aria-label="${t('ut.sec')}" hidden></section>
      <section class="sc-primes" data-in="albums" id="primes" aria-label="${t('sc.primesA')}" hidden></section>
      <div class="sc-grid" data-in="normal"></div>
      <section class="lk-sec" data-in="chance" aria-label="${t('lk.tab')}" hidden></section>
    </div>`;
  const score = el.querySelector<HTMLElement>('.sc-score')!;
  const grid = el.querySelector<HTMLElement>('.sc-grid')!;
  const claimBtn = el.querySelector<HTMLButtonElement>('.sc-claim')!;
  const recap = el.querySelector<HTMLElement>('.sc-recap')!;
  const primesEl = el.querySelector<HTMLElement>('.sc-primes')!;
  let filter: Filter = 'all';
  /**
   * (23/11, retours Tom) DEUX ONGLETS : « Succès » (les succès à paliers) et « Succès d'albums » (les titres uniques et
   * les primes de complétion : tout ce qui se gagne en bouclant un album). #/succes/albums (et l'ancien #/succes/primes).
   */
  let tab: 'normal' | 'albums' | 'chance' = 'normal';
  const primesBlock = el.querySelector<HTMLElement>('.sc-primes')!;
  const luckEl = el.querySelector<HTMLElement>('.lk-sec')!;
  /**
   * (18/12, Hugo) CHANCE : du plus chanceux au plus malchanceux — 6★ tirées ÷ 6★ promises par les vrais taux de chaque
   * booster (src/core/luck.ts), comptées depuis la v3.0.37. Lignes du classement (lecture ponctuelle, déjà en cache).
   */
  let luckRows: LeaderRow[] | null = null;
  function renderLuck() {
    const me = backend.state.user?.id;
    const rows = (luckRows ?? []).map((r) => ({ r, s: luckScore(r.luck) })).filter((x) => x.r.luck);
    const ranked = rows.filter((x) => x.s !== null).sort((a, b) => b.s! - a.s! || b.r.luck!.p - a.r.luck!.p);
    const waiting = rows.filter((x) => x.s === null).sort((a, b) => b.r.luck!.p - a.r.luck!.p);
    const pct = (s: number) => (s >= 1 ? `+${Math.round((s - 1) * 100)} %` : `−${Math.round((1 - s) * 100)} %`);
    const line = (x: { r: LeaderRow; s: number | null }, i: number | null) => {
      const l = x.r.luck!;
      const cls = x.s === null ? '' : x.s >= 1.15 ? ' up' : x.s <= 0.85 ? ' down' : '';
      return `<li class="lk-row${x.r.id === me ? ' me' : ''}"><span class="lk-rk">${i === null ? '·' : i + 1}</span><span class="lk-who"><b>${esc(x.r.id === me ? t('chat.me') : x.r.name)}</b><small>${t('lk.detail', { n6: l.n6, e6: l.e6.toFixed(1), n5: l.n5, e5: l.e5.toFixed(1), p: l.p })}</small></span><span class="lk-sc${cls}">${x.s === null ? t('lk.wait', { n: LUCK_MIN - l.p }) : pct(x.s)}</span></li>`;
    };
    luckEl.innerHTML = `<div class="ut-sec-h"><b>${t('lk.title')}</b><span>${t('lk.intro', { n: LUCK_MIN })}</span></div>${
      luckRows === null ? `<div class="muted">${t('common.loading2')}</div>`
      : !rows.length ? `<div class="muted">${t('lk.none')}</div>`
      : `<ol class="lk-list">${ranked.map((x, i) => line(x, i)).join('')}${waiting.map((x) => line(x, null)).join('')}</ol>`}`;
  }
  async function loadLuck() {
    renderLuck();
    try {
      luckRows = await backend.leaderboard((fresh) => ((luckRows = fresh), el.isConnected && tab === 'chance' && renderLuck()));
    } catch {
      luckRows = luckRows ?? [];
    }
    if (el.isConnected && tab === 'chance') renderLuck();
  }
  function setTab(next: 'normal' | 'albums' | 'chance') {
    tab = next;
    el.querySelectorAll<HTMLButtonElement>('.sc-tabs button').forEach((x) => {
      const on = x.dataset.tab === tab;
      x.classList.toggle('on', on);
      x.setAttribute('aria-selected', String(on));
    });
    el.querySelectorAll<HTMLElement>('[data-in]').forEach((x) => (x.hidden = x.dataset.in !== tab || (x === primesBlock && !backend.eco.snapshot)));
    if (tab === 'albums') {
      recap.hidden = true;
      void loadRace();
    }
    if (tab === 'chance') {
      recap.hidden = true;
      void loadLuck();
    }
  }
  /**
   * (V3, 30/11, retours Hugo) COURSE AUX TITRES : le meneur de chaque titre parmi tout le club (convex/titleRace.ts,
   * un seul document tenu par le cron du classement). Lu à l'ouverture de l'onglet, au plus une fois par minute ; pas
   * d'abonnement. Liste vide (pas encore calculée) : la tuile n'affiche pas de meneur.
   */
  let race: Map<string, TitleRaceRow> | null = null;
  let raceAt = 0;
  async function loadRace() {
    if (Date.now() - raceAt < 60_000) return;
    raceAt = Date.now();
    try {
      const rows = await backend.eco.titleRace();
      race = rows.length ? new Map(rows.map((r) => [r.titleId, r])) : null;
    } catch {
      race = null;
      raceAt = 0;
    }
    if (el.isConnected && tab === 'albums') renderTitles();
  }
  el.querySelectorAll<HTMLButtonElement>('.sc-tabs button').forEach((b) =>
    b.addEventListener('click', () => {
      if (b.dataset.tab === tab) return;
      setTab(b.dataset.tab as 'normal' | 'albums' | 'chance');
      history.replaceState(null, '', tab === 'normal' ? '#/succes' : `#/succes/${tab}`);
      render();
    }),
  );
  /** bascule Moi / Amis (retours live 02, §9) */
  let who: 'me' | 'friends' = 'me';
  let friends: FriendAch[] | null = null;
  let friendsAt = 0;
  el.querySelectorAll<HTMLButtonElement>('.sc-who button').forEach((b) =>
    b.addEventListener('click', () => {
      who = b.dataset.w as 'me' | 'friends';
      el.querySelectorAll<HTMLButtonElement>('.sc-who button').forEach((x) => (x.classList.toggle('on', x === b), x.setAttribute('aria-pressed', String(x === b))));
      if (who === 'friends') void loadFriends();
      render();
    }),
  );
  // (14/12) téléphone : un seul menu à la place des rangées de boutons (Moi / Amis + filtres) ; il actionne ces mêmes boutons
  el.querySelectorAll<HTMLSelectElement>('.sc-sel').forEach((s) =>
    s.addEventListener('change', () => {
      const [k, v] = s.value.split(':');
      const press = (q: string) => el.querySelector<HTMLButtonElement>(q)?.click();
      if (k === 'uf') return press(`.ut-filters [data-uf="${v}"]`);
      press(`.sc-who [data-w="${k === 'w' ? 'friends' : 'me'}"]`);
      if (k === 'f') press(`.sc-filters [data-f="${v}"]`);
    }),
  );
  async function loadFriends() {
    if (friends && Date.now() - friendsAt < 30_000) return;
    try {
      friends = await backend.eco.friendsAchievements();
      friendsAt = Date.now();
    } catch (e) {
      friends = [];
      toast(errMsg(e), 'err');
    }
    if (el.isConnected) render();
  }

  el.querySelectorAll<HTMLButtonElement>('.sc-filters button').forEach((b) =>
    b.addEventListener('click', () => {
      filter = b.dataset.f as Filter;
      el.querySelectorAll<HTMLButtonElement>('.sc-filters button').forEach((x) => (x.classList.toggle('on', x === b), x.setAttribute('aria-pressed', String(x === b))));
      render();
    }),
  );
  claimBtn.addEventListener('click', async () => {
    // succès encaissés à l'instant : pour annoncer les cosmétiques qu'ils ont débloqués (audit UX3-18)
    const before = new Set(backend.eco.snapshot?.achievements.claimable ?? []);
    try {
      const r = await busyButton(claimBtn, backend.eco.claimAchievements());
      shell.sfx.chime(4, 0.1);
      toast(r.coins || r.packs ? t('sc.toast', { coins: fmtCoins(r.coins), packs: r.packs ? t('sc.andPacks', { packs: plural(r.packs, 'booster') }) : '' }) : t('sc.collected'), 'ok');
      const all = ACHIEVEMENTS.filter((a) => before.has(a.id)).flatMap((a) => cosmeticsOf(a.id));
      // (11/11) une animation d'ouverture débloquée se choisit dans la fiche d'un booster, pas sur le profil
      const opens = all.filter((c) => c.kind === 'Ouverture'); // i18n-ok
      const cos = all.filter((c) => c.kind !== 'Ouverture'); // i18n-ok
      if (opens.length) toast(t('sc.openUnlocked', { list: opens.map((c) => `« ${c.c.label} »`).join(', ') }), 'ok');
      recap.hidden = false;
      recap.innerHTML = `<b>${r.coins ? `+${fmtCoins(r.coins)} ${COIN_ICON}` : ''}${r.packs ? `${r.coins ? ' · ' : ''}+${plural(r.packs, 'booster')}` : ''}</b>${cos.length ? `<span>${t('sc.unlockedFor', { list: cos.map((c) => `${c.kind === 'Badge' ? `${badgeIcon(c.c.id)} ` : ''}${kindLabel(c.kind)} « ${esc(c.c.label)} »`).join(', ') })}</span><a class="btn-primary sc-equip" href="#/profil">${t('sc.equip')}</a>` : '<span>' + t('sc.coinsAdded') + '</span>'}<button class="sc-recap-x" aria-label="${t('common.close')}">✕</button>`; // i18n-ok
      // (V3, 27/11) au DÉBLOCAGE d'une ouverture : son aperçu, et « L'utiliser » la choisit tout de suite pour tous les boosters
      if (opens.length) {
        const box = h('div', 'sc-rc-ops');
        box.innerHTML = opens
          .map((c) => OPENINGS.find((o) => o.id === c.c.id))
          .filter((o) => !!o)
          .map((o) => `<div class="sc-op got"><button type="button" class="sc-op-pv" aria-label="${esc(t('sc.opReplay'))} · ${esc(o.label)}">${openingPreview(o.id)}</button><span class="sc-op-t"><b>${t('sc.opGot', { name: esc(o.label) })}</b><small>${esc(o.blurb)}</small></span><button type="button" class="btn-primary sc-op-use" data-o="${o.id}">${t('sc.opUse')}</button></div>`)
          .join('');
        recap.append(box);
        box.querySelectorAll<HTMLElement>('.sc-op-pv').forEach((b) => b.addEventListener('click', () => replay(b.querySelector('.pv'))));
        box.querySelectorAll<HTMLButtonElement>('.sc-op-use').forEach((b) =>
          b.addEventListener('click', async () => {
            const o = OPENINGS.find((x) => x.id === b.dataset.o);
            if (!o) return;
            try {
              await busyButton(b, backend.setOpening(o.id as OpeningId));
              shell.sfx.tick(1.2, 0.04);
              toast(t('sc.opUsed', { name: o.label }), 'ok');
              b.disabled = true;
            } catch (err) {
              toast(errMsg(err), 'err');
            }
          }),
        );
      }
      recap.querySelector('.sc-equip')?.addEventListener('click', () => sessionStorage.setItem(OPEN_COSM, '1'));
      recap.querySelector('.sc-recap-x')!.addEventListener('click', () => (recap.hidden = true));
    } catch (e) {
      toast(errMsg(e), 'err');
    }
  });

  /**
   * (retours live 6, C10) UNE récompense par palier, en une puce sur une ligne : les pièces (+ boosters) OU le
   * cosmétique (titre, badge, cadre, vitrine) — plus le pavé bannière + cadre + titre + badge + couleur + vitrine.
   */
  const KIND_CLS: Record<string, string> = { Bannière: 'banner', Cadre: 'frame', Titre: 'title', Couleur: 'frame', Vitrine: 'banner', Badge: 'badge', Ouverture: 'open', Fond: 'banner', Style: 'title' };
  /** puce d'un cosmétique gagné (titre, badge, cadre, vitrine, fond, écriture du titre) */
  const cosChip = (a: Achievement, ok: boolean) => {
    const r = cosmeticsOf(a.id)[0];
    // (V3, 27/11) palier réservé à une ouverture pas encore créée
    if (!r) return openingSoon(a.id) ? `<span class="sc-cos k-open soon"><i></i> ${t('sc.opSoonChip')}</span>` : '';
    const sw = r.kind === 'Cadre' || r.kind === 'Vitrine' || r.kind === 'Bannière' ? ` style="--sw:${r.c.css ?? 'var(--ink-2)'}"` : ''; // i18n-ok
    const ico = r.kind === 'Badge' ? badgeIcon(r.c.id) : r.kind === 'Titre' ? '«' : '<i></i>'; // i18n-ok
    return `<span class="sc-cos${ok ? ' ok' : ''} k-${KIND_CLS[r.kind]}${r.c.anim ? ' anim' : ''}"${sw} title="${esc(`${kindLabel(r.kind)} « ${r.c.label} »`)}">${ico} ${r.kind === 'Titre' ? '' : `${kindLabel(r.kind)} · `}${esc(r.c.label)}${r.kind === 'Titre' ? ' »' : ''}</span>`; // i18n-ok
  };
  const rewardHtml = (a: Achievement, ok = false) => {
    if (a.cos) return cosChip(a, ok);
    const packs = achievementPacks(a);
    // (14/11, refonte de la personnalisation) un palier « pièces » peut porter EN PLUS un fond, un cadre, une écriture ou une vitrine
    return `<span class="sc-coins">${COIN_ICON}${fmtCoins(achievementReward(a))}${packs ? ` <span class="sc-pk">+${plural(packs, 'booster')}</span>` : ''}</span>${cosChip(a, ok)}`;
  };

  /**
   * Une mécanique = un succès à paliers. (13/11, retours Hugo « trop d'écritures, impossible à lire ») une PASTILLE :
   * le nom, le palier (« 2/7 ») et la progression (« 500 / 1 000 ») ; un toucher la déplie : le prochain palier (ce
   * qu'il manque, sa récompense) et les paliers déjà atteints.
   */
  const openLadders = new Set<string>();
  /**
   * (V3, 27/11 — refonte des succès) OUVERTURES À GAGNER plus loin dans l'échelle : sur chaque palier pas encore atteint
   * qui en débloque une, son aperçu (openingPreview.ts, le même que dans la fiche d'un booster, en boucle ; un toucher le
   * rejoue) ; une ouverture pas encore créée : « bientôt », sans aperçu.
   */
  const opsAhead = (l: AchievementLadder, from: number) =>
    l.steps.slice(from).flatMap((a) => {
      const at = `<small class="sc-op-at">${t('sc.opAt', { n: fmtCoins(a.target), label: esc(a.label) })}</small>`;
      const o = openingOf(a.id);
      if (o) return [`<button type="button" class="sc-op" aria-label="${esc(t('sc.opReplay'))} · ${esc(o.label)}">${openingPreview(o.id)}<span class="sc-op-t"><b>${t('sc.opWin', { name: esc(o.label) })}</b><small>${esc(o.blurb)}</small>${at}</span></button>`];
      if (openingSoon(a.id)) return [`<div class="sc-op soon"><span class="sc-op-q" aria-hidden="true"></span><span class="sc-op-t"><b>${t('sc.opSoon')}</b>${at}</span></div>`];
      return [];
    });
  /** rejoue un aperçu : une copie fraîche relance ses animations CSS (comme la fiche d'un booster) */
  const replay = (pv: Element | null) => pv?.replaceWith(pv.cloneNode(true));
  function ladderCard(l: AchievementLadder, st: AchievementStats, claimed: Set<string>, claimable: Set<string>): HTMLElement {
    const cur = st[l.stat] ?? 0;
    const lvl = ladderLevel(l, st);
    const next = l.steps[lvl];
    const prevT = lvl ? l.steps[lvl - 1].target : 0;
    const ready = l.steps.some((a) => claimable.has(a.id));
    const all = lvl === l.steps.length;
    const open = openLadders.has(l.stat + l.label);
    const pct = next ? Math.min(1, (cur - prevT) / Math.max(1, next.target - prevT)) : 1;
    // (v2.0.6, demande de Tom) couleur selon l'avancement de TOUT le succès (paliers faits + palier en cours) :
    // terminé (or) · presque (vert, ≥ 75 %) · à moitié (bleu, ≥ 40 %) · début (gris) · pas commencé
    const whole = all ? 1 : (lvl + pct) / l.steps.length;
    const stage = all ? 'done' : whole >= 0.75 ? 'near' : whole >= 0.4 ? 'half' : whole > 0 ? 'start' : 'none';
    const c = h('div', `sc-c sc-ladder sc-pill st-${stage}${all ? ' got' : ready ? ' ready' : ''}${open ? ' open' : ''}`);
    const left = next ? Math.max(0, next.target - cur) : 0;
    const ops = opsAhead(l, lvl);
    c.innerHTML = `
      <button class="sc-pl-h" aria-expanded="${open}">
        <span class="sc-pl-top"><span class="sc-pl-md">${ladderMedal(l.stat)}</span><span class="sc-pl-st">${ready ? t('sc.stReady') : all ? t('sc.stDone') : stage === 'none' ? t('sc.stNone') : t('sc.stOn')}</span></span>
        <b class="sc-name">${esc(l.label)}</b>
        <span class="sc-pl-k"><span class="sc-tier">${t('sc.tierLow', { n: lvl, total: l.steps.length })}</span>${ops.length ? `<i class="sc-op-mark" title="${esc(t('sc.opMark'))}" aria-label="${esc(t('sc.opMark'))}"></i>` : ''}</span>
        <span class="sc-pl-pr"><i class="sc-pb"><i style="width:${(pct * 100).toFixed(1)}%"></i></i><em class="sc-n">${ready ? t('sc.plReady') : next ? `${fmtCoins(Math.min(cur, next.target))} / ${fmtCoins(next.target)}` : t('sc.done')}</em></span>
      </button>
      <div class="sc-more"${open ? '' : ' hidden'}>
        ${next ? `<span class="sc-how">${t('sc.missing', { n: fmtCoins(left), label: esc(next.label), how: esc(next.how) })}</span><span class="sc-rw-l">${t('sc.reward')} ${rewardHtml(next)}</span>` : `<span class="sc-how">${t('sc.plAllDone', { label: esc(l.steps[l.steps.length - 1].label) })}</span>`}
        ${ops.join('')}
        ${lvl ? `<ol class="sc-steps">${l.steps
          .slice(0, lvl)
          .map((a) => {
            const got = claimed.has(a.id);
            const rd = claimable.has(a.id);
            return `<li class="${got ? 'got' : 'ready'}"><span class="sc-st-t">${got ? '✓' : '★'} ${fmtCoins(a.target)}</span><span class="sc-st-l">${esc(a.label)}</span>${rewardHtml(a, got || rd)}</li>`;
          })
          .join('')}</ol>` : ''}
      </div>`;
    c.querySelector('.sc-pl-h')!.addEventListener('click', () => {
      const k = l.stat + l.label;
      const on = !openLadders.has(k);
      if (on) openLadders.add(k);
      else openLadders.delete(k);
      c.classList.toggle('open', on);
      c.querySelector('.sc-pl-h')!.setAttribute('aria-expanded', String(on));
      slide(c.querySelector<HTMLElement>('.sc-more')!, on);
    });
    c.querySelectorAll<HTMLElement>('button.sc-op').forEach((b) => b.addEventListener('click', () => replay(b.querySelector('.pv'))));
    return c;
  }

  /** Bascule « Amis » : par mécanique, le classement de mes amis (et moi), le plus avancé en tête. */
  function friendsCard(l: AchievementLadder, list: FriendAch[]): HTMLElement {
    const rows = [...list].sort((a, b) => (b.stats[l.stat] ?? 0) - (a.stats[l.stat] ?? 0) || a.name.localeCompare(b.name, locale()));
    const c = h('div', 'sc-c sc-ladder sc-fr');
    const top = rows[0];
    c.innerHTML = `<div class="sc-top"><span class="sc-tier">${plural(l.steps.length, 'palier', 'paliers')}</span>${top && (top.stats[l.stat] ?? 0) > 0 ? `<span class="sc-lead">👑 ${esc(top.me ? t('chat.me') : top.name)}</span>` : ''}</div>
      <b class="sc-name">${esc(l.label)}</b>
      <ol class="sc-frl">${rows
        .map((f, i) => {
          const v = f.stats[l.stat] ?? 0;
          const lv = ladderLevel(l, f.stats);
          return `<li class="${f.me ? 'me' : ''}"><span class="sc-fr-i">${i + 1}</span><span class="sc-fr-n">${esc(f.me ? t('chat.me') : f.name)}</span><span class="sc-fr-l">${tr('sc.tierLow', { n: lv, total: l.steps.length })}</span><b>${fmtCoins(v)}</b></li>`;
        })
        .join('')}</ol>`;
    return c;
  }

  /** Primes de complétion : 5 pièces × cartes de chaque ensemble bouclé (album, groupe d'albums, thème). */
  /**
   * (20/11) TITRES UNIQUES (src/core/uniqueTitles.ts) : une tuile par titre — libre, pris (par qui, depuis quand) ou à
   * moi —, avec mon avancement sur la collection. Le titre se réclame tout seul à 100 % (uniqueTitle.ts) ; le bouton
   * « Réclamer » reste là si l'envoi automatique n'a pas pu partir (hors ligne à ce moment-là).
   */
  const titlesEl = el.querySelector<HTMLElement>('.ut-sec')!;
  const CROWN = '<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path d="M3.5 8.5l4.2 3.6L12 5l4.3 7.1 4.2-3.6-1.7 9.5H5.2z" fill="currentColor"/></svg>';
  /**
   * (30/11, demande de Hugo) FILTRES des succès d'albums : « En tête » (titre à moi, ou titre libre dont je mène la
   * course) et « ♥ Je veux » (titres dont l'ensemble croise un album / une famille de mes envies, src/core/wishFams.ts).
   */
  let utFilter: 'all' | 'lead' | 'want' = 'all';
  el.querySelectorAll<HTMLButtonElement>('.ut-filters button').forEach((b) =>
    b.addEventListener('click', () => {
      utFilter = b.dataset.uf as typeof utFilter;
      el.querySelectorAll<HTMLButtonElement>('.ut-filters button').forEach((x) => (x.classList.toggle('on', x === b), x.setAttribute('aria-pressed', String(x === b))));
      renderTitles();
    }),
  );
  function renderTitles() {
    const me = backend.state.user?.id;
    const owned = new Set(backend.state.collection.map((c) => c.cardId));
    titlesEl.innerHTML = `<div class="ut-sec-h"><b>${t('ut.sec')}</b><span>${t('ut.secD')}</span></div><div class="ut-grid"></div>`;
    const grid = titlesEl.querySelector<HTMLElement>('.ut-grid')!;
    const wish = utFilter === 'want' ? new Set(backend.state.wishFams.flatMap((k) => famCards(k).map((c) => c.id))) : null;
    // (30/11, Tom) du PLUS accompli au moins accompli : titre à moi d'abord, puis mon % de cartes de l'album
    const order = UNIQUE_TITLES.map((ut) => {
      const pr = uniqueTitleProgress(ut, owned);
      const by = holderOf(ut.id);
      return { ut, pr, k: by && by.userId === me ? 2 : pr.total ? pr.have / pr.total : 0 };
    }).sort((a, b) => b.k - a.k);
    for (const { ut, pr } of order) {
      const set = uniqueTitleSet(ut);
      const by = holderOf(ut.id);
      const mine = !!by && by.userId === me;
      // (V3, 30/11, retours Hugo) titre libre : qui mène la course (tout le club) ; moi si j'ai au moins autant que lui
      const lead = race?.get(ut.id);
      const meLead = !!race && pr.have > 0 && (!lead || lead.userId === me || pr.have > lead.have);
      if (utFilter === 'lead' && !mine && (by || !meLead)) continue;
      if (wish && !set?.cards.some((c) => wish.has(c.id))) continue;
      const ready = !by && pr.done;
      const c = h('article', `ut-card ${by ? (mine ? 'mine' : 'taken') : 'free'}${ready ? ' ready' : ''}`);
      c.style.setProperty('--ut', ut.tint);
      const setName = esc(set?.label ?? '');
      const total = pr.total || lead?.total || 0;
      const leadHtml = meLead
        ? `<span class="ut-lead is-me">${CROWN}<span>${t('ut.leadMe', { pct: pctOf(pr.have, total) })}</span></span>`
        : lead
          ? `<span class="ut-lead">${CROWN}<span>${t('ut.lead', { name: `<b>${esc(lead.name)}</b>`, pct: pctOf(lead.have, total) })}</span></span>`
          : `<span>${t('ut.beFirst')}</span>`;
      c.innerHTML = `<div class="ut-top"><span class="ut-bd">${titleBadge(ut.id, ut.tint)}</span><span class="ut-st">${by ? (mine ? t('ut.mine') : t('ut.taken')) : t('ut.free')}</span></div>
        <b class="ut-name">${esc(uniqueTitleLabel(ut))}</b>
        <p class="ut-how">${by ? t('ut.howDone', { set: setName }) : t('ut.how', { set: setName })}</p>
        <div class="ut-pr${pr.done ? ' full' : ''}" aria-label="${t('ut.progressA', { have: pr.have, total: pr.total })}"><i style="--p:${pr.total ? (pr.have / pr.total).toFixed(4) : 0}"></i><span>${t('ut.prog', { have: fmtCoins(pr.have), total: fmtCoins(pr.total), pct: pctOf(pr.have, pr.total) })}</span></div>
        <div class="ut-who">${by ? `<b>${esc(by.name)}</b><small>${t('ut.since', { date: fmtDate(by.at, { day: 'numeric', month: 'short' }) })}</small>` : ready ? `<button class="btn-primary ut-claim">${t('ut.claim')}</button>` : leadHtml}</div>`;
      c.querySelector<HTMLElement>('.ut-claim')?.addEventListener('click', (e) => void claimTitle(ut, e.currentTarget as HTMLElement));
      grid.append(c);
    }
    if (!grid.childElementCount && utFilter !== 'all') grid.innerHTML = `<div class="muted">${t(utFilter === 'lead' ? 'ut.noLead' : 'ut.noWant')}</div>`;
  }
  async function claimTitle(ut: UniqueTitle, btn: HTMLElement) {
    try {
      const won = await busyButton(btn, backend.eco.claimTitles(ut.id));
      if (won.includes(ut.id)) celebrateUniqueTitle(ut, () => shell.sfx.chime(5, 0.14));
    } catch (e) {
      toast(errMsg(e), 'err');
    }
    if (el.isConnected) renderTitles();
  }
  onUniqueTitles(() => el.isConnected && renderTitles());

  function renderPrimes() {
    const s = backend.eco.snapshot;
    primesEl.hidden = !s || tab !== 'albums';
    if (!s) return;
    const total = s.completions.reduce((a, c) => a + c.reward, 0);
    const done = s.econ.completions.length;
    primesEl.classList.toggle('ready', s.completions.length > 0);
    primesEl.innerHTML = `<div class="sc-pr-h"><b>${t('sc.primesA')}</b><span class="muted">${t('sc.primesD', { done: done ? ` · ${plural(done, 'prime déjà encaissée', 'primes déjà encaissées')}` : '' })}</span>${s.completions.length ? `<button class="btn-primary sc-pr-claim"${isPending('claim') ? ' disabled' : ''}>Encaisser · +${fmtCoins(total)} ${COIN_ICON}</button>` : ''}</div> <!-- i18n-ok -->
      ${s.completions.length ? `<div class="sc-pr-list">${s.completions.map((c) => `<span class="sc-pr">${t('sc.primeRow', { label: esc(c.label), n: c.size })} <b>+${fmtCoins(c.reward)}</b></span>`).join('')}</div>` : `<div class="muted sc-pr-none">${t('sc.nothingAlbum')}</div>`}`;
    primesEl.querySelector<HTMLElement>('.sc-pr-claim')?.addEventListener('click', (e) => {
      const btn = e.currentTarget as HTMLElement;
      void guarded('claim', btn, async () => {
        try {
          const r = await busyButton(btn, backend.eco.claimCompletions());
          shell.sfx.chime(6, 0.12);
          toast(t('sc.compToast', { coins: fmtCoins(r.coins), sets: r.sets.map((x) => x.label).join(', ') }), 'ok');
        } catch (err) {
          toast(errMsg(err), 'err');
        }
      }, { keepOnSuccess: true });
    });
  }

  function render() {
    renderTitles();
    renderPrimes();
    const s = backend.eco.snapshot;
    if (!s) {
      score.innerHTML = '';
      claimBtn.hidden = true;
      grid.innerHTML = `<div class="muted">${backend.state.mode === 'online' && !backend.state.user ? t('sc.login') : t('common.loading2')}</div>`;
      return;
    }
    const claimed = new Set(s.econ.achievements);
    const claimable = new Set(s.achievements.claimable);
    // (01/12, Hugo) succès d'une mécanique retirée (contrats), gagnés ou non : ni montrés, ni comptés
    const now = Date.now();
    const seen = visibleAchievements(now);
    const done = seen.filter((a) => achievementDone(a, s.achievements.stats)).length;
    const pending = ACHIEVEMENTS.filter((a) => claimable.has(a.id));
    const total = pending.reduce((n, a) => n + achievementReward(a), 0);
    const packsN = pending.reduce((n, a) => n + achievementPacks(a), 0);
    score.innerHTML = `<div class="sc-big"><b>${done}</b><span>/ ${seen.length}</span></div><div class="muted">${t('sc.unlockedTiers')}</div><i class="sc-pb big"><i style="width:${((done / seen.length) * 100).toFixed(1)}%"></i></i>`;
    claimBtn.hidden = !pending.length;
    claimBtn.innerHTML = t('sc.claim', { tiers: plural(pending.length, 'palier', 'paliers'), coins: total ? ` · +${fmtCoins(total)} ${COIN_ICON}` : '', packs: packsN ? ` + ${plural(packsN, 'booster')}` : '' });
    if (who === 'friends') {
      if (!friends) {
        grid.innerHTML = '<div class="muted">' + t('sc.loadingFriends') + '</div>';
        return;
      }
      if (friends.length <= 1) {
        grid.innerHTML = `<div class="muted">${t('sc.addFriends')}</div>`;
        return;
      }
      grid.replaceChildren(...visibleLadders(now).map((l) => friendsCard(l, friends!)));
      return;
    }
    const st = s.achievements.stats;
    const list = visibleLadders(now).filter((l) => {
      const ready = l.steps.some((a) => claimable.has(a.id));
      const all = l.steps.every((a) => claimed.has(a.id));
      const some = l.steps.some((a) => claimed.has(a.id));
      return filter === 'all' || (filter === 'got' && some) || (filter === 'ready' && ready) || (filter === 'todo' && !all);
    });
    // (30/11, Tom) du PLUS accompli au moins accompli : avancement de toute l'échelle (paliers faits + palier en cours,
    // comme la couleur de la tuile, ladderCard) ; à égalité, « à encaisser » d'abord. Avant : à encaisser, en cours, terminés.
    const whole = (l: AchievementLadder) => {
      const lvl = ladderLevel(l, st);
      const nx = l.steps[lvl];
      if (!nx) return 1;
      const prevT = lvl ? l.steps[lvl - 1].target : 0;
      return (lvl + Math.min(1, Math.max(0, ((st[l.stat] ?? 0) - prevT) / Math.max(1, nx.target - prevT)))) / l.steps.length;
    };
    const ready = (l: AchievementLadder) => (l.steps.some((a) => claimable.has(a.id)) ? 0 : 1);
    list.sort((a, b) => whole(b) - whole(a) || ready(a) - ready(b));
    grid.replaceChildren(...list.map((l) => ladderCard(l, st, claimed, claimable)));
    if (!list.length) grid.innerHTML = `<div class="muted">${filter === 'ready' ? t('sc.nothing') : filter === 'got' ? t('sc.noneYet') : t('sc.allDone')}</div>`;
  }
  backend.eco.onChange(() => el.isConnected && render());
  backend.onChange(() => el.isConnected && !backend.eco.snapshot && render());

  return {
    el,
    enter(sub?: string) {
      shell.show(null);
      shell.setDimmed(true);
      el.scrollTo({ top: 0 });
      // #/succes/albums : l'onglet des succès d'albums ; #/succes/primes (ancien #/jeux/primes) : droit aux primes
      setTab(sub === 'albums' || sub === 'primes' ? 'albums' : sub === 'chance' ? 'chance' : 'normal');
      render();
      if (sub === 'primes') requestAnimationFrame(() => primesEl.scrollIntoView({ block: 'start' }));
    },
    leave() {},
  };
}

/** Paliers (pour la légende). */
export const SUCCESS_TIERS = ACHIEVEMENT_TIERS;
