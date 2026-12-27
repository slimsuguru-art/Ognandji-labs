# Reconstruction animée des illustrations

## Résultat

Branche `feature/illustration-reconstruction`, créée depuis `771c13e`. Les illustrations existantes se séparent, se reconstruisent, restent brièvement assemblées et se séparent à nouveau. Les textes, couleurs et compositions sont conservés. Aucun déploiement ni fusion dans main.

## Déroulement

Les séquences utilisent des transformations et des opacités sur les pièces SVG, avec un décalage de 120 ms par étape. Les tracés normalisés se dessinent avec `stroke-dasharray` et `stroke-dashoffset`. La reconstruction progresse jusqu’à 46 % du cycle, la composition reste assemblée jusqu’à 70 %, puis les tracés et les pièces se séparent progressivement jusqu’à la fin. Une courbe d’accélération et de décélération adoucit les raccords. Les transformations internes disposent de leurs propres éléments imbriqués. Les délais introduisent un léger décalage entre les pièces.

| Illustration | Durée | Séquence |
| --- | --- | --- |
| Hero | 14 s | Les plans se rejoignent, les orbites se dessinent et les points se connectent. Les plans et points bougent légèrement une fois assemblés. |
| Services · Sites web | 10 s | Les éléments de fenêtre entrent latéralement et les tracés se dessinent. |
| Services · Applications web | 13 s | Les couches convergent avec une légère rotation. |
| Services · Applications mobiles | 11 s | Les éléments se rejoignent verticalement et le contenu effectue un léger mouvement. |
| Approche · Comprendre | 12 s | Les cercles et le réticule se dessinent et se rejoignent. |
| Approche · Concevoir | 14 s | Les niveaux se connectent progressivement. |
| Approche · Développer | 11 s | Le cadre, les chevrons et la barre se mettent en place. |
| À propos | 15 s | Les plans et le rail convergent, puis les plans bougent légèrement. |
| Contact | 12 s | Les tracés et points se rejoignent avant de se séparer. |
| Footer | 9 s | La ligne se déploie et un accent la parcourt. |
| Daily · Décor | 13 s | Le quadrillage se dévoile et se retire. Les captures restent immobiles. |

La sélection des trois vues sur l'accueil est manuelle pour maintenir les images statiques. La galerie Daily conserve ses 24 vues.

## Démonstrations visuelles

Chaque planche présente de gauche à droite l'état initial, la reconstruction, l'état assemblé et la séparation. Les GIF sont des échantillons de 40 images de la boucle, capturés dans Edge à 1440 px. Les planches montrent des phases CSS fixées pour rendre les comparaisons reproductibles.

| Illustration | Phases 1440 px | Phases 390 px | Phases 360 px | Boucle |
| --- | --- | --- | --- | --- |
| Hero | [1440](visuals/illustration-reconstruction/hero-1440-phases.png) | [390](visuals/illustration-reconstruction/hero-390-phases.png) | [360](visuals/illustration-reconstruction/hero-360-phases.png) | [GIF](visuals/illustration-reconstruction/hero-boucle.gif) |
| Sites web | [1440](visuals/illustration-reconstruction/services-web-1440-phases.png) | [390](visuals/illustration-reconstruction/services-web-390-phases.png) | [360](visuals/illustration-reconstruction/services-web-360-phases.png) | [GIF](visuals/illustration-reconstruction/services-web-boucle.gif) |
| Applications web | [1440](visuals/illustration-reconstruction/services-app-web-1440-phases.png) | [390](visuals/illustration-reconstruction/services-app-web-390-phases.png) | [360](visuals/illustration-reconstruction/services-app-web-360-phases.png) | [GIF](visuals/illustration-reconstruction/services-app-web-boucle.gif) |
| Applications mobiles | [1440](visuals/illustration-reconstruction/services-mobile-1440-phases.png) | [390](visuals/illustration-reconstruction/services-mobile-390-phases.png) | [360](visuals/illustration-reconstruction/services-mobile-360-phases.png) | [GIF](visuals/illustration-reconstruction/services-mobile-boucle.gif) |
| Comprendre | [1440](visuals/illustration-reconstruction/approche-comprendre-1440-phases.png) | [390](visuals/illustration-reconstruction/approche-comprendre-390-phases.png) | [360](visuals/illustration-reconstruction/approche-comprendre-360-phases.png) | [GIF](visuals/illustration-reconstruction/approche-comprendre-boucle.gif) |
| Concevoir | [1440](visuals/illustration-reconstruction/approche-concevoir-1440-phases.png) | [390](visuals/illustration-reconstruction/approche-concevoir-390-phases.png) | [360](visuals/illustration-reconstruction/approche-concevoir-360-phases.png) | [GIF](visuals/illustration-reconstruction/approche-concevoir-boucle.gif) |
| Développer | [1440](visuals/illustration-reconstruction/approche-developper-1440-phases.png) | [390](visuals/illustration-reconstruction/approche-developper-390-phases.png) | [360](visuals/illustration-reconstruction/approche-developper-360-phases.png) | [GIF](visuals/illustration-reconstruction/approche-developper-boucle.gif) |
| À propos | [1440](visuals/illustration-reconstruction/apropos-1440-phases.png) | [390](visuals/illustration-reconstruction/apropos-390-phases.png) | [360](visuals/illustration-reconstruction/apropos-360-phases.png) | [GIF](visuals/illustration-reconstruction/apropos-boucle.gif) |
| Contact | [1440](visuals/illustration-reconstruction/contact-1440-phases.png) | [390](visuals/illustration-reconstruction/contact-390-phases.png) | [360](visuals/illustration-reconstruction/contact-360-phases.png) | [GIF](visuals/illustration-reconstruction/contact-boucle.gif) |
| Footer | [1440](visuals/illustration-reconstruction/footer-1440-phases.png) | [390](visuals/illustration-reconstruction/footer-390-phases.png) | [360](visuals/illustration-reconstruction/footer-360-phases.png) | [GIF](visuals/illustration-reconstruction/footer-boucle.gif) |
| Daily · décor | [1440](visuals/illustration-reconstruction/daily-decoration-1440-phases.png) | [390](visuals/illustration-reconstruction/daily-decoration-390-phases.png) | [360](visuals/illustration-reconstruction/daily-decoration-360-phases.png) | [GIF](visuals/illustration-reconstruction/daily-decoration-boucle.gif) |

## Vérifications

- `npm test` a exécuté le build Astro et 15 tests réussis, 0 échec.
- Tests dans Edge local via Playwright, aux formats 1440 × 900, 390 × 844 et 360 × 800 pour les phases et débordements. Les tests de navigation et de galerie couvrent aussi 768 et 1024 px.
- Pause/Lecture, suspension hors écran, secours sans IntersectionObserver et mouvement réduit vérifiés. En mouvement réduit, les compositions restent complètes et statiques.
- Les 24 images Daily ont été décodées aux dimensions testées. Le formulaire a été vérifié sans envoi réel.
- Mesures requestAnimationFrame en émulation locale, sur 45 intervalles par format. Médiane de 16,6 à 16,7 ms et 95e percentile de 17 ms aux trois formats. Ces mesures ne remplacent pas un profilage sur téléphone physique.

## Fichiers concernés

- `public/illustration-motion.css` et `public/motion.css` pour les cycles et la pause.
- `src/components/Hero.astro`, `Services.astro`, `Approach.astro`, `About.astro` et `Contact.astro` pour les pièces SVG.
- `src/components/DailyAnticipations.astro` pour la sélection statique des vues.
- `tests/motion.test.mjs` pour les tests et `scripts/capture-reconstruction.mjs` pour les démonstrations.
- `docs/visuals/illustration-reconstruction/` pour les planches et GIF.

Pour reproduire les captures après le build, lancer `node scripts/capture-reconstruction.mjs`. La variable `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` permet de sélectionner un navigateur Chromium installé. Les captures utilisent Sharp, déjà installé avec Astro.

