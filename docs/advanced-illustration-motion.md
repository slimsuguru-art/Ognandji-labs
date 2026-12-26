# Motion design avancé

Référence `dc30f1b`, branche `feature/advanced-illustration-motion`.

## Chorégraphie

| Illustration | Mouvement | Rythme |
|---|---|---|
| Hero | Trajectoires elliptiques des neuf plans, rotation de −4° à 4°, profondeur imbriquée jusqu’à 1,035×. Points en orbite complète. | Plans de 14 à 24,4 s, décalage de 2,3 s ; points 26 s ; profondeur 11 s. |
| Services | Site web : balayage du contenu et déplacement du panneau. Application web : inclinaison du plan supérieur et déplacement opposé des couches. Mobile : défilement interne. | 8 à 17 s selon le détail. |
| Approche | Cible à pulsation jusqu’à 1,18× et rotation de −14° à 14°. Couches décalées et accents de ligne. Crochets à pulsation. | 9 à 16 s. |
| À propos | Trajectoires alternées de ±6 unités horizontales et jusqu’à −10 verticales, rotation et profondeur imbriquée. | 17 à 23,8 s, décalage de 3,1 s ; profondeur 13 s. |
| Daily | Grille décorative en trajectoire courbe, jusqu’à 13 × 8 px. Les vues restent fixes pendant les fondus. | Grille 18 s ; cycle existant des vues 15 s. |
| Contact | Tracés mobiles, accents parcourant les lignes et points pulsants. | Tracés 12 à 19 s ; accents 7 à 13 s ; points 7 et 10 s. |
| Footer | Pulsation du filet et passage d’un accent sur sa longueur. | 15 et 12 s. |

Les transformations restent séparées par des groupes SVG imbriqués. Les mouvements de tracé sont limités aux petits SVG. La suspension hors écran, la commande Pause/Lecture et le mouvement réduit sont conservés.

## Vérifications

`npm run build` réussi. Les 19 tests ont réussi. Les tests couvrent les phases des trajectoires, la profondeur, les tracés, la pause, le mouvement réduit, les trois formats demandés et le débordement à plusieurs phases du footer.

En émulation Chromium locale, la médiane des intervalles entre images était de 16,7 ms aux trois largeurs. Le 95e percentile était de 17,0 à 17,1 ms lors de cette mesure courte. Ces mesures ne représentent pas les performances de tous les téléphones physiques.

## Captures

Les comparatifs montrent des phases figées des illustrations avant et après. Les phases successives du Hero rendent également le mouvement observable sur plusieurs images.

- [1440 px](visuals/advanced-motion/comparatif-1440.png)
- [390 px](visuals/advanced-motion/comparatif-390.png)
- [360 px](visuals/advanced-motion/comparatif-360.png)
- Hero après [0 s](visuals/advanced-motion/apres-hero-temps-0s-1440.png), [4 s](visuals/advanced-motion/apres-hero-temps-4s-1440.png), [8 s](visuals/advanced-motion/apres-hero-temps-8s-1440.png), [12 s](visuals/advanced-motion/apres-hero-temps-12s-1440.png).

Le script `scripts/capture-motion.mjs` produit les captures individuelles à partir du build local.

Aucune fusion dans main ni aucun déploiement.
