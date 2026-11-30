import type { GameBackend } from './backend';

/**
 * (30/11, demande de Tom) RÉCAP DE LA SAISON 0 montré D'OFFICE une fois par joueur (marqué vu côté serveur : un seul
 * passage, quel que soit l'appareil), à sa première visite après la clôture de la saison (30/11 22 h depuis v3.0.4,
 * SEASON_CLOSE_AT).
 * Jamais au milieu de la connexion, d'une ouverture ou d'une visite guidée (la visite des nouveautés V3 passe d'abord).
 * Récap pas encore calculé (page ouverte avant minuit) : on redemande de temps en temps. `?recap` : le revoir (test).
 */
const RETRY_MS = 15 * 60_000;
const RETRIES = 8;
const BUSY_MS = 2000;

export function armRecap(backend: GameBackend) {
  const forced = new URLSearchParams(location.search).has('recap');
  let done = false;
  let asking = false;
  let tries = 0;
  let timer = 0;
  let off: (() => void) | null = null;
  const stop = () => {
    done = true;
    off?.();
    clearTimeout(timer);
  };
  const later = (ms: number) => {
    clearTimeout(timer);
    timer = window.setTimeout(check, ms);
  };
  async function check() {
    if (done || asking) return;
    const s = backend.state;
    if (!forced && s.mode !== 'online') return stop();
    if (!s.user) return; // pas encore connecté : onChange nous rappellera
    // compte tout neuf : il n'a pas de saison 0
    if (!forced && !s.user.guideSeen) return stop();
    // visite guidée en cours ou à venir, connexion, ouverture d'un booster : plus tard
    if (s.user.v3TourSeen === false || document.querySelector('.gd, .lc, .lg-veil, .rc') || document.body.classList.contains('gd-run') || document.body.classList.contains('opening')) return later(BUSY_MS);
    asking = true;
    const r = await backend.seasonRecap().catch(() => null);
    asking = false;
    if (done) return;
    if (!r) return ++tries < RETRIES ? later(RETRY_MS) : stop();
    if (r.seen && !forced) return stop();
    stop();
    void backend.markRecapSeen().catch(() => undefined);
    const m = await import('./views/recap');
    m.openRecap(r.data);
  }
  off = backend.onChange(() => void check());
  void check();
}
