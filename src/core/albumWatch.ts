/**
 * (14/12, bug signalé par Hugo) ALBUMS QUI VIENNENT D'ÊTRE FINIS — la comparaison avant / après, sans affichage (testée
 * dans convex/albumWatch.test.ts).
 * Le joueur arrive du serveur AVANT sa collection (deux abonnements). L'ancien code prenait cette collection encore vide
 * comme point de départ : à chaque chargement un peu lent (téléphone), tous les albums déjà finis passaient pour nouveaux,
 * un bandeau toutes les 2,5 s et un appel au serveur chacun. Une collection vide n'est donc jamais un point de départ.
 */
/** au-delà, ce n'est pas le joueur qui vient de finir des albums : c'est une collection qui se resynchronise */
export const ALBUMS_AT_ONCE = 6;

export function createAlbumWatch() {
  let user: string | null = null;
  let base: Set<string> | null = null;
  return {
    /** Albums finis depuis la dernière lecture. `cards` : nombre de lignes de la collection ; `done` : ses albums complets. */
    next(userId: string, cards: number, done: Set<string>): string[] {
      if (userId !== user) {
        user = userId;
        base = null;
      }
      if (!cards) {
        base = null; // pas encore arrivée, ou vidée (reconnexion) : la prochaine lecture refait le point de départ
        return [];
      }
      const was = base;
      base = done;
      if (!was) return [];
      const fresh = [...done].filter((s) => !was.has(s));
      return fresh.length > ALBUMS_AT_ONCE ? [] : fresh;
    },
  };
}
