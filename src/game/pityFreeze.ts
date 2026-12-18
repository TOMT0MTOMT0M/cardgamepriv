/**
 * (18/12, Hugo : « la pity se met à jour avant qu'on ait vu la dernière carte ») Le serveur avance le pity dès le
 * TIRAGE (`packs:preparePack` / `preparePacks`). Convex pousse le joueur à jour AVANT que la mutation rende la main :
 * à cet instant ni `state.sealed` ni la classe « opening » ne sont encore posés, et `shownPity` (views/status.ts)
 * prenait le nouveau compteur pour « déjà vu » — il s'affichait pendant toute l'ouverture. Le compteur reste donc figé
 * tant qu'un scellage est en route.
 */
let sealing = 0;
export const pityFrozen = () => sealing > 0;
export async function whileSealing<T>(run: () => Promise<T>): Promise<T> {
  sealing++;
  try {
    return await run();
  } finally {
    sealing--;
  }
}
