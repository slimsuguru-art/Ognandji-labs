// Ajouter uniquement les captures réelles dans public/images/daily/.
export const screenshots: { file: string; alt: string }[] = [];

// États de la présentation animée, dans leur ordre de lecture.
export const anticipationFrames = [
  { file: 'anticipation-replie.webp', title: 'Replié', detail: 'Une seule ligne', alt: 'Rappel affiché sur une ligne dans le formulaire Daily.' },
  { file: 'anticipation-choix-rapides.webp', title: 'Déplié', detail: 'Choix rapides', alt: 'Options rapides de rappel affichées dans le formulaire Daily.' },
  { file: 'anticipation-personnalise.webp', title: 'Personnalisé', detail: 'Durée personnalisée', alt: 'Réglage de la durée personnalisée d’un rappel dans Daily.' }
];
// Renseigner l’adresse officielle lorsque la fiche Google Play est publiée.
export const androidUrl: string | undefined = undefined;
