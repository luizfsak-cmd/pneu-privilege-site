/* Codes promo et cartes-cadeaux de Pneu Privilège.
   Une ligne par code. Modifiez ce fichier seulement (pas index.html), puis "Commit changes" sur GitHub.
   - Code en MAJUSCULES: lettres, chiffres, - et _.
   - pct = pourcentage de rabais sur les SERVICES (le déplacement n'est jamais rabaissé).
   - amt = montant fixe en CENTS (5000 = 50,00 $), pour une carte-cadeau.
   - until = dernière date valide, format 'AAAA-MM-JJ'.
   - steps = rabais cumulatifs, chacun avec sa propre date de fin (programme de recommandation).
   - max = plafond du pourcentage total (facultatif). */
window.PP_CODES={

  /* Nouveaux clients: 10 % sur les services. */
  BIENVENUE10:{pct:10},

  /* Programme de recommandation: 5 % par client recommandé qui a fait le service,
     valide 1 an à partir du service de ce client. Un code par client qui recommande.
     Ajoutez une ligne {pct:5,until:'AAAA-MM-JJ'} à chaque nouveau client recommandé.
     Exemple (désactivé, à copier et adapter):
  REF-MARIE:{steps:[
    {pct:5,until:'2027-03-15'},
    {pct:5,until:'2027-08-02'}
  ]},
  */

  /* Exemple carte-cadeau de 50 $ (désactivé):
  CADEAU-0001:{amt:5000,until:'2027-12-31'},
  */

};

/* Réseaux sociaux. Collez l'adresse complète (https://...) de chaque page; laissez '' tant qu'elle n'existe pas.
   Exemple: facebook:'https://www.facebook.com/votrepage' */
window.PP_SOCIAL={
  facebook:'',
  instagram:'',
  tiktok:''
};
