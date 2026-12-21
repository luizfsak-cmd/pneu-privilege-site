# Audit de migration (site statique → Next.js)

## Règles préservées (vérifiées par tests)
Montage/changement/équilibrage par catégorie ; run-flat +25 $ une fois par véhicule ; crevaison 20 $, valve 5 $, TPMS 60/20/80 $ ; déplacement 10 $ + 1,50 $/km (Haversine ×1,2) ; rabais 2e véhicule −10 %, flotte ≥10 −15 %, plan annuel −10 % (non cumulable, meilleur appliqué), nouveau client −10 % (`BIENVENUE10`), parrainage −5 % ; rabais jamais sur le déplacement ; zone 100 km (exception >10 véhicules) ; lundi–samedi 7 h–19 h ; maximum 50 véhicules.

## Tests
- 120 tests Vitest (87 caractérisation du moteur, Haversine, 16 messages FR/EN, contenu, règles, composants).
- 25 tests Playwright (débordement à 320/375/768/1024/1440 px en FR/EN, menu mobile, carrousel, FAQ, calculateur, Club, noindex, mouvement réduit).

## Divergences connues avec l'ancien site
- Images de service avec texte intégré remplacées par des visuels SVG/CSS (traduisibles).
- Nominatim n'est interrogé que sur action explicite (blur/Entrée/bouton), jamais à chaque frappe.
- Routes localisées `/fr/…` et `/en/…` au lieu du commutateur de langue sur une seule page.
- Les journaux du README d'origine mentionnaient une limite de 20 véhicules ; la limite appliquée est 50 (demande du propriétaire).
