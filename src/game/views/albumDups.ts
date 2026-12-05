import { t as tr } from '../../core/i18n';
import '../../core/i18n/fr/game.views.collection';
import { catalogEntry } from '../../core/sets/themes';
import { rarity } from '../../core/rarity';
import type { GameBackend } from '../backend';
import { esc, h, popLayer, pushLayer, starsHtml, thumbUrl } from '../ui';
import { askFor } from './cardPanel';
import '../echanges.css';

/**
 * (05/12, Hugo) « Qui les a en double ? » depuis un album ouvert : pour chaque carte qui me manque (60 au plus), les
 * joueurs qui en ont un DOUBLON proposable (en ligne d'abord, 3 au plus), avec « Demander » (échange en un toucher, le
 * serveur choisit ma contrepartie, comme « Pour toi »). Une lecture ponctuelle (convex/deals.ts `albumDups`), seulement
 * quand on touche le bouton.
 */
export function openAlbumDups(backend: GameBackend, albumLabel: string, missing: string[]): void {
  const veil = h('div', 'ow-veil fy-veil');
  veil.innerHTML = `<div class="ow fy-pick ad-sheet" role="dialog" aria-modal="true" aria-label="${esc(tr('coll.dupsWhoT'))}">
    <div class="ow-h"><div class="ow-id"><span class="ow-k">${esc(tr('coll.dupsWhoT'))}</span><span class="ow-me">${esc(albumLabel)}</span></div><button class="ow-x" aria-label="${tr('common.close')}">✕</button></div>
    <div class="ad-list" aria-live="polite">${'<span class="fy-pc skel"></span>'.repeat(4)}</div></div>`;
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
  const list = veil.querySelector<HTMLElement>('.ad-list')!;
  void (async () => {
    try {
      const r = await backend.albumDups!(missing);
      if (closed) return;
      if (!r.cards.length) return void (list.innerHTML = `<p class="muted">${tr('coll.dupsWhoNone')}</p>`);
      list.replaceChildren(
        ...r.cards.map((c) => {
          const e = catalogEntry(c.cardId);
          const row = h('div', 'ad-row');
          row.style.setProperty('--rc', rarity(c.rarity).hex);
          row.innerHTML = `${e ? `<img alt="" loading="lazy" src="${thumbUrl(e)}">` : ''}<div class="ad-c"><b>${esc(e?.name ?? c.cardId)}</b> ${starsHtml(c.rarity)}<div class="ad-ow"></div></div>`;
          const ow = row.querySelector<HTMLElement>('.ad-ow')!;
          for (const o of c.owners) {
            const b = h('button', 'btn-ghost sm ad-ask', `<span class="dot${o.online ? ' on' : ''}"></span>${esc(o.name)} <small>×${o.count}</small> · ${tr('fy.ask')}`);
            b.addEventListener('click', async () => {
              if (await askFor(backend, { userId: o.userId, name: o.name }, { cardId: c.cardId, rarity: c.rarity }, b)) {
                b.disabled = true;
                b.classList.add('done');
              }
            });
            ow.append(b);
          }
          return row;
        }),
      );
    } catch {
      if (!closed) list.innerHTML = `<p class="muted">${tr('coll.dupsWhoNone')}</p>`;
    }
  })();
}
