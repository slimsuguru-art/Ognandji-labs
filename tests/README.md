# Tests du motion design

Exécuter `npm test` depuis la racine du projet. La commande compile Astro, démarre une prévisualisation locale temporaire et lance les tests Chromium.

Installer une fois Chromium pour Playwright avec `npx playwright-core install chromium`, ou définir `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` vers un exécutable Chromium compatible déjà installé. Aucun navigateur n’est téléchargé par `npm test`.

Les tests utilisent uniquement les ressources locales et n’envoient aucune demande de contact.
