# Déploiement (GitHub Pages)

Le site est un export statique (`output: 'export'`) : `npm run build:pages` produit `out/` avec le préfixe `/pneu-privilege-site`, plus `.nojekyll`.

## État

- `main` contient toujours le **site statique d'origine** (tag `legacy-static-v2026-12-21c`), en ligne.
- La migration vit dans la branche **`next-migration`**. Rien n'est fusionné ni publié sans autorisation explicite.

## Procédure recommandée (après validation par le propriétaire)

1. Fusionner `next-migration` dans `main` (pull request, sans force push).
2. Dans le dépôt : *Settings → Pages → Source : GitHub Actions*.
3. Copier `docs/pages.workflow.example.yml` vers `.github/workflows/pages.yml`.
4. Pousser : le workflow installe, teste, construit et publie `out/`.

## Retour arrière

`git revert` du commit de fusion, ou redéployer le tag `legacy-static-v2026-12-21c`.

## Domaine personnalisé

Si un domaine propre est ajouté, retirer `NEXT_PUBLIC_BASE_PATH` et mettre à jour `origin` dans `site.json`.

## Passage en production réelle

Retirer `testMode` et `demoMode`, renseigner les vrais contacts (voir `PENDANT-PROPRIETAIRE.md`), puis vérifier `robots.txt`, `sitemap.xml` et la balise `robots`.

## Transition (temporaire)

`index.html`, `codes.js` et `img/` sont gardés à la racine de `main` uniquement pour que l'ancien site reste en ligne tant que *Settings → Pages → Source* n'est pas sur **GitHub Actions**. Une fois la source changée et le nouveau site vérifié, ces trois éléments peuvent être supprimés.
