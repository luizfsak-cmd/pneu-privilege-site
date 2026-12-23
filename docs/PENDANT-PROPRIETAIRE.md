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
