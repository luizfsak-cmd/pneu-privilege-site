# Passer de la version de test à la version définitive

Dans `index.html`, remplacez (Ctrl+H dans l'éditeur web de GitHub, ou un éditeur de texte):

| Chercher | Remplacer par |
|---|---|
| `+15145550100` | votre numéro au format international, ex. `+1514XXXXXXX` |
| `15145550100` | le même numéro, chiffres seulement (liens WhatsApp) |
| `(514) 555-0100` | le numéro affiché, ex. `(514) XXX-XXXX` |
| `exemple@example.com` | votre courriel professionnel |

Puis supprimez la ligne `<div id="testbar" ...>...</div>` (bande jaune) et la ligne `<meta name="robots" content="noindex,nofollow">`.
Le formulaire WhatsApp lit le numéro dans le premier lien `wa.me` de la page: il suit automatiquement.
