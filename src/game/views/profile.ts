import { errText } from '../../core/errors';
import { onUniqueTitles, utag } from '../uniqueTitle';
import '../../core/i18n/fr/game.views.profile'; // (textes de ce module, version anglaise)
import { locale, t as tr } from '../../core/i18n';
import { cardKey, lockedCards, type ActivityItem, type GameBackend, type PlayerCard, type Profile } from '../backend';
import { challengeHref, createFriendsView, friendBtn } from './friends';
import { soundOn, soundVolume, type Shell } from '../shell';
import { haptics } from '../../core/haptics';
import { Sfx } from '../../core/audio';
import { padOn, setPadOn, setSilentOn, silentOn } from '../../core/soundPrefs';
import { lang, setLang } from '../lang';
import type { ViewerScene } from '../scenes/viewer';
import { dropFlight, liftCard, returnCard } from '../sharedFlight';
import { catalogEntry, PUBLIC_CARD_COUNT, subthemeById } from '../../core/sets/themes';
import { rarity, type RarityId } from '../../core/rarity';
import { nameStyle, posStyle } from '../cosmeticArt';
import { ACCENTS, BACKGROUNDS, BADGES, BANNERS, FRAMES, PROFILE_FX, TITLE_STYLES, VITRINES, accentColor, profileFxOf, accordOf, backgroundOf, bannerColor, vitrineOf, PROFILE_MEDIA_DEMO_MAX, PROFILE_MEDIA_MAX, PROFILE_MEDIA_TYPES, TITLES, badgeOf, bannerOf, frameOf, profileMediaProblem, statsFrom, titleOf, unlockedIds, type Cosmetic, type PlayerStats, type ProfileMediaKind } from '../../core/cosmetics';
import { segIndicator } from '../../core/morph';
import { openAtelier, type Atelier, type AtelierFam } from './atelier';
import { OPEN_COSM, OPEN_COSM_EVT } from '../atelierOnce';
import { accordFx, badgeIcon, framed, icon, pfxHtml, titleHtml } from '../cosmeticArt';
import { mountBgShader } from '../bgShader';
import type { MsgKey } from '../../core/i18n';
import { guarded } from './safety';
import { createShowcaseEditor } from './showcaseEditor';
import { notifPanel } from '../notif';
import { offlinePanel } from '../offline';
import { visibleAchievements, visibleAchievementsDone } from '../../core/economy';
import '../../core/i18n/fr/game.views.atelier'; // (« Accord … » sous les badges)
import { busyButton, cardTile, errMsg, esc, fmtN, fmtPct, h, navigate, popLayer, pushLayer, starsHtml, thumbUrl, toast } from '../ui';
import { moreButton, replayButton, reportAct } from './cardMore';
import { dmKey } from '../../core/chat';
import '../../core/i18n/fr/game.views.friends'; // (« Message » : am.message)
import { feedText } from '../msgView';
import { REFERRAL } from '../../core/referral';
import { saveDataPref, setSaveDataPref } from '../../core/saveData';
import { legerDispo, legerPref, setLegerPref } from '../../core/modeLeger';
import { setTextSizePref, textSizeDispo, textSizePref, type TextSize } from '../../core/uiScale';
import { canPrompt, installed, isIos, onInstallChange, promptInstall } from '../../core/install';
import { createOpeningPicker } from './openingPicker';

/**
 * PROFIL (refonte complète, retours du 3 nov.) — le mien (avatar de l'en-tête) ou celui d'un ami.
 *  - Bannière personnalisable (basse : retours live 02), avatar rond + cadre, pseudo + titre + badges + devise en
 *    en-tête COMPACT posé dessus ; photo et bannière en GIF importables (« Personnaliser »).
 *  - La vitrine (12 cartes) tient EN ENTIER au premier écran (téléphone : 4 × 3, ordinateur : 2 rangées de 6) ;
 *    les chiffres clés viennent après.
 *  - Onglets : TABLEAU (la VITRINE en premier — 12 cartes, 2 rangées de 6 —, puis les stats : succès X/Y, complétion,
 *    6★, série de connexion, complétion par thème, raretés) · COLLECTION (classeur épinglé) · ACTIVITÉ (gros drops,
 *    échanges, contrats) · AMIS (./friends.ts : parrainage, ajout, demandes, liste ; `#/profil/amis`).
 *  - Cosmétiques (bannières, cadres, titres, badges) : tout se débloque en jouant (src/core/cosmetics.ts), rien ne s'achète.
 */
export interface ProfileView {
  el: HTMLElement;
  enter(sub?: string): void;
  leave(): void;
}

/** vitrine : 2 rangées de 6 (retours live n°1) */
const SLOTS = 12;
const RANK: Record<RarityId, number> = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5, secret: 6 };
const best = (a: PlayerCard, b: PlayerCard) => RANK[b.rarity] - RANK[a.rarity] || a.bestMintNumber - b.bestMintNumber || (catalogEntry(a.cardId)?.num ?? 0) - (catalogEntry(b.cardId)?.num ?? 0);
/** le mot seul, accordé (« doublon » / « doublons ») : le nombre est affiché à part, formaté par fmtN (audit UX3-05 :
 *  retirer le nombre de `plural()` par regex cassait dès 1 000, à cause de l'espace insécable des milliers) */
const fmtDate = (t: number) => new Date(t).toLocaleDateString(locale(), { day: 'numeric', month: 'long', year: 'numeric' });
/** « nov. 2026 » (en-tête compact) */
const fmtMonth = (t: number) => new Date(t).toLocaleDateString(locale(), { month: 'short', year: 'numeric' });
/**
 * Photo / bannière importées (GIF, retours live 02) : un <img> — le GIF se lit tout seul, en boucle, sans son. En
 * « mouvements réduits » : une image FIXE, la 1re image peinte dans un <canvas> (affichable même si le fichier vient
 * d'un autre domaine : on ne relit jamais ses pixels).
 */
const lessMotion = matchMedia('not all');
const mediaHtml = (url: string, pos?: string) => {
  const st = posStyle(pos); // (30/11) cadrage choisi par le joueur
  return lessMotion.matches ? `<canvas class="pf-media pf-still"${st} data-src="${esc(url)}" aria-hidden="true"></canvas>` : `<img class="pf-media"${st} src="${esc(url)}" alt="" decoding="async">`;
};
function hydrateStills(root: HTMLElement) {
  root.querySelectorAll<HTMLCanvasElement>('canvas.pf-still[data-src]').forEach((c) => {
    const im = new Image();
    im.onload = () => {
      c.width = im.naturalWidth;
      c.height = im.naturalHeight;
      c.getContext('2d')?.drawImage(im, 0, 0);
    };
    im.src = c.dataset.src!;
    delete c.dataset.src;
  });
}
const ago = (t: number) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return tr('time.justNow');
  if (s < 3600) return tr('time.agoMin', { n: Math.floor(s / 60) });
  if (s < 86400) return tr('time.agoH', { n: Math.floor(s / 3600) });
  const d = Math.round(s / 86400);
  return d === 1 ? 'hier' : tr('time.agoD', { n: d });
};
type Tab = 'tableau' | 'collection' | 'amis' | 'activite' | 'reglages';

/** onglet Amis de mon profil (l'ancienne adresse #/amis y mène, main.ts) */
const FRIENDS_HREF = '#/profil/amis';

export function createProfileView(backend: GameBackend, shell: Shell, getViewer: () => Promise<ViewerScene>, logout: () => void): ProfileView {
  const el = h('section', 'view profile');
  el.innerHTML = `
    <div class="pf-wrap">
      <i class="pf-bg" hidden aria-hidden="true"></i>
      <div class="pf-top">
      <div class="pf-banner"><button class="btn-ghost pf-banner-btn" hidden>${tr('pf.customizeBtn')}</button></div>
      <div class="pf-head"></div>
      <div class="pf-tabs" data-seg-key="pf-tabs" role="tablist">
        <button role="tab" data-tab="tableau" class="on">${tr('pf.board')}</button><button role="tab" data-tab="collection">Collection</button><button role="tab" data-tab="amis" hidden>${tr('pf.tabFriends')} <b class="am-n"></b></button><button role="tab" data-tab="activite">${tr('pf.activity')}</button><button role="tab" data-tab="reglages" hidden>${tr('pf.tabSettings')}</button> <!-- i18n-ok -->
      </div>
      </div>
      <div class="pf-body">
      <div class="pf-pane p-tableau">
        <div class="pf-sec pf-case-sec">
          <div class="pf-tray">
            <div class="pf-sec-t"><h2>${tr('pf.vitrine')}</h2><span class="pf-count" hidden></span><span class="pf-auto"></span><span class="pf-tools"></span></div>
            <div class="pf-case all"></div>
            <div class="pf-edit-bar" hidden><span class="pf-edit-hint"></span><span class="pf-edit-more"><button type="button" class="pf-link pf-fill">${tr('pf.autoFill')}</button><button type="button" class="pf-link pf-clear">${tr('pf.removeAll')}</button></span></div>
          </div>
          <div class="pf-picker" hidden>
            <div class="pf-pick-t"><span class="pf-pick-h">${tr('pf.myColl')}</span><input class="search pf-search" type="search" placeholder="${tr('pf.search')}" autocomplete="off" spellcheck="false" aria-label="${tr('pf.searchMine')}"></div>
            <div class="pf-pick-hint"></div>
            <div class="starf pf-pick-stars" aria-label="${tr('pf.filterStars')}"></div>
            <div class="grid mini pf-pick-grid"></div>
            <div class="muted pf-pick-more" hidden></div>
          </div>
        </div>
        <div class="pf-keys"></div>
      </div>
      <div class="pf-pane p-collection" hidden>
        <div class="pf-sec pf-wish" hidden></div>
        <div class="pf-binders"></div>
        <div class="pf-nobinder muted" hidden></div>
        <div class="pf-sec pf-all-sec"><div class="pf-sec-t"><h2>${tr('pf.wholeColl')}</h2><span class="pf-count pf-all-n"></span></div>
          <div class="pf-all-tools"><input class="search pf-all-q" type="search" placeholder="${tr('pf.search')}" autocomplete="off" spellcheck="false" aria-label="${tr('pf.searchThis')}"><div class="pf-all-r" role="group" aria-label="${tr('pf.stars')}"></div></div>
          <div class="grid pf-all"></div><button class="btn-ghost pf-all-more" hidden>${tr('pf.more')}</button></div>
      </div>
      <div class="pf-pane p-activite" hidden><div class="pf-activity"></div></div>
      <div class="pf-pane p-amis" hidden></div>
      <div class="pf-pane p-reglages" hidden><div class="pf-set"></div></div>
      </div>
    </div>
    <div class="viewer-ui" hidden><button class="close" aria-label="${tr('pf.close')}">✕</button><div class="v-info"></div><div class="v-actions"></div></div>`;
  const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const banner = q('.pf-banner');
  const head = q('.pf-head');
  const bgEl = q('.pf-bg');
  const keysEl = q('.pf-keys');
  const caseSec = q('.pf-case-sec');
  const caseEl = q('.pf-case');
  const autoEl = q('.pf-case-sec .pf-auto');
  const countEl = q('.pf-case-sec .pf-count');
  const tools = q('.pf-case-sec .pf-tools');
  const editBar = q('.pf-edit-bar');
  const picker = q('.pf-picker');
  const setEl = q('.pf-set');
  // (18/12, Hugo) animation d'ouverture des boosters : dans les Paramètres (avant : fiche d'un booster) — créé une fois
  const openingPicker = createOpeningPicker(backend, shell);
  const activityEl = q('.pf-activity');
  // (v3.0.15) toute la page Amis (parrainage, ajout, demandes, liste) vit dans cet onglet ; active seulement quand on le regarde
  const friends = createFriendsView(backend, shell);
  q('.p-amis').append(friends.el);
  let friendsOn = false;
  function syncFriends() {
    const on = shown && tab === 'amis' && isMe();
    if (on === friendsOn) return;
    friendsOn = on;
    if (on) friends.enter();
    else friends.leave();
  }
  const viewerUi = q('.viewer-ui');
  const vInfo = q('.v-info');

  let who = '';
  /** (05/12) envies des autres joueurs, lues une fois par visite (renderWishes) */
  const wishCache = new Map<string, string[]>();
  /** la page est à l'écran (entre `enter` et `leave`) */
  let shown = false;
  let prof: Profile | null = null;
  let cards: PlayerCard[] = [];
  let token = 0;
  /**
   * (05/12, Hugo : « 1 à 2 s de latence en arrivant sur le profil ») dernier profil reçu par joueur, en mémoire : un
   * profil déjà vu s'affiche tout de suite, la lecture fraîche suit et ne redessine que si quelque chose a changé.
   * Aucun appel de plus au serveur (le même qu'avant, mais plus attendu).
   */
  const seen = new Map<string, { prof: Profile | null; cards: PlayerCard[]; sig: string }>();
  let open = false;
  let tab: Tab = 'tableau';
  let activity: ActivityItem[] | null = null;
  let cosmOpen = false;
  /** (14/11) l'atelier « Personnaliser » (./atelier.ts), ouvert par-dessus la page */
  let atelier: Atelier | null = null;
  /** shader du fond du profil (../bgShader.ts) : ce qui tourne, et de quoi l'arrêter */
  let bgShown = '';
  let bgStop: () => void = () => {};

  const isMe = () => !who || who === backend.state.user?.id;
  /** avatar : la photo importée (GIF) d'abord, sinon l'avatar Discord, sinon l'initiale */
  const avaHtml = (name: string, pos = prof?.cosmetics?.avatarPos) =>
    prof?.avatarMedia ? mediaHtml(prof.avatarMedia, pos) : prof?.avatarUrl ? `<img${posStyle(pos)} src="${esc(prof.avatarUrl)}" alt="">` : `<span>${esc(name.slice(0, 1) || '?')}</span>`;
  lessMotion.addEventListener('change', () => el.isConnected && renderHead());
  const ownedOf = () => (isMe() ? backend.state.collection : cards).filter((c) => catalogEntry(c.cardId));
  /** stats affichées : celles du serveur, sinon (mon profil, avant la réponse) calculées localement */
  const statsOf = (): PlayerStats =>
    prof?.stats ?? statsFrom(ownedOf(), { packsOpened: prof?.packsOpened ?? backend.state.user?.totalPacksOpened ?? 0, tradesDone: 0, contractsSigned: 0, streak: backend.state.user?.streak?.count ?? 0 });

  // ── onglets
  el.querySelectorAll<HTMLButtonElement>('.pf-tabs button').forEach((b) =>
    b.addEventListener('click', () => {
      tab = b.dataset.tab as Tab;
      syncTabs();
      if (tab === 'activite' && !activity) void loadActivity();
      // l'adresse suit l'onglet Amis : un lien vers #/profil/amis y ramène toujours
      if (isMe()) history.replaceState(history.state, '', tab === 'amis' ? FRIENDS_HREF : '#/profil');
    }),
  );
  function syncTabs() {
    el.querySelectorAll<HTMLButtonElement>('.pf-tabs button').forEach((b) => {
      const on = b.dataset.tab === tab;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', String(on));
    });
    for (const t of ['tableau', 'collection', 'amis', 'activite', 'reglages'] as Tab[]) q(`.p-${t}`).hidden = t !== tab;
    syncFriends();
    if (tab === 'collection' && allStale) renderAllCards();
    if (tab === 'collection') void renderWishes();
    requestAnimationFrame(markTabsOvf);
    // barre d'onglets défilante (360 px) : l'onglet choisi reste visible
    const on = el.querySelector<HTMLElement>('.pf-tabs button.on');
    if (on) q('.pf-tabs').scrollLeft = on.offsetLeft - (q('.pf-tabs').clientWidth - on.offsetWidth) / 2;
  }
  // onglets qui débordent à 360 px (« CLASSEMENT » coupé) : fondu au bord droit tant qu'il reste à voir (audit UX3-12)
  const tabsRow = q('.pf-tabs');
  segIndicator(tabsRow); // curseur qui coulisse d'un onglet à l'autre (morph.ts)
  const markTabsOvf = () => tabsRow.classList.toggle('ovf', tabsRow.scrollLeft + tabsRow.clientWidth < tabsRow.scrollWidth - 4);
  tabsRow.addEventListener('scroll', markTabsOvf, { passive: true });
  /** vitrine affichée : celle choisie (cartes encore possédées), sinon les 12 meilleures */
  function showcase(): { list: Array<{ cardId: string; rarity: RarityId }>; auto: boolean } {
    const mine = ownedOf();
    const has = new Set(mine.map((c) => `${c.cardId}:${c.rarity}`));
    const chosen = (prof?.showcase ?? []).filter((c) => has.has(`${c.cardId}:${c.rarity}`));
    if (chosen.length) return { list: chosen, auto: false };
    return { list: [...mine].sort(best).slice(0, SLOTS).map((c) => ({ cardId: c.cardId, rarity: c.rarity })), auto: true };
  }

  /**
   * Avatar + cadre (retours live 6, B4 / C14) : l'anneau de couleur (`--frame`, une couleur pure) et, pour un cadre
   * animé, son calque d'effets (`.pf-fx` : éclairs, flammes, auréole, cœurs, étoiles, néon — style.css). Ouvre
   * `.pf-ava-wrap` (à refermer par l'appelant, après l'étiquette éventuelle).
   */
  const avaRing = (fr: Cosmetic, ava: string, under = '') =>
    `<div class="pf-ava-wrap frame-${/^#/.test(fr.id) ? 'custom' : fr.id}">${framed(fr, ava, { cls: 'pf-ring', under })}`;

  // ── bannière + identité
  function renderHead() {
    const me = isMe();
    const name = prof?.name ?? (me ? backend.state.user?.name : '') ?? '';
    const cos = prof?.cosmetics ?? {};
    const bn = bannerOf(cos.banner);
    const fr = frameOf(cos.frame);
    const title = titleOf(cos.title);
    banner.style.background = bn.css ?? '';
    banner.dataset.banner = bn.id;
    // (retours live 6, C13) bannière GIF / image : la couleur choisie l'ENTOURE (contour) ; « Aucune couleur » = rien
    const bc = bannerColor(cos.banner);
    banner.style.setProperty('--bnc', bc ?? 'transparent');
    banner.classList.toggle('bn-color', !!bc);
    applyAccent(cos.accent);
    applyVitrine(cos.vitrine, cos.vitrineColor);
    // (14/11) fond du profil : généré par le navigateur, teinté par la couleur du profil (`--bgc`, cosmetiques.css)
    const bgc = backgroundOf(cos.background);
    bgEl.hidden = bgc.id === 'none';
    bgEl.style.background = bgc.css ?? '';
    bgEl.dataset.bg = bgc.id;
    // shader du fond (Braise, Orage, Nébuleuse, Synthwave) : un seul canevas, reposé seulement s'il change ; coupé sous l'atelier
    const bgKey = cosmOpen || bgc.id === 'none' ? '' : `${bgc.id}|${accentColor(cos.accent) ?? '#ffffff'}`;
    if (bgKey !== bgShown) {
      bgShown = bgKey;
      bgStop();
      bgStop = bgKey ? mountBgShader(bgEl, bgc.id, accentColor(cos.accent) ?? '#ffffff') : () => {};
    }
    // (14/11) accord : cadre + fond de la même matière → un plus derrière la photo, et la mention sous les badges
    const acc = accordOf(cos);
    // bannière importée (GIF ou image, retours live 02) : par-dessus la bannière cosmétique, sous le dégradé
    const bUrl = prof?.bannerMedia ?? '';
    const bm = banner.querySelector<HTMLElement>('.pf-bn-media');
    if ((bm?.dataset.url ?? '') !== bUrl || (bm?.dataset.pos ?? '') !== (cos.bannerPos ?? '') || (bm && bm.dataset.still !== String(lessMotion.matches))) {
      bm?.remove();
      if (bUrl) {
        banner.insertAdjacentHTML('afterbegin', `<div class="pf-bn-media" data-url="${esc(bUrl)}" data-pos="${esc(cos.bannerPos ?? '')}" data-still="${lessMotion.matches}">${mediaHtml(bUrl, cos.bannerPos)}</div>`);
        hydrateStills(banner);
      }
    }
    banner.classList.toggle('has-media', !!bUrl);
    // (v2.1.13) animation de profil (neige, aurore…) : un calque par-dessus la bannière, reposé seulement s'il change
    const fx = profileFxOf(cos.pfx).id;
    const fxEl = banner.querySelector<HTMLElement>('.pfx');
    if ((fxEl?.dataset.fx ?? 'none') !== fx) {
      fxEl?.remove();
      if (fx !== 'none') banner.insertAdjacentHTML('beforeend', pfxHtml(fx));
    }
    const bb = q<HTMLButtonElement>('.pf-banner-btn');
    bb.hidden = !me;
    const fresh = me && !cosmOpen ? newCosmetics().size : 0;
    bb.innerHTML = tr('pf.customizeNew', { x: fresh ? ` <i class="pf-new" title="${tr('pf.newTitle', { n: fresh })}">${fresh}<span> ${tr('pf.newWord', { n: fresh })}</span></i>` : '' });
    const ava = avaHtml(name);
    // (20/11) titre(s) unique(s) du joueur (« world first », uniqueTitle.ts) : juste sous le pseudo
    const uTags = utag(prof?.id ?? (me ? backend.state.user?.id : undefined));
    const badges = (cos.badges ?? []).map((id) => badgeOf(id)).filter((b): b is Cosmetic => !!b);
    // (05/12) « Je cherche » : du serveur ; sur mon profil, repli sur le choix gardé sur cet appareil
    const seekId = prof?.seekSub ?? (me ? (() => { try { return localStorage.getItem('bebou.seek') || undefined; } catch { return undefined; } })() : undefined);
    // en-tête compact (retours live 02) : pseudo, puis titre + badges sur UNE ligne, puis devise · « depuis » sur une ligne
    head.innerHTML = `${avaRing(fr, ava, acc ? accordFx(acc.matter) : '')}</div>
      <div class="pf-id">
        <h1${nameStyle(cos.nameColor)}>${esc(name)}</h1>${uTags ? `<div class="pf-utags">${uTags}</div>` : ''}
        ${seekId && subthemeById(seekId) ? `<div class="pf-seek">📌 ${tr('pf.seeks', { album: esc(subthemeById(seekId)!.label) })}</div>` : ''}
        ${title || badges.length ? `<div class="pf-tline">${title ? titleHtml(title.label, cos.titleStyle) : ''}${badges.length ? `<span class="pf-badges">${badges.map((b) => `<span class="pf-badge" title="${esc(b.label)} · ${esc(b.how)}" aria-label="${esc(b.label)}">${badgeIcon(b.id)} <i>${esc(b.label)}</i></span>`).join('')}</span>` : ''}</div>` : ''}
        ${acc ? `<div class="pf-accord" title="${esc(tr(`at.d.${acc.matter}` as MsgKey))}">${icon('link', 13)}<span>${tr('at.accordOn', { name: tr(`at.m.${acc.matter}` as MsgKey) })}</span></div>` : ''}
        <div class="pf-meta"><span class="pf-bio">${prof?.bio ? `« ${esc(prof.bio)} »` : me ? '<i>' + tr('pf.noInfo') + '</i>' : ''}</span>${prof?.joinedAt ? `<span class="pf-since" title="${tr('pf.since', { date: fmtDate(prof.joinedAt) })}">depuis ${fmtMonth(prof.joinedAt)}</span>` : ''}</div>
      </div>
      <div class="pf-actions">${me ? `<button class="btn-ghost pf-bio-edit" aria-label="${tr('pf.editInfo')}" title="${tr('pf.editInfo')}">${icon('pen', 14)}<span> ${tr('pf.info')}</span></button>` : `<button class="btn-primary pf-see-coll">${tr('pf.seeColl')}</button><a class="btn-ghost pf-trade" href="#/echanges" aria-label="${tr('pf.offerTrade')}">${tr('pf.tradeShort')}</a>${backend.state.user && who ? `<a class="btn-ghost pf-msg" href="#/chat/${dmKey(backend.state.user.id, who)}" aria-label="${tr('am.messageTitle', { name: esc(name) })}">${tr('am.message')}</a><a class="btn-ghost pf-duel" href="${challengeHref(who)}" aria-label="${tr('am.challengeTitle', { name: esc(name) })}">${tr('am.challenge')}</a>` : ''}${friendBtn(backend, who, name, 'short')}`}</div>`;
    hydrateStills(head);
    head.querySelector('.pf-see-coll')?.addEventListener('click', () => {
      tab = 'collection';
      syncTabs();
      q('.pf-tabs').scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    head.querySelector('.pf-bio-edit')?.addEventListener('click', editBio);
    // (retours de Hugo) onglets réservés à mon profil : Amis, Paramètres (compte, langue, son, notifications…)
    const tabBtn = (t: string) => q<HTMLButtonElement>(`.pf-tabs button[data-tab="${t}"]`);
    tabBtn('amis').hidden = !me;
    syncFriendCount();
    tabBtn('reglages').hidden = !me;
    if (!me && (tab === 'amis' || tab === 'reglages')) ((tab = 'tableau'), syncTabs());
    if (me) renderSettings();
    else setEl.replaceChildren();
    head.querySelector('.pf-trade')?.addEventListener('click', () => sessionStorage.setItem('bebou.tradeWith', who));
  }
  /**
   * Cosmétiques débloqués depuis la dernière ouverture du panneau (pastille « nouveau » : audit UX3-18). Clés
   * `famille:id` (« gold » existe en bannière ET en cadre). Première visite : tout ce qui est déjà débloqué est « vu ».
   */
  const COSM_SEEN = 'bebou.cosm.seen';
  const unlockedKeys = () => {
    const st = statsOf();
    return [
      ...unlockedIds(BANNERS, st).map((id) => `banner:${id}`),
      ...unlockedIds(FRAMES, st).map((id) => `frame:${id}`),
      ...unlockedIds(TITLES, st).map((id) => `title:${id}`),
      ...unlockedIds(BADGES, st).map((id) => `badge:${id}`),
      ...unlockedIds(ACCENTS, st).map((id) => `accent:${id}`),
      ...unlockedIds(VITRINES, st).map((id) => `vitrine:${id}`), // i18n-ok
      ...unlockedIds(BACKGROUNDS, st).map((id) => `background:${id}`),
      ...unlockedIds(TITLE_STYLES, st).map((id) => `tstyle:${id}`),
      ...unlockedIds(PROFILE_FX, st).map((id) => `pfx:${id}`),
    ];
  };
  /**
   * Couleur du profil (retours 04/11) : on redéfinit les accents du site (--rose, --rose-l) à l'échelle de la page profil
   * + --pa pour les accents propres au profil (titre, cadre « aucun », bordures). Profil d'un ami : SA couleur.
   */
  function applyAccent(id?: string) {
    const c = accentColor(id);
    el.classList.toggle('has-accent', !!c);
    // texte posé SUR la couleur (onglet actif, boutons) : sombre sur une couleur claire, clair sur une couleur sombre
    const lum = c ? (([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b)([1, 3, 5].map((i) => (parseInt(c.slice(i, i + 2), 16) / 255) ** 2.2)) : 1;
    for (const [k, v] of [['--pa', c], ['--pa-ink', c ? (lum > 0.18 ? '#170a06' : '#fff6ee') : undefined], ['--rose', c], ['--rose-l', c ? `color-mix(in srgb, ${c} 45%, #fff6ee)` : undefined]] as const) {
      if (v) el.style.setProperty(k, v);
      else el.style.removeProperty(k);
    }
  }
  /** Vitrine (retours 05/11) : fond choisi + sa couleur (bordure, lueur, étagère) ; sans choix : celle du profil. */
  function applyVitrine(id?: string, color?: string) {
    const box = el.querySelector<HTMLElement>('.pf-case');
    if (!box) return;
    const v = vitrineOf(id);
    const c = accentColor(color);
    box.style.background = id || c ? v.css ?? '' : '';
    box.classList.toggle('has-vc', !!(id || c));
    box.dataset.vit = v.id;
    if (c) box.style.setProperty('--vc', c);
    else box.style.removeProperty('--vc');
  }
  function newCosmetics(): Set<string> {
    const all = unlockedKeys();
    try {
      const raw = localStorage.getItem(COSM_SEEN);
      if (!raw) {
        // pas de stats serveur encore (profil en chargement) : on n'initialise pas sur des stats partielles
        if (prof?.stats) localStorage.setItem(COSM_SEEN, JSON.stringify(all));
        return new Set();
      }
      const seen = new Set(JSON.parse(raw) as string[]);
      return new Set(all.filter((k) => !seen.has(k)));
    } catch {
      return new Set();
    }
  }
  const markCosmSeen = () => {
    try {
      localStorage.setItem(COSM_SEEN, JSON.stringify(unlockedKeys()));
    } catch {
      /* stockage bloqué */
    }
  };
  /**
   * (14/11) « Personnaliser » ouvre l'ATELIER (./atelier.ts) : aperçu vivant, tuiles, essai des éléments verrouillés.
   * Il travaille sur un brouillon ; la page ne change qu'à l'enregistrement (`closed(kept)`).
   */
  const openCosm = () => {
    if (atelier) return;
    const fresh = newCosmetics();
    markCosmSeen();
    const name = prof?.name ?? backend.state.user?.name ?? '';
    const f0 = [...fresh][0]?.split(':')[0] ?? '';
    const first = f0 === 'tstyle' ? 'title' : (['background', 'banner', 'frame', 'title', 'accent', 'vitrine', 'badge'].includes(f0) ? (f0 as AtelierFam) : undefined);
    cosmOpen = true;
    atelier = openAtelier({
      backend,
      shell,
      name,
      avaHtml: (pos) => avaHtml(name, pos),
      avaUrl: () => prof?.avatarMedia ?? prof?.avatarUrl ?? '',
      hasAvatar: () => !!prof?.avatarMedia,
      bannerUrl: () => prof?.bannerMedia ?? '',
      cosmetics: prof?.cosmetics ?? {},
      stats: statsOf(),
      showcase: showcase().list,
      fresh,
      first,
      media: mediaAction,
      closed: (kept) => {
        atelier = null;
        cosmOpen = false;
        if (kept) prof = prof ? { ...prof, cosmetics: kept } : prof;
        // (15/11, retour de Tom « la vitrine n'existe plus ») tout le profil, pas seulement l'en-tête : une collection
        // arrivée pendant que l'atelier était ouvert (passage d'office) n'était jamais peinte dans la vitrine
        renderAll();
      },
    });
    renderHead();
  };
  q('.pf-banner-btn').addEventListener('click', openCosm);
  /** « Équiper → » des succès, passage d'office (atelierOnce.ts) : l'atelier s'ouvre dès que MON profil est affiché */
  const openCosmIfAsked = () => {
    if (!shown || !isMe() || el.classList.contains('loading') || !sessionStorage.getItem(OPEN_COSM)) return;
    sessionStorage.removeItem(OPEN_COSM);
    openCosm();
  };
  window.addEventListener(OPEN_COSM_EVT, openCosmIfAsked);

  /**
   * Photo de profil / bannière À TOI (retours live 02) : GIF animé (ou image) importé, ≤ 2 Mo (démo : 700 Ko),
   * enregistré tout de suite (indépendant d'« Enregistrer » : ce n'est pas un cosmétique à débloquer). Sans fichier :
   * l'avatar Discord et la bannière choisie. (14/11) Lancé par les crayons posés sur la photo et la bannière de l'atelier.
   */
  function mediaAction(kind: ProfileMediaKind, remove: boolean, btn: HTMLButtonElement) {
    const field = kind === 'avatar' ? 'avatarMedia' : 'bannerMedia';
    const send = (file: File | null) =>
      void guarded(`media-${kind}`, btn, async () => {
        try {
          const url = await busyButton(btn, backend.setProfileMedia(kind, file));
          // (30/11) nouvelle image : le cadrage de l'ancienne ne vaut plus
          const posKey = kind === 'avatar' ? 'avatarPos' : 'bannerPos';
          prof = prof ? { ...prof, [field]: url, cosmetics: { ...(prof.cosmetics ?? {}), [posKey]: undefined } } : prof;
          atelier?.resetPos(posKey);
          toast(file ? (kind === 'avatar' ? tr('pf.avatarSaved') : tr('pf.bannerSaved')) : kind === 'avatar' ? tr('pf.avatarRemoved') : tr('pf.bannerRemoved'), 'ok');
          shell.sfx.chime(2, 0.06);
        } catch (e) {
          toast(errMsg(e), 'err');
        }
        renderHead();
        atelier?.refresh();
      });
    if (remove) return send(null);
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = PROFILE_MEDIA_TYPES.join(',');
    inp.addEventListener('change', () => {
      const f = inp.files?.[0];
      if (!f) return;
      // refus clair AVANT l'envoi (le serveur revérifie)
      const bad = profileMediaProblem(f.size, f.type, backend.state.mode === 'demo' ? PROFILE_MEDIA_DEMO_MAX : PROFILE_MEDIA_MAX);
      if (bad) return void toast(errText(bad), 'err');
      send(f);
    });
    inp.click();
  }

  function editBio() {
    const box = head.querySelector<HTMLElement>('.pf-bio')!;
    box.innerHTML = `<input class="pf-bio-in" maxlength="80" placeholder="${tr('pf.infoField')}" value="${esc(prof?.bio ?? '')}">`;
    const inp = box.querySelector<HTMLInputElement>('input')!;
    inp.focus();
    let done = false;
    const save = async () => {
      if (done) return;
      done = true;
      try {
        await backend.setBio(inp.value);
        prof = prof ? { ...prof, bio: inp.value.replace(/\s+/g, ' ').trim().slice(0, 80) || undefined } : prof;
        toast(tr('pf.infoSaved'), 'ok');
      } catch (e) {
        toast(errMsg(e), 'err');
      }
      renderHead();
    };
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') void save();
      if (e.key === 'Escape') ((done = true), renderHead());
    });
    inp.addEventListener('blur', () => void save());
  }

  // ── PARAMÈTRES (mon profil seulement) : les réglages du joueur au même endroit. Le son et la langue reprennent
  // ceux de l'en-tête (mêmes modules, mémorisés pareil) ; notifications et hors connexion sont les fiches d'origine.
  function renderSettings() {
    setEl.replaceChildren();
    const sec = (title: string) => {
      const d = h('section', 'pf-set-sec');
      d.innerHTML = `<h3 class="pf-set-t">${title}</h3>`;
      setEl.append(d);
      return d;
    };
    const sw = (parent: HTMLElement, label: string, on: boolean, title: string, note = '') => {
      const b = h('button', 'pf-set-sw') as HTMLButtonElement;
      b.type = 'button';
      b.setAttribute('role', 'switch');
      b.setAttribute('aria-checked', String(on));
      b.title = title;
      b.innerHTML = `<span>${label}<small>${note}</small></span><i aria-hidden="true">${on ? tr('common.yes') : tr('common.no')}</i>`;
      parent.append(b);
      const set = (v: boolean) => {
        b.setAttribute('aria-checked', String(v));
        b.querySelector('i')!.textContent = v ? tr('common.yes') : tr('common.no');
      };
      return { b, set };
    };
    // langue
    const lg = sec(tr('lang.label'));
    const cur = lang();
    lg.insertAdjacentHTML('beforeend', `<div class="pf-set-seg" role="group" aria-label="${tr('lang.label')}"><button type="button" data-l="fr" aria-pressed="${cur === 'fr'}">Français</button><button type="button" data-l="en" aria-pressed="${cur === 'en'}">English</button></div>`); // i18n-ok
    lg.querySelectorAll<HTMLButtonElement>('.pf-set-seg button').forEach((b) =>
      b.addEventListener('click', () => {
        const to = b.dataset.l as 'fr' | 'en';
        if (to !== lang()) void setLang(to).then((ok) => ok || toast(tr('lang.failed'), 'err'));
      }),
    );
    // son
    const sd = sec(tr('vol.title'));
    const mute = sw(sd, tr('pf.set.sound'), soundOn(), tr('vol.title'));
    const volRow = h('div', 'pf-set-vol');
    volRow.innerHTML = `<input class="vol" type="range" min="0" max="100" step="5" value="${Math.round(soundVolume() * 100)}" aria-label="${tr('pf.set.volume')}"><b>${Math.round(soundVolume() * 100)}</b>`;
    sd.append(volRow);
    const volIn = volRow.querySelector<HTMLInputElement>('input')!;
    const paintVol = () => volIn.style.setProperty('--v', volIn.value);
    paintVol();
    const setSnd = (on: boolean) => {
      (shell as Shell & { setSound(on: boolean): void }).setSound(on);
      mute.set(on);
      document.querySelector<HTMLElement>('.snd')?.classList.toggle('off', !on); // (l'icône de l'en-tête suit)
    };
    mute.b.addEventListener('click', () => setSnd(!soundOn()));
    volIn.addEventListener('input', () => {
      paintVol();
      const v = Number(volIn.value) / 100;
      (shell as Shell & { setVolume(v: number): void }).setVolume(v);
      volRow.querySelector('b')!.textContent = String(Math.round(v * 100));
      if (v > 0 && !soundOn()) setSnd(true);
    });
    volIn.addEventListener('change', () => shell.sfx.tick(1.2, 0.08));
    const pad = sw(sd, tr('vol.pad'), padOn(), tr('vol.padTitle'));
    pad.b.addEventListener('click', () => {
      setPadOn(!padOn());
      pad.set(padOn());
      shell.sfx.setPad(padOn());
    });
    if (Sfx.silentSupported()) {
      const sl = sw(sd, tr('vol.silent'), silentOn(), tr('vol.silentTitle'), ' · iPhone'); // i18n-ok
      sl.b.addEventListener('click', () => {
        setSilentOn(!silentOn());
        sl.set(silentOn());
        shell.sfx.setPlayThroughSilent(silentOn());
      });
    }
    // vibrations (au doigt seulement : sur ordinateur rien ne vibre)
    if (coarseQ.matches) {
      const note = haptics.support === 'ios' ? tr('vol.hapIos') : haptics.support === 'none' ? tr('vol.hapNone') : '';
      const hp = sw(sd, tr('vol.haptics'), haptics.enabled, tr('vol.hapTitle', { ios: haptics.support === 'ios' ? tr('vol.hapIosNote') : '' }), note);
      hp.b.addEventListener('click', () => {
        haptics.enabled = !haptics.enabled;
        hp.set(haptics.enabled);
        haptics.pulse([40, 60, 40]);
      });
    }
    // (16/12) affichage : mode léger, au téléphone seulement (src/core/modeLeger.ts)
    if (legerDispo()) {
      const disp = sec(tr('pf.set.display'));
      // (18/12, Hugo) taille du texte : toute l'interface grossit d'un cran (src/core/uiScale.ts)
      if (textSizeDispo()) {
        const row = h('div', 'pf-set-row pf-txt');
        row.innerHTML = `<span>${tr('pf.txt')}<small>${tr('pf.txtD')}</small></span><div class="seg" role="radiogroup" aria-label="${tr('pf.txt')}">${(['n', 'l', 'xl'] as const).map((k) => `<button type="button" role="radio" data-k="${k}">${tr(`pf.txt.${k}`)}</button>`).join('')}</div>`;
        const mark = () => row.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => { b.classList.toggle('on', b.dataset.k === textSizePref()); b.setAttribute('aria-checked', String(b.dataset.k === textSizePref())); });
        row.querySelectorAll<HTMLButtonElement>('[data-k]').forEach((b) => b.addEventListener('click', () => { setTextSizePref(b.dataset.k as TextSize); mark(); }));
        mark();
        disp.append(row);
      }
      const lgr = sw(disp, tr('pf.leger'), legerPref(), tr('pf.legerT'), tr('pf.legerD'));
      lgr.b.addEventListener('click', () => {
        setLegerPref(!legerPref());
        lgr.set(legerPref());
      });
    }
    // (18/12, Hugo) ouverture des boosters : le style, pour tous les boosters
    sec(tr('ps.anim')).append(openingPicker.el);
    openingPicker.render();
    // (18/12, Hugo) installer l'app : bouton du navigateur (Android, ordinateur) ou le geste à faire (iPhone) — src/core/install.ts
    if (!installed()) {
      const row = h('div', 'pf-set-row pf-inst');
      const paint = () => {
        if (installed()) return void row.closest('.pf-set-sec')?.remove();
        const how = canPrompt() ? '' : `<p class="pf-inst-how">${isIos() ? tr('pf.installIos') : tr('pf.installOther')}</p>`;
        row.innerHTML = `<span>${tr('pf.install')}<small>${tr('pf.installD')}</small></span>${canPrompt() ? `<button type="button" class="btn sm accent pf-inst-b">${tr('pf.installBtn')}</button>` : ''}${how}`;
        row.querySelector('.pf-inst-b')?.addEventListener('click', () => void promptInstall().then((ok) => { if (ok) toast(tr('pf.installDone')); paint(); }));
      };
      paint();
      const unsub = onInstallChange(() => (row.isConnected ? paint() : unsub()));
      sec(tr('pf.install')).append(row);
    }
    // notifications, hors connexion : les fiches d'origine
    sec(tr('pf.set.notifs')).append(notifPanel(backend));
    const off = sec(tr('pf.set.offline'));
    // (05/12, Hugo) économie de données : rien ne se précharge d'avance (src/core/saveData.ts)
    const sv = sw(off, tr('pf.saveData'), saveDataPref(), tr('pf.saveDataT'), tr('pf.saveDataD'));
    sv.b.addEventListener('click', () => {
      setSaveDataPref(!saveDataPref());
      sv.set(saveDataPref());
    });
    off.append(offlinePanel(backend));
    // compte : déconnexion (ou remise à zéro de la démo), avec confirmation
    const ac = sec(tr('pf.account'));
    const demo = backend.state.mode === 'demo';
    const outLabel = demo ? tr('pf.resetDemo') : tr('pf.logout');
    ac.insertAdjacentHTML('beforeend', `<div class="pf-account-b"><button type="button" class="btn-ghost pf-out">${outLabel}</button><span class="muted">${demo ? tr('pf.resetDemoD') : tr('pf.logoutD')}</span></div>`);
    const out = ac.querySelector<HTMLButtonElement>('.pf-out')!;
    let armed = 0;
    out.addEventListener('click', () => {
      if (!armed) {
        out.textContent = demo ? tr('pf.resetSure') : tr('pf.logoutSure');
        out.classList.add('danger');
        // la confirmation se désarme seule au bout de 4 s
        armed = window.setTimeout(() => {
          armed = 0;
          out.textContent = outLabel;
          out.classList.remove('danger');
        }, 4000);
        return;
      }
      clearTimeout(armed);
      logout();
    });
  }

  // ── TABLEAU : la vitrine, puis 3 chiffres clés (complétion, 6★, succès)
  /**
   * (V2 lisibilité) Un CODE COULEUR fixe, tiré des raretés (la seule couleur de la DA) et le même partout :
   *  bleu (3★) = progression de la collection · doré (5★) = succès · arc-en-ciel (6★) / corail (secrète) = prestige ·
   *  vert (2★) = activité. Les zéros sont estompés : l'œil va aux vrais chiffres.
   */
  const barPct = (have: number, of: number) => (have ? Math.max(1.5, (have / Math.max(1, of)) * 100) : 0).toFixed(1);
  function renderStats() {
    const st = statsOf();
    const all = st.total || PUBLIC_CARD_COUNT;
    const pct = (st.uniques / Math.max(1, all)) * 100;
    // succès débloqués (les succès de l'espace Jeux) — remplace le « plus gros drop » (retours live n°1)
    // (perf : `eco.snapshot` est un calcul complet en démo — lu UNE fois, pas une fois par succès)
    const mySnap = () => (isMe() ? backend.eco.snapshot : null);
    const ach = prof?.achievements ?? ((snap) => (snap ? { done: visibleAchievementsDone(snap.achievements.stats, Date.now()), total: visibleAchievements(Date.now()).length } : null))(mySnap());
    // les 3 chiffres clés juste APRÈS la vitrine (retours live 02 : la vitrine d'abord)
    keysEl.innerHTML =
      `<div class="pf-key k-prog"><span class="pf-k-l">${tr('pf.completion')}</span><b class="pf-k-v">${fmtPct(pct)}</b><span class="pf-k-s">${tr('pf.cardsOf', { n: fmtN(st.uniques), total: fmtN(all) })}</span><i class="pf-k-bar"><i style="width:${barPct(st.uniques, all)}%"></i></i></div>` +
      `<div class="pf-key k-myth${st.mythics ? '' : ' zero'}"><span class="pf-k-l">${tr('pf.mythics')}</span><b class="pf-k-v">${fmtN(st.mythics)}</b><span class="pf-k-s${st.secrets ? ' has-secret' : ''}">${st.secrets ? `+ ${fmtN(st.secrets)} ${tr('pf.w.secret', { n: st.secrets })} ✷` : tr('pf.rarest')}</span></div>` +
      (ach
        ? `<${isMe() ? 'a href="#/succes"' : 'div'} class="pf-key k-ach"><span class="pf-k-l">${tr('pf.achievements')}</span><b class="pf-k-v">${ach.done}<small>/${ach.total}</small></b><span class="pf-k-s">${isMe() ? tr('pf.seeAch') : tr('pf.unlockedW')}</span><i class="pf-k-bar"><i style="width:${barPct(ach.done, ach.total)}%"></i></i></${isMe() ? 'a' : 'div'}>`
        : '');
    // (05/12, Hugo) parrainage plus visible : sur MON profil, sous les chiffres clés, un lien vers l'onglet Amis
    const refEl = keysEl.parentElement?.querySelector<HTMLElement>(':scope > .pf-ref');
    if (isMe() && backend.state.user && !refEl) {
      const a = h('a', 'pf-ref', `🎁 <b>${tr('pf.refT')}</b><span>${tr('pf.refS', { n: REFERRAL.packs, k: REFERRAL.packsToPay })}</span><i aria-hidden="true">›</i>`);
      a.setAttribute('href', '#/profil/amis');
      keysEl.after(a);
    } else if (!isMe()) refEl?.remove();
  }


  // ── VITRINE : affichage (lecture) ; l'édition (choix, retrait, glisser-déposer) est dans showcaseEditor.ts
  const editor = createShowcaseEditor({
    slots: SLOTS,
    caseEl,
    pickerEl: picker,
    owned: ownedOf,
    sort: best,
    sfx: shell.sfx,
    onChange: renderEditTools,
  });
  /** en édition : compteur « 8/12 », consigne, Annuler / Enregistrer (actif seulement s'il y a un changement) */
  function renderEditTools() {
    if (!editor.active) return;
    const n = editor.value().length;
    countEl.hidden = false;
    countEl.innerHTML = `<b>${n}</b>/${SLOTS}`;
    countEl.classList.toggle('full', n >= SLOTS);
    const save = tools.querySelector<HTMLButtonElement>('.pf-save');
    if (save) save.disabled = !editor.dirty();
    editBar.querySelector<HTMLElement>('.pf-edit-hint')!.textContent = n ? (coarseQ.matches ? tr('pf.vit.dragTouch') : tr('pf.vit.dragMouse')) : tr('pf.vit.empty');
    editBar.querySelector<HTMLButtonElement>('.pf-fill')!.disabled = n >= SLOTS;
    editBar.querySelector<HTMLButtonElement>('.pf-clear')!.disabled = !n;
  }
  const coarseQ = matchMedia('(pointer: coarse)');
  editBar.querySelector('.pf-fill')!.addEventListener('click', () => editor.fill());
  editBar.querySelector('.pf-clear')!.addEventListener('click', () => editor.clear());

  function startEditing() {
    if (open) closeViewer();
    caseSec.classList.add('editing');
    el.classList.add('pf-editing');
    editBar.hidden = false;
    autoEl.textContent = '';
    tools.innerHTML = `<button class="btn-ghost pf-cancel">${tr('pf.cancel')}</button><button class="btn-primary pf-save" disabled>${tr('pf.save')}</button>`;
    tools.querySelector('.pf-cancel')!.addEventListener('click', stopEditing);
    const saveBtn = tools.querySelector<HTMLButtonElement>('.pf-save')!;
    saveBtn.addEventListener('click', async () => {
      const cardsOut = editor.value();
      try {
        await busyButton(saveBtn, backend.setShowcase(cardsOut));
        prof = prof ? { ...prof, showcase: cardsOut } : prof;
        toast(cardsOut.length ? tr('pf.vit.saved') : tr('pf.vit.auto'), 'ok');
        shell.sfx.chime(2, 0.06);
        stopEditing();
      } catch (e) {
        toast(errMsg(e), 'err');
      }
    });
    editor.start(showcase().list);
    // bouton « retour » du téléphone : quitte l'édition (sans enregistrer) au lieu de quitter la page
    pushLayer(stopEditing);
    caseSec.scrollIntoView({ block: 'start', behavior: lessMotion.matches ? 'auto' : 'smooth' });
  }
  function stopEditing() {
    if (!editor.active) return;
    popLayer(stopEditing);
    editor.stop();
    caseSec.classList.remove('editing');
    el.classList.remove('pf-editing');
    editBar.hidden = true;
    countEl.hidden = true;
    renderCase();
  }
  // Échap : quitte l'édition sans enregistrer (pendant un glissé, l'éditeur annule le glissé et arrête l'événement)
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !editor.active || !el.isConnected || open) return;
    if ((e.target as HTMLElement)?.closest?.('.pf-search') && (e.target as HTMLInputElement).value) return;
    stopEditing();
  });

  function renderCase() {
    if (editor.active) return;
    const me = isMe();
    // (v2.0.6, retour de Tom) profil en cours de chargement : cases vides, pas une vitrine provisoire (mes meilleures
    // cartes ou l'ancienne vitrine s'affichaient une seconde avant la vraie)
    const loading = el.classList.contains('loading');
    const sc = loading ? { list: [], auto: false } : showcase();
    const list = sc.list;
    autoEl.textContent = sc.auto && list.length ? (me ? tr('pf.vit.bestMine') : tr('pf.vit.bestTheirs')) : '';
    tools.innerHTML = me && !loading && ownedOf().length ? `<button class="btn-ghost pf-edit">${sc.auto ? tr('pf.vit.pick') : tr('pf.edit')}</button>` : '';
    tools.querySelector('.pf-edit')?.addEventListener('click', startEditing);
    caseEl.replaceChildren();
    caseEl.classList.toggle('is-empty', !list.length);
    // retours live 02 : les 12 cases toujours (plus de « Voir les 12 » au téléphone), au premier écran
    for (let i = 0; i < SLOTS; i++) {
      const c = list[i];
      const wrap = h('div', `pf-slot${c ? ' filled' : ' free'}`);
      wrap.style.setProperty('--i', String(i));
      let t: HTMLElement | null = null;
      // (15/11) une carte illisible (retirée du catalogue, renommée…) ne fait plus tomber toute la vitrine
      try {
        t = c && catalogEntry(c.cardId) ? cardTile(c.cardId, c.rarity) : null;
      } catch {
        t = null;
      }
      if (t && c) {
        wrap.append(t);
        t.addEventListener('click', () => void openCard(c.cardId, c.rarity, t));
      } else wrap.innerHTML = `<div class="pf-empty"></div>`;
      caseEl.append(wrap);
    }
    if (!list.length && !loading) caseEl.insertAdjacentHTML('beforeend', `<div class="pf-none">${me ? tr('pf.vit.openSome') : tr('pf.noCardYet')}</div>`);
  }
  /**
   * (retours Hugo et Tom, 10/11) TOUTE LA COLLECTION d'un joueur, pas seulement son classeur épinglé : recherche par nom,
   * filtre par étoiles, de la plus rare à la moins rare, par paquets de 60 (« Voir plus »). Toucher = la carte en grand.
   */
  const ALL_STEP = 60;
  let allShown = ALL_STEP;
  let allR = '';
  /** (05/12, Hugo) profil d'un autre joueur : seulement ses doublons qui me manquent (« Échangeables ») */
  let onlyTradeable = false;
  const allQ = q<HTMLInputElement>('.pf-all-q');
  const fold = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  // (audit 12/11, S14 / M-07) la grille « Toute la collection » (tri complet + 60 tuiles) n'est construite que si son
  // onglet est affiché ; sinon elle est marquée à refaire et se construit à l'ouverture de l'onglet
  let allStale = false;
  /**
   * (05/12, Hugo) profil d'un autre joueur, onglet Collection (pas à l'arrivée) : SES ENVIES, celles dont j'ai un doublon
   * libre d'abord, avec « Proposer » (le composeur s'ouvre avec lui et ma carte déjà dans « Je donne »).
   * Une lecture ponctuelle par joueur et par visite de la page.
   */
  async function renderWishes() {
    const box = q('.pf-wish');
    const uid = who;
    if (isMe() || !uid || !backend.state.user) return void (box.hidden = true);
    let ids = wishCache.get(uid);
    if (!ids) {
      try {
        ids = await backend.friendWishlist(uid);
      } catch {
        ids = [];
      }
      wishCache.set(uid, ids);
    }
    if (uid !== who) return;
    const locked = lockedCards(backend.state);
    const prot = new Set(backend.state.tradeProtected);
    const mineFree = (id: string) => {
      const c = backend.state.collection.find((x) => x.cardId === id && x.count > 1);
      return c && !prot.has(id) ? { c, free: c.count - 1 - (locked.get(cardKey(c)) ?? 0) } : null;
    };
    const rows = ids.map((id) => ({ id, e: catalogEntry(id), m: mineFree(id) })).filter((x) => x.e && x.e.rarity !== 'secret');
    rows.sort((a, b) => Number((b.m?.free ?? 0) > 0) - Number((a.m?.free ?? 0) > 0));
    box.hidden = !rows.length;
    if (!rows.length) return;
    const can = rows.filter((x) => (x.m?.free ?? 0) > 0).length;
    box.innerHTML = `<div class="pf-sec-t"><h2>♥ ${tr('pf.theirWishes')}</h2><span class="pf-count">${can ? tr('pf.wishCan', { n: can }) : fmtN(rows.length)}</span></div><div class="pf-wl">${rows
      .slice(0, 30)
      .map((x) => `<span class="pf-wi${(x.m?.free ?? 0) > 0 ? ' can' : ''}" style="--rc:${rarity(x.e!.rarity).hex}"><b>${esc(x.e!.name)}</b> ${starsHtml(x.e!.rarity)}${(x.m?.free ?? 0) > 0 ? `<button class="linkish pf-wi-go" data-c="${esc(`${x.m!.c.cardId}:${x.m!.c.rarity}`)}">${tr('pf.wishOffer')}</button>` : ''}</span>`)
      .join('')}</div>`;
    box.querySelectorAll<HTMLButtonElement>('.pf-wi-go').forEach((b) =>
      b.addEventListener('click', () => {
        sessionStorage.setItem('bebou.tradeWith', who);
        sessionStorage.setItem('bebou.tradeGive', b.dataset.c!);
        navigate('#/echanges/composer');
      }),
    );
  }
  function renderAllCards() {
    if (tab !== 'collection') return void (allStale = true);
    allStale = false;
    const owned = ownedOf();
    const rEl = q('.pf-all-r');
    const ranks = [...new Set(owned.map((c) => c.rarity))].sort((a, b) => rarity(b).rank - rarity(a).rank);
    rEl.innerHTML = `${isMe() ? '' : `<button class="chip pf-trd${onlyTradeable ? ' on' : ''}" data-trd="1" style="--rc:#6f9a74" aria-pressed="${onlyTradeable}">🤝 ${tr('pf.tradeable')}</button>`}<button class="chip${allR ? '' : ' on'}" data-r="">${tr('pf.all')}</button>${ranks.map((r) => `<button class="chip${allR === r ? ' on' : ''}" data-r="${r}" style="--rc:${rarity(r).hex}">${starsHtml(r)}</button>`).join('')}`;
    const needle = fold(allQ.value.trim());
    const mineIds = onlyTradeable && !isMe() ? new Set(backend.state.collection.map((c) => c.cardId)) : null;
    const list = owned
      .filter((c) => (!mineIds || (c.count > 1 && !mineIds.has(c.cardId))) && (!allR || c.rarity === allR) && (!needle || fold(catalogEntry(c.cardId)?.name ?? '').includes(needle)))
      .sort((a, b) => rarity(b.rarity).rank - rarity(a.rarity).rank || (catalogEntry(a.cardId)?.name ?? '').localeCompare(catalogEntry(b.cardId)?.name ?? '', locale()));
    q('.pf-all-n').textContent = `${fmtN(list.length)} carte${list.length > 1 ? 's' : ''}`;
    const g = q('.pf-all');
    g.replaceChildren();
    for (const c of list.slice(0, allShown)) {
      const t = cardTile(c.cardId, c.rarity, { count: c.count });
      t.addEventListener('click', () => void openCard(c.cardId, c.rarity, t));
      g.append(t);
    }
    if (!list.length) g.append(h('div', 'muted', owned.length ? tr('pf.noMatch') : tr('pf.noCardYet')));
    q('.pf-all-more').hidden = list.length <= allShown;
  }
  q('.pf-all-r').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-trd]')) {
      onlyTradeable = !onlyTradeable;
      allShown = ALL_STEP;
      return renderAllCards();
    }
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-r]');
    if (!b) return;
    allR = b.dataset.r ?? '';
    allShown = ALL_STEP;
    renderAllCards();
  });
  // (audit 12/11, S14 / A4-06) recherche temporisée (tri complet de la collection à chaque frappe sinon)
  let allQT = 0;
  allQ.addEventListener('input', () => {
    allShown = ALL_STEP;
    clearTimeout(allQT);
    allQT = window.setTimeout(renderAllCards, 150);
  });
  q('.pf-all-more').addEventListener('click', () => {
    allShown += ALL_STEP * 2;
    renderAllCards();
  });

  /** Classeurs épinglés : un bloc par classeur, 3 au plus (sondage 11/11). Seul : 24 cartes ; à plusieurs : 12 chacun, « + N autres » déplie. */
  function renderBinder() {
    const box = q('.pf-binders');
    const list = isMe() ? backend.state.binders.filter((x) => x.pinned).slice(0, 3) : prof?.pinnedBinders ?? (prof?.pinnedBinder ? [prof.pinnedBinder] : []);
    box.replaceChildren();
    const nob = q('.pf-nobinder');
    nob.hidden = list.length > 0;
    nob.innerHTML = isMe() ? tr('pf.noBinderMine') : tr('pf.noBinder');
    if (!list.length) return;
    const have = new Map(ownedOf().map((c) => [`${c.cardId}:${c.rarity}`, c]));
    const first = list.length > 1 ? 12 : 24;
    list.forEach((b, i) => {
      const sec = h('div', 'pf-sec pf-binder-sec');
      sec.innerHTML = `<div class="pf-sec-t"><h2 class="pf-binder-t"></h2><span class="pf-auto">${tr('pf.pinned')}</span>${isMe() && i === 0 ? '<span class="pf-tools"><a class="btn-ghost pf-binder-go" href="#/collection/classeurs">' + tr('pf.myBinders') + '</a></span>' : ''}</div><div class="grid mini pf-binder"></div>`;
      sec.querySelector('.pf-binder-t')!.textContent = b.name;
      const g = sec.querySelector<HTMLElement>('.pf-binder')!;
      const fill = (n: number) => {
        g.replaceChildren();
        for (const c of b.cards.slice(0, n)) {
          const row = have.get(`${c.cardId}:${c.rarity}`);
          const t = cardTile(c.cardId, c.rarity, { owned: !!row, count: row?.count });
          if (row) t.addEventListener('click', () => void openCard(c.cardId, c.rarity, t));
          g.append(t);
        }
        if (b.cards.length > n) {
          const more = h('button', 'btn-ghost pf-binder-more');
          more.textContent = `+ ${fmtN(b.cards.length - n)} autres`;
          more.addEventListener('click', () => fill(n + 48));
          g.append(more);
        }
      };
      fill(first);
      box.append(sec);
    });
  }

  // ── ACTIVITÉ
  async function loadActivity() {
    activityEl.innerHTML = '<div class="muted">' + tr('common.loading2') + '</div>';
    try {
      activity = await backend.activity(isMe() ? (backend.state.user?.id ?? 'me') : who);
    } catch (e) {
      activity = [];
      toast(errMsg(e), 'err');
    }
    renderActivity();
  }
  function renderActivity() {
    if (tab !== 'activite') return;
    const list = activity ?? [];
    activityEl.replaceChildren();
    if (!list.length) return void (activityEl.innerHTML = `<div class="muted">${isMe() ? tr('pf.nothingMineB') : tr('pf.nothing')}</div>`);
    const ICON: Record<string, string> = { pull: '✦', mythic_pull: '✺', secret_pull: '✷', trade: '⇄', contract: '⚖', joined: '👋', achievement: '🏅' };
    for (const a of list) {
      const e = a.cardId ? catalogEntry(a.cardId) : undefined;
      const rr = a.rarity ? rarity(a.rarity) : null;
      const row = h('div', `pf-act k-${a.kind}${rr ? ` r-${a.rarity}` : ''}`);
      if (rr) row.style.setProperty('--rc', rr.hex);
      row.innerHTML = `<span class="pa-ico">${ICON[a.kind] ?? '•'}</span>${e && a.rarity !== 'secret' ? `<img class="pa-img" alt="" loading="lazy" src="${thumbUrl(e)}">` : ''}<span class="pa-txt">${esc(feedText(a))}</span><span class="pa-when">${ago(a.createdAt)}</span>`;
      if (e && a.rarity) row.addEventListener('click', () => void openCard(e.id, a.rarity!));
      activityEl.append(row);
    }
  }

  /** demandes d'ami reçues, sur l'onglet Amis (la pastille de l'avatar mène au profil) */
  function syncFriendCount() {
    const so = backend.state.social;
    const n = so.ready && so.incoming.length ? String(so.incoming.length) : '';
    const b = q('.pf-tabs .am-n');
    if (b.textContent !== n) b.textContent = n;
  }

  function renderAll() {
    renderHead();
    renderStats();
    renderCase();
    renderBinder();
    renderAllCards();
    syncTabs();
    renderActivity();
  }

  async function load(id: string) {
    const my = ++token;
    if (who !== id) {
      allShown = ALL_STEP;
      allR = '';
      allQ.value = '';
    }
    who = id;
    stopEditing();
    atelier?.close();
    activity = null;
    const me = backend.state.user;
    const key = isMe() ? 'me' : id;
    const had = seen.get(key);
    if (had) {
      // (05/12) déjà vu : affiché sans attendre le réseau
      prof = had.prof;
      cards = isMe() ? backend.state.collection : had.cards;
      el.classList.remove('loading');
    } else {
      prof = isMe() && me ? { id: me.id, name: me.name, avatarUrl: me.avatarUrl, showcase: [], packsOpened: me.totalPacksOpened } : null;
      cards = [];
      el.classList.add('loading');
    }
    renderAll();
    try {
      // (audit 12/11, A4-02) profil d'un ami : une seule lecture de sa collection côté serveur (avant : deux)
      const [p, c] = isMe() ? [await backend.profile(me?.id ?? 'me'), backend.state.collection] : await backend.friendProfile(id).then((r) => [r.profile, r.cards] as const);
      if (my !== token) return;
      if (p) prof = p;
      cards = c;
      // signature : le profil + la taille de la collection (un ami dont rien n'a bougé : aucun nouveau rendu)
      const s = `${JSON.stringify(p)}|${c.length}|${c.reduce((a, x) => a + x.count, 0)}`;
      const same = !!had && s === had.sig;
      seen.set(key, { prof, cards: isMe() ? [] : c, sig: s });
      if (same) {
        openCosmIfAsked();
        if (tab === 'activite') void loadActivity();
        return;
      }
    } catch (e) {
      if (my === token) toast(errMsg(e), 'err');
    }
    if (my !== token) return;
    el.classList.remove('loading');
    renderAll();
    // « Équiper → » depuis les succès, passage d'office : le panneau de personnalisation s'ouvre tout de suite
    openCosmIfAsked();
    if (tab === 'activite') void loadActivity();
  }

  // ── une carte en grand ; un toucher à côté la referme (audit UX3-09, même règle que la boutique)
  let viewerRef: ViewerScene | null = null;
  let openedAt = 0;
  shell.input.onTap((x, y) => {
    if (!open || !viewerRef || performance.now() - openedAt < 450 || !el.isConnected) return;
    if (!viewerRef.hits(x, y)) closeViewer();
  });
  /** (V3, lot 02) tuile d'où la carte s'est envolée : elle y revient à la fermeture (game/sharedFlight.ts) */
  let fromTile: HTMLElement | null = null;
  async function openCard(cardId: string, r: RarityId, tile?: HTMLElement | null) {
    const viewer = await getViewer();
    viewerRef = viewer;
    openedAt = performance.now();
    const first = !open;
    fromTile = tile ?? null;
    const e = catalogEntry(cardId);
    const rr = rarity(r);
    const row = ownedOf().find((c) => c.cardId === cardId && c.rarity === r);
    if (!open) pushLayer(closeViewer);
    open = true;
    document.body.classList.add('card-open');
    el.classList.add('viewing');
    viewerUi.hidden = false;
    vInfo.className = `v-info r-${r}`;
    vInfo.style.setProperty('--ra', rr.accentHex);
    vInfo.innerHTML = `<div class="ci-name">${esc(e?.name ?? cardId)}</div><div class="ci-meta">${starsHtml(r)}${row && row.count > 1 ? `<span class="ci-n">×${fmtN(row.count)}</span>` : ''}</div>`;
    viewerUi.querySelector('.v-actions')!.replaceChildren(
      ...replayButton(cardId),
      moreButton(cardId, r, () => ({
        facts: row ? [[tr('card.copies'), fmtN(row.count)], [tr('card.print'), `n°${fmtN(row.bestMintNumber)}`]] : [],
        acts: [reportAct(backend, cardId, 'profil/carte')],
      })),
    );
    shell.setDimmed(false);
    shell.show('viewer');
    // (lot 02) la carte de la tuile se soulève jusqu'à la visionneuse ; la carte 3D prend sa place à l'identique
    const lift = first ? liftCard(tile, viewer, shell.renderer.domElement) : undefined;
    void viewer.show(cardId, r, { ghost: lift?.landed }).finally(() => lift?.settle());
  }
  function closeViewer() {
    if (!open) return;
    const from = viewerRef?.cardRect() ?? null; // (avant de quitter la visionneuse : sur téléphone, elle libère la carte)
    popLayer();
    open = false;
    document.body.classList.remove('card-open');
    el.classList.remove('viewing');
    viewerUi.hidden = true;
    shell.show(null);
    shell.setDimmed(true);
    // (lot 02) retour sur la tuile (vitrine, collection, classeur épinglé) ; tuile refaite entre-temps : fermeture sèche
    returnCard({ tile: fromTile, from, canvas: shell.renderer.domElement });
    fromTile = null;
  }
  viewerUi.querySelector('.close')!.addEventListener('click', closeViewer);
  window.addEventListener('keydown', (e) => e.key === 'Escape' && open && closeViewer());

  onUniqueTitles(() => el.isConnected && renderHead());
  let sig = '';
  backend.onChange((st) => {
    if (el.isConnected && isMe()) syncFriendCount();
    if (!el.isConnected || !isMe() || editor.active || open || cosmOpen) return;
    const s = `${st.collection.length}:${st.user?.totalPacksOpened}:${st.friends.length}:${st.binders.length}`;
    if (s === sig) return;
    sig = s;
    if (prof && st.user) prof = { ...prof, packsOpened: st.user.totalPacksOpened };
    renderAll();
  });

  return {
    el,
    enter(sub) {
      shown = true;
      shell.show(null);
      shell.setDimmed(true);
      el.scrollTo({ top: 0 });
      const parts = (sub ?? '').split('/');
      const onFriends = parts[0] === 'amis';
      const id = parts[0] && !onFriends ? decodeURIComponent(parts[0]) : '';
      // #/profil/classement : la page dédiée #/classement (même composant, sans l'en-tête du profil devant : UX3-17)
      if (id === 'classement') {
        location.replace('#/classement');
        return;
      }
      // (10/11) #/profil/<id>/collection : directement l'onglet Collection (bouton « Sa collection » des amis, du classement)
      if (parts[1] === 'collection') tab = 'collection';
      if (onFriends) tab = 'amis';
      else if (tab === 'amis') tab = 'tableau';
      void load(id);
    },
    leave() {
      shown = false;
      syncFriends();
      if (open) {
        closeViewer();
        dropFlight(); // (on quitte la page : pas de retour vers une vitrine qui s'en va)
      }
      stopEditing();
      atelier?.close();
      bgStop();
      bgShown = '';
    },
  };
}
