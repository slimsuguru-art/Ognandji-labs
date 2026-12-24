// Conserve l’adresse déjà utilisée pour la politique de confidentialité.
export const GET = () => new Response(
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=./privacy/"><title>Politique de confidentialité</title></head><body><a href="./privacy/">Ouvrir la politique de confidentialité</a></body></html>',
  { headers: { 'Content-Type': 'text/html; charset=utf-8' } }
);
