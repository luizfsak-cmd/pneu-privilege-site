# Préparation CMS (rien d'installé)

Le contenu est déjà séparé du code : JSON bilingue validé par Zod (`src/content/schemas.ts`) derrière une couche d'accès unique (`src/lib/content`). Les composants n'importent jamais les JSON directement.

Recommandation : **Decap CMS** ou **TinaCMS** (compatibles export statique, édition via Git) ; ou MDX pour les conseils/FAQ si l'équipe préfère le Markdown. Étapes : mapper chaque fichier JSON à une collection, garder les schémas Zod comme source de vérité, ne jamais exposer `commercial.json` à l'édition libre sans validation.
