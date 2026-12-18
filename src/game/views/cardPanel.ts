import { t as tr } from '../../core/i18n';
import '../../core/i18n/fr/game.views.cardPanel'; // (textes de ce module, version anglaise)
import { cardKey, lockedCards, type GameBackend } from '../backend';
import { catalogEntry, type CatalogEntry } from '../../core/sets/themes';
import { cardWhere } from '../../core/cardSearch';
import { rarity, type RarityId } from '../../core/rarity';
import { guardReason, proposable, type CardPanel, type DealCard } from '../../core/deals';
import { fmtCoins } from '../../core/economy';
import { busyButton, errMsg, esc, h, navigate, popLayer, pushLayer, thumbUrl, toast } from '../ui';
import { confirmTap } from './safety';
import { haptics } from '../../core/haptics';
import { COIN_ICON } from './wallet';
import '../echanges.css';
import { pickCardSheet } from './forYou';
import { ago } from './friends';
/** (05/12) « 4★ », « ✷ » dans l'historique des ventes */
const starsTxtOf = (r: RarityId) => (r === 'secret' ? '✷' : `${rarity(r).rank + 1}★`);
const agoShort = (t: number) => ago(t);

/**
 * REFONTE DES ÉCHANGES (11/11), lot A — « CHEZ LES JOUEURS » sous chaque carte (fiche de la collection, carte manquante
 * comprise) : qui l'a (doublon ou non, en ligne), qui la vend et à quel prix, qui la veut. DEUX gestes seulement :
 * « Je la veux » (envies) et « Protéger » (mes doublons sont proposés par défaut, src/core/deals.ts). Les lignes portent
 * leur action : Demander (un toucher, contrepartie choisie par le serveur) · Acheter (marché) · Proposer.
 * Lecture serveur à la demande (convex/deals.ts `cardPanel`, ~30 documents), gardée 2 min par carte.
 */

const TTL = 120_000;
const cache = new Map<string, { at: number; p: Promise<CardPanel> }>();
/**
 * (18/12, Hugo) COURBE DES PRIX de la fiche : une ligne blanche au pixel (direction usinage), un point par vente, le plus
 * haut et le plus bas notés à gauche, l'écart entre la première et la dernière vente à droite. SVG sans bibliothèque.
 */
function priceCurve(curve: Array<[number, number]>): HTMLElement {
  const W = 300, H = 64, P = 4;
  const prices = curve.map(([, p]) => p);
  const lo = Math.min(...prices), hi = Math.max(...prices);
  const span = hi - lo || 1;
  const x = (i: number) => P + (i * (W - 2 * P)) / (curve.length - 1);
  const y = (p: number) => (hi === lo ? H / 2 : P + ((hi - p) * (H - 2 * P)) / span);
  const pts = curve.map(([, p], i) => `${x(i).toFixed(1)},${y(p).toFixed(1)}`).join(' ');
  const first = prices[0], last = prices[prices.length - 1];
  const pct = first ? Math.round(((last - first) / first) * 100) : 0;
  const trend = pct > 0 ? `+${pct} %` : pct < 0 ? `${pct} %` : '=';
  const el = h('div', 'cp-curve');
  el.innerHTML = `<span class="cp-hist-t">${tr('cp.curveT', { n: curve.length })}</span>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" />${curve.map(([, p], i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(p).toFixed(1)}" r="1.6" />`).join('')}</svg>
    <div class="cp-curve-k"><small>${tr('cp.curveRange', { lo: fmtCoins(lo), hi: fmtCoins(hi) })}</small><small class="cp-curve-tr${pct > 0 ? ' up' : pct < 0 ? ' down' : ''}">${trend}</small></div>`;
  el.title = tr('cp.curveTitle', { from: agoShort(curve[0][0]) });
  return el;
}

export function loadPanel(backend: GameBackend, cardId: string, force = false): Promise<CardPanel> {
  const hit = cache.get(cardId);
  if (!force && hit && Date.now() - hit.at < TTL) return hit.p;
  const p = backend.cardPanel(cardId);
  cache.set(cardId, { at: Date.now(), p });
  p.catch(() => cache.delete(cardId));
  return p;
}
export const invalidatePanel = (cardId?: string) => (cardId ? cache.delete(cardId) : cache.clear());

const starLbl = (r: RarityId) => (r === 'secret' ? 'Bébou' : `${rarity(r).rank + 1}★`); // i18n-ok
const nameOf = (id: string) => catalogEntry(id)?.name ?? id;

/** État de mes exemplaires d'une carte, vu des échanges. */
export function myTradeState(backend: GameBackend, cardId: string, r: RarityId) {
  const st = backend.state;
  // (v3.0.12) par CARTE : une étoile changée (onglet resté ouvert, annonce d'avant) ne fait plus dire « pas encore »
  const row = st.collection.find((c) => c.cardId === cardId && c.rarity === r) ?? st.collection.find((c) => c.cardId === cardId);
  const count = row?.count ?? 0;
  const locked = lockedCards(st).get(cardKey({ cardId, rarity: row?.rarity ?? r })) ?? 0;
  const why = guardReason(cardId, r, { protected: st.tradeProtected, wishlist: st.wishlist });
  const n = row ? proposable(row, locked, { protected: st.tradeProtected, wishlist: st.wishlist }) : 0;
  const isProtected = st.tradeProtected.includes(cardId);
  const line = !count
    ? ''
    : why === 'secret'
      ? tr('cp.bebouNever')
      : isProtected
        ? tr('cp.protectedNever')
        : why === 'envie'
          ? tr('cp.inWishes')
          : n > 0
            ? tr('cp.dupsOffered', { n })
            : locked
              ? tr('cp.busy')
              : tr('cp.single');
  return { count, locked, proposable: n, isProtected, secret: why === 'secret', line };
}

/** Les deux gestes (« Je la veux » · « Protéger »), en boutons `.va` de la visionneuse ou `.cp-g` de la fiche. */
export function gestureButtons(backend: GameBackend, cardId: string, r: RarityId, cls: string, onChange: () => void): HTMLElement[] {
  const wish = backend.state.wishlist.includes(cardId);
  const me = myTradeState(backend, cardId, r);
  const out: HTMLElement[] = [];
  const w = h('button', `${cls} va-wish cp-wish${wish ? ' on' : ''}`, `♥ <span>${wish ? tr('cp.wanted') : tr('cp.want')}</span>`);
  w.title = wish ? tr('cp.unwish') : tr('cp.wishTitle');
  w.setAttribute('aria-pressed', String(wish));
  w.addEventListener('click', async () => {
    haptics.pulse(8);
    try {
      await backend.toggleWish(cardId);
      onChange();
    } catch (e) {
      toast(errMsg(e), 'err');
    }
  });
  // (v3.0.12) « Je la veux » n'a pas de sens sur une carte que j'ai (une envie déjà posée se retire toujours)
  if (wish || !me.count) out.push(w);
  if (me.count && !me.secret) {
    const p = h('button', `${cls} va-protect cp-protect${me.isProtected ? ' on' : ''}`, `<span class="cp-lock" aria-hidden="true"></span><span>${me.isProtected ? tr('cp.protected') : tr('cp.protect')}</span>`);
    p.title = me.isProtected ? tr('cp.unprotectTitle') : tr('cp.protectTitle');
    p.setAttribute('aria-pressed', String(me.isProtected));
    p.addEventListener('click', async () => {
      haptics.pulse(8);
      try {
        await backend.setTradeProtect(cardId, !me.isProtected);
        toast(me.isProtected ? tr('cp.unprotectedToast') : tr('cp.protectedToast'), 'ok');
        onChange();
      } catch (e) {
        toast(errMsg(e), 'err');
      }
    });
    out.push(p);
  }
  return out;
}

/**
 * « Demander » : un toucher, le serveur choisit ce que je donne (un doublon proposable de même étoile qui lui manque).
 * Pas de doublon à proposer : on ouvre le composeur avec la carte déjà demandée (jamais d'impasse).
 */
export async function askFor(backend: GameBackend, to: { userId: string; name: string }, card: DealCard, btn?: HTMLElement, give?: DealCard): Promise<boolean> {
  try {
    const p = backend.quickTrade(to.userId, card, give);
    const r = await (btn ? busyButton(btn, p) : p);
    invalidatePanel(card.cardId);
    // (v2.1.38) la carte proposée en échange est une de ses envies (carte, album ou famille) : on le dit
    toast(tr(r.theyWant ? 'cp.reqSentWish' : 'cp.reqSent', { to: to.name, get: nameOf(r.get.cardId), give: nameOf(r.give.cardId) }), 'ok');
    return true;
  } catch (e) {
    const m = errMsg(e);
    if (/compose/i.test(m)) {
      toast(tr('cp.openComposer', { msg: m.replace(/ : compose.*$/, '') }), 'info');
      openComposer(to.userId, card);
    } else toast(m, 'err');
    return false;
  }
}
/**
 * (30/11, Hugo) « Demander » : JE choisis la carte que je donne parmi mes doublons de même étoile — celles que l'autre
 * veut en tête, puis celles qui lui manquent. Aucun doublon : le composeur, avec la carte déjà demandée.
 */
export function chooseGive(backend: GameBackend, to: { userId: string; name: string }, card: DealCard, onDone?: () => void) {
  const close = pickCardSheet({
    title: tr('cp.chooseT'),
    sub: tr('cp.chooseSub', { to: to.name, get: nameOf(card.cardId) }),
    empty: tr('cp.chooseNone'),
    compose: () => openComposer(to.userId, card),
    load: async () => {
      const list = await backend.giveOptions(to.userId, card);
      if (!list.length) {
        close();
        toast(tr('cp.chooseNone'), 'info');
        openComposer(to.userId, card);
      }
      return list.map((o) => ({ cardId: o.cardId, rarity: o.rarity, tag: o.wished ? tr('cp.tagWished') : o.lacking ? tr('cp.tagLacking') : tr('cp.tagHas') }));
    },
    onPick: async (c) => {
      const ok = await askFor(backend, to, card, undefined, { cardId: c.cardId, rarity: c.rarity });
      if (ok && onDone) setTimeout(onDone, 0);
      return ok;
    },
  });
}
/** « Proposer » mon doublon à quelqu'un qui le cherche, contre la carte choisie (`get`). */
async function offerTo(backend: GameBackend, to: { userId: string; name: string }, card: DealCard, get: DealCard): Promise<boolean> {
  try {
    const r = await backend.quickTrade(to.userId, get, card);
    invalidatePanel(card.cardId);
    toast(tr(r.iWant ? 'cp.offeredWish' : 'cp.offered', { to: to.name, give: nameOf(r.give.cardId), get: nameOf(r.get.cardId) }), 'ok');
    return true;
  } catch (e) {
    toast(errMsg(e), 'err');
    return false;
  }
}
/**
 * (30/11, Hugo) « Proposer » : JE choisis la carte que je reçois parmi ses doublons de même étoile — mes envies en tête,
 * puis celles qui me manquent. Une autre carte, une autre étoile, plusieurs cartes : le composeur, mon doublon déjà posé.
 */
export function chooseGet(backend: GameBackend, to: { userId: string; name: string }, card: DealCard, onDone?: () => void) {
  const compose = () => openComposer(to.userId, undefined, card);
  const close = pickCardSheet({
    title: tr('cp.chooseGetT'),
    sub: tr('cp.chooseGetSub', { to: to.name, give: nameOf(card.cardId) }),
    empty: tr('cp.chooseGetNone', { to: to.name }),
    compose,
    load: async () => {
      const list = await backend.getOptions(to.userId, card);
      if (!list.length) {
        close();
        toast(tr('cp.chooseGetNone', { to: to.name }), 'info');
        compose();
      }
      const mine = new Set(backend.state.collection.map((c) => c.cardId));
      const wish = new Set(backend.state.wishlist);
      const rank = (c: DealCard) => (mine.has(c.cardId) ? 2 : wish.has(c.cardId) ? 0 : 1);
      return [...list].sort((a, b) => rank(a) - rank(b)).map((c) => ({ ...c, tag: [tr('cp.tagWish'), tr('cp.tagMiss'), tr('cp.tagOwn')][rank(c)] }));
    },
    onPick: async (c) => {
      const ok = await offerTo(backend, to, card, { cardId: c.cardId, rarity: c.rarity });
      if (ok && onDone) setTimeout(onDone, 0);
      return ok;
    },
  });
}
/**
 * Composeur (« Nouvel échange »), avec ce joueur, la ou les cartes demandées et données déjà posées (14/12 : plusieurs,
 * `id:rareté` séparés par des virgules). Ouvert de partout : profil, chat privé, carte, « Pour toi ».
 */
export function openComposer(userId?: string, get?: DealCard | DealCard[], give?: DealCard | DealCard[]) {
  const put = (k: string, v: string | undefined) => (v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k));
  const ids = (l?: DealCard | DealCard[]) => (l ? (Array.isArray(l) ? l : [l]) : []).map((c) => `${c.cardId}:${c.rarity}`).join(',');
  try {
    put('bebou.tradeGive', ids(give));
    put('bebou.tradeWith', userId);
    put('bebou.tradeGet', ids(get));
  } catch {
    /* stockage bloqué : le composeur s'ouvre sans rien de prérempli */
  }
  // (14/12) déjà sur cette adresse (composeur quitté par ses propres boutons) : sans ça, rien ne s'ouvrait
  if (location.hash === '#/echanges/composer') history.replaceState(history.state, '', '#/echanges');
  navigate('#/echanges/composer');
}

/** La fiche « Chez les joueurs » par-dessus la page (carte manquante, ou « › » sous une carte de la visionneuse). */
export function showCardPanel(backend: GameBackend, cardId: string, hint?: string) {
  const e: CatalogEntry | undefined = catalogEntry(cardId) ?? undefined;
  if (!e) return;
  const r = e.rarity as RarityId;
  const rr = rarity(r);
  const card: DealCard = { cardId, rarity: r };
  const veil = h('div', 'ow-veil cp-veil');
  veil.innerHTML = `<div class="ow cp" role="dialog" aria-modal="true" aria-labelledby="cp-t" style="--rc:${rr.hex}">
    <div class="ow-h">
      ${!rr.secret ? `<img class="ow-img" alt="" src="${thumbUrl(e)}">` : '<span class="ow-img ow-sec">?</span>'}
      <div class="ow-id">
        <span class="ow-k">${tr('cp.playersH')}</span>
        <b id="cp-t">${esc(e.name)}</b>
        <span class="ow-sub">${esc(cardWhere(e))} · <i>${starLbl(r)}</i></span>
        <span class="ow-me cp-me"></span>
      </div>
      <button class="ow-x" aria-label="${tr('common.close')}">✕</button>
    </div>
    <div class="cp-gestures"></div>
    <div class="ow-list cp-list" aria-live="polite"><div class="ow-row skel"></div><div class="ow-row skel"></div><div class="ow-row skel"></div></div>
  </div>`;
  const list = veil.querySelector<HTMLElement>('.cp-list')!;
  const gest = veil.querySelector<HTMLElement>('.cp-gestures')!;
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    popLayer(close);
    document.removeEventListener('keydown', onKey);
    veil.classList.remove('on');
    veil.classList.add('out');
    setTimeout(() => veil.remove(), 260);
  };
  const onKey = (ev: KeyboardEvent) => ev.key === 'Escape' && close();
  veil.addEventListener('click', (ev) => ev.target === veil && close());
  veil.querySelector('.ow-x')!.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  document.body.append(veil);
  pushLayer(close);
  requestAnimationFrame(() => veil.classList.add('on'));

  const renderHead = () => {
    const me = myTradeState(backend, cardId, r);
    veil.querySelector('.cp-me')!.textContent = hint ?? (me.count ? tr('cp.youHave', { n: me.count, line: me.line ? ` · ${me.line}` : '' }) : tr('cp.notYet'));
    gest.replaceChildren(...gestureButtons(backend, cardId, r, 'cp-g', () => ((hint = undefined), renderHead())));
  };
  renderHead();

  const row = (cls: string, who: string, sub: string, online: boolean | null, action?: HTMLElement) => {
    const w = h('div', `ow-row ${cls}`);
    w.innerHTML = `${online === null ? '<span class="dot cp-dot-none"></span>' : `<span class="dot${online ? ' on' : ''}" title="${online ? tr('cp.online') : 'hors ligne'}"></span>`}<span class="ow-who"><b>${who}</b><small>${sub}</small></span>`;
    if (action) w.append(action);
    return w;
  };
  const render = (p: CardPanel) => {
    if (closed) return;
    const me = myTradeState(backend, cardId, r);
    list.replaceChildren();
    const sec = (title: string, n: number) => list.append(h('h4', 'cp-h', `${title}${n ? ` <small>${n}</small>` : ''}`));
    // qui l'a
    sec(tr('cp.whoHas'), p.owners.length);
    if (!p.owners.length) list.append(h('p', 'ow-empty', me.count ? tr('cp.nobodyYet') : tr('cp.nobodyWish')));
    for (const o of p.owners) {
      let btn: HTMLElement | undefined;
      if (!me.count && !rr.secret) {
        btn = h('button', `${o.dup ? 'btn-primary' : 'btn-ghost'} ow-go cp-ask`, tr('cp.ask'));
        btn.title = o.dup ? tr('cp.askTitle') : tr('cp.onlyTheirs');
        btn.addEventListener('click', () => chooseGive(backend, { userId: o.userId, name: o.name }, card, close));
      }
      // (V3) le pseudo d'un autre joueur ouvre son profil (la fiche se ferme d'abord : `navigate`)
      const who = o.userId === backend.state.user?.id ? esc(o.name) : `<a class="ow-prof" href="#/profil/${encodeURIComponent(o.userId)}">${esc(o.name)}</a>`;
      const orow = row(o.dup ? 'dup' : '', who, o.dup ? `doublon · ${o.count} exemplaires` : o.count > 1 ? tr('cp.kept', { n: o.count }) : tr('cp.theirOnly'), o.online, btn);
      orow.querySelector<HTMLAnchorElement>('.ow-prof')?.addEventListener('click', (ev) => {
        ev.preventDefault();
        navigate(`#/profil/${encodeURIComponent(o.userId)}`);
      });
      list.append(orow);
    }
    // (13/11, retours Hugo) prix de référence : la moyenne des dernières ventes
    if (p.sold) list.append(h('p', 'cp-avg', `${tr('cp.avgT')} <span class="cp-c">${COIN_ICON}<b>${fmtCoins(p.sold.avg)}</b></span> <small>${tr('cp.avgD', { n: p.sold.n, last: fmtCoins(p.sold.last) })}</small>`));
    // (05/12, Hugo) les dernières ventes une à une : prix, étoiles, il y a combien de temps
    if (p.recent?.length) list.append(h('div', 'cp-hist', `<span class="cp-hist-t">${tr('cp.histT')}</span>${p.recent.map((s) => `<span class="cp-hist-i" style="--rc:${rarity(s.rarity as RarityId).hex}"><b>${fmtCoins(s.price)}</b><small>${starsTxtOf(s.rarity as RarityId)} · ${agoShort(s.at)}</small></span>`).join('')}`));
    // (18/12, Hugo) la courbe des prix : les 20 dernières ventes, de la plus ancienne à la plus récente
    if (p.curve && p.curve.length >= 3) list.append(priceCurve(p.curve));
    // en vente
    if (p.sellers.length) {
      sec(tr('cp.forSaleT'), p.sellers.length);
      for (const m of p.sellers) {
        const b = h('button', 'btn-primary ow-go cp-buy', tr('cp.buy'));
        b.addEventListener('click', async () => {
          if (!confirmTap(b, tr('cp.buySure', { price: fmtCoins(m.price) }), 3500, `cp-buy-${m.id}`)) return;
          try {
            await busyButton(b, backend.marketBuy(m.id, m.price));
            invalidatePanel(cardId);
            haptics.pulse([10, 40, 18]);
            toast(tr('cp.got', { name: e.name }), 'ok');
            close();
          } catch (err) {
            toast(errMsg(err), 'err');
          }
        });
        list.append(row('cp-sell', `<span class="cp-c">${COIN_ICON}<b>${fmtCoins(m.price)}</b></span>`, `${esc(m.name)} · n°${m.mintNumber}`, null, b));
      }
    }
    // qui la veut
    if (p.wanters.length) {
      sec(tr('cp.whoWants'), p.wanters.length);
      for (const w of p.wanters) {
        let b: HTMLElement | undefined;
        if (me.proposable > 0) {
          b = h('button', 'btn-ghost ow-go cp-offer', tr('cp.offer'));
          b.title = tr('cp.offerTitle');
          b.addEventListener('click', () => chooseGet(backend, { userId: w.userId, name: w.name }, card, close));
        }
        list.append(row('cp-wants', esc(w.name), me.proposable > 0 ? tr('cp.seeksDup') : tr('cp.seeks'), w.online, b));
      }
    }
  };
  loadPanel(backend, cardId)
    .then(render)
    .catch((err) => !closed && (list.innerHTML = `<p class="ow-empty err">${esc(errMsg(err))}</p>`));
  return close;
}
