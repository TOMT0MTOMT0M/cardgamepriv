/** Textes de src/game/ecoLocal.ts : chargés avec lui (module à la demande), enregistrés par addFr. */
import { addFr } from '../../i18n';

export const fr = {
  'el.bet': 'Mise',
  'el.abuseTitle': 'Exemple (démo) : Malo (robot) → Léa (robot) : flux net de 6 200 en 30 jours',
  'el.abuseDetail': 'En ligne, les alertes sont calculées sur les vrais flux (duels, royales, roulette, échanges). Aucun blocage automatique.',
  'el.botMalo': 'Malo (robot)',
  'el.botLea': 'Léa (robot)',
  'ab.demoPoll': 'Quelle collection en janvier ?',
  'ab.demoO1': 'Cinéma culte',
  'ab.demoO2': 'Rap français',
  'ab.demoO3': 'Formule 1',
  'ab.demoWero': 'Tom (numéro de démo)',
  // (16/12) Battle (views/battle.ts)
  'bt.demoJoin': 'En démo, crée ta propre battle : les robots la rejoignent.',
} as const satisfies Record<string, string | { one?: string; other: string }>;
addFr(fr);
