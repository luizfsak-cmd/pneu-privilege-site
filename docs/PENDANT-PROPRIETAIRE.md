# Informations en attente du propriétaire

- Téléphone, courriel et numéro WhatsApp réels (actuellement fictifs : (514) 555-0100, exemple@example.com).
- URL réelles des réseaux sociaux (sinon le toast « bientôt » s'affiche).
- Retrait du mode test (`testMode`, `demoMode`, bannière jaune, `noindex`) au lancement.
- Photo de héros autorisée (aucune image de tiers n'est utilisée).
- Codes promo réels (le code public `BIENVENUE10` a été retiré: le rabais nouveau client n’existe que par inscription, code personnel à usage unique; `DEMO10` n’est actif qu’en mode démo).
- Autocomplétion d'adresse : garder Nominatim sur action, ou choisir Photon / Google Places.
- Exception de zone pour flottes : actuellement « plus de 10 véhicules » (littéral). Confirmer si « 10 ou plus ».
- Avis, certifications, zones desservies, délais : rien n'est affiché tant que non fournis.
- Club Privilège : rappels automatiques saisonniers = CRM/back-end + consentement (Loi 25, LCAP) ; non implémenté.

## Langues PT / ES et conditions d'utilisation (décembre 2026)

- Faire relire par une personne de langue maternelle (PT-BR, ES) et par un avocat: politique de confidentialité et **conditions d'utilisation** dans les 4 langues. Les conditions ont été rédigées uniquement à partir des règles déjà publiées sur le site; **aucune garantie, politique d'annulation ou limite de responsabilité n'a été inventée**. À compléter par le propriétaire si nécessaire.
- Québec: le français reste la langue par défaut et la version qui prévaut (mentionné dans les conditions).
- Le pied de page disait « Ce site ne collecte aucune donnée personnelle »; remplacé (4 langues) par « seulement si vous vous inscrivez », car le modal d'inscription existe.
- Aucun courriel de confirmation de rendez-vous n'existe encore: les rendez-vous passent par WhatsApp/courriel du client. Seuls les courriels de vérification et de code promo sont envoyés (4 langues).
- Appliquer la migration SQL à jour (contrainte `customers.locale` à 4 langues) avant d'activer l'inscription.

## Facturation (décembre 2026)

Module livré mais **inactif** tant que Supabase (migrations) et Resend ne sont pas activés. Décisions et vérifications qui reviennent au propriétaire / à son comptable:

- **Fournisseur**: la facture doit être émise par la personne qui rend réellement le service (travailleur autonome ou entreprise enregistrée). Renseigner dans Admin → Réglages le nom légal, l'adresse, le NEQ si applicable. Sans nom légal, l'émission est bloquée volontairement.
- **TPS/TVQ**: par défaut « petit fournisseur non inscrit » (taxes non perçues). Le seuil de 30 000 $ de revenus taxables sur quatre trimestres consécutifs est à surveiller avec le comptable; au dépassement, s'inscrire, puis cocher « inscrit » et saisir les numéros dans Réglages (taux 5 % / 9,975 % modifiables). Les factures déjà émises ne changent jamais.
- **Vente de pneus neufs**: règles particulières (taxes, droit spécifique sur pneus neufs, etc.): à valider avec le comptable avant d'en vendre; le module n'a aucune règle propre aux pneus.
- **Tous les revenus** (comptant inclus) doivent être comptabilisés; le registre « Finances » et l'export Excel sont des outils de suivi, pas un avis comptable. Conserver les factures et justificatifs selon les délais légaux (comptable).
- Les PDF sont **en français** (exigence québécoise), générés à la demande à partir d'un instantané immuable en base (émetteur, taux et montants figés à l'émission), pas stockés comme fichiers.
- Espace client: connexion par lien magique (Supabase Auth). Le courriel de la facture doit correspondre à celui du client. Activer dans Supabase → Auth: URL du site et URL de redirection `…/fr|en|pt|es/espace/`, et limiter le débit d'envoi.
- Prévoir `invoice-email` (Edge Function) avec les secrets `RESEND_API_KEY`, `MAIL_FROM`, `SITE_URL`, `ALLOWED_ORIGIN`, `BUSINESS_NAME/ADDRESS/EMAIL`.
- Politique de confidentialité: ajouter à la révision par avocat la conservation des factures (données clients + obligations comptables).
