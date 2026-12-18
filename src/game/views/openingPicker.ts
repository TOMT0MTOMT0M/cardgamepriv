import { t as tr } from '../../core/i18n';
import type { GameBackend } from '../backend';
import type { Shell } from '../shell';
import { busyButton, errMsg, esc, fmtN, h, toast } from '../ui';
import { haptics } from '../../core/haptics';
import { ACHIEVEMENTS, achievementDone } from '../../core/economy';
import { DEFAULT_OPENING, OPENINGS, type OpeningId } from '../../core/cosmetics';
import { openingPreview } from './openingPreview';
import '../progression.css';

/**
 * (11/11, sondage) ANIMATION D'OUVERTURE : la déchirure pour tous, les autres se gagnent par un succès
 * (src/core/cosmetics.ts, OPENINGS). Le choix vaut pour tous les boosters (serveur : `setOpening`, refusé si verrouillé).
 * (18/12, Hugo) déplacé de la fiche d'un booster vers Profil › Paramètres : même rendu, mêmes règles.
 */
export function createOpeningPicker(backend: GameBackend, shell: Shell): { el: HTMLElement; render(): void } {
  const el = h('div', 'ps-anim');
  let sig = '';
  let busy = false;
  function render() {
    const u = backend.state.user;
    if (!u) return void (el.hidden = true);
    const st = backend.eco.snapshot?.achievements.stats;
    const cur = OPENINGS.some((x) => x.id === u.openingStyle) ? u.openingStyle! : DEFAULT_OPENING;
    const rows = OPENINGS.map((o) => {
      const a = o.need ? ACHIEVEMENTS.find((x) => x.id === o.need) : undefined;
      // (v2.1.13) ouvertures de Noël : débloquées par leur case du calendrier de l'Avent
      if (o.advent) {
        const ok = !!backend.eco.snapshot?.advent?.opened.includes(o.advent);
        return { o, ok, on: o.id === cur, sub: ok ? o.blurb : o.how };
      }
      const ok = !a || (!!st && achievementDone(a, st));
      const prog = a && st ? ` · ${fmtN(Math.min(st[a.stat] ?? 0, a.target))}/${fmtN(a.target)}` : '';
      return { o, ok, on: o.id === cur, sub: ok ? o.blurb : `${a ? tr('ps.achHow', { label: a.label, how: a.how }) : ''}${prog}` };
    });
    const s = JSON.stringify(rows.map((r) => [r.o.id, r.ok, r.on, r.sub]));
    el.hidden = false;
    if (s === sig) return;
    sig = s;
    el.innerHTML = `<div class="ps-bt"><small>${tr('ps.animD')}</small></div><div class="ps-an-row" role="radiogroup" aria-label="${tr('ps.anim')}">${rows
      .map((r) => `<button class="ps-an${r.on ? ' on' : ''}${r.ok ? '' : ' locked'}" role="radio" aria-checked="${r.on}" data-o="${r.o.id}"${r.ok ? '' : ' aria-disabled="true"'}>${openingPreview(r.o.id)}<span class="ps-an-t"><b>${esc(r.o.label)}</b><small>${esc(r.sub)}</small></span></button>`)
      .join('')}</div>`;
  }
  el.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-o]');
    if (!b || busy || b.classList.contains('on')) return;
    const o = OPENINGS.find((x) => x.id === b.dataset.o);
    if (!o) return;
    if (b.classList.contains('locked')) {
      // (27/11) l'aperçu se rejoue : on voit ce qu'on gagnera
      const pv = b.querySelector('.pv');
      if (pv) pv.replaceWith(pv.cloneNode(true));
      return void toast(tr('ps.lockedHow', { how: o.how }), 'info');
    }
    busy = true;
    try {
      await busyButton(b, backend.setOpening(o.id as OpeningId));
      haptics.pulse(6);
      shell.sfx.tick(1.2, 0.04);
      toast(tr('ps.animIs', { name: o.label }), 'ok');
    } catch (err) {
      toast(errMsg(err), 'err');
    } finally {
      busy = false;
      sig = '';
      render();
    }
  });
  // succès débloqués (cadenas) : redessiné quand l'économie change, tant que le sélecteur est affiché
  backend.eco.onChange(() => el.isConnected && render());
  return { el, render };
}
