import { t as tr } from '../../core/i18n';
import { rarity, type RarityId } from '../../core/rarity';
import { catalogEntry } from '../../core/sets/themes';
import { haptics } from '../../core/haptics';
import { canReplayMythic, replayMythic } from '../mythic';
import { esc, h, imageReported, popLayer, pushLayer, reportImage, starsHtml, thumbUrl } from '../ui';
import '../echanges.css';

/**
 * (v3.0.12, retour de Hugo « beaucoup trop d'infos, de petites polices et de boutons ») SOUS UNE CARTE OUVERTE EN GRAND :
 * son nom, ses étoiles et deux ou trois boutons. Tout le reste (album, exemplaires, date, protéger, classeur,
 * couverture, signaler l'image) tient dans la feuille « Plus ».
 */
export interface MoreAct {
  label: string;
  /** état à droite (« ×2 ») ; allumé quand `on` */
  value?: string;
  on?: boolean;
  /** la feuille se referme avant l'action (elle ouvre autre chose) */
  leave?: boolean;
  run(): void | Promise<unknown>;
}
export interface MoreSheet {
  facts: Array<[label: string, value: string]>;
  acts: MoreAct[];
}

/** Ligne « Signaler l'image », la même dans toutes les visionneuses. */
export function reportAct(backend: Parameters<typeof reportImage>[0], cardId: string, page: string): MoreAct {
  const done = imageReported(cardId);
  return { label: done ? tr('img.reported') : tr('img.report'), on: done, run: () => reportImage(backend, cardId, page) };
}

/** « Rejouer » d'une 6★ qui a une scène (tableau vide : pas de scène). */
export function replayButton(cardId: string): HTMLElement[] {
  if (!canReplayMythic(cardId)) return [];
  const b = h('button', 'va', `<span>${tr('card.replayShort')}</span>`);
  b.title = tr('card.replay');
  b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    haptics.pulse(8);
    replayMythic(cardId);
  });
  return [b];
}

/** Bouton « Plus » ; `sheet` est relu à chaque ouverture et après chaque geste. */
export function moreButton(cardId: string, r: RarityId, sheet: () => MoreSheet): HTMLElement {
  const b = h('button', 'va', tr('card.more'));
  b.addEventListener('click', (ev) => {
    ev.stopPropagation();
    openMore(cardId, r, sheet);
  });
  return b;
}

/** (v3.0.23) aussi ouverte par la Forge sur un doublon que d'autres joueurs cherchent (🤝 : vendre ou échanger) */
export function openMore(cardId: string, r: RarityId, sheet: () => MoreSheet) {
  const e = catalogEntry(cardId);
  const rr = rarity(r);
  const veil = h('div', 'ow-veil');
  veil.innerHTML = `<div class="ow cmore" role="dialog" aria-modal="true" aria-labelledby="cmore-t" style="--rc:${rr.hex}">
    <div class="ow-h">${e && !rr.secret ? `<img class="ow-img" alt="" src="${thumbUrl(e)}">` : ''}<div class="ow-id"><b id="cmore-t">${esc(e?.name ?? cardId)}</b><span class="ow-sub">${starsHtml(r)}</span></div>
      <button class="ow-x" aria-label="${tr('common.close')}">✕</button></div>
    <div class="ow-list"><dl class="cmore-facts"></dl><div class="cmore-acts"></div></div></div>`;
  const facts = veil.querySelector<HTMLElement>('.cmore-facts')!;
  const acts = veil.querySelector<HTMLElement>('.cmore-acts')!;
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
  // (Échap ferme la feuille seule : les visionneuses écoutent sur `window`)
  const onKey = (ev: KeyboardEvent) => {
    if (ev.key !== 'Escape') return;
    ev.stopPropagation();
    close();
  };
  const draw = () => {
    const s = sheet();
    facts.hidden = !s.facts.length;
    facts.innerHTML = s.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
    acts.replaceChildren(
      ...s.acts.map((a) => {
        const b = h('button', `cmore-act${a.on ? ' on' : ''}`, `<span>${esc(a.label)}</span>${a.value ? `<em>${esc(a.value)}</em>` : ''}`);
        b.addEventListener('click', async () => {
          if (b.dataset.busy) return;
          b.dataset.busy = '1';
          haptics.pulse(8);
          if (a.leave) {
            close();
            // (la feuille rend d'abord sa couche « retour »)
            setTimeout(() => void a.run(), 0);
            return;
          }
          await a.run();
          if (!closed) draw();
        });
        return b;
      }),
    );
  };
  veil.addEventListener('click', (ev) => ev.target === veil && close());
  veil.querySelector('.ow-x')!.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  draw();
  document.body.append(veil);
  pushLayer(close);
  requestAnimationFrame(() => veil.classList.add('on'));
}
