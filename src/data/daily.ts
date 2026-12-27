export interface DailyGalleryGroup {
  id: string;
  title: string;
  views: { file: string; label: string; alt: string }[];
}

// Vues issues des planches de maquettes fournies pour Daily.
export const screenshotGroups: DailyGalleryGroup[] = [
  {
    id: 'aujourdhui', title: 'Aujourd’hui',
    views: [
      { file: 'aujourdhui-1.webp', label: 'Journée · clair', alt: 'Maquette claire de la journée avec progression et tâches.' },
      { file: 'aujourdhui-2.webp', label: 'Journée · sombre', alt: 'Maquette sombre de la journée avec progression et tâches.' },
      { file: 'aujourdhui-3.webp', label: 'Ajout rapide', alt: 'Feuille de choix entre tâche, rappel et objectif.' }
    ]
  },
  {
    id: 'planning', title: 'Planning',
    views: [
      { file: 'planning-1.webp', label: 'Planning · clair', alt: 'Planning clair avec semaine et activités.' },
      { file: 'planning-2.webp', label: 'Planning · sombre', alt: 'Planning sombre avec semaine et activités.' },
      { file: 'planning-3.webp', label: 'Journée libre', alt: 'Planning sans activité avec invitation à ajouter un élément.' }
    ]
  },
  {
    id: 'objectifs', title: 'Objectifs',
    views: [
      { file: 'objectifs-1.webp', label: 'Objectifs · clair', alt: 'Liste claire des objectifs et de leur progression.' },
      { file: 'objectifs-2.webp', label: 'Objectifs · sombre', alt: 'Liste sombre des objectifs et de leur progression.' },
      { file: 'objectifs-3.webp', label: 'Détail', alt: 'Détail d’un objectif avec ses étapes.' }
    ]
  },
  {
    id: 'stats', title: 'Statistiques',
    views: [
      { file: 'stats-1.webp', label: 'Stats · sombre', alt: 'Statistiques sombres avec activité hebdomadaire.' },
      { file: 'stats-2.webp', label: 'Régularité et répartition', alt: 'Statistiques de régularité, répartition et historique.' },
      { file: 'stats-3.webp', label: 'Stats · clair', alt: 'Statistiques claires avec activité hebdomadaire.' }
    ]
  },
  {
    id: 'creation', title: 'Création et modification',
    views: [
      { file: 'creation-1.webp', label: 'Nouvelle tâche', alt: 'Formulaire clair de création d’une tâche.' },
      { file: 'creation-2.webp', label: 'Nouveau rappel', alt: 'Formulaire clair de création d’un rappel.' },
      { file: 'creation-3.webp', label: 'Modifier une tâche', alt: 'Formulaire sombre de modification et suppression d’une tâche.' }
    ]
  },
  {
    id: 'rappel', title: 'Feuille de rappel',
    views: [
      { file: 'rappel-1.webp', label: 'Champ vide', alt: 'Feuille sombre de rappel avec bouton désactivé.' },
      { file: 'rappel-2.webp', label: 'Anticipation personnalisée', alt: 'Feuille sombre avec réglage d’une anticipation personnalisée.' },
      { file: 'rappel-3.webp', label: 'Formulaire rempli', alt: 'Feuille claire de rappel avec formulaire rempli.' }
    ]
  },
  {
    id: 'actions', title: 'Actions et suppression',
    views: [
      { file: 'actions-1.webp', label: 'Actions flottantes', alt: 'Bouton d’ajout avec actions tâche, rappel et objectif.' },
      { file: 'actions-2.webp', label: 'Création allégée', alt: 'Formulaire sombre de création rapide d’une tâche.' },
      { file: 'actions-3.webp', label: 'Confirmation', alt: 'Boîte de confirmation de suppression d’une tâche.' }
    ]
  }
];

// États de la présentation animée, dans leur ordre de lecture.
export const anticipationFrames = [
  { file: 'anticipation-replie.webp', title: 'Replié', detail: 'Une seule ligne', alt: 'Rappel affiché sur une ligne dans le formulaire Daily.' },
  { file: 'anticipation-choix-rapides.webp', title: 'Déplié', detail: 'Choix rapides', alt: 'Options rapides de rappel affichées dans le formulaire Daily.' },
  { file: 'anticipation-personnalise.webp', title: 'Personnalisé', detail: 'Durée personnalisée', alt: 'Réglage de la durée personnalisée d’un rappel dans Daily.' }
];
// Renseigner l’adresse officielle lorsque la fiche Google Play est publiée.
export const androidUrl: string | undefined = undefined;
