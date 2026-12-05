import '../recap.css';
import '../../core/i18n/fr/game.views.recap'; // (textes de ce module, version anglaise : en/game.views.recap.ts)
import { fmtDate, t as tr } from '../../core/i18n';
import { RECAP } from '../../core/motion';
import type { RecapCard, SeasonRecap } from '../../core/seasonRecap';
import { cardTile, esc, fmtN, h, popLayer, pushLayer } from '../ui';
import { preloadArt } from '../preload';
import { SEASON0_KEY, seasonLabel, seasonNo } from '../../core/seasons';

/**
 * (30/11, demande de Tom) RÉCAP DE LA SAISON 0 — façon « Wrapped » : des diapos plein écran qui défilent seules
 * (barres en haut), toucher à droite = suivante, à gauche = précédente, appui long = pause, ✕ / Échap / retour = fermer.
 * Montré d'office une fois (../recapOnce.ts), puis depuis le bouton du profil. Données : src/core/seasonRecap.ts.
 */

const THEME_NAME: Record<string, string> = { monde: 'World', gaming: 'Gaming', pop: 'Pop', sport: 'Sport' }; // i18n-ok (noms des boosters)

const n = (x: number) => `<b class="rc-num" data-n="${x}">${fmtN(x)}</b>`;
const dayLabel = (day: string) => fmtDate(Date.parse(`${day}T12:00:00Z`), { day: 'numeric', month: 'long', timeZone: 'Europe/Paris' });
const ordinal = (r: number) => tr('rc.ordinal', { n: r });

interface Slide {
  cls: string;
  html: string;
  /** cartes à poser après le rendu (vraies cartes peintes) */
  cards?: { el: string; list: RecapCard[] };
}

function slides(d: SeasonRecap): Slide[] {
  const out: Slide[] = [];
  out.push({
    cls: 'rc-intro',
    html: `<p class="rc-k">${tr('rc.kicker')}</p><h2 class="rc-big">${tr('rc.season0', { n: seasonNo(d.key) })}</h2><p class="rc-l">${tr('rc.hello', { name: esc(d.name) })}</p><p class="rc-s">${d.key === SEASON0_KEY ? tr('rc.dates') : esc(seasonLabel(d.key))}</p>`,
  });
  out.push({
    cls: 'rc-packs',
    html: `<p class="rc-k">${tr('rc.packsK')}</p>${n(d.packs)}<p class="rc-l">${tr('rc.packsL', { n: d.packs })}</p>${d.packsBeat > 0 ? `<p class="rc-s">${tr('rc.packsBeat', { p: d.packsBeat })}</p>` : ''}`,
  });
  out.push({
    cls: 'rc-days',
    html: `<p class="rc-k">${tr('rc.daysK')}</p>${n(d.days)}<p class="rc-l">${tr('rc.daysL', { n: d.days })}</p>${
      d.bestDay ? `<p class="rc-s">${tr('rc.bestDay', { day: esc(dayLabel(d.bestDay.day)), n: fmtN(d.bestDay.cards) })}</p>` : ''
    }${d.streak > 1 ? `<p class="rc-s">${tr('rc.streak', { n: d.streak })}</p>` : ''}`,
  });
  const pct = d.total ? Math.round((d.uniques / d.total) * 1000) / 10 : 0;
  out.push({
    cls: 'rc-coll',
    html: `<p class="rc-k">${tr('rc.collK')}</p>${n(d.uniques)}<p class="rc-l">${tr('rc.collL', { pct: String(pct).replace('.', tr('rc.dec')) })}</p>${
      d.overallRank && d.players > 1 ? `<p class="rc-s">${tr('rc.overall', { r: ordinal(d.overallRank), n: d.players })}</p>` : ''
    }${d.topTheme ? `<p class="rc-s">${tr('rc.theme', { t: THEME_NAME[d.topTheme.id] ?? d.topTheme.id, n: fmtN(d.topTheme.uniques) })}</p>` : ''}`,
  });
  out.push({
    cls: 'rc-six',
    html: `<p class="rc-k">${tr('rc.sixK')}</p>${n(d.sixes)}<p class="rc-l">${tr('rc.sixL', { n: d.sixes })}</p>${
      d.sixes ? `<div class="rc-grid"></div>${d.sixes > d.sixCards.length ? `<p class="rc-s">${tr('rc.more', { n: d.sixes - d.sixCards.length })}</p>` : ''}` : `<p class="rc-s">${tr('rc.sixNone', { n: seasonNo(d.key) + 1 })}</p>`
    }${d.fives || d.secrets ? `<p class="rc-s">${[d.fives ? tr('rc.fives', { n: d.fives }) : '', d.secrets ? tr('rc.secrets', { n: d.secrets }) : ''].filter(Boolean).join(' · ')}</p>` : ''}`,
    cards: d.sixes ? { el: '.rc-grid', list: d.sixCards } : undefined,
  });
  if (d.best) {
    out.push({
      cls: 'rc-best',
      html: `<p class="rc-k">${tr('rc.bestK')}</p><div class="rc-hero"></div>${d.best.mint ? `<p class="rc-l">${tr('rc.mint', { n: d.best.mint })}</p>` : ''}`,
      cards: { el: '.rc-hero', list: [d.best] },
    });
  }
  out.push({
    cls: 'rc-rank',
    html: d.rank
      ? `<p class="rc-k">${tr('rc.rankK', { n: seasonNo(d.key) })}</p><b class="rc-num rc-ord">${ordinal(d.rank)}</b><p class="rc-l">${tr('rc.rankL', { n: d.ranked })}</p><p class="rc-s">${tr('rc.gained', { n: d.gained })}</p>${
          d.god ? `<p class="rc-s rc-gift">${tr('rc.god')}</p>` : d.reward ? `<p class="rc-s rc-gift">${tr('rc.reward', { n: d.reward })}</p>` : ''
        }`
      : `<p class="rc-k">${tr('rc.rankK', { n: seasonNo(d.key) })}</p><p class="rc-l">${tr('rc.unranked')}</p>`,
  });
  const cell = (k: string, v: string) => `<div class="rc-cell"><b>${v}</b><span>${k}</span></div>`;
  out.push({
    cls: 'rc-sum',
    html: `<p class="rc-k">${tr('rc.sumK', { n: seasonNo(d.key) })}</p><h2 class="rc-name">${esc(d.name)}</h2><div class="rc-cells">${[
      cell(tr('rc.cRank'), d.rank ? ordinal(d.rank) : '—'),
      cell(tr('rc.cPacks'), fmtN(d.packs)),
      cell(tr('rc.cDays'), fmtN(d.days)),
      cell(tr('rc.cSix'), fmtN(d.sixes)),
      cell(tr('rc.cCards'), fmtN(d.uniques)),
      cell(tr('rc.cTrades'), fmtN(d.trades)),
    ].join('')}</div><p class="rc-s">${tr('rc.next', { n: seasonNo(d.key) + 1 })}</p><div class="rc-btns"><button class="btn-ghost rc-again">${tr('rc.again')}</button><button class="btn-primary rc-done">${tr('rc.close')}</button></div>`,
  });
  return out;
}

/** Ouvre le récap par-dessus le jeu. `onClose` : appelé une fois fermé. */
export function openRecap(d: SeasonRecap, onClose?: () => void): void {
  document.querySelector('.rc')?.remove();
  const list = slides(d);
  // illustrations des cartes montrées (6★, plus belle carte), chargées dès l'ouverture : prêtes à leur diapo
  const ids = [...new Set([...d.sixCards, ...(d.best ? [d.best] : [])].map((c) => c.cardId))];
  const art: Promise<unknown> = ids.length ? preloadArt(ids).catch(() => undefined) : Promise.resolve();
  const el = h('div', 'rc');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', tr('rc.title', { n: seasonNo(d.key) }));
  el.style.setProperty('--rc-diapo', `${RECAP.diapo}ms`);
  el.innerHTML = `<div class="rc-bars">${list.map(() => '<i><i></i></i>').join('')}</div><button class="rc-x" aria-label="${tr('rc.close')}">✕</button><div class="rc-stage"></div>`;
  const stage = el.querySelector<HTMLElement>('.rc-stage')!;
  const bars = [...el.querySelectorAll<HTMLElement>('.rc-bars > i')];
  let at = -1;
  let raf = 0;
  let closed = false;

  const countUp = (root: HTMLElement) => {
    cancelAnimationFrame(raf);
    const nums = [...root.querySelectorAll<HTMLElement>('.rc-num[data-n]')];
    if (!nums.length) return;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / RECAP.compte);
      const e = 1 - Math.pow(1 - k, 3);
      for (const b of nums) b.textContent = fmtN(Number(b.dataset.n) * e);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };

  const show = (i: number) => {
    if (i < 0 || i >= list.length) return;
    at = i;
    const s = list[i];
    const card = h('section', `rc-slide ${s.cls}`);
    card.innerHTML = s.html;
    if (s.cards) {
      const box = card.querySelector<HTMLElement>(s.cards.el);
      const deal = s.cards.list;
      // les vraies cartes se peignent avec leur illustration : posées une fois les illustrations chargées
      void art.then(() => {
        if (!card.isConnected) return;
        deal.forEach((c, k) => {
          const t = cardTile(c.cardId, c.rarity);
          t.style.animationDelay = `${k * RECAP.cascade}ms`;
          box?.append(t);
        });
      });
    }
    stage.replaceChildren(card);
    bars.forEach((b, k) => b.classList.toggle('done', k < i));
    bars.forEach((b, k) => b.classList.toggle('on', k === i));
    // la barre en cours repart de zéro (animation CSS relancée)
    const cur = bars[i].firstElementChild as HTMLElement;
    cur.style.animation = 'none';
    void cur.offsetWidth;
    cur.style.animation = '';
    el.classList.toggle('rc-last', i === list.length - 1);
    countUp(card);
    card.querySelector<HTMLButtonElement>('.rc-again')?.addEventListener('click', (e) => (e.stopPropagation(), show(0)));
    card.querySelector<HTMLButtonElement>('.rc-done')?.addEventListener('click', (e) => (e.stopPropagation(), close()));
  };

  const next = () => (at < list.length - 1 ? show(at + 1) : undefined);
  const prev = () => show(Math.max(0, at - 1));

  // barre en cours remplie → diapo suivante (la dernière attend)
  el.addEventListener('animationend', (e) => {
    if ((e.target as HTMLElement).parentElement?.classList.contains('on') && at < list.length - 1) next();
  });

  // toucher : gauche = précédente, droite = suivante ; appui long = pause
  let downAt = 0;
  el.addEventListener('pointerdown', (e) => {
    if ((e.target as HTMLElement).closest('button, a, .tile')) return;
    downAt = performance.now();
    el.classList.add('rc-hold');
  });
  const release = () => el.classList.remove('rc-hold');
  el.addEventListener('pointercancel', release);
  el.addEventListener('pointerup', (e) => {
    release();
    if (!downAt || (e.target as HTMLElement).closest('button, a, .tile')) return;
    const long = performance.now() - downAt > RECAP.compte / 2;
    downAt = 0;
    if (long) return;
    if (e.clientX < window.innerWidth / 3) prev();
    else next();
  });
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') next();
    else if (e.key === 'ArrowLeft') prev();
    else if (e.key === 'Escape') close();
  };
  document.addEventListener('keydown', onKey);

  function close() {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey);
    el.classList.add('rc-out');
    el.addEventListener('animationend', () => el.remove(), { once: true });
    // filet : pas d'animation de sortie (onglet caché) → retiré quand même
    window.setTimeout(() => el.remove(), RECAP.compte);
    popLayer(close);
    onClose?.();
  }
  el.querySelector('.rc-x')!.addEventListener('click', (e) => (e.stopPropagation(), close()));
  pushLayer(close);
  document.body.append(el);
  show(0);
}
