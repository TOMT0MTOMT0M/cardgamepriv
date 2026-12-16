/**
 * BATTLE (16/12, Hugo — docs/chantiers/battle.md, maquette validée) : lobby, création, salle d'attente, rediffusion
 * manche par manche (un ruban de cartes par joueur qui défile et s'arrête sous un trait blanc) et victoire.
 * Monté par la page Jeux (views/games.ts) : `#/jeux/battle`, `#/jeux/battle/new`, `#/jeux/battle/<id>`.
 * Rubans en 2D (transform seulement) : fluides en mode léger. Durées et courbes : jetons de core/motion.ts.
 */
import { t as tr } from '../../core/i18n';
import type { GameBackend } from '../backend';
import type { Shell } from '../shell';
import type { BattleView } from '../eco';
import { BATTLE_DELAYS_H, BATTLE_MAX_PACKS, BATTLE_MAX_SEATS, battlePrice, seatFor, seatsOf, type BattlePack } from '../../core/battle';
import { CARD_STARS, fmtCoins } from '../../core/economy';
import { packChoiceLabel, packChoices, type GameCard } from '../../core/games';
import { liveEvent, type PackEvent } from '../../core/events';
import { DUR, EASING, STAGGER, reducedMotion } from '../../core/motion';
import { cardTile, errMsg, esc, fmtDelay, toast } from '../ui';
import { coinsHtml } from './wallet';
import { showCardPanel } from './cardPanel';
import '../battle.css';

export interface BattleCtx {
  backend: GameBackend;
  shell: Shell;
  body: HTMLElement;
  myId: () => string;
  unsubs: Array<() => void>;
  sfx: (k: 'tick' | 'chime' | 'big', pan?: number) => void;
}

/** « Revanche » : réglages repris par la création (sessionStorage, lu une fois) */
const REMATCH_KEY = 'bebou.battleRevanche';
const TEAM = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const ava = (name: string, url?: string) => (url ? `<img class="bt-ava" src="${esc(url)}" alt="">` : `<span class="bt-ava">${esc(name.slice(0, 1).toUpperCase())}</span>`);
export const formatLabel = (b: { teams: number; size: number }) => (b.size > 1 ? `${b.size}v${b.size}` : b.teams === 2 ? '1v1' : tr('bt.ffa', { n: b.teams }));
const packLabel = (p: BattlePack, ev: PackEvent | null) => (p.eventId ? (ev && ev.id === p.eventId ? ev.name : tr('bt.event')) : packChoiceLabel(p.kind === 'theme' ? { kind: 'theme', themeId: p.themeId } : { kind: 'bebou' }).replace(' Pack', '')); // i18n-ok
const packChip = (p: BattlePack, ev: PackEvent | null, cls = '') => `<span class="gm-pack ${p.eventId ? 'ev' : p.kind === 'bebou' ? 'bebou' : `t-${p.themeId}`} ${cls}">${esc(packLabel(p, ev))}</span>`;
const starsOfPack = (cards: GameCard[]) => cards.reduce((a, c) => a + (CARD_STARS[c.rarity] ?? 0), 0);
const bestOf = (cards: GameCard[]) => cards.reduce((a, c) => (CARD_STARS[c.rarity] > CARD_STARS[a.rarity] ? c : a), cards[0]);
/** (16/12, Hugo) tuile de la vraie carte (design compris) pour les rubans et les boosters gagnés */
const tileOf = (c: GameCard, cls = '') => {
  const t = cardTile(c.cardId, c.rarity, { mini: true });
  if (cls) t.classList.add(cls);
  return t;
};

export function createBattlePages(ctx: BattleCtx) {
  const { backend, body } = ctx;
  let ev: PackEvent | null = null;
  const watchEv = () => {
    const off = backend.watchEvents?.((list) => (ev = liveEvent(list)));
    if (off) ctx.unsubs.push(off);
  };

  // ═════════════════════════════ lobby
  function lobby() {
    watchEv();
    let tab = 0;
    let last: { open: BattleView[]; mine: BattleView[] } | null = null;
    body.innerHTML = `<div class="bt"><div class="bt-ready-list"></div>
      <a class="bt-new" href="#/jeux/battle/new"><span aria-hidden="true">+</span> ${tr('bt.create')}</a>
      <p class="bt-lead muted">${tr('bt.lead')}</p>
      <nav class="seg bt-tabs"></nav><div class="bt-list"></div></div>`;
    const draw = () => {
      if (!last) return;
      const ready = last.mine.filter((b) => b.ready);
      body.querySelector('.bt-ready-list')!.innerHTML = ready
        .map((b) => `<a class="bt-ready" href="#/jeux/battle/${b.id}"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span><b>${tr('bt.readyT')}</b><small>${formatLabel(b)} · ${tr('bt.nPacks', { n: b.packs.length })} · ${tr('bt.hidden')}</small></span><em>${tr('bt.watch')}</em></a>`)
        .join('');
      const lists = [last.open, last.mine.filter((b) => b.status === 'open' || b.status === 'done'), last.mine.filter((b) => b.status !== 'open')];
      const labels = [`${tr('bt.tabOpen')}${last.open.length ? ` <small>${last.open.length}</small>` : ''}`, tr('bt.tabMine'), tr('bt.tabDone'), tr('bt.tabRank')];
      const nav = body.querySelector<HTMLElement>('.bt-tabs')!;
      nav.innerHTML = labels.map((l, i) => `<button type="button" class="${i === tab ? 'on' : ''}" data-i="${i}">${l}</button>`).join('');
      nav.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.addEventListener('click', () => ((tab = Number(b.dataset.i)), draw())));
      const list = body.querySelector<HTMLElement>('.bt-list')!;
      if (tab === 3) return void rankTab(list);
      const items = tab === 1 ? last.mine.filter((b) => b.status === 'open') : lists[tab];
      list.classList.remove('bt-rank-w');
      list.innerHTML = items.length ? items.map(card).join('') : `<p class="bt-empty muted">${tab === 0 ? tr('bt.noneOpen') : tr('bt.noneMine')}</p>`;
      list.querySelectorAll<HTMLButtonElement>('[data-join]').forEach((b) => b.addEventListener('click', (e) => (e.preventDefault(), void join(b.dataset.join!, b.dataset.team ? Number(b.dataset.team) : undefined, b))));
    };
    ctx.unsubs.push(backend.eco.watchBattles((l) => ((last = l), draw())));
    const tick = window.setInterval(draw, 30_000);
    ctx.unsubs.push(() => clearInterval(tick));
  }

  /** (lot 4) classement : lu une fois à l'ouverture de l'onglet (pas d'abonnement), gardé 60 s */
  let rank: { at: number; data: Awaited<ReturnType<typeof backend.eco.battleRanking>> } | null = null;
  function rankTab(list: HTMLElement) {
    list.classList.add('bt-rank-w');
    const paint = () => {
      if (!rank || !list.isConnected || !list.classList.contains('bt-rank-w')) return;
      const me = ctx.myId();
      type Row = Awaited<ReturnType<typeof backend.eco.battleRanking>>['wins'][number];
      const col = (title: string, rows: Row[], val: (r: (typeof rows)[number]) => string) =>
        `<section class="bt-rank-c"><span class="bt-lbl">${title}</span>${rows.length ? `<ol class="bt-rank">${rows.map((r) => `<li class="${r.userId === me ? 'w' : ''}">${ava(r.name, r.avatarUrl)}<b>${esc(r.name)}</b><em>${val(r)}</em></li>`).join('')}</ol>` : `<p class="muted bt-note">${tr('bt.rankEmpty')}</p>`}</section>`;
      list.innerHTML = col(tr('bt.rankWins'), rank.data.wins, (r) => tr('bt.rankWinsV', { n: r.wins, p: r.played })) + col(tr('bt.rankBest'), rank.data.best, (r) => `${r.best} ★`);
    };
    if (rank && Date.now() - rank.at < 60_000) return paint();
    list.innerHTML = `<p class="muted bt-note">${tr('bt.rankLoading')}</p>`;
    backend.eco.battleRanking().then(
      (data) => ((rank = { at: Date.now(), data }), paint()),
      (e) => (list.innerHTML = `<p class="muted bt-note">${esc(errMsg(e))}</p>`),
    );
  }

  function card(b: BattleView) {
    const seats = seatsOf(b);
    const free = Math.max(0, seats - b.players.length);
    const left = b.status === 'open' ? tr('bt.leaves', { t: fmtDelay(b.deadline - Date.now()) }) : b.status === 'cancelled' ? tr('bt.cancelled') : b.winners ? tr('bt.done') : tr('bt.hidden');
    let act = '';
    if (b.status === 'open' && !b.mine) {
      if (b.size === 1) act = `<button type="button" class="bt-join" data-join="${b.id}">${tr('bt.join')}</button>`;
      else
        act = Array.from({ length: b.teams }, (_, t) => t)
          .filter((t) => b.players.filter((p) => p.team === t).length < b.size)
          .map((t) => `<button type="button" class="bt-join" data-join="${b.id}" data-team="${t}">${tr('bt.joinTeam', { t: TEAM[t] })}</button>`)
          .join('');
    }
    return `<a class="bt-card${b.mine ? ' mine' : ''}" href="#/jeux/battle/${b.id}">
      <div class="bt-card-h"><b>${formatLabel(b)}</b><span class="bt-k">${b.friendsOnly ? tr('bt.friends') : tr('bt.public')}</span><span class="bt-left">${left}</span></div>
      <div class="bt-card-p">${b.packs.map((p) => packChip(p, ev)).join('')}<span class="bt-price">${coinsHtml(b.price)}</span></div>
      <div class="bt-card-f"><span class="bt-avas">${b.players.map((p) => ava(p.name, p.avatarUrl)).join('')}${'<span class="bt-ava free"></span>'.repeat(Math.min(free, 4))}</span><span class="muted">${b.players.length}/${seats}</span><span class="bt-acts">${act}</span></div>
    </a>`;
  }

  async function join(id: string, team: number | undefined, btn: HTMLButtonElement) {
    if (btn.disabled) return;
    btn.disabled = true;
    try {
      await backend.eco.joinBattle(id, team);
      toast(tr('bt.joined'), 'ok');
      location.hash = `#/jeux/battle/${id}`;
    } catch (e) {
      toast(errMsg(e), 'err');
      btn.disabled = false;
    }
  }

  // ═════════════════════════════ créer
  function create(friendsOnly = false) {
    watchEv();
    const FORMATS = [
      { k: '1v1', teams: 2, size: 1 },
      { k: '2v2', teams: 2, size: 2 },
      { k: '3v3', teams: 2, size: 3 },
      { k: '4v4', teams: 2, size: 4 },
      { k: 'ffa', teams: 0, size: 1 },
    ];
    const st = { fmt: 0, seats: 4, seq: [] as BattlePack[], delay: 1, friendsOnly };
    // « Revanche » (victoire) : mêmes réglages que la battle d'avant, lus une fois
    try {
      const re = JSON.parse(sessionStorage.getItem(REMATCH_KEY) ?? 'null') as { teams: number; size: number; packs: BattlePack[]; hours: number; friendsOnly: boolean } | null;
      sessionStorage.removeItem(REMATCH_KEY);
      if (re) {
        st.fmt = re.size > 1 ? FORMATS.findIndex((f) => f.size === re.size) : re.teams === 2 ? 0 : FORMATS.length - 1;
        if (re.size === 1 && re.teams > 2) st.seats = re.teams;
        st.seq = re.packs.slice(0, BATTLE_MAX_PACKS);
        st.delay = Math.max(0, BATTLE_DELAYS_H.indexOf(re.hours as (typeof BATTLE_DELAYS_H)[number]));
        st.friendsOnly = re.friendsOnly;
      }
    } catch {
      /* rien à reprendre */
    }
    body.innerHTML = `<form class="bt bt-form">
      <section><span class="bt-lbl">${tr('bt.s1')}</span><div class="bt-seg bt-fmt"></div><div class="bt-seats" hidden><span>${tr('bt.seats')}</span><span class="bt-step"><button type="button" class="bt-less" aria-label="${tr('bt.less')}">−</button><b></b><button type="button" class="bt-more" aria-label="${tr('bt.more')}">+</button></span></div></section>
      <section><span class="bt-lbl">${tr('bt.s2')} <em class="bt-count"></em></span><div class="bt-seq"></div><div class="bt-add"></div></section>
      <section><span class="bt-lbl">${tr('bt.s3')}</span><div class="bt-seg bt-delay"></div><p class="muted bt-note">${tr('bt.delayNote')}</p></section>
      <section><div class="bt-seg bt-vis"></div></section>
      <footer class="bt-foot"><div><span>${tr('bt.stake')}</span><b class="bt-total"></b></div><button type="submit" class="btn-primary bt-go">${tr('bt.go')}</button></footer>
    </form>`;
    const form = body.querySelector<HTMLFormElement>('.bt-form')!;
    const seg = (sel: string, items: string[], on: number, pick: (i: number) => void) => {
      const box = form.querySelector<HTMLElement>(sel)!;
      box.innerHTML = items.map((l, i) => `<button type="button" class="${i === on ? 'on' : ''}" aria-pressed="${i === on}">${l}</button>`).join('');
      box.querySelectorAll('button').forEach((b, i) => b.addEventListener('click', () => pick(i)));
    };
    const choices = (): BattlePack[] => [...packChoices().map((c): BattlePack => (c.kind === 'theme' ? { kind: 'theme', themeId: c.themeId } : { kind: 'bebou' })), ...(ev ? [{ kind: 'theme' as const, eventId: ev.id }] : [])];
    const paint = () => {
      seg('.bt-fmt', FORMATS.map((f) => (f.k === 'ffa' ? tr('bt.ffaShort') : f.k)), st.fmt, (i) => ((st.fmt = i), paint()));
      const solo = FORMATS[st.fmt].k === 'ffa';
      const seats = form.querySelector<HTMLElement>('.bt-seats')!;
      seats.hidden = !solo;
      seats.querySelector('b')!.textContent = String(st.seats);
      form.querySelector('.bt-count')!.textContent = `${st.seq.length}/${BATTLE_MAX_PACKS}`;
      const seq = form.querySelector<HTMLElement>('.bt-seq')!;
      seq.innerHTML = st.seq.length ? st.seq.map((p, i) => `<button type="button" class="bt-seq-i" data-i="${i}" aria-label="${tr('bt.remove')}">${packChip(p, ev)}</button>`).join('') : `<span class="muted">${tr('bt.seqEmpty')}</span>`;
      seq.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => b.addEventListener('click', () => (st.seq.splice(Number(b.dataset.i), 1), paint())));
      const add = form.querySelector<HTMLElement>('.bt-add')!;
      const list = choices();
      add.innerHTML = list.map((p, i) => `<button type="button" data-i="${i}"${st.seq.length >= BATTLE_MAX_PACKS ? ' disabled' : ''}>+ ${esc(packLabel(p, ev))}<small>${fmtCoins(battlePrice([p]))}</small></button>`).join('');
      add.querySelectorAll<HTMLButtonElement>('[data-i]').forEach((b) => b.addEventListener('click', () => st.seq.length < BATTLE_MAX_PACKS && (st.seq.push(list[Number(b.dataset.i)]), paint())));
      seg('.bt-delay', BATTLE_DELAYS_H.map((x) => `${x} h`), st.delay, (i) => ((st.delay = i), paint()));
      seg('.bt-vis', [tr('bt.public'), tr('bt.friendsOnly')], st.friendsOnly ? 1 : 0, (i) => ((st.friendsOnly = i === 1), paint()));
      form.querySelector('.bt-total')!.innerHTML = coinsHtml(battlePrice(st.seq));
      form.querySelector<HTMLButtonElement>('.bt-go')!.disabled = !st.seq.length;
    };
    form.querySelector('.bt-less')!.addEventListener('click', () => ((st.seats = Math.max(3, st.seats - 1)), paint()));
    form.querySelector('.bt-more')!.addEventListener('click', () => ((st.seats = Math.min(BATTLE_MAX_SEATS, st.seats + 1)), paint()));
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const go = form.querySelector<HTMLButtonElement>('.bt-go')!;
      if (go.disabled || !st.seq.length) return;
      const f = FORMATS[st.fmt];
      go.disabled = true;
      try {
        const id = await backend.eco.createBattle({ packs: st.seq, teams: f.k === 'ffa' ? st.seats : f.teams, size: f.size, hours: BATTLE_DELAYS_H[st.delay], friendsOnly: st.friendsOnly });
        toast(tr('bt.created'), 'ok');
        location.hash = `#/jeux/battle/${id}`;
      } catch (err) {
        toast(errMsg(err), 'err');
        go.disabled = false;
      }
    });
    paint();
    // l'événement arrive après le premier rendu : on repeint ses boutons
    window.setTimeout(paint, 400);
  }

  // ═════════════════════════════ salle : attente, rediffusion, victoire
  function room(id: string) {
    watchEv();
    let played = false;
    let pickSig = '';
    let stopReplay: (() => void) | null = null;
    ctx.unsubs.push(() => stopReplay?.());
    ctx.unsubs.push(
      backend.eco.watchBattle(id, (b) => {
        if (!b) {
          body.innerHTML = `<div class="bt"><p class="bt-empty">${tr('bt.gone')}</p><a class="bt-back" href="#/jeux/battle">${tr('bt.back')}</a></div>`;
          return;
        }
        if (b.status === 'open') return waiting(b);
        if (b.status === 'cancelled') {
          body.innerHTML = `<div class="bt"><p class="bt-empty">${tr('bt.cancelledLong')}</p><a class="bt-back" href="#/jeux/battle">${tr('bt.back')}</a></div>`;
          return;
        }
        if (!b.result) return;
        // (16/12) choix des 6★ fait pendant que la page est ouverte : la victoire est redessinée (sans rejouer)
        const sig = b.result.pick ? 'pick' : 'final';
        if (played && sig === pickSig) return;
        stopReplay?.();
        stopReplay = replay(b, !played && b.ready && !reducedMotion());
        played = true;
        pickSig = sig;
      }),
    );
  }

  function waiting(b: BattleView) {
    const seats = seatsOf(b);
    const teams = Array.from({ length: b.teams }, (_, t) => {
      const ps = b.players.filter((p) => p.team === t);
      const empty = Math.max(0, b.size - ps.length);
      return `<div class="bt-team">${b.size > 1 ? `<span class="bt-lbl">${tr('bt.team', { t: TEAM[t] })}</span>` : ''}${ps.map((p) => `<div class="bt-seat">${ava(p.name, p.avatarUrl)}<b>${esc(p.name)}</b></div>`).join('')}${'<div class="bt-seat free"><span class="bt-ava free"></span><span class="muted">' + tr('bt.freeSeat') + '</span></div>'.repeat(empty)}</div>`;
    }).join(b.size > 1 ? '<i class="bt-vs">VS</i>' : '');
    const mine = b.players.some((p) => p.userId === ctx.myId());
    const canJoin = !mine && seatFor(b, b.players) !== null;
    body.innerHTML = `<div class="bt bt-room">
      <header class="bt-room-h"><a class="bt-back" href="#/jeux/battle" aria-label="${tr('bt.back')}">←</a><div><b>${formatLabel(b)}</b><span class="bt-lbl">${b.friendsOnly ? tr('bt.friends') : tr('bt.public')} · ${b.players.length}/${seats}</span></div><span class="bt-left">${tr('bt.leaves', { t: fmtDelay(b.deadline - Date.now()) })}</span></header>
      <div class="bt-card-p">${b.packs.map((p) => packChip(p, ev)).join('')}<span class="bt-price">${coinsHtml(b.price)}</span></div>
      <div class="bt-teams${b.size > 1 ? ' duo' : ''}">${teams}</div>
      <p class="muted bt-note">${mine ? tr('bt.lockedMine') : tr('bt.lockedJoin')}</p>
      ${canJoin ? (b.size === 1 ? `<button type="button" class="btn-primary bt-join-big" data-join="${b.id}">${tr('bt.joinFor', { p: fmtCoins(b.price) })}</button>` : Array.from({ length: b.teams }, (_, t) => t).filter((t) => b.players.filter((p) => p.team === t).length < b.size).map((t) => `<button type="button" class="btn-primary bt-join-big" data-join="${b.id}" data-team="${t}">${tr('bt.joinTeam', { t: TEAM[t] })} · ${fmtCoins(b.price)}</button>`).join('')) : ''}
    </div>`;
    body.querySelectorAll<HTMLButtonElement>('[data-join]').forEach((x) => x.addEventListener('click', () => void join(x.dataset.join!, x.dataset.team ? Number(x.dataset.team) : undefined, x)));
  }

  /** rediffusion : `animate` faux → tout est posé d'un coup (déjà vue, ou mouvement réduit) */
  function replay(b: BattleView, animate: boolean): () => void {
    const res = b.result!;
    const N = b.packs.length;
    const me = ctx.myId();
    const desk = matchMedia('(min-width: 900px)').matches;
    const order = b.players.map((p, i) => ({ p, i })).sort((x, y) => x.p.team - y.p.team);
    const byTeam = Array.from({ length: b.teams }, (_, t) => order.filter((o) => o.p.team === t));
    body.innerHTML = `<div class="bt bt-arena-w${desk ? ' desk' : ''}">
      <header class="bt-room-h"><a class="bt-back" href="#/jeux/battle" aria-label="${tr('bt.back')}">←</a><div><b>${formatLabel(b)}</b><span class="bt-lbl">${tr('bt.pot', { n: N * b.players.length })}</span></div><span class="bt-round"><span class="bt-lbl">${tr('bt.round')}</span><b>0/${N}</b></span></header>
      <div class="bt-seqbar">${b.packs.map((p, k) => `<span data-k="${k}">${packChip(p, ev)}</span>`).join('')}</div>
      <div class="bt-arena${b.size > 1 ? ' teams' : ''}">${byTeam
        .filter((t) => t.length)
        .map(
          (t, ti) => `<div class="bt-side" data-team="${t[0].p.team}">${b.size > 1 ? `<div class="bt-side-h"><b>${tr('bt.team', { t: TEAM[t[0].p.team] })}</b><span><b class="bt-tscore">0</b> ★</span></div>` : ''}${t
            .map(
              ({ p, i }) => `<div class="bt-p${p.userId === me ? ' bt-me' : ''}" data-i="${i}"><div class="bt-p-h">${ava(p.name, p.avatarUrl)}<b>${esc(p.name)}</b><em class="bt-lead-b" hidden>${tr('bt.leading')}</em><span class="bt-score"><b>0</b> ★</span></div><div class="bt-reel"><div class="bt-strip"></div><i class="bt-mark"></i></div><div class="bt-got"></div></div>`,
            )
            .join('')}</div>${b.size > 1 && ti === 0 ? '<i class="bt-vs">VS</i>' : ''}`,
        )
        .join('')}</div>
      <div class="bt-ctl"><button type="button" class="btn-ghost bt-skip">${tr('bt.skip')}</button></div>
      <div class="bt-win" hidden></div>
    </div>`;
    const totals = b.players.map(() => 0);
    const pEls = new Map<number, HTMLElement>();
    body.querySelectorAll<HTMLElement>('.bt-p').forEach((e) => pEls.set(Number(e.dataset.i), e));
    // (16/12, Hugo) ruban de vraies cartes : celles tirées dans cette manche par tous les joueurs (cartes réelles, nombre borné)
    const FILL = 18;
    const teamScore = () =>
      Array.from({ length: b.teams }, (_, t) => {
        const m = b.players.map((p, i) => (p.team === t ? i : -1)).filter((i) => i >= 0);
        if (!m.length) return -1;
        const sum = m.reduce((a, i) => a + totals[i], 0);
        const even = byTeam.filter((x) => x.length).every((x) => x.length === byTeam.find((y) => y.length)!.length);
        return even ? sum : Math.round((sum / m.length) * 10) / 10;
      });
    const paintScores = () => {
      totals.forEach((s, i) => (pEls.get(i)!.querySelector('.bt-score b')!.textContent = String(s)));
      const ts = teamScore();
      body.querySelectorAll<HTMLElement>('.bt-side').forEach((s) => {
        const t = Number(s.dataset.team);
        const e = s.querySelector('.bt-tscore');
        if (e) e.textContent = String(ts[t]);
      });
      const best = Math.max(...ts);
      const leadTeams = ts.map((x, t) => (x === best && best > 0 ? t : -1)).filter((t) => t >= 0);
      b.players.forEach((p, i) => {
        const on = leadTeams.includes(p.team) && (b.size > 1 || totals[i] === Math.max(...totals));
        pEls.get(i)!.classList.toggle('lead', on && best > 0);
        pEls.get(i)!.querySelector<HTMLElement>('.bt-lead-b')!.hidden = !(on && best > 0) || b.size > 1;
      });
      body.querySelectorAll<HTMLElement>('.bt-side').forEach((s) => s.classList.toggle('lead', b.size > 1 && leadTeams.includes(Number(s.dataset.team))));
    };
    const setRound = (k: number) => {
      body.querySelector('.bt-round b')!.textContent = `${k}/${N}`;
      body.querySelectorAll<HTMLElement>('.bt-seqbar [data-k]').forEach((s) => {
        const x = Number(s.dataset.k);
        s.className = x === k - 1 ? 'on' : x < k - 1 ? 'past' : '';
      });
    };
    const landRound = (k: number) => {
      b.players.forEach((_, i) => {
        const pack = res.cards[i][k];
        totals[i] += starsOfPack(pack);
        const el = pEls.get(i)!;
        el.querySelector('.bt-hit')?.classList.add('on');
        el.querySelector('.bt-strip')?.classList.add('done');
        // le booster de la manche, meilleure carte d'abord, posé en tête (la dernière manche reste en vue)
        const g = document.createElement('span');
        g.className = 'bt-pk';
        g.append(...pack.slice().sort((x, y) => CARD_STARS[y.rarity] - CARD_STARS[x.rarity]).map((c) => tileOf(c)));
        el.querySelector<HTMLElement>('.bt-got')!.prepend(g);
      });
      paintScores();
    };
    let timers: number[] = [];
    let anims: Animation[] = [];
    let k = 0;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      anims.forEach((a) => a.finish());
      for (; k < N; k++) landRound(k);
      setRound(N);
      // dernière carte posée dans chaque ruban (sans animation)
      b.players.forEach((_, i) => pose(i, N - 1, false));
      victory();
      void backend.eco.seenBattle(b.id).catch(() => undefined);
    };
    /** remplit le ruban du joueur i pour la manche k et le fait défiler jusqu'à la meilleure carte du booster */
    function pose(i: number, kk: number, anim: boolean, delay = 0, slow = false) {
      const reel = pEls.get(i)!.querySelector<HTMLElement>('.bt-reel')!;
      const strip = reel.querySelector<HTMLElement>('.bt-strip')!;
      const top = bestOf(res.cards[i][kk]);
      const pool = res.cards.flatMap((pc) => pc[kk]);
      const list = Array.from({ length: FILL + 3 }, () => pool[Math.floor(Math.random() * pool.length)]);
      list[FILL] = top;
      strip.replaceChildren(...list.map((c, j) => tileOf(c, j === FILL ? 'bt-hit' : '')));
      const hit = strip.children[FILL] as HTMLElement;
      const vert = desk && b.size > 1;
      const axis = vert ? 'Y' : 'X';
      const box = vert ? reel.clientHeight : reel.clientWidth;
      const at = vert ? hit.offsetTop + hit.offsetHeight / 2 : hit.offsetLeft + hit.offsetWidth / 2;
      const to = Math.round(box / 2 - at);
      strip.style.transform = `translate${axis}(${to}px)`;
      strip.classList.toggle('done', !anim);
      if (!anim) return void hit.classList.add('on');
      const a = strip.animate([{ transform: `translate${axis}(0px)` }, { transform: `translate${axis}(${to}px)` }], { duration: slow ? DUR.ceremonie * 1.6 : DUR.ceremonie, delay, easing: EASING.entree, fill: 'backwards' });
      anims.push(a);
    }
    /** (Hugo, 16/12) 6★ de l'équipe gagnante en attente : le meilleur choisit, les autres voient qui choisit */
    function pickHtml() {
      const pk = res.pick;
      if (!pk) return '';
      const by = b.players[pk.by];
      const left = fmtDelay(pk.until - Date.now());
      if (by.userId !== me) return `<div class="bt-pick wait"><span class="bt-lbl">${tr('bt.pickWaitT')}</span><p>${tr('bt.pickWait', { name: esc(by.name), t: left })}</p></div>`;
      return `<div class="bt-pick"><span class="bt-lbl">${tr('bt.pickT', { n: pk.cards.length })}</span><p>${tr('bt.pickD', { t: left })}</p><div class="bt-pick-c"></div><button type="button" class="btn-primary bt-pick-go"></button></div>`;
    }
    function wirePick(box: HTMLElement) {
      const pk = res.pick;
      const host = box.querySelector<HTMLElement>('.bt-pick-c');
      if (!pk || !host) return;
      const keep = new Set(pk.cards.map((_, k) => k));
      const go = box.querySelector<HTMLButtonElement>('.bt-pick-go')!;
      const label = () => (go.textContent = keep.size === pk.cards.length ? tr('bt.pickAll') : tr('bt.pickSome', { n: keep.size, g: pk.cards.length - keep.size }));
      pk.cards.forEach((c, k) => {
        // la carte dans un bouton (les tuiles ouvrent la vue de carte du jeu) ; toucher = garder / donner
        const t = document.createElement('button');
        t.type = 'button';
        t.className = 'bt-pk bt-pk-on';
        t.setAttribute('role', 'checkbox');
        t.setAttribute('aria-checked', 'true');
        t.setAttribute('aria-label', c.cardName);
        t.append(cardTile(c.cardId, c.rarity, { mini: true }));
        const flipIt = () => {
          if (keep.has(k)) keep.delete(k);
          else keep.add(k);
          t.classList.toggle('bt-pk-on', keep.has(k));
          t.setAttribute('aria-checked', String(keep.has(k)));
          label();
        };
        t.addEventListener('click', (e) => (e.stopPropagation(), flipIt()));
        host.append(t);
      });
      label();
      go.addEventListener('click', async () => {
        if (go.disabled) return;
        go.disabled = true;
        try {
          await backend.eco.pickBattle(b.id, [...keep]);
          toast(tr('bt.pickDone'), 'ok');
        } catch (e) {
          toast(errMsg(e), 'err');
          go.disabled = false;
        }
      });
    }
    function victory() {
      const box = body.querySelector<HTMLElement>('.bt-win')!;
      const wins = res.winners;
      const winners = b.players.map((p, i) => ({ p, i })).filter((x) => wins.includes(x.p.team));
      const meIdx = b.players.findIndex((p) => p.userId === me);
      const iWon = meIdx >= 0 && wins.includes(b.players[meIdx].team);
      const mine = meIdx >= 0 ? res.awarded[meIdx] : [];
      const rank = b.players.map((p, i) => ({ p, i, s: res.stars[i] })).sort((x, y) => y.s - x.s);
      const top = mine.slice().sort((x, y) => CARD_STARS[y.rarity] - CARD_STARS[x.rarity]).slice(0, 40);
      box.hidden = false;
      box.innerHTML = `<span class="bt-lbl">${iWon ? tr('bt.youWin') : tr('bt.victory')}</span>
        <h2>${winners.map((w) => esc(w.p.name)).join(' · ')}</h2>
        <p>${tr('bt.winLine', { stars: Math.max(...winners.map((w) => res.stars[w.i])), n: res.cards.flat(2).length })}</p>
        ${pickHtml()}
        ${mine.length ? `<span class="bt-lbl">${tr('bt.yourCards', { n: mine.length })}</span><div class="bt-won"></div>` : ''}
        <span class="bt-lbl">${tr('bt.ranking')}</span><ol class="bt-rank">${rank.map((r) => `<li class="${wins.includes(r.p.team) ? 'w' : ''}"><b>${esc(r.p.name)}</b>${b.size > 1 ? `<span class="muted">${tr('bt.team', { t: TEAM[r.p.team] })}</span>` : ''}<em>${r.s} ★</em></li>`).join('')}</ol>
        <div class="bt-win-a">${meIdx >= 0 ? `<button type="button" class="btn-primary bt-revenge">${tr('bt.revenge')}</button><a class="btn-ghost" href="#/jeux/battle/new">${tr('bt.rematch')}</a>` : `<a class="btn-primary" href="#/jeux/battle/new">${tr('bt.rematch')}</a>`}<button type="button" class="btn-ghost bt-again">${tr('bt.replay')}</button><a class="btn-ghost" href="#/jeux/battle">${tr('bt.back')}</a></div>`;
      const won = box.querySelector<HTMLElement>('.bt-won');
      if (won)
        for (const c of top) {
          const t = cardTile(c.cardId, c.rarity, { mini: true });
          t.addEventListener('click', () => showCardPanel(backend, c.cardId));
          won.append(t);
        }
      box.querySelector('.bt-revenge')?.addEventListener('click', () => {
        // Revanche : la création reprend le même format, les mêmes boosters, le même délai et la même visibilité
        const hours = BATTLE_DELAYS_H.reduce((a, x) => (Math.abs(x * 3600_000 - (b.deadline - b.createdAt)) < Math.abs(a * 3600_000 - (b.deadline - b.createdAt)) ? x : a), BATTLE_DELAYS_H[0]);
        try {
          sessionStorage.setItem(REMATCH_KEY, JSON.stringify({ teams: b.teams, size: b.size, packs: b.packs, hours, friendsOnly: b.friendsOnly }));
        } catch {
          /* stockage indisponible : création vide */
        }
        location.hash = '#/jeux/battle/new';
      });
      wirePick(box);
      box.querySelector('.bt-again')!.addEventListener('click', () => {
        stop();
        stopFn = replay(b, true);
      });
      body.querySelector<HTMLElement>('.bt-ctl')!.hidden = true;
      if (iWon) ctx.sfx('big');
      if (animate) box.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    // déroulé : une manche toutes les ~3 s ; la dernière plus lente
    const step = () => {
      if (done) return;
      if (k >= N) return finish();
      const kk = k;
      const slow = kk === N - 1;
      setRound(kk + 1);
      b.players.forEach((_, i) => pose(i, kk, true, i * STAGGER.large, slow));
      const span = (slow ? DUR.ceremonie * 1.6 : DUR.ceremonie) + b.players.length * STAGGER.large;
      timers.push(
        window.setTimeout(() => {
          if (done) return;
          landRound(kk);
          const best = Math.max(...res.cards.map((c) => CARD_STARS[bestOf(c[kk]).rarity]));
          ctx.sfx(best >= CARD_STARS.mythic ? 'big' : best >= CARD_STARS.legendary ? 'chime' : 'tick');
          k = kk + 1;
          timers.push(window.setTimeout(step, DUR.dramatique / 2));
        }, span),
      );
    };
    body.querySelector('.bt-skip')!.addEventListener('click', finish);
    body.querySelector('.bt-arena')!.addEventListener('click', (e) => {
      const c = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
      if (c) showCardPanel(backend, c.dataset.card!);
    });
    let stopFn: () => void = () => undefined;
    const stop = () => {
      done = true;
      timers.forEach(clearTimeout);
      timers = [];
      anims.forEach((a) => a.cancel());
      anims = [];
    };
    if (animate) requestAnimationFrame(step);
    else finish();
    return () => (stop(), stopFn());
  }

  return { lobby, create, room };
}
