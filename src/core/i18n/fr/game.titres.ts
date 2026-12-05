/** Textes de src/game/uniqueTitle.ts (titres uniques) : chargés avec lui, enregistrés par addFr. */
import { addFr } from '../../i18n';

export const fr = {
  'ut.tip': 'Titre unique · premier à compléter {set}',
  // (05/12) src/game/albumParty.ts : album fini
  'ap.kicker': 'Album terminé',
  'ap.sub': 'Toutes les cartes sont à toi · annoncé dans le fil',
  'ut.kicker': 'Titre unique',
  'ut.wonFirst': 'Premier du club',
  'ut.wonSet': '{set} · {n}/{n}',
  'ut.wonForever': 'À toi seul. Pour toujours.',
  'ut.wonClose': 'Continuer',
  'ut.sec': 'Titres uniques',
  'ut.secD': 'Un seul joueur par titre : le premier à 100 %.',
  'ut.free': 'Libre',
  'ut.mine': 'À toi',
  'ut.taken': 'Pris',
  'ut.by': 'Détenu par {name}',
  'ut.since': 'depuis le {date}',
  'ut.beFirst': 'Sois le premier',
  'ut.claim': 'Réclamer',
  'ut.lost': '{name} a été plus rapide : « {title} » est pris.',
  'ut.progressA': '{have} cartes sur {total}',
  'ut.how': 'Complète l’album {set} en premier',
  'ut.howDone': 'Premier à compléter l’album {set}',
  'ut.prog': '{have} / {total} · {pct} %',
  'ut.lead': 'En tête : {name} · {pct} %',
  'ut.leadMe': 'Tu mènes la course · {pct} %',
  'ut.filterA': 'Filtrer les titres',
  'ut.fLead': 'En tête',
  'ut.fWant': '♥ Je veux',
  'ut.noLead': 'Tu ne mènes aucune course pour l’instant.',
  'ut.noWant': 'Aucun album voulu : dans ta collection, touche « ♥ Je veux l’album » pour suivre son titre ici.',
} as const;
addFr(fr);
