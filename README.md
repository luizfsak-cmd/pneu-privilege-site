# Pneu Privilège (site statique)

Site vitrine bilingue (FR/EN) publié avec GitHub Pages. Aucun serveur, aucune base de données, aucune clé secrète.
Les demandes de rendez-vous partent par WhatsApp (ou par courriel): le formulaire prépare seulement un message.
Le site ne collecte ni ne stocke aucune donnée personnelle.

Contenu: `index.html`, `img/`, `.nojekyll`.

## Avant la mise en ligne définitive
1. Remplacer les coordonnées fictives (voir `PUBLIER.md`).
2. Retirer la bande « SITE DE TEST » (`id="testbar"`) et la balise `<meta name="robots" content="noindex,nofollow">`.

Le système complet (agendamento, painel, Supabase) vit dans un dépôt **privé** séparé, sans lien avec ce dépôt public.

## Redesign (branche `redesign`, non publiée)

Exécuter localement: `python3 -m http.server 8000`, puis ouvrir `http://localhost:8000/` (le site est relatif, il fonctionne aussi sous `/pneu-privilege-site/` sur GitHub Pages).

Modifications: hero en deux colonnes, bandeau de 3 informations, trois services, « Comment ça marche » en 3 étapes, navigation simplifiée (Tarifs, Calculateur, FAQ, Contact), calculateur en blocs (véhicule, services, adresse et déplacement, demande), barre mobile avec total, mode démo des contacts.

En attente: photo réelle autorisée du service pour le hero (emplacement commenté dans `index.html`), vrais contacts (téléphone, WhatsApp, courriel) puis retirer `#testbar`, `noindex` et le mode démo.
