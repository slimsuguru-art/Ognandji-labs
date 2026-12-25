# Ognandji Labs

Site statique construit avec Astro.

## Développement

Installer une version de Node.js prise en charge par la version d’Astro indiquée dans `package.json`, puis exécuter

```sh
npm ci
npm run dev
```

Pour produire et consulter le site statique

```sh
npm run build
npm run preview
```

Le résultat de la construction se trouve dans `dist/`. Pour un hébergement sous un sous-répertoire, définir `BASE_PATH` avant la construction, par exemple `/Ognandji-labs` pour un site de projet GitHub Pages. Les liens internes et les ressources utilisent ce préfixe.

## Organisation

- `src/pages/` contient les routes d’accueil, de Daily et de confidentialité.
- `src/layouts/` et `src/components/` contiennent les éléments partagés.
- `src/styles/global.css` définit les styles et les variables de couleur.
- `src/scripts/main.js` gère le menu et le formulaire de projet.
- `public/` contient les ressources statiques.

## Daily

Placer les captures réelles dans `public/images/daily/` et renseigner leurs noms et textes alternatifs dans `src/data/daily.ts`. Le bouton Android apparaît lorsque l’adresse officielle est renseignée dans ce même fichier.

## Formulaire

Le formulaire conserve la soumission vers la table Supabase `demandes_projet` et le secours par email. Aucun changement du schéma n’est requis par cette migration.

La page historique `privacy.html` redirige vers `privacy/` pour conserver les liens déjà partagés.

## GitHub Pages

Dans les paramètres du dépôt, ouvrir **Settings → Pages → Build and deployment** et choisir **GitHub Actions** comme source. Le workflow `.github/workflows/deploy.yml` construit Astro à chaque mise à jour de `main`, puis publie `dist/`. Le préfixe du site est fourni par GitHub Pages pendant la construction.
