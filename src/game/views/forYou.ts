import { t as tr } from '../../core/i18n';
import '../../core/i18n/fr/game.views.forYou'; // (textes de ce module, version anglaise)
import { collectionSig, type GameBackend } from '../backend';
import { catalogEntry } from '../../core/sets/themes';
import { rarity, type RarityId } from '../../core/rarity';
import { groupDeals, type Deal, type DealCard, type DealGroup, type ForYou, type TheyWant } from '../../core/deals';
import { busyButton, errMsg, esc, h, navigate, popLayer, pushLayer, starsHtml, thumbUrl, toast } from '../ui';
import { askFor, chooseGet, invalidatePanel, openComposer } from './cardPanel';
import '../echanges.css';

/**
 * REFONTE DES ÉCHANGES (11/11), lot B — zone « POUR TOI » : des échanges PRÊTS, fabriqués par le serveur à la demande
 * (convex/deals.ts `forYou` : mes envies × les doublons proposables de tous, même étoile). Chaque échange : « tu reçois
 * [sa carte] ⇄ tu donnes [ton doublon] » (contrepartie choisie automatiquement, « changer » pour une autre) et UN bouton
 * « Demander ». Dessous, « ils cherchent tes doublons » (Proposer : le serveur choisit ce que tu reçois).
 * (14/12, Hugo) ÉCHANGE GROUPÉ : les échanges prêts avec un même joueur sont réunis (core/deals.ts `groupDeals`) en une
 * seule proposition, modifiable dans le composeur. Au téléphone, une rangée à faire glisser.
 * Coût : une requête ponctuelle (pas d'abonnement), refaite au plus toutes les 90 s ou quand envies / collection changent.
 */
export interface ForYouView {
  el: HTMLElement;
  enter(force?: boolean): void;
  /** nombre d'échanges prêts connus (pastille) */
  count(): number;
}

const STALE = 90_000;
/** vignettes montrées par côté d'un échange groupé (le reste : « + N », tout est dans « Modifier ») */
const MINI_MAX = 4;
const nameOf = (id: string) => catalogEntry(id)?.name ?? id;
const shortName = (n: string) => n.replace(/ \(robot\)$/, '');
const ago = (t: number) => {
  const s = Math.max(0, (Date.now() - t) / 1000);
  return s < 60 ? tr('time.justNow') : s < 3600 ? tr('time.agoMin', { n: Math.floor(s / 60) }) : tr('time.agoH', { n: Math.floor(s / 3600) });
};

/** Vignette de carte (toucher = la voir en grand : `[data-zoom]`, géré par la page Échanges). */
export function cardChip(c: DealCard, label: string, extra = '') {
  const e = catalogEntry(c.cardId);
  const rr = rarity(c.rarity);
  return `<span class="fy-card" style="--rc:${rr.hex}"><span class="fy-k">${label}</span>${e && !rr.secret ? `<img alt="" loading="lazy" decoding="async" data-zoom="${esc(`${c.cardId}|${c.rarity}`)}" src="${thumbUrl(e)}">` : '<span class="fy-q">?</span>'}<b>${esc(nameOf(c.cardId))}</b><i>${starsHtml(c.rarity)}</i>${extra}</span>`;
}

/** Petite vignette d'un échange à plusieurs cartes (toucher = en grand) ; ♥ : envie de celui qui la reçoit. */
export function miniHtml(c: DealCard, wished: boolean, bare = false) {
  const e = catalogEntry(c.cardId);
  const rr = rarity(c.rarity);
  return `<span class="fy-mini" style="--rc:${rr.hex}" title="${esc(nameOf(c.cardId))}">${e && !rr.secret ? `<img alt="${esc(nameOf(c.cardId))}" loading="lazy" decoding="async" data-zoom="${esc(`${c.cardId}|${c.rarity}`)}" src="${thumbUrl(e)}">` : '<span class="fy-q">?</span>'}${wished ? '<em aria-hidden="true">♥</em>' : ''}${bare ? '' : `<b>${esc(nameOf(c.cardId))}</b>`}</span>`;
}

/**
 * Choisir une carte dans une petite feuille (contrepartie « changer », « Choisir autre chose » d'une demande reçue).
 * `load` peut être lent (serveur) : squelette en attendant.
 */
export interface PickAll {
  /** étoile de la demande (présélectionnée) */
  star: RarityId;
  /** toutes les cartes de l'autre joueur (chargées au premier passage sur « Toutes ses cartes ») */
  load: () => Promise<Array<DealCard & { tag?: string }>>;
  /** libellé d'une carte hors échange immédiat (« à valider par TOM ») */
  askTag: string;
  /** une carte hors des doublons proposés : contre-proposition. Vrai = feuille fermée. */
  onAsk: (c: DealCard) => Promise<boolean> | boolean;
}
type PickCard = DealCard & { tag?: string; on?: boolean };
export function pickCardSheet(o: { title: string; sub: string; load: () => Promise<PickCard[]>; empty: string; onPick: (c: DealCard) => Promise<boolean> | boolean; all?: PickAll; /** (30/11) « Composer moi-même » : n'importe quelle carte */ compose?: () => void }): () => void {
  const veil = h('div', 'ow-veil fy-veil');
  // (v2.0.8, retour de Hugo) filtres : « Ses doublons » (échange immédiat, même étoile) ou « Toutes ses cartes » par
  // étoile, avec une recherche — une carte hors doublons part en contre-proposition (l'autre joueur valide)
  const STARS: RarityId[] = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  const filters = o.all
    ? `<div class="fy-pf"><div class="seg fy-pf-m" role="radiogroup"><button role="radio" data-m="dup" class="on" aria-checked="true">${tr('fy.pfDup')}</button><button role="radio" data-m="all" aria-checked="false">${tr('fy.pfAll')}</button></div>
      <div class="starf fy-pf-s" hidden>${STARS.map((r, i) => `<button class="chip${r === o.all!.star ? ' on' : ''}" data-r="${r}" style="--rc:${rarity(r).hex}">${i + 1}★</button>`).join('')}</div>
      <input class="search fy-pf-q" type="search" placeholder="${tr('fy.pfSearch')}" autocomplete="off" hidden></div>`
    : `<div class="fy-pf" hidden><input class="search fy-pf-q" type="search" placeholder="${tr('fy.pfSearch')}" autocomplete="off"></div>`;
  veil.innerHTML = `<div class="ow fy-pick" role="dialog" aria-modal="true" aria-label="${esc(o.title)}">
    <div class="ow-h"><div class="ow-id"><span class="ow-k">${esc(o.title)}</span><span class="ow-me">${esc(o.sub)}</span></div><button class="ow-x" aria-label="${tr('common.close')}">✕</button></div>${filters}
    <div class="fy-pg" aria-live="polite">${'<span class="fy-pc skel"></span>'.repeat(6)}</div>${o.compose ? `<div class="fy-pick-f"><button class="btn-ghost fy-compose">${tr('fy.compose')}</button></div>` : ''}</div>`;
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
  const pg = veil.querySelector<HTMLElement>('.fy-pg')!;
  const SHOW_MAX = 120;
  let dupList: PickCard[] | null = null;
  let allList: Array<DealCard & { tag?: string }> | null = null;
  let mode: 'dup' | 'all' = 'dup';
  let star: RarityId | undefined = o.all?.star;
  let qy = '';
  const fold = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const skel = () => (pg.innerHTML = '<span class="fy-pc skel"></span>'.repeat(6));
  function paint() {
    if (closed) return;
    const instant = new Set((dupList ?? []).map((c) => `${c.cardId}|${c.rarity}`));
    let list: Array<PickCard & { ask?: boolean }>;
    if (mode === 'dup') list = (dupList ?? []).filter((c) => o.all || !qy || fold(nameOf(c.cardId)).includes(qy));
    else {
      const byKey = new Map((dupList ?? []).map((c) => [`${c.cardId}|${c.rarity}`, c]));
      list = (allList ?? [])
        .filter((c) => c.rarity === star && (!qy || fold(nameOf(c.cardId)).includes(qy)))
        .map((c): PickCard & { ask?: boolean } => (instant.has(`${c.cardId}|${c.rarity}`) ? { ...byKey.get(`${c.cardId}|${c.rarity}`)! } : { ...c, ask: true }))
        .sort((x, y) => Number(!!x.ask) - Number(!!y.ask) || nameOf(x.cardId).localeCompare(nameOf(y.cardId)));
    }
    if (!list.length) return void (pg.innerHTML = `<p class="ow-empty">${esc(mode === 'dup' && !(qy && !o.all) ? o.empty : tr('fy.pfNone'))}</p>`);
    pg.replaceChildren();
    for (const c of list.slice(0, SHOW_MAX)) {
      const e = catalogEntry(c.cardId);
      const rr = rarity(c.rarity);
      const tag = c.ask ? [c.tag, o.all!.askTag].filter(Boolean).join(' · ') : c.tag;
      const b = h('button', `fy-pc${c.on ? ' on' : ''}${c.ask ? ' ask' : ''}`, `${e ? `<img alt="" loading="lazy" decoding="async" src="${thumbUrl(e)}">` : ''}<b>${esc(nameOf(c.cardId))}</b>${tag ? `<em>${esc(tag)}</em>` : ''}`);
      b.style.setProperty('--rc', rr.hex);
      b.addEventListener('click', async () => {
        if (b.dataset.busy) return;
        b.dataset.busy = '1';
        b.classList.add('busy');
        try {
          if (await (c.ask ? o.all!.onAsk(c) : o.onPick(c))) close();
        } finally {
          delete b.dataset.busy;
          b.classList.remove('busy');
        }
      });
      pg.append(b);
    }
    if (list.length > SHOW_MAX) pg.insertAdjacentHTML('beforeend', `<p class="ow-empty fy-pf-more">${tr('fy.pfMore', { n: list.length - SHOW_MAX })}</p>`);
  }
  if (o.all) {
    const sBar = veil.querySelector<HTMLElement>('.fy-pf-s')!;
    const qEl = veil.querySelector<HTMLInputElement>('.fy-pf-q')!;
    veil.querySelectorAll<HTMLButtonElement>('.fy-pf-m button').forEach((b) =>
      b.addEventListener('click', () => {
        mode = b.dataset.m as 'dup' | 'all';
        veil.querySelectorAll<HTMLButtonElement>('.fy-pf-m button').forEach((x) => (x.classList.toggle('on', x === b), x.setAttribute('aria-checked', String(x === b))));
        sBar.hidden = qEl.hidden = mode !== 'all';
        if (mode === 'all' && !allList) {
          skel();
          o.all!.load().then(
            (l) => ((allList = l), paint()),
            (err) => !closed && (pg.innerHTML = `<p class="ow-empty err">${esc(errMsg(err))}</p>`),
          );
        } else paint();
      }),
    );
    sBar.querySelectorAll<HTMLButtonElement>('button').forEach((b) =>
      b.addEventListener('click', () => {
        star = b.dataset.r as RarityId;
        sBar.querySelectorAll('button').forEach((x) => x.classList.toggle('on', x === b));
        paint();
      }),
    );
    qEl.addEventListener('input', () => ((qy = fold(qEl.value.trim())), paint()));
  }
  veil.querySelector('.fy-compose')?.addEventListener('click', () => {
    close();
    // (la feuille rend d'abord sa couche « retour » ; le composeur change de page ensuite)
    setTimeout(() => o.compose!(), 0);
  });
  if (!o.all) {
    const qEl = veil.querySelector<HTMLInputElement>('.fy-pf-q')!;
    qEl.addEventListener('input', () => ((qy = fold(qEl.value.trim())), paint()));
  }
  o.load()
    .then((list) => {
      dupList = list;
      if (!o.all) veil.querySelector<HTMLElement>('.fy-pf')!.hidden = list.length < 10;
      paint();
    })
    .catch((err) => !closed && (pg.innerHTML = `<p class="ow-empty err">${esc(errMsg(err))}</p>`));
  return close;
}

export function createForYou(backend: GameBackend, o: { chime(): void; search(): void }): ForYouView {
  const el = h('section', 'fy');
  el.innerHTML = `
    <div class="fy-head"><h3 class="fy-h">${tr('fy.title')} <small class="fy-n"></small></h3><button class="btn-ghost fy-refresh" aria-label="${tr('fy.refreshA')}">${tr('fy.refresh')}</button></div>
    <div class="fy-deals" aria-live="polite"></div>
    <div class="fy-want" hidden><h3 class="fy-h">${tr('fy.theyWant')} <small class="fy-want-n"></small></h3><div class="fy-want-list"></div></div>
    <p class="fy-foot muted"></p>`;
  const q = <T extends HTMLElement>(s: string) => el.querySelector<T>(s)!;
  const dealsEl = q('.fy-deals');
  let data: ForYou | null = null;
  let loading: Promise<void> | null = null;
  let sig = '';
  /** échanges demandés depuis cette liste (en attendant la prochaine lecture) */
  const done = new Set<string>();
  const dKey = (d: { userId: string; get: DealCard }) => `${d.userId}|${d.get.cardId}`;
  const wKey = (w: { userId: string; card: DealCard }) => `${w.userId}|w|${w.card.cardId}`;
  const stateSig = () => {
    const s = backend.state;
    return `${collectionSig(s)}|${s.wishlist.join(',')}|${s.tradeProtected.join(',')}|${s.trades.outgoing.length}`;
  };

  function load(force = false) {
    const now = stateSig();
    if (loading) return loading;
    if (!force && data && now === sig && Date.now() - data.at < STALE) return Promise.resolve();
    if (!data) dealsEl.innerHTML = '<div class="fy-deal skel"></div><div class="fy-deal skel"></div>';
    q<HTMLButtonElement>('.fy-refresh').disabled = true;
    loading = backend
      .forYou()
      .then((d) => {
        data = d;
        sig = now;
        done.clear();
      })
      .catch((e) => {
        if (!data) dealsEl.innerHTML = `<p class="fy-empty err">${esc(errMsg(e))}</p>`;
      })
      .finally(() => {
        loading = null;
        q<HTMLButtonElement>('.fy-refresh').disabled = false;
        render();
      });
    return loading;
  }
  q('.fy-refresh').addEventListener('click', () => void load(true));

  function dealEl(d: Deal) {
    const w = h('article', `fy-deal${done.has(dKey(d)) ? ' sent' : ''}`);
    w.style.setProperty('--rc', rarity(d.get.rarity).hex);
    const draw = () => {
      const sent = done.has(dKey(d));
      w.classList.toggle('sent', sent);
      // (05/12, Hugo) échange parfait : il cherche aussi la carte que tu donnes — en tête de liste, badge et filet vert
      w.classList.toggle('perfect', d.theyWish);
      w.innerHTML = `<div class="fy-who"><span class="dot${d.online ? ' on' : ''}" title="${d.online ? tr('fy.online') : tr('fy.offline')}"></span><b>${esc(shortName(d.name))}</b><span class="fy-dup">${tr('fy.hasDup')}</span>${d.theyWish ? `<span class="fy-perfect">🤝 ${tr('fy.perfect')}</span>` : ''}</div>
        <div class="fy-swap">${cardChip(d.get, tr('fy.youGet'), '<em class="fy-wish">' + tr('fy.inWishes') + '</em>')}<span class="fy-arrow" aria-hidden="true">⇄</span>${cardChip(d.give, tr('fy.youGive'), d.theyWish ? '<em class="fy-wish">' + tr('fy.theyWantIt') + '</em>' : '<em class="fy-lack">' + tr('fy.theyLack') + '</em>')}</div>
        <div class="fy-act">${!sent ? `<button class="linkish fy-change">${tr('fy.giveOther')}</button>` : '<span></span>'}<button class="${sent ? 'btn-ghost' : 'btn-primary'} fy-ask"${sent ? ' disabled' : ''}>${sent ? tr('fy.asked') : tr('fy.ask')}</button></div>`;
      w.querySelector('.fy-ask')?.addEventListener('click', async (e) => {
        const b = e.currentTarget as HTMLElement;
        if (await askFor(backend, { userId: d.userId, name: shortName(d.name) }, d.get, b, d.give)) {
          done.add(dKey(d));
          o.chime();
          draw();
        }
      });
      w.querySelector('.fy-change')?.addEventListener('click', () => {
        const all = [d.give.cardId, ...d.alts];
        pickCardSheet({
          title: tr('fy.whatGive'),
          sub: tr('fy.oneOfYours', { stars: starsTxt(d.give.rarity), name: shortName(d.name) }),
          compose: () => openComposer(d.userId, d.get),
          // (30/11, Hugo) tous mes doublons de cette étoile, plus seulement les 5 proposés par le serveur
          load: async () => {
            const list = await backend.giveOptions(d.userId, d.get);
            const ids = [...new Set([...all, ...list.map((x) => x.cardId)])];
            return ids.map((id) => ({ cardId: id, rarity: d.give.rarity, on: id === d.give.cardId, tag: list.find((x) => x.cardId === id)?.wished ? tr('fy.theyWantIt') : list.find((x) => x.cardId === id)?.lacking ? tr('fy.theyLack') : undefined }));
          },
          empty: tr('fy.noOther'),
          onPick: (c) => {
            const was = d.give.cardId;
            d.give = c;
            d.alts = all.filter((id) => id !== c.cardId);
            if (was !== c.cardId) d.theyWish = false;
            draw();
            return true;
          },
        });
      });
    };
    draw();
    return w;
  }

  /** Plusieurs échanges prêts avec le même joueur : une seule proposition, cartes face à face. */
  function groupEl(g: DealGroup) {
    const w = h('article', `fy-deal fy-group${g.deals.some((d) => d.theyWish) ? ' perfect' : ''}`);
    const n = g.deals.length, wins = g.deals.filter((d) => d.theyWish).length;
    const gets = g.deals.map((d) => d.get), gives = g.deals.map((d) => d.give);
    const side = (k: string, cards: DealCard[], wished: (i: number) => boolean) =>
      `<div class="fy-side"><span class="fy-k">${k}</span><div class="fy-minis">${cards.slice(0, MINI_MAX).map((c, i) => miniHtml(c, wished(i))).join('')}</div>${cards.length > MINI_MAX ? `<small class="fy-plus">+ ${cards.length - MINI_MAX}</small>` : ''}</div>`;
    const draw = () => {
      const sent = g.deals.every((d) => done.has(dKey(d)));
      w.classList.toggle('sent', sent);
      w.innerHTML = `<div class="fy-who"><span class="dot${g.online ? ' on' : ''}" title="${g.online ? tr('fy.online') : tr('fy.offline')}"></span><b>${esc(shortName(g.name))}</b><span class="fy-dup">${wins ? tr('fy.groupBoth', { n, m: wins }) : tr('fy.groupMine', { n })}</span></div>
        <div class="fy-swap">${side(tr('fy.youGet'), gets, () => true)}<span class="fy-arrow" aria-hidden="true">⇄</span>${side(tr('fy.youGive'), gives, (i) => g.deals[i].theyWish)}</div>
        <div class="fy-act">${!sent ? `<button class="linkish fy-change">${tr('fy.edit')}</button>` : '<span></span>'}<button class="${sent ? 'btn-ghost' : 'btn-primary'} fy-ask"${sent ? ' disabled' : ''}>${sent ? tr('fy.asked') : tr('fy.askAll', { n })}</button></div>`;
      w.querySelector('.fy-change')?.addEventListener('click', () => openComposer(g.userId, gets, gives));
      w.querySelector('.fy-ask')?.addEventListener('click', async (e) => {
        const one = (c: DealCard) => ({ cardId: c.cardId, rarity: c.rarity, count: 1 });
        try {
          await busyButton(e.currentTarget as HTMLElement, backend.proposeTrade(g.userId, gives.map(one), gets.map(one)));
          for (const d of g.deals) done.add(dKey(d)), invalidatePanel(d.get.cardId);
          toast(tr('fy.groupSent', { n, name: shortName(g.name) }), 'ok');
          o.chime();
        } catch (err) {
          toast(errMsg(err), 'err');
        }
        draw();
      });
    };
    draw();
    return w;
  }
  const groups = () => (data ? groupDeals(data.deals) : []);

  function render() {
    if (!data) return;
    // (05/12) les échanges parfaits (chacun veut la carte de l'autre) d'abord, puis l'ordre du serveur
    const deals = groups();
    dealsEl.replaceChildren(...deals.map((g) => (g.deals.length > 1 ? groupEl(g) : dealEl(g.deals[0]))));
    q('.fy-n').textContent = deals.length ? String(deals.length) : '';
    if (!deals.length) {
      const wishes = backend.state.wishlist.length;
      dealsEl.innerHTML = `<div class="fy-empty"><p>${
        wishes
          ? tr('fy.none')
          : tr('fy.howTo')
      }</p><div class="fy-empty-acts"><button class="btn-primary fy-go-search">${tr('fy.search')}</button>${wishes ? '' : '<button class="btn-ghost fy-go-coll">' + tr('fy.myColl') + '</button>'}</div></div>`;
      dealsEl.querySelector('.fy-go-search')!.addEventListener('click', () => o.search());
      dealsEl.querySelector('.fy-go-coll')?.addEventListener('click', () => navigate('#/collection'));
    }
    const want = data.theyWant;
    q('.fy-want').hidden = !want.length;
    q('.fy-want-n').textContent = want.length ? String(want.length) : '';
    // (14/12) un joueur qui cherche plusieurs de mes doublons : une seule ligne, le composeur s'ouvre avec ces cartes
    const byUser = new Map<string, TheyWant[]>();
    for (const w of want) byUser.set(w.userId, [...(byUser.get(w.userId) ?? []), w]);
    q('.fy-want-list').replaceChildren(
      ...[...byUser.values()].map((ws) => {
        const w = ws[0];
        if (ws.length > 1) {
          const r = h('div', 'fy-row');
          r.innerHTML = `<span class="fy-minis fy-mini-row">${ws.slice(0, 4).map((x) => miniHtml(x.card, false, true)).join('')}</span><span class="fy-rw"><b>${esc(shortName(w.name))}</b><small><span class="dot${w.online ? ' on' : ''}"></span>${tr('fy.seeksN', { n: ws.length })}</small></span><button class="btn-ghost fy-offer">${tr('fy.offer')}</button>`;
          r.querySelector('.fy-offer')!.addEventListener('click', () => openComposer(w.userId, undefined, ws.map((x) => x.card)));
          return r;
        }
        const sent = done.has(wKey(w));
        const r = h('div', `fy-row${sent ? ' sent' : ''}`);
        r.style.setProperty('--rc', rarity(w.card.rarity).hex);
        const e = catalogEntry(w.card.cardId);
        r.innerHTML = `${e ? `<img alt="" loading="lazy" decoding="async" data-zoom="${esc(`${w.card.cardId}|${w.card.rarity}`)}" src="${thumbUrl(e)}">` : ''}<span class="fy-rw"><b>${esc(nameOf(w.card.cardId))}</b><small><span class="dot${w.online ? ' on' : ''}"></span>${tr('fy.seeks', { name: esc(shortName(w.name)), stars: starsTxt(w.card.rarity) })}</small></span><button class="${sent ? 'btn-ghost' : 'btn-ghost'} fy-offer"${sent ? ' disabled' : ''}>${sent ? tr('fy.offered') : tr('fy.offer')}</button>`;
        r.querySelector('.fy-offer')!.addEventListener('click', () =>
          chooseGet(backend, { userId: w.userId, name: shortName(w.name) }, w.card, () => {
            done.add(wKey(w));
            invalidatePanel(w.card.cardId);
            o.chime();
            render();
          }),
        );
        return r;
      }),
    );
    q('.fy-foot').textContent = tr('fy.ready', { n: deals.length, ago: ago(data.at) });
  }

  return {
    el,
    enter(force = false) {
      void load(force);
      if (data) render();
    },
    count: () => groups().filter((g) => !g.deals.every((d) => done.has(dKey(d)))).length,
  };
}

const starsTxt = (r: RarityId) => (r === 'secret' ? 'Bébou' : `${rarity(r).rank + 1}★`); // i18n-ok
