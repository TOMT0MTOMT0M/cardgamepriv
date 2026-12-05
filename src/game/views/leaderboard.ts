import '../../core/i18n/fr/game.views.leaderboard'; // (textes de ce module, version anglaise)
import { locale, t as tr } from '../../core/i18n';
import type { GameBackend, LeaderRow } from '../backend';
import type { Shell } from '../shell';
import '../../core/i18n/fr/game.views.recap'; // (30/11) bouton « Récap saison 0 »
import { accentColor, frameOf, titleOf } from '../../core/cosmetics';
import { nameStyle } from '../cosmeticArt';
import { framed, titleHtml } from '../cosmeticArt';
import { SEASON0_KEY, SEASON0_PLAYER_PACKS, seasonNo, seasonCloseAt, seasonEndAt, seasonLabel, seasonOf, seasonReward, seasonStandings, type SeasonBoard } from '../../core/seasons';
import { errMsg, esc, fmtN, fmtPct, h, plural, toast } from '../ui';
import { themeById } from '../../core/sets/themes';
import { friendBtn } from './friends';
import '../progression.css';
import { onUniqueTitles, utag } from '../uniqueTitle';

/**
 * CLASSEMENT entre nous — composant de la page #/classement (onglet de la navigation). 5 catégories : Complétion (le classement roi), 6★ & secrets, Boosters, Échanges, Série.
 * Podium (2e – 1er – 3e) + liste complète ; ma ligne est surlignée SANS changer la taille ni l'alignement (correctif
 * retours live n°1 : la classe `me` héritait du style de l'en-tête — marge auto, flex — et décalait podium et ligne).
 */
/** case vide sous une place du podium (même hauteur que le bouton « + Ami ») */
const SLOT = '<span class="lb-pd-slot" aria-hidden="true"></span>';
type Board = 'pct' | 'theme' | 'season' | 'mythic' | 'packs' | 'trades' | 'streak' | 'albums' | 'games' | 'fortune';
/**
 * (05/12, Hugo) classement PAR THÈME : un seul onglet et 4 boutons (Gaming, Pop, Sport, Monde), pas un classement par
 * album. Cartes différentes du thème (hors secrètes), comptées par le serveur (`th` de la ligne ; absent = ligne d'avant).
 */
const LB_THEMES = ['gaming', 'pop', 'sport', 'monde'] as const;
type LbTheme = (typeof LB_THEMES)[number];
let lbTheme: LbTheme = 'gaming';
const themeTotal = (id: string) => themeById(id)?.cards.filter((c) => c.rarity !== 'secret').length || 1;
const thOf = (r: LeaderRow) => r.th?.[lbTheme] ?? 0;
/** (11/11) saison en cours : cartes différentes gagnées depuis le début du mois, par joueur (rempli au chargement) */
const seasonGain = new Map<string, number>();
/** `gap(a, b)` : ce qui sépare `b` de `a` (13/11, retours Hugo : carte « ta place » au-dessus du podium) */
const BOARDS = (): Array<{ id: Board; label: string; unit: (r: LeaderRow) => string; value: (r: LeaderRow) => number; gap: (a: LeaderRow, b: LeaderRow) => string; crown?: boolean }> => [
  { id: 'pct', label: tr('lb.completion'), crown: true, value: (r) => r.pct, unit: (r) => tr('lb.pctUnit', { pct: fmtPct(r.pct), n: fmtN(r.uniques) }), gap: (a, b) => plural(Math.max(1, a.uniques - b.uniques), 'carte') },
  { id: 'theme', label: tr('lb.theme'), value: (r) => thOf(r), unit: (r) => `${fmtPct(thOf(r) / themeTotal(lbTheme))} · ${plural(thOf(r), 'carte')}`, gap: (a, b) => plural(Math.max(1, thOf(a) - thOf(b)), 'carte') },
  { id: 'season', label: tr('lb.season'), value: (r) => seasonGain.get(r.id) ?? 0, unit: (r) => `+${plural(seasonGain.get(r.id) ?? 0, 'carte')}`, gap: (a, b) => plural(Math.max(1, (seasonGain.get(a.id) ?? 0) - (seasonGain.get(b.id) ?? 0)), 'carte') },
  { id: 'mythic', label: tr('lb.mythics'), value: (r) => r.mythics + r.secrets * 10, unit: (r) => `${fmtN(r.mythics)} × 6★${r.secrets ? ` · ✷ ${fmtN(r.secrets)}` : ''}`, gap: (a, b) => `${fmtN(Math.max(1, a.mythics + a.secrets * 10 - (b.mythics + b.secrets * 10)))} × 6★` },
  { id: 'packs', label: 'Boosters', value: (r) => r.packsOpened, unit: (r) => plural(r.packsOpened, 'booster'), gap: (a, b) => plural(Math.max(1, a.packsOpened - b.packsOpened), 'booster') }, // i18n-ok
  { id: 'trades', label: tr('lb.trades'), value: (r) => r.tradesDone, unit: (r) => plural(r.tradesDone, 'échange', 'échanges'), gap: (a, b) => plural(Math.max(1, a.tradesDone - b.tradesDone), 'échange', 'échanges') }, // i18n-ok
  { id: 'streak', label: tr('lb.streak'), value: (r) => r.streak, unit: (r) => plural(r.streak, 'jour'), gap: (a, b) => plural(Math.max(1, a.streak - b.streak), 'jour') },
  // (01/12, Hugo) `?? 0` : ligne calculée avant la mise à jour
  { id: 'albums', label: tr('lb.albums'), value: (r) => r.albums ?? 0, unit: (r) => plural(r.albums ?? 0, 'album'), gap: (a, b) => plural(Math.max(1, (a.albums ?? 0) - (b.albums ?? 0)), 'album') },
  { id: 'games', label: tr('lb.games'), value: (r) => r.wins ?? 0, unit: (r) => plural(r.wins ?? 0, 'victoire'), gap: (a, b) => plural(Math.max(1, (a.wins ?? 0) - (b.wins ?? 0)), 'victoire') },
  { id: 'fortune', label: tr('lb.fortune'), value: (r) => r.earned ?? 0, unit: (r) => plural(r.earned ?? 0, 'pièce'), gap: (a, b) => plural(Math.max(1, (a.earned ?? 0) - (b.earned ?? 0)), 'pièce') }, // i18n-ok
];
/** 1er, 2e… */
const ord = (n: number) => `${n}<sup>${n === 1 ? 'er' : 'e'}</sup>`;
/** (05/12, Hugo) couleur de la place (progression.css, `--lc`) : podium 1-3, top 10, top 20, le reste */
/**
 * (05/12, Hugo) flèches ↑↓ « depuis hier » : le jeu garde (localStorage) les rangs vus par classement ; au premier
 * affichage d'un nouveau jour, ceux de la veille deviennent la référence. Rien côté serveur. Filtre Amis : pas de flèche.
 */
const LB_MEM = 'bebou.lbRanks';
type RankMem = { day: string; cur: Record<string, Record<string, number>>; prev: Record<string, Record<string, number>> };
const today = () => new Date().toISOString().slice(0, 10);
function rankMem(): RankMem {
  let m: RankMem | null = null;
  try {
    m = JSON.parse(localStorage.getItem(LB_MEM) ?? 'null');
  } catch {
    /* illisible : on repart de zéro */
  }
  if (!m || typeof m !== 'object' || !m.cur) m = { day: today(), cur: {}, prev: {} };
  if (m.day !== today()) m = { day: today(), cur: {}, prev: { ...m.prev, ...m.cur } };
  return m;
}
function rememberRanks(board: string, ranks: Record<string, number>) {
  const m = rankMem();
  m.cur[board] = ranks;
  try {
    localStorage.setItem(LB_MEM, JSON.stringify(m));
  } catch {
    /* stockage plein / navigation privée */
  }
}
function moveHtml(board: string, id: string, rank: number): string {
  const was = rankMem().prev[board]?.[id];
  if (!was || was === rank) return '';
  const up = was > rank;
  return `<span class="lb-mv ${up ? 'up' : 'down'}" title="${up ? tr('lb.upT', { n: was - rank }) : tr('lb.downT', { n: rank - was })}">${up ? '▲' : '▼'}${Math.abs(was - rank)}</span>`;
}
const tierOf = (rank: number) => (rank <= 3 ? `t-${rank}` : rank <= 10 ? 't-top' : rank <= 20 ? 't-mid' : 't-low');

export interface Leaderboard {
  el: HTMLElement;
  /** recharge les données (à l'arrivée sur la page / l'onglet) */
  load(): Promise<void>;
}

export function createLeaderboard(backend: GameBackend, shell?: Shell): Leaderboard {
  const el = h('div', 'lb-wrap');
  el.innerHTML = `
    <div class="seg lb-boards">${BOARDS().map((b) => `<button data-b="${b.id}"${b.id === 'pct' ? ' class="on"' : ''}>${b.label}</button>`).join('')}</div>
    <div class="lb-themes" hidden>${LB_THEMES.map((t) => `<button class="chip${t === lbTheme ? ' on' : ''}" data-th="${t}" style="--rc:${themeById(t)?.style.accent ?? '#fff'}">${esc(themeById(t)?.label ?? t)}</button>`).join('')}</div>
    <div class="lb-filt" hidden><button class="chip" data-f="friends" aria-pressed="false">${tr('lb.fFriends')}</button></div>
    <div class="lb-season" hidden></div>
    <div class="lb-mine" hidden></div>
    <div class="lb-podium"></div>
    <div class="lb-list"></div>
    <div class="lb-past" hidden></div>`;
  const podiumEl = el.querySelector<HTMLElement>('.lb-podium')!;
  const mineEl = el.querySelector<HTMLElement>('.lb-mine')!;
  const listEl = el.querySelector<HTMLElement>('.lb-list')!;
  let board: Board = 'pct';
  /** (V3) filtre « Amis » : moi + mes amis, d'après `state.social` déjà en mémoire (aucun appel de plus) */
  let onlyFriends = false;
  const filtEl = el.querySelector<HTMLElement>('.lb-filt')!;
  const filtBtn = filtEl.querySelector<HTMLButtonElement>('button')!;
  filtBtn.addEventListener('click', () => {
    onlyFriends = !onlyFriends;
    filtBtn.classList.toggle('on', onlyFriends);
    filtBtn.setAttribute('aria-pressed', String(onlyFriends));
    render();
  });
  /** (V3) « tu es Xe » : fait défiler jusqu'à ma ligne et la met en évidence (tout le classement est affiché : elle y est toujours) */
  const goMine = () => {
    const t = podiumEl.querySelector<HTMLElement>('.is-me') ?? listEl.querySelector<HTMLElement>('.lb-row.is-me');
    if (!t) return;
    t.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    t.classList.remove('lb-flash');
    void t.offsetWidth; // (relance l'animation si on retouche)
    t.classList.add('lb-flash');
    t.addEventListener('animationend', () => t.classList.remove('lb-flash'), { once: true });
  };
  mineEl.setAttribute('role', 'button');
  mineEl.tabIndex = 0;
  mineEl.title = tr('lb.goMine');
  mineEl.addEventListener('click', goMine);
  mineEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') (e.preventDefault(), goMine());
  });
  let rows: LeaderRow[] | null = null;
  /** (11/11) saisons mensuelles : la saison en cours et l'historique des podiums */
  let season: SeasonBoard | null = null;
  const seasonEl = el.querySelector<HTMLElement>('.lb-season')!;
  const pastEl = el.querySelector<HTMLElement>('.lb-past')!;

  // catégories qui débordent (« Échanges », « Série » cachés à 360 px) : fondu au bord droit (audit UX3-12)
  const boardsRow = el.querySelector<HTMLElement>('.lb-boards')!;
  const markOvf = () => boardsRow.classList.toggle('ovf', boardsRow.scrollLeft + boardsRow.clientWidth < boardsRow.scrollWidth - 4);
  boardsRow.addEventListener('scroll', markOvf, { passive: true });
  el.querySelectorAll<HTMLButtonElement>('.lb-boards button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.b === 'pct')));
  el.querySelectorAll<HTMLButtonElement>('.lb-boards button').forEach((b) =>
    b.addEventListener('click', () => {
      board = b.dataset.b as Board;
      el.querySelector<HTMLElement>('.lb-themes')!.hidden = board !== 'theme';
      el.querySelectorAll<HTMLButtonElement>('.lb-boards button').forEach((x) => (x.classList.toggle('on', x === b), x.setAttribute('aria-pressed', String(x === b))));
      b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
      shell?.sfx.tick(1.2, 0.04);
      render();
    }),
  );

  el.querySelector('.lb-themes')!.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-th]');
    if (!b) return;
    lbTheme = b.dataset.th as LbTheme;
    el.querySelectorAll<HTMLButtonElement>('.lb-themes [data-th]').forEach((x) => x.classList.toggle('on', x === b));
    shell?.sfx.tick(1.2, 0.04);
    render();
  });
  // (14/11, refonte de la personnalisation) cadre en version LÉGÈRE : l'anneau et son ornement, fixes (aucun effet dans une liste)
  const ava = (r: LeaderRow) => {
    const c = accentColor(r.cosmetics.accent);
    return `<span class="lb-ava-w"${c ? ` style="--pa:${c}"` : ''}>${framed(frameOf(r.cosmetics.frame), r.avatarUrl ? `<img src="${esc(r.avatarUrl)}" alt="">` : `<span>${esc(r.name.slice(0, 1))}</span>`, { light: true, cls: 'lb-ava' })}</span>`;
  };

  /** « dans 19 j 4 h » / « dans 3 h 12 min » */
  const until = (ms: number) => {
    const m = Math.max(0, Math.round(ms / 60000));
    const d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60), mm = m % 60;
    return d ? `${d}\u00a0j ${hh}\u00a0h` : hh ? `${hh}\u00a0h ${mm}\u00a0min` : `${mm}\u00a0min`;
  };
  /** Lignes des récompenses de la saison en cours (la saison 0 a les siennes). */
  function rewardRows(key: string): string {
    const s0 = key === SEASON0_KEY;
    const n = (rank: number) => plural(seasonReward(key, rank).boosters, 'booster');
    const row = (cls: string, rank: string, text: string) => `<li${cls}><span>${rank}</span>${text}</li>`;
    return (
      row(' class="g1"', '1<sup>er</sup>', s0 ? tr('lb.s0first') : tr('lb.first', { packs: n(1) })) +
      row(' class="g2"', s0 ? '2<sup>e</sup>' : '2<sup>e</sup> · 3<sup>e</sup>', s0 ? tr('lb.s0podium', { packs: n(2) }) : tr('lb.second', { a: seasonReward(key, 2).boosters, b: n(3) })) +
      (s0 ? row(' class="g2"', '3<sup>e</sup>', tr('lb.s0podium', { packs: n(3) })) : '') +
      row('', '4<sup>e</sup> – 10<sup>e</sup>', n(4)) +
      row('', tr('lb.others'), tr('lb.played', { packs: n(11) })) +
      (s0 ? row('', `${SEASON0_PLAYER_PACKS}+`, tr('lb.s0player', { n: SEASON0_PLAYER_PACKS })) : '')
    );
  }
  /** En-tête de l'onglet Saison (nom, fin, récompenses) et historique des podiums. */
  function renderSeason() {
    const on = board === 'season';
    seasonEl.hidden = pastEl.hidden = !on;
    if (!on) return;
    const cur = season?.current;
    const me = backend.state.user?.id;
    const inIt = !!cur && !!me && cur.bases.some((b) => b.userId === me);
    seasonEl.innerHTML = cur
      ? `<div class="lb-ss-h"><span class="lb-ss-k">${tr('lb.season')}</span><b>${esc(seasonLabel(cur.key))}</b><span class="lb-ss-end">${tr('lb.endsIn', { t: until(Math.max(0, seasonCloseAt(cur.key, Date.now()) - Date.now())) })}</span></div>` +
        `<p class="lb-ss-rule">${tr('lb.rule', { joining: me && !inIt ? tr('lb.joining') : '' })}</p>` +
        `<ol class="lb-ss-rw">${rewardRows(cur.key)}</ol>`
      : // (30/11) creux entre une clôture avancée et le changement de mois (saison 0 figée à 22 h, saison 1 à minuit)
        '<p class="muted lb-ss-rule">' + (season?.past.length ? tr('lb.nextSoon', { t: until(Math.max(0, seasonEndAt(Date.now()) - Date.now())) }) : tr('lb.firstSoon')) + '</p>';
    const past = season?.past ?? [];
    if (!past.length) return void (pastEl.innerHTML = '<div class="lb-ss-t">' + tr('lb.past') + '</div><p class="muted">' + tr('lb.noPast') + '</p>');
    pastEl.innerHTML =
      '<div class="lb-ss-t">' + tr('lb.past') + '</div>' +
      past
        .map((p) => {
          const mine = me ? p.results.find((r) => r.userId === me) : undefined;
          // (30/11) le RANG, pas la ligne : ex æquo en tête (saison 0 : deux 1ers, puis 2e et 3e) ; places vides à la suite
          const top = p.results.filter((r) => r.rank <= 3);
          const pod = [...top, ...[1, 2, 3].slice(top.length).map(() => undefined)];
          return `<section class="lb-ps"><header><b>${tr('lb.seasonOf', { s: esc(seasonOf(p.key)) })}</b><span>${esc(seasonLabel(p.key).split(' ')[1] ?? '')}</span></header><ol class="lb-ps-pod${pod.length > 3 ? ' tie' : ''}">${pod
            .map((r, i) => (r ? `<li class="p${r.rank}"><span class="lb-ps-r">0${r.rank}</span><a href="#/profil/${encodeURIComponent(r.userId)}">${esc(r.name)}</a><em>+${plural(r.gained, 'carte')}</em></li>` : `<li class="p${i + 1} empty"><span class="lb-ps-r">0${i + 1}</span><span>—</span></li>`))
            .join('')}</ol>${mine ? `<p class="lb-ps-me">${tr('lb.you', { rank: mine.rank })}<sup>${mine.rank === 1 ? 'er' : 'e'}</sup> ${tr('lb.gained', { cards: plural(mine.gained, 'carte'), packs: mine.god ? 'God pack' : plural(mine.boosters, 'booster'), n: mine.boosters })}</p>` : ''}${me ? `<button type="button" class="btn-ghost lb-recap" data-key="${esc(p.key)}" hidden>${esc(tr('rc.open', { n: seasonNo(p.key) }))}</button>` : ''}</section>`;
        })
        .join('');
    void recapBtn();
  }
  /** (30/11, Hugo) mon récap de la saison 0 : ici, sous son podium (avant : dans le profil) ; redemandé au plus tous les quarts d'heure tant qu'il n'existe pas */
  let recapP: ReturnType<GameBackend['seasonRecap']> | null = null;
  let recapAt = 0;
  async function recapBtn() {
    if (!pastEl.querySelector('.lb-recap')) return;
    if (!recapP || (Date.now() - recapAt > 15 * 60_000 && !(await recapP))) {
      recapAt = Date.now();
      recapP = backend.seasonRecap().catch(() => null);
    }
    const r = await recapP;
    // (05/12) le récap de la dernière saison close, sous cette saison-là
    const b = r ? pastEl.querySelector<HTMLButtonElement>(`.lb-recap[data-key="${r.data.key}"]`) : null;
    if (!r || !b) return;
    b.hidden = false;
    b.onclick = () => void import('./recap').then((m) => m.openRecap(r.data));
  }

  onUniqueTitles(() => el.isConnected && render());
  // (29/11) amis chargés après le 1er affichage : le filtre n'apparaissait qu'en revenant sur la page — redessine
  // seulement quand sa visibilité change (onChange tombe souvent)
  backend.onChange((st) => {
    const can = !!st.user?.id && st.social.ready && st.social.friends.length > 0;
    if (el.isConnected && can === filtEl.hidden) render();
  });
  function render() {
    requestAnimationFrame(markOvf);
    renderSeason();
    const b = BOARDS().find((x) => x.id === board)!;
    const me = backend.state.user?.id;
    const soc = backend.state.social;
    const canFriends = !!me && soc.ready && soc.friends.length > 0;
    filtEl.hidden = !canFriends;
    const fids = new Set(canFriends ? soc.friends.map((f) => f.userId) : []);
    // filtre Amis : classement refait entre moi et mes amis (rangs et écarts comptés dans ce groupe)
    const sorted = [...(rows ?? [])]
      .filter((r) => !(onlyFriends && canFriends) || r.id === me || fids.has(r.id))
      .sort((x, y) => b.value(y) - b.value(x) || x.name.localeCompare(y.name, locale()));
    podiumEl.replaceChildren();
    listEl.replaceChildren();
    mineEl.hidden = true;
    if (!rows) return void (podiumEl.innerHTML = '<div class="muted">' + tr('common.loading2') + '</div>');
    // (13/11) ta place, et ce qu'il manque pour passer devant le joueur juste au-dessus
    const mi = me ? sorted.findIndex((r) => r.id === me) : -1;
    if (mi >= 0 && sorted.length > 1 && !(board === 'season' && !season?.current)) {
      const r = sorted[mi];
      const ahead = sorted[mi - 1];
      const behind = sorted[mi + 1];
      mineEl.hidden = false;
      mineEl.className = `lb-mine ${tierOf(mi + 1)}`;
      mineEl.innerHTML = `<span class="lb-mine-r">${ord(mi + 1)}</span><span class="lb-mine-t"><b>${mi === 0 ? tr('lb.youLead') : tr('lb.youAre', { r: ord(mi + 1), n: sorted.length })}</b><small>${
        ahead ? tr('lb.toPass', { gap: b.gap(ahead, r), name: esc(ahead.name) }) : behind ? tr('lb.behind', { name: esc(behind.name), gap: b.gap(r, behind) }) : ''
      }</small>${ahead && b.id === 'pct' ? `<a class="lb-mine-go" href="#/echanges/acheter">${tr('lb.toMarket')} ›</a>` : ''}</span><span class="lb-mine-v">${b.unit(r)}</span>`;
      // (05/12, Hugo) « passer devant » : le marché s'ouvre sur « Mes manquantes »
      mineEl.querySelector('.lb-mine-go')?.addEventListener('click', (e) => {
        e.stopPropagation();
        try {
          localStorage.setItem('bebou.mkMissing', '1');
        } catch {
          /* navigation privée */
        }
      });
    }
    if (!sorted.length) return void (podiumEl.innerHTML = '<div class="muted">' + tr('lb.nobody') + '</div>');
    const topV = Math.max(1e-9, b.value(sorted[0]));
    const pctOf = (r: LeaderRow) => Math.max(2, Math.min(100, (b.value(r) / topV) * 100)).toFixed(1);
    // podium : toujours 3 places de même gabarit, dans l'ordre 2e – 1er – 3e (places vides si moins de 3 joueurs)
    const row = h('div', 'lb-pd-row');
    for (const i of [1, 0, 2]) {
      const r = sorted[i];
      if (!r) {
        const cell = h('div', 'lb-pd-cell');
        cell.append(h('div', `lb-pd p${i + 1} empty`, `<span class="lb-pd-rank">0${i + 1}</span><span class="lb-ava"><span>—</span></span><b>—</b><span class="lb-you none">&nbsp;</span><span class="lb-pd-v">&nbsp;</span>`));
        cell.insertAdjacentHTML('beforeend', SLOT);
        row.append(cell);
        continue;
      }
      const a = h('a', `lb-pd p${i + 1}${r.id === me ? ' is-me' : ''}`);
      a.href = `#/profil/${encodeURIComponent(r.id)}`;
      // (v3.0.21) rang en étiquette « 01 » (direction usinage) ; plus de marche colorée sous la place
      a.innerHTML = `<span class="lb-pd-rank">0${i + 1}${!(onlyFriends && canFriends) ? moveHtml(b.id, r.id, i + 1) : ''}</span>${ava(r)}<b${nameStyle(r.cosmetics.nameColor)}>${esc(r.name)}</b>${utag(r.id, { compact: true })}${r.id === me ? '<span class="lb-you">toi</span>' : '<span class="lb-you none">&nbsp;</span>'}<span class="lb-pd-v">${b.unit(r)}</span>`;
      // bouton ami (lot A2) sous la place du podium, hors du lien
      // retours live 02 (bug 3) : TOUTES les places ont la même case sous la carte — le bouton « + Ami » ou, pour moi
      // (on ne s'ajoute pas soi-même) / hors connexion, un emplacement vide de même hauteur → podium toujours aligné
      const cell = h('div', 'lb-pd-cell');
      cell.append(a);
      cell.insertAdjacentHTML('beforeend', friendBtn(backend, r.id, r.name, 'row') || SLOT);
      row.append(cell);
    }
    podiumEl.append(row);
    const track = !(onlyFriends && canFriends);
    if (track) rememberRanks(b.id, Object.fromEntries(sorted.map((r, i) => [r.id, i + 1])));
    const mv = (id: string, rank: number) => (track ? moveHtml(b.id, id, rank) : '');
    // la liste reprend APRÈS le podium (les 3 premiers n'y sont plus répétés : audit UX3-17)
    for (const [i, r] of sorted.entries()) {
      if (i < 3) continue;
      const line = h('a', `lb-row ${tierOf(i + 1)}${r.id === me ? ' is-me' : ''}`);
      line.href = `#/profil/${encodeURIComponent(r.id)}`;
      line.style.setProperty('--w', `${pctOf(r)}%`); // (05/12) voile coloré de la ligne, à la part du premier
      if (r.id === me) line.dataset.me = '1';
      const t = titleOf(r.cosmetics.title);
      line.innerHTML = `<i class="lb-bar" style="--w:${pctOf(r)}%;--wn:${pctOf(r)}" aria-hidden="true"></i><span class="lb-rank">${i + 1}${mv(r.id, i + 1)}</span>${ava(r)}<span class="lb-name"><span><span class="lb-nm"${nameStyle(r.cosmetics.nameColor)}>${esc(r.name)}</span>${utag(r.id, { compact: true })}${r.id === me ? ' <span class="lb-you">toi</span>' : ''}</span>${t ? `<small${accentColor(r.cosmetics.accent) ? ` style="--pa:${accentColor(r.cosmetics.accent)}"` : ''}>${titleHtml(t.label, r.cosmetics.titleStyle, 'ts-light')}</small>` : ''}</span><span class="lb-v">${b.unit(r)}</span>`;
      // bouton ami (lot A2) à côté de la ligne — pas dedans : un bouton dans un lien n'est ni valide ni accessible
      const fb = friendBtn(backend, r.id, r.name, 'row');
      if (!fb) listEl.append(line);
      else {
        const wrap = h('div', 'lb-line');
        wrap.append(line);
        wrap.insertAdjacentHTML('beforeend', fb);
        listEl.append(wrap);
      }
    }
    if (b.id === 'pct') listEl.insertAdjacentHTML('beforeend', '<div class="muted lb-note">' + tr('lb.king') + '</div>');
    if (b.id === 'season' && !season?.current) listEl.replaceChildren();
  }

  let loadId = 0;
  return {
    el,
    async load() {
      rows = null;
      render();
      const my = ++loadId;
      const show = () => {
        seasonGain.clear();
        if (season?.current && rows) for (const st of seasonStandings(rows.map((x) => ({ userId: x.id, name: x.name, avatarUrl: x.avatarUrl, uniques: x.uniques, packsOpened: x.packsOpened })), season.current.bases)) seasonGain.set(st.userId, st.gained);
        render();
      };
      try {
        // (11/11) les saisons à côté : une panne de ce côté ne prive pas du classement
        // (audit 12/11, A6-03) affiché tout de suite ; ma ligne recalculée arrive ensuite, seulement si elle a bougé
        let freshRows: LeaderRow[] | null = null;
        const fresh = (r: LeaderRow[]) => {
          if (my !== loadId) return;
          freshRows = r; // arrivée avant la première lecture (saisons lentes) : c'est elle qui sera affichée
          if (!rows) return;
          rows = r;
          show();
        };
        const [r, s] = await Promise.all([backend.leaderboard(fresh), backend.seasonBoard().catch(() => null)]);
        if (my !== loadId) return;
        rows = freshRows ?? r;
        season = s;
      } catch (e) {
        rows = [];
        toast(errMsg(e), 'err');
      }
      show();
    },
  };
}
