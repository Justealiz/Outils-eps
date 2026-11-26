/* Contenu des fiches — d'après « Gym interactif », Collège P. Éluard, Caillot / Tomaszower.
   m = numéro de média (vidéo media/vN.mp4, poster media/vN.jpg) ; photo = media/pN.jpg si présente. */
const FAMILLES = [
  { id: 'avant', nom: 'Tourner en avant', court: 'Avant' },
  { id: 'arriere', nom: 'Tourner en arrière', court: 'Arrière' },
  { id: 'renverser', nom: 'Se renverser', court: 'Renverser' },
  { id: 'lateral', nom: 'Se renverser latéralement', court: 'Latéral' }
];

const NIVEAUX_CLASSE = {
  1: { nom: 'Niveau 1', sous: 'A à D — 6e', lettres: ['A', 'B', 'C', 'D'] },
  2: { nom: 'Niveau 2', sous: 'C à F — 3e', lettres: ['C', 'D', 'E', 'F'] }
};

const FICHES = {
  avant: {
    A: { m: 1, photo: true, el: 'Roulade avant sur plan incliné', mat: ['Tapis de sol', 'Plan incliné', 'Plinth'],
      cr: ['Départ à genoux sur le plan incliné', 'Poser les mains à plat en rentrant la tête (menton / poitrine)'] },
    B: { m: 2, photo: true, el: 'Roulade avant sur plan incliné', mat: ['Tapis de sol', 'Tremplin', 'Tapis sur le tremplin'],
      cr: ['Départ accroupi', 'Mains à hauteur des oreilles', 'Poser les mains à plat en rentrant la tête (menton / poitrine)', 'Se relever sans s’aider des mains'] },
    C: { m: 3, photo: true, el: 'Roulade avant au sol', mat: ['Tapis de sol'],
      cr: ['Départ pieds serrés', 'Rentrer la tête (menton / poitrine)', 'Poser les mains loin et rouler pour se relever'] },
    D: { m: 4, photo: true, el: 'Roulade avant élevée', mat: ['Tapis de sol', 'Tremplin', 'Gros tapis « Dima »'],
      cr: ['Départ debout pieds serrés', 'Rentrer la tête et aller poser les mains loin sur le tapis en lançant les jambes vers le ciel (passer par la chandelle)', 'Réception debout derrière le tapis'],
      rem: { m: 5, photo: false, el: 'Roulade avant élevée — remédiation', mat: ['Tapis de sol', '2 tremplins', 'Rouleau « Dima »', '1 tapis rouge sur le tremplin'],
        cr: ['Impulsion à deux pieds sur le 1er tremplin', 'Rentrer la tête et aller poser les mains loin sur le tapis en lançant les jambes vers le ciel', 'Réception debout en bout de tapis rouge'] } },
    E: { m: 6, photo: true, el: 'Roulade avant élevée au sol', mat: ['Tapis de sol', 'Tapis fin rouge « Gymnova »'],
      cr: ['2 à 3 pas d’élan, impulsion pieds joints', 'Rentrer la tête (menton / poitrine) et aller poser les mains loin au sol en lançant les jambes vers le ciel', 'Se relever sans s’aider des mains'] },
    F: { m: 7, photo: true, el: 'Enchaînement roulade élevée / roulade avant', mat: ['Tapis de sol', 'Tapis fin rouge « Gymnova »'],
      cr: ['Enchaîner les deux éléments dans l’ordre souhaité', 'Ne pas marquer de temps d’arrêt entre les deux éléments'] }
  },
  arriere: {
    A: { m: 8, photo: true, el: 'Roulade arrière sur plan incliné', mat: ['Tapis de sol', 'Plan incliné'],
      cr: ['Départ debout, pieds serrés, mains à hauteur des oreilles', 'Rentrer la tête (menton / poitrine)', 'Poser les mains à plat et rester en boule'] },
    B: { m: 9, photo: true, el: 'Roulade arrière sur plan incliné', mat: ['Tapis de sol', 'Plan incliné'],
      cr: ['Départ debout, pieds serrés, mains à hauteur des oreilles', 'Rentrer la tête (menton / poitrine)', 'Poser les mains à plat et pousser fort dessus'] },
    C: { m: 10, photo: false, el: 'Roulade arrière au sol', mat: ['Tapis de sol'],
      cr: ['Placer les mains à hauteur des oreilles', 'Lancer les jambes vers l’arrière, poser les mains à plat et pousser fort dessus', 'Arrivée debout'],
      rem: { m: 11, photo: false, el: 'Roulade arrière au sol — remédiation', mat: ['Tapis de sol'],
        cr: ['Placer les mains à hauteur des oreilles', 'Lancer les jambes vers l’arrière, poser les mains à plat et pousser fort dessus', 'Arrivée jambes écartées et se redresser debout'] } },
    D: { m: 12, photo: true, el: 'Roulade arrière piquée', mat: ['Tapis de sol', 'Tremplin', 'Matelas fin rouge « Gymnova »'],
      cr: ['Placer les mains à hauteur des oreilles', 'Lancer les jambes tendues vers le ciel (chandelle)', 'Se relever en poussant fort sur les mains'] },
    E: { m: 13, photo: true, el: 'Roulade arrière piquée à l’ATR', mat: ['Tapis de sol', 'Tapis fin rouge « Gymnova »'],
      cr: ['Aller poser les mains au sol et lancer les jambes tendues vers le ciel (chandelle)', 'Monter ses jambes vers le ciel en position chandelle'] },
    F: { m: 14, photo: false, el: 'Enchaînement roulade arrière / roulade arrière piquée', mat: ['Tapis de sol'],
      cr: ['Enchaîner les deux éléments dans l’ordre souhaité', 'Ne pas marquer de temps d’arrêt entre les deux éléments : fléchir ses jambes à la fin de la 1re roulade pour enchaîner la suivante'] }
  },
  renverser: {
    A: { m: 15, photo: true, el: 'Appui renversé', mat: ['Tapis de sol', 'Plinth haut'],
      cr: ['Mains au sol, poser les pieds sur le plinth jambes tendues', 'Garder les bras tendus', 'Mains, épaules, dos et fesses alignés formant un angle à 90° avec les jambes'] },
    B: { m: 16, photo: true, el: 'Montée à l’ATR', mat: ['Tapis de sol', 'Espaliers'],
      cr: ['Mains à plat, écartement des épaules', 'Monter progressivement les pieds en rapprochant les mains du mur', 'Monter à la verticale (ventre près du mur) et tenir 2 s en regardant ses mains'] },
    C: { m: 17, photo: true, el: 'ATR contre le mur', mat: ['Tapis de sol', 'Espaliers', 'Tapis contre les espaliers'],
      cr: ['Mains à plat, écartement des épaules', 'Lancer la jambe arrière vers le ciel (fouetté) et tendre les jambes'] },
    D: { m: 18, photo: false, el: 'ATR au sol', mat: ['Tapis de sol'],
      cr: ['Mains à plat, écartement des épaules', 'Jambes tendues, pointes des pieds vers le ciel, pousser sur les bras pour se redresser', 'Regard orienté entre les deux mains'],
      rem: { m: 19, photo: false, el: 'ATR au sol — remédiation', mat: ['Tapis de sol', 'L’aide d’un partenaire'],
        cr: ['Mains à plat, écartement des épaules', 'Jambes tendues, pointes des pieds vers le ciel, pousser sur les bras pour se redresser', 'Regard orienté entre les deux mains'] } },
    E: { m: 20, photo: true, el: 'ATR tombé plat dos', mat: ['Tapis de sol', 'Tapis fin (rouge ou bleu)'],
      cr: ['Lancer fort la jambe arrière pour passer à l’ATR (alignement du corps)', 'Conserver l’alignement du corps (bras et jambes tendus)', 'Arrivée plat dos sur le tapis'] },
    F: { m: 21, photo: true, el: 'Saut de mains', mat: ['Tapis de sol', 'Tremplin avec tapis fin bleu', 'Tapis de réception'],
      cr: ['Prendre 4 à 6 pas d’élan', 'Poser les mains loin sur le tremplin et lancer les deux jambes vers le ciel (fouetté)', 'Pousser fort dans les épaules en gardant les jambes tendues', 'Regarder ses mains du début à la fin'] }
  },
  lateral: {
    A: { m: 22, photo: true, el: 'Roue sur plinth', mat: ['Tapis de sol', 'Plinth en bois', 'Cerceaux'],
      cr: ['Debout pieds décalés dans les cerceaux et mains en l’air', 'Poser les mains sur le plinth et aller poser les pieds de l’autre côté en arrivant dans les cerceaux'] },
    B: { m: 23, photo: true, el: 'Roue au sol avec élastique', mat: ['Tapis de sol', 'Élastique tenu par un partenaire et accroché sous un plinth ou à l’espalier'],
      cr: ['Debout pieds décalés', 'Respecter l’ordre de pose des mains et des pieds (cf. niveau A)', 'Passer les jambes sans toucher l’élastique'],
      rem: { m: 24, photo: false, el: 'Roue au sol — remédiation', mat: ['Tapis de sol', 'Cerceaux au sol'],
        cr: ['Debout pieds décalés', 'Respecter l’ordre de pose des mains et des pieds en s’aidant des cerceaux (cf. niveau A)'] } },
    C: { m: 25, photo: true, el: 'Roue au sol avec tapis contre le mur', mat: ['Tapis de sol', 'Tapis contre le mur (ou contre les espaliers)'],
      cr: ['Départ en fente', 'Poser les mains loin au sol et lancer fort la jambe arrière vers le ciel', 'Passer à la verticale (corps droit et jambes tendues)', 'Regarder ses mains'] },
    D: { m: 26, photo: false, el: 'Roue au sol', mat: ['Tapis de sol'],
      cr: ['Départ en fente', 'Poser les mains loin au sol et lancer fort la jambe vers le ciel', 'Passer à la verticale (corps droit et jambes tendues)', 'Pousser dans les bras'] },
    E: { m: 27, photo: false, el: 'Rondade', mat: ['Tapis de sol'],
      cr: ['Départ en fente', 'Poser les mains loin au sol en effectuant un demi-tour', 'Regrouper les jambes et les poser en même temps au sol', 'Pousser dans les bras pour se redresser'] },
    F: { m: 28, photo: false, el: 'Enchaînement roue / rondade', mat: ['Tapis de sol'],
      cr: ['Enchaîner les deux éléments dans l’ordre indiqué', 'Ne pas marquer de temps d’arrêt entre les deux éléments'] }
  }
};
