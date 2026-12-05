import { t as tr } from '../core/i18n';
import '../core/i18n/fr/game.titres'; // (textes : ap.*)
import { catalogEntry, subthemeById } from '../core/sets/themes';
import { collectionSig, type GameBackend, type GameState } from './backend';
import { DUR } from '../core/motion';
import { esc, h } from './ui';
import { haptics } from '../core/haptics';
import './albumParty.css';

/**
 * (05/12, Hugo) PETITE FÊTE À LA COMPLÉTION D'UN ALBUM : le jeu compare, à chaque changement de collection, les albums
 * complets avant / après. Un album qui vient d'être fini → bandeau en haut de l'écran (couleur d'information verte), et
 * `albumDone` côté serveur, qui revérifie et écrit « Hugo a fini l'album Dofus » dans le fil (une seule fois par album).
 * La première lecture sert de point de départ : on ne fête pas les albums déjà finis à l'ouverture du jeu.
 * Albums secrets (Bébous) exclus. Catalogue pas encore chargé : on attend le prochain changement.
 */
let base: Set<string> | null = null;
let lastSig = '';

function completeAlbums(st: GameState): Set<string> | null {
  const have = new Map<string, Set<string>>();
  for (const c of st.collection) {
    if (c.count < 1 || c.rarity === 'secret') continue;
    const e = catalogEntry(c.cardId);
    if (!e) return null;
    let s = have.get(e.subthemeId);
    if (!s) have.set(e.subthemeId, (s = new Set()));
    s.add(e.id);
  }
  const out = new Set<string>();
  for (const [sub, ids] of have) {
    const st0 = subthemeById(sub);
    if (!st0 || st0.id.startsWith('bebou')) continue;
    const need = st0.cards.filter((c) => c.rarity !== 'secret');
    if (need.length && need.every((c) => ids.has(c.id))) out.add(sub);
  }
  return out;
}

function party(label: string) {
  const b = h('div', 'ap-banner', `<span class="ap-k">${tr('ap.kicker')}</span><b>${esc(label)}</b><span class="ap-s">${tr('ap.sub')}</span>`);
  b.setAttribute('role', 'status');
  document.body.append(b);
  haptics.pulse([12, 40, 12, 40, 24]);
  const off = () => {
    b.classList.add('is-leaving');
    setTimeout(() => b.remove(), DUR.emphatique());
  };
  b.addEventListener('click', off);
  setTimeout(off, DUR.ceremonie * 3);
}

export function watchAlbums(backend: GameBackend, chime?: () => void) {
  backend.onChange((st) => {
    if (!st.ready || !st.user) return;
    const sig = collectionSig(st);
    if (sig === lastSig) return;
    const now = completeAlbums(st);
    if (!now) return;
    lastSig = sig;
    if (!base) {
      base = now;
      return;
    }
    const fresh = [...now].filter((s) => !base!.has(s));
    base = now;
    fresh.forEach((sub, i) =>
      setTimeout(() => {
        party(subthemeById(sub)?.label ?? sub);
        chime?.();
        void backend.albumDone?.(sub).catch(() => undefined);
      }, i * DUR.ceremonie),
    );
  });
}
