# Finition visuelle Ognandji Labs

Référence `ff62e85`. Travail sur `feature/visual-polish-followup`.

## Illustrations

- Hero : déplacement vertical jusqu’à 15 unités SVG, rotation de 3° et décalages de 1,8 s entre couches. Les points suivent une rotation distincte.
- Services : contenu, panneau et couches se déplacent séparément, jusqu’à 8 unités SVG.
- Approche : cible à pulsation et rotation, couches en mouvements opposés, crochets à pulsation.
- À propos : couches décalées, déplacement diagonal et rotation, rail à opacité variable.
- Contact : tracés décalés et points pulsants.
- Daily : grille mobile. Les trois maquettes conservent leur cycle de 15 secondes et leurs commandes.
- Footer : variation du filet décoratif.

Les boucles ont des extrémités identiques. Le contrôle Pause/Lecture, la suspension hors écran et le mode de mouvement réduit restent actifs.

## Galerie Daily

Chaque fichier est disponible et référencé. Les dimensions intrinsèques sont de 780 × 1688 px. Les visuels proviennent des planches de conception fournies. Les sections sont dépliables.

| Catégorie | Vues | État |
|---|---|---|
| Aujourd’hui | Journée claire, journée sombre, ajout rapide | 3 intégrées |
| Planning | Clair, sombre, journée libre | 3 intégrées |
| Objectifs | Clair, sombre, détail | 3 intégrées |
| Statistiques | Activité sombre, régularité et répartition, activité claire | 3 intégrées |
| Création et modification | Nouvelle tâche, nouveau rappel, modification | 3 intégrées |
| Feuille de rappel | Champ vide, anticipation personnalisée, formulaire rempli | 3 intégrées |
| Actions et suppression | Actions flottantes, création allégée, confirmation | 3 intégrées |
| Anticipations | Replié, choix rapides, personnalisé | 3 intégrées |

Aucune vue manquante dans les 24 références du projet. Aucune image de remplacement créée.

## Surfaces et formulaire

Les surfaces des services, produits, FAQ et contact utilisent des nuances bleutées distinctes. À propos reçoit un fond perle chaud. Les sections sombres existantes sont conservées. Les pages Daily et Confidentialité reçoivent des surfaces adaptées. Les tons de texte sont renforcés sur les fonds teintés.

Le formulaire distingue les coordonnées et le projet. Les quatre choix de type sont des boutons radio accessibles au clavier. Les noms et valeurs transmis sont conservés. La validation du groupe utilise la valeur sélectionnée. Le traitement Supabase et le secours par email restent en place.

Le destinataire du secours email préexistant diffère de l’adresse affichée dans Contact. Cette adresse n’a pas été modifiée et reste à confirmer.

## Fichiers

- `public/illustration-motion.css`
- `src/components/About.astro`, `Contact.astro`, `Hero.astro`, `ProjectForm.astro`
- `src/pages/index.astro`, `src/styles/global.css`, `src/scripts/main.js`
- `tests/motion.test.mjs`, `scripts/capture-visual.mjs`

## Vérifications

Build Astro réussi. Tests Playwright aux dimensions 360 × 800, 390 × 844, 768 × 1024, 1024 × 768 et 1440 × 900. Décodage des 24 images, absence de débordement, commandes de mouvement, mouvement réduit, navigation et amplitude des boucles vérifiés. Formulaire testé sur ordinateur et mobile avec un client Supabase simulé, sans envoi réel.

Les captures avant/après ont été prises à 1440 et 390 px en mode de mouvement réduit, avec les ressources externes bloquées. Elles documentent les surfaces et le formulaire. Les mouvements sont contrôlés séparément par les tests temporels.

Aucune fusion dans main ni aucun déploiement.
