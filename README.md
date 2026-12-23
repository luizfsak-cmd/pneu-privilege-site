# Pneu Privilège — site public (Next.js)

Site vitrine en quatre langues (FR par défaut, EN, PT-BR, ES) du service de changement de pneus à domicile **Pneu Privilège**, Montréal.
Migré du site statique d'origine vers **Next.js (App Router) + React + TypeScript strict**, exporté en HTML statique pour GitHub Pages.

> **État actuel : mode test.** Les contacts (téléphone, courriel, WhatsApp) sont **fictifs**, le site est en `noindex,nofollow`, une bannière jaune de test est affichée et les liens `tel:`/`mailto:`/`wa.me` sont interceptés (mode démo). Voir `docs/PENDANT-PROPRIETAIRE.md`.

## Commandes

```bash
npm install
npm run dev              # développement (http://localhost:3000)
npm run build            # export statique dans out/
npm run build:pages      # idem, avec basePath /pneu-privilege-site (GitHub Pages)
npm run typecheck        # tsc --noEmit
npm run lint             # ESLint
npm test                 # Vitest : moteur, caractérisation du legacy, contenu, composants
npm run validate:content # valide tout le contenu avec Zod
npm run test:e2e         # Playwright (nécessite un build : npm run build)
```

Playwright : si les navigateurs ne peuvent pas être téléchargés, pointer un Chromium existant avec `PW_CHROMIUM=/chemin/chrome`.
Tester un build sous le sous-chemin : `node scripts/static-server.mjs 4173 /pneu-privilege-site`.

## Structure

```
src/
  app/[locale]/…          pages (accueil, services, tarifs, calculateur, club, conseils, faq, contact)
  app/(root)/             redirection de / vers /fr/ ou /en/
  components/             layout, ui, home, pricing, services, faq, club, calculator
  content/data/*.json     contenu multilingue {fr,en,pt,es} ; content/schemas.ts = schémas Zod
  lib/content/            couche d'accès au contenu (point d'entrée unique, prêt pour un CMS)
  lib/calculator/         moteur pur TypeScript (aucun React) : prix, rabais, zone, message
  lib/geocoding/          Nominatim (appel navigateur, sur action de l'utilisateur seulement)
  lib/i18n/, lib/seo/     routes localisées, métadonnées hreflang/canonical/OG
  styles/                 tokens.css (design tokens) et globals.css
tests/                    unit (Vitest), components, e2e (Playwright), fixtures (valeurs du site d'origine)
_legacy/                  site statique d'origine, conservé pour référence
docs/                     audit, déploiement, CMS, points en attente
```

## Modifier le contenu

- Textes, FAQ, conseils, services : `src/content/data/*.json` (toujours `{ "fr": …, "en": … }`). Lancer `npm run validate:content`.
- Prix et règles commerciales : `src/content/data/commercial.json` (montants en **cents**). Le tableau des tarifs est vérifié contre ces valeurs par les tests.
- Codes promo : `src/content/data/coupons.json` (`pct`, `amt`, `until`, `steps`). Les rabais ne s'appliquent jamais au déplacement.
- Coordonnées, mode démo et mode test : `src/content/data/site.json` (`demoMode`, `testMode`).

Le HTML dans les textes est limité à `<b>`, `<b class="code">` et `<a href="https://…">` ; il est rendu sans `dangerouslySetInnerHTML`.

## Règles métier préservées

Voir `docs/AUDIT.md`. Le moteur est vérifié par 87 cas de caractérisation générés depuis le site d'origine, plus la formule de distance (Haversine × 1,2) et les 8 messages WhatsApp FR/EN.

## Confidentialité

Aucune clé secrète, aucun appel au système privé. Seule donnée stockée : `pp-lang` (langue) dans `localStorage`. L'origine du calcul de distance est un point public arrondi, pas l'adresse réelle.

## Déploiement

Voir `docs/DEPLOIEMENT.md` (GitHub Pages, workflow fourni en exemple, **non activé**).

## Langues (FR, EN, PT, ES)

- Routes `/fr/`, `/en/`, `/pt/`, `/es/` (basePath GitHub Pages respecté); sélecteur à globe dans l'en-tête; choix mémorisé dans `pp-lang`; hreflang (`fr-CA`, `en-CA`, `pt-BR`, `es`, `x-default`=fr), Open Graph et sitemap par langue.
- Traductions statiques (aucune traduction automatique en direct). `python3 scripts/i18n-tool.py check` vérifie que chiffres, balises, `{marqueurs}` et liens sont identiques au français (exécuté par `tests/unit/i18n.test.ts`).
- Montants: `money()` change seulement la présentation (FR `85,00 $`, EN `$85.00`, PT `$85,00`, ES `$85.00`).
- **Facturation** (admin, inactive tant que Supabase/Resend ne sont pas activés): factures PDF avec logo, numérotation automatique, TPS/TVQ si inscrit, paiements, courriel, espace client (`/espace`, lien magique), registre revenus/dépenses, export Excel. Voir `backend/README.md`.
- Courriels (vérification, code promo) envoyés dans la langue choisie à l'inscription (`customers.locale`: fr/en/pt/es).
