import { cronJobs } from 'convex/server';
import { internal } from './_generated/api';

/**
 * Tâches planifiées.
 *  - Roulette à cartes : deux tirages par jour, 10 h et 20 h (heure de Paris — retours live 02). On vérifie toutes les
 *    5 minutes (Convex planifie en UTC, l'heure d'été est gérée par `rouletteTick`, qui tire dès que l'heure est passée
 *    et ouvre le tirage suivant).
 */
const crons = cronJobs();

crons.interval('roulette : tirages 10 h et 20 h', { minutes: 5 }, internal.games.rouletteTick, {});
// tableau d'offres (retours live 02) : annonces arrivées à 24 / 48 h → expirées, offres closes (la lecture filtre déjà)
crons.interval('annonces : expiration', { minutes: 15 }, internal.listings.expireTick, {});
// (14/12) propositions d'échange sans réponse depuis 7 jours → fermées (index : 0 document lu quand il n'y a rien)
crons.hourly('echanges : expiration a 7 jours', { minuteUTC: 7 }, internal.trades.expireTick, {});

// (v1.0.11) classement : lignes recalculées joueur par joueur (actifs toutes les 5 min, tout le monde toutes les 6 h) ;
// le premier est marqué « Numéro un » (retours live 6, C15). Avant : une seule requête qui lisait toutes les
// collections, au-delà de la limite de Convex.
// (26/11, coût Convex) toutes les 10 min (avant : 5) : la ligne d'un joueur qui ouvre le classement est recalculée
// tout de suite (refreshMyRank), celles des autres ont au plus 10 min de retard ; les lignes se calculent par
// différence (convex/rankInc.ts)
// (V3, coût Convex, piste 8) toutes les 30 min (avant : 10) : mesuré −51 % de lecture par heure de soirée
// (convex/coutClassement.test.ts) ; fenêtres IDLE / LOOK de profiles.ts suivies (CRON_EVERY_MS)
crons.interval('classement : lignes et numero un', { minutes: 30 }, internal.profiles.refreshRanks, {});
// (11/11, chantier ouvertures-saisons) saisons mensuelles : ouvre la saison, ajoute les nouveaux joueurs, et au changement
// de mois (Paris) fige le classement, donne les récompenses et ouvre la suivante (idempotent — convex/seasons.ts)
// (30/11, Tom : « lock la saison 0 et lance la saison 1 à minuit ») toutes les heures À L'HEURE PILE (avant : toutes
// les heures depuis la mise en ligne, donc n'importe quand entre 0 h et 1 h) : minuit de Paris = 23 h UTC en hiver, 22 h
// en été, les deux tombent sur une heure pile — la saison se fige à minuit, à quelques secondes près
crons.hourly('saisons : fin du mois', { minuteUTC: 0 }, internal.seasons.tick, {});
// (26/11, coût Convex) rétention : boosters ouverts et fil d'activité de plus de 30 jours retirés, par petits lots
// (convex/migrations.ts, purgeOld — aussi relancée à chaque mise en ligne)
// ── (V3) enchères au marché (convex/auctions.ts) : clôture à 21 h (Paris) le jour d'échéance. Passage toutes les heures
// à la minute 1 (21 h 01 en hiver comme en été, sans calcul d'heure d'été ; un passage manqué est rattrapé l'heure
// suivante) ; hors de 21 h l'index ne renvoie rien (0 document lu). Clôture idempotente.
crons.hourly('encheres : cloture a 21 h', { minuteUTC: 1 }, internal.auctions.closeTick, {});
// ── fin enchères
crons.daily('retention : boosters ouverts de plus de 2 jours, fil de plus de 30 jours', { hourUTC: 4, minuteUTC: 30 }, internal.migrations.purgeOld, {});
// (30/11) réparateur d'images automatique (convex/imageAgent.ts) : passages plantés repris, pause levée, file relancée,
// images tenues 14 jours confirmées, mémoire fusionnée quand elle grossit (lit quelques documents par index : coût négligeable)
crons.interval('images auto : file et memoire', { minutes: 15 }, internal.imageAgent.tick, {});

// ── (V3, lot notifications) rappels push : « ta série s'arrête à minuit » à 20 h, « missions / cadeau du jour » de 9 h
// à 21 h (heure de Paris, calculée dans rappels.remindTick : la tâche passe chaque heure pile et ne lit que les joueurs
// repérés par l'index lastSeenAt dans une fenêtre d'une heure)
// (nom en ASCII seulement : Convex refuse un accent dans le nom d'une tâche, « Invalid cron identifier » au déploiement)
// (audit perf V3 n°10) avant : push.remindTick ; même nom de tâche, même code, déplacé dans rappels.ts (sans catalogue
// dans push.ts)
crons.hourly('push : rappels serie et missions', { minuteUTC: 0 }, internal.rappels.remindTick, {});

export default crons;
