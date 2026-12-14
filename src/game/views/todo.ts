/**
 * « À FAIRE » (accueil — 14/12, Hugo) : ce qui attend le joueur, réuni au lieu d'être dispersé en pastilles. Une rangée de
 * raccourcis, un toucher chacun. Rien n'est lu en plus : les chiffres sont ceux des pastilles (main.ts). Rien à faire : la
 * rangée disparaît.
 */
import { h } from '../ui';

export interface TodoItem {
  k: string;
  label: string;
  /** nombre affiché (absent : le libellé suffit) */
  n?: number;
  /** page à ouvrir… */
  href?: string;
  /** … ou panneau de l'en-tête */
  run?: () => void;
}

export function createTodo(aria: () => string, items: () => TodoItem[]) {
  const el = h('div', 'todo');
  el.hidden = true;
  let sig = '';
  function sync() {
    const list = items();
    const s = JSON.stringify([aria(), list.map((x) => [x.k, x.label, x.n, x.href])]);
    if (s === sig) return;
    sig = s;
    el.setAttribute('role', 'group');
    el.setAttribute('aria-label', aria());
    el.hidden = !list.length;
    el.replaceChildren(
      ...list.map((x) => {
        const n = x.n ? `<b>${x.n > 99 ? '99+' : x.n}</b>` : '';
        const a = h(x.href ? 'a' : 'button', 'td-i', `${n}<span>${x.label}</span>`);
        if (x.href) a.setAttribute('href', x.href);
        // (après le clic : le panneau ne doit pas se refermer sur le toucher qui l'ouvre)
        else a.addEventListener('click', () => setTimeout(() => x.run?.(), 0));
        return a;
      }),
    );
  }
  return { el, sync };
}
