/**
 * MENU DU BAS (téléphone et tablette, ≤ 1279 px — 14/12, Hugo) : Boutique · Collection · Marché · Jeux · Chat · Plus, toujours sous le
 * pouce. « Plus » ouvre Événement, Classement et Succès. Au-delà, dock.css le cache.
 *
 * Les onglets de l'en-tête restent la seule source : cachés quand ce menu est là, ils gardent leur état et leurs pastilles
 * (main.ts, navDots.ts, albums, ventes…) et ce menu les RECOPIE (un seul MutationObserver). Rien à tenir à jour ici quand une
 * pastille s'ajoute à un onglet. Le chat : même principe avec son lanceur (chat.ts), caché lui aussi.
 */
import './dock.css';
import { t } from '../core/i18n';
import { haptics } from '../core/haptics';
import { h } from './ui';

const svg = (d: string) => `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICON = {
  shop: svg('<path d="M6 6h12v12H6zM6 6l1.5-2.4L9 6l1.5-2.4L12 6l1.5-2.4L15 6l1.5-2.4L18 6M6 18l1.5 2.4L9 18l1.5 2.4L12 18l1.5 2.4L15 18l1.5 2.4L18 18"/><circle cx="12" cy="12" r="2.4"/>'),
  collection: svg('<rect x="4" y="7" width="10" height="14" rx="1.6"/><path d="M8 4h9.4A1.6 1.6 0 0 1 19 5.6V17"/>'),
  echanges: svg('<path d="M4 9h15M15 5l4 4-4 4M20 16H5M9 12l-4 4 4 4"/>'),
  jeux: svg('<rect x="4" y="4" width="16" height="16" rx="2.4"/><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" stroke-width="2.6"/>'),
  chat: svg('<path d="M4 5h16v11H10l-5 4v-4H4z"/>'),
  more: svg('<path d="M5 7h14M5 12h14M5 17h14"/>'),
};

const CHAT = 'Chat'; // i18n-ok (même mot en anglais)

export function createDock(top: HTMLElement) {
  const link = (r: string, icon: string, key: 'nav.shop' | 'nav.trades' | 'nav.games' | null) =>
    `<a href="#/${r}" data-r="${r}">${icon}<span${key ? ` data-t="${key}"` : ''}>${key ? t(key) : 'Collection'}</span><b class="badge" hidden></b><i class="nb-dot" hidden aria-hidden="true"></i></a>`; // i18n-ok
  const el = h(
    'nav',
    'nav-dock',
    `${link('', ICON.shop, 'nav.shop')}${link('collection', ICON.collection, null)}${link('echanges', ICON.echanges, 'nav.trades')}${link('jeux', ICON.jeux, 'nav.games')}
    <button type="button" data-k="chat" hidden>${ICON.chat}<span>${CHAT}</span><b class="badge" hidden></b></button>
    <button type="button" data-k="more" aria-expanded="false" aria-controls="nav-dock-more">${ICON.more}<span data-t="dock.more">${t('dock.more')}</span><b class="badge" hidden></b></button>`, // i18n-ok
  );
  el.setAttribute('aria-label', t('nav.aria'));
  const item = (r: string, key: 'nav.event' | 'nav.ranking' | 'nav.achievements') => `<a href="#/${r}" data-r="${r}"><span data-t="${key}">${t(key)}</span><b class="badge" hidden></b></a>`;
  const menu = h('div', 'nav-dock-more', item('evenement', 'nav.event') + item('classement', 'nav.ranking') + item('succes', 'nav.achievements'));
  menu.id = 'nav-dock-more';
  menu.inert = true;
  const moreBtn = el.querySelector<HTMLButtonElement>('[data-k="more"]')!;
  const chatBtn = el.querySelector<HTMLButtonElement>('[data-k="chat"]')!;

  let open = false;
  const setOpen = (on: boolean) => {
    if (open === on) return;
    open = on;
    menu.classList.toggle('on', on);
    menu.inert = !on;
    moreBtn.setAttribute('aria-expanded', String(on));
  };
  moreBtn.addEventListener('click', () => {
    haptics.pulse(6);
    setOpen(!open);
  });
  document.addEventListener('pointerdown', (e) => open && !menu.contains(e.target as Node) && !moreBtn.contains(e.target as Node) && setOpen(false), { capture: true, passive: true });
  window.addEventListener('keydown', (e) => e.key === 'Escape' && setOpen(false));
  window.addEventListener('hashchange', () => setOpen(false));
  menu.addEventListener('click', (e) => (e.target as Element).closest('a') && setOpen(false));
  el.addEventListener('click', (e) => (e.target as Element).closest('a') && haptics.pulse(6));

  const copy = (from: HTMLElement | null, to: HTMLElement) => {
    const txt = from && !from.hidden ? (from.textContent ?? '') : '';
    if (to.hidden !== !txt) to.hidden = !txt;
    if (to.textContent !== txt) to.textContent = txt;
    return Number.parseInt(txt, 10) || 0;
  };
  const setOn = (a: HTMLElement, on: boolean) => {
    if (a.classList.contains('on') !== on) a.classList.toggle('on', on);
    if (on) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  };
  function sync() {
    let more = 0;
    let moreOn = false;
    for (const a of [...el.querySelectorAll<HTMLElement>('a[data-r]'), ...menu.querySelectorAll<HTMLElement>('a[data-r]')]) {
      const src = top.querySelector<HTMLElement>(`nav a[data-r="${a.dataset.r}"]`);
      if (!src) continue;
      const on = src.classList.contains('on');
      setOn(a, on);
      const n = copy(src.querySelector<HTMLElement>('.badge'), a.querySelector<HTMLElement>('.badge')!);
      const dot = a.querySelector<HTMLElement>('.nb-dot');
      const srcDot = src.querySelector<HTMLElement>(':scope > .nb-dot');
      const off = !srcDot || srcDot.hidden || n > 0;
      if (dot && dot.hidden !== off) dot.hidden = off;
      if (menu.contains(a)) {
        more += n;
        moreOn ||= on;
      }
    }
    const mb = moreBtn.querySelector<HTMLElement>('.badge')!;
    if (mb.hidden !== !more) mb.hidden = !more;
    if (more) mb.textContent = more > 99 ? '99+' : String(more);
    moreBtn.classList.toggle('on', moreOn);
  }
  let raf = 0;
  const queue = () => (raf ||= requestAnimationFrame(() => ((raf = 0), sync())));
  new MutationObserver(queue).observe(top.querySelector('nav')!, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'class'] });
  sync();

  return {
    el,
    menu,
    /** le lanceur du chat vient d'être monté : le bouton « Chat » apparaît et recopie ses messages non lus */
    bindChat(launch: HTMLElement | null) {
      if (!launch) return;
      const src = launch.querySelector<HTMLElement>('.chat-n');
      const dst = chatBtn.querySelector<HTMLElement>('.badge')!;
      const run = () => {
        copy(src, dst);
        chatBtn.setAttribute('aria-label', launch.getAttribute('aria-label') ?? 'Chat'); // i18n-ok
      };
      // tablette : le panneau laisse le menu visible, « Chat » le referme aussi
      const panel = document.querySelector<HTMLElement>('.chat');
      chatBtn.addEventListener('click', () => (panel?.classList.contains('open') ? panel.querySelector<HTMLElement>('.chat-x')?.click() : launch.click()));
      new MutationObserver(run).observe(launch, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'aria-label'] });
      chatBtn.hidden = false;
      run();
    },
  };
}
