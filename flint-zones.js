/* ═══════════════════════════════════════════════════════════════════════════
   flint-zones.js — LES ZONES CARDIAQUES, ET RIEN D'AUTRE

   Sorti d'index.html le 3 septembre 2026, sur ordre du cliquet de découpage :
   « le code neuf a un metier : il va dans un fichier flint-<metier>.js, pas
   ici ». Le fichier vivait à DEUX lignes de son plafond (37 498 / 37 500) et
   trois constructions avaient déjà échoué dans la journée pour cette seule
   raison, alors qu'aucune n'avait d'erreur de compilation. Ce déménagement
   rend trois cents lignes de marge à tout le monde.

   DÉMÉNAGEMENT PUR : le code est repris À L'OCTET PRÈS, indentation comprise.
   Aucune ligne de logique n'a été touchée, et l'indentation de deux espaces
   — héritée de sa place d'origine — est CONSERVÉE À DESSEIN : cinq bancs
   prélèvent ces fonctions par leur amorce avec un `indexOf` littéral, espaces
   de tête compris, et les redresser les aurait tous cassés pour un gain
   cosmétique.

   ⚠️ ET AUCUNE AMORCE N'EST RECOPIÉE DANS CE COMMENTAIRE. La première version
   de cet en-tête en citait une en exemple, entre guillemets : les bancs l'ont
   trouvée AVANT la vraie définition, ont prélevé une phrase française et sont
   morts sur `SyntaxError`. `flint-unites.js` porte l'avertissement depuis la
   v2161 — « un commentaire qui cite l'en-tête d'une fonction du moteur la
   casse tout autant qu'une redéfinition » — et onze bancs étaient tombés d'un
   coup ce jour-là. Douze avec celui-ci.

   CE QUI EST ICI : les bornes par défaut, la règle de Karvonen, la médiane de
   repos qui les nourrit, la révision, la porte manuelle, le gel par jour et le
   classement d'un battement.

   CE QUI N'Y EST PAS, et c'est volontaire : `flZonesJour`, qui compte le TEMPS
   passé dans chaque zone d'une journée. Elle lit la courbe d'éveil et le
   podomètre — c'est le métier de l'activité, pas celui des bornes.

   DÉPENDANCES, toutes résolues AU GESTE comme partout dans le corpus :
   `flFcMax`, `flFcRepos` (window, index.html) et `tk` (const global partagé
   entre scripts classiques — le même idiome que `tmin` dans flint-unites.js).
   Rien n'est appelé au chargement, donc l'ordre des balises n'a pas d'effet.
   ═══════════════════════════════════════════════════════════════════════════ */

  /* ═══ v1558 — LES ZONES CARDIAQUES EN BPM ABSOLUS ═════════════════════════
     Bornes fixees par Dino (16 aout) :
         Z0 < 106 · Z1 106-133 · Z2 134-147 · Z3 148-161 · Z4 162-175 · Z5 >= 176
     UNE SEULE SOURCE. Avant, quatre decoupages coexistaient : %FCmax dans
     flZonesOf (50/60/70/80/90), reserve cardiaque dans flZonesJour et l effort
     de seance (40/60/70/80/90), et DEUX tables d affichage codees en dur
     (FLEFF_Z : 118/143/156/168/181 ; ZONE_DEF : 107/135/149/163/176). Le meme
     battement pouvait donc changer de zone selon l ecran qui le regardait.
     Tous lisent desormais ces bornes-ci. `DB.zonesBpm` permet de les ajuster
     sans code (tableau de 5 bornes basses, Z1 a Z5).
     ⚠️ L effort (Banister, PASSATION-CALIBRATION.md) a ete calibre sur les
     anciennes bandes en reserve : ses scores bougent legerement avec ce
     redecoupage — assume, c est la demande. */
  /* ═══════════════════════════════════════════════════════════════════════
     v1877 — LES ZONES DEVIENNENT CELLES DU CORPS QUI LES PORTE
     ═══════════════════════════════════════════════════════════════════════

     CE QUI NE VA PAS AVEC DES BORNES FIXES, et ce n'est pas une nuance.
     Un pourcentage de FC max ne corrige que par le haut : deux personnes de
     même maximale, l'une au repos à 45 et l'autre à 70, n'ont pas la même
     réserve et ne fournissent pas le même effort au même battement. Mesuré sur
     les bornes de la v1558, posées à l'œil sur le corps de Dino :

         Dino, 21 ans, repos 48   →  40 · 60 · 69 · 79 · 88 % de SA réserve  ✅
         30 ans, repos 55         →  39 · 60 · 70 · 81 · 92 %
         coureur 35 ans, repos 40 →  46 · 65 · 75 · 85 · 94 %
         50 ans, repos 65         →  38 · 64 · 77 · 90 · 103 %
         60 ans, repos 70         →  38 · 67 · 81 · 96 · 110 %

     Lire la dernière ligne : à 60 ans, la Z5 de la v1558 commence AU-DELÀ de
     la fréquence maximale. Elle est inatteignable, et la Z4 presque. L'effort
     de cette personne serait écrasé toutes les semaines, sans qu'elle sache
     pourquoi.

     ET LES DEUX SEXAGÉNAIRES DE DINO — celui qui court tous les jours et
     l'autre — se séparent tout seuls ici, parce que la réserve les sépare : le
     coureur a un repos bas (grande réserve, zones étirées) et une pointe
     mesurée qui dépasse la formule de l'âge. Aucune règle spéciale à écrire.

     LA MÉTHODE : KARVONEN (1957), la réserve cardiaque, 40/60/70/80/90 %.
     C'est celle de WHOOP, contre qui l'effort de FLINT est étalonné. Et sur le
     corps de Dino elle rend 106 · 135 · 150 · 164 · 178 — soit ses bornes
     actuelles à DEUX battements près. Le passage ne lui coûte donc rien, et
     c'est ce qui rend ce chantier sûr : il ne déplace pas la référence sur
     laquelle l'étalonnage a été fait.

     ⚠️ CE QUE ÇA NE RÉSOUT PAS, et il faut le dire : même en réserve, la
     correspondance entre pourcentage et seuil physiologique varie d'une
     personne à l'autre — un coureur à 85 % peut être sous son premier seuil
     quand un autre est déjà au-dessus du second. Seul un test en laboratoire
     tranche. C'est pour ça que la porte manuelle existe et n'est pas un
     ornement. */
  window.flZonesDefaut=function(){return [106,134,148,162,176];};

  /* La règle pure : cinq bornes basses depuis une maximale et un repos.
     Rien ne s'écrit ici, rien ne se lit d'ailleurs — un banc la rejoue seule. */
  window.flZonesDeReserve=function(fcMax,fcRepos){
   var m=+fcMax,r=+fcRepos;
   if(!(m>0)||!(r>0))return null;
   var R=m-r;
   /* Une réserve absurde ne produit pas de zones : c'est la même garde que
      `flZonesJour` applique depuis toujours, au même seuil, pour la même
      raison — sous 40 battements d'amplitude, le découpage n'a plus de sens. */
   if(R<=40)return null;
   return [0.40,0.60,0.70,0.80,0.90].map(function(p){return Math.round(r+R*p);});
  };

  /* ═══ LES BORNES DE L'EFFORT, EN RÉSERVE ET NON EN ABSOLU — 7 sept. 2026 ═══

     LA RAMPE DES CALORIES (`flCaloriesDetail`, passe 1) monte du plancher au
     seuil : sous le plancher rien n'est de l'activité, au seuil tout l'est.
     Ces deux bornes étaient ABSOLUES — « repos + 10 battements » et « 60 % de
     la fréquence maximale » — et c'est là que le corps entrait dans la formule
     par la mauvaise porte.

     MESURÉ SUR LES HUIT CORPS DU BANC (`outils/karvonen-equite.js`) : rapporté
     à la réserve de chacun, le seuil tombe entre 32,0 % (homme de 68 ans) et
     49,5 % (athlète d'endurance) — dix-sept points d'amplitude — et la bande où
     la rampe s'applique va de 20 à 64 battements, un rapport de 3,14. À EFFORT
     RELATIF ÉGAL, c'est-à-dire pour la même journée décrite en pourcentage de
     la réserve de chacun, le crédit rendu variait de 3,65× d'un corps à
     l'autre. L'homme de 68 ans passait « effort plein » à 32 % de sa réserve —
     de la marche tranquille payée au tarif d'une séance.

     KARVONEN : la position entre le repos et la maximale. Les mêmes deux bornes
     y sont exprimées, et l'inéquité tombe de 3,65× à 1,64× — sous le seuil de 2
     que le banc des corps virtuels exige déjà des autres formules.

     ⚠️ LES DEUX NOMBRES NE SONT PAS CHOISIS, ILS SONT REPRIS. 7,0 % et 46,8 %
     sont EXACTEMENT la position qu'occupaient « repos + 10 » et « 60 % de la
     FC max » chez le corps témoin. Le chantier porte sur l'ÉQUITÉ, pas sur le
     niveau : le calibrage de la rampe contre WHOOP (29 août) survit intact, et
     sur les dix-neuf journées réelles de Dino l'écart bouge de 225 à 230 kcal —
     cinq kilocalories, la neutralité qu'on cherchait. Prendre un autre nombre
     aurait été recalibrer en douce. Détail : CHANTIER-KARVONEN.md.

     SANS REPOS MESURÉ, ON REND `null` et l'appelant garde ses bornes absolues :
     on ne devine pas une réserve. Même garde que `flZonesDeReserve` pour une
     réserve absurde — sous 40 battements d'amplitude, la division n'a plus de
     sens et rendrait des bornes fantaisistes. */
  window.flRampeBornes=function(fcMax,fcRepos){
   var m=+fcMax,r=+fcRepos;
   if(!(m>0)||!(r>0))return null;
   var R=m-r;
   if(R<=40)return null;
   return {bas:r+0.070*R, seuil:r+0.468*R, reserve:R};
  };

  /* ═══ LA FC DE REPOS QUI SERT AUX ZONES N'EST PAS CELLE DE CETTE NUIT ══════
     MESURÉ SUR LES 25 NUITS DE DINO : d'une nuit à l'autre, sa fréquence de
     repos saute de 2 battements en médiane et jusqu'à SIX. Des zones assises
     dessus bougeraient donc de six battements du jour au lendemain — exactement
     ce que Dino refuse.
     Sur une médiane glissante de trente nuits, la même série ne bouge JAMAIS de
     plus d'UN battement, et son amplitude totale sur le mois fait trois.
     La stabilité ne vient pas d'un verrou posé après coup : elle vient de la
     mesure qu'on choisit. Le verrou (la révision, plus bas) n'est que la
     ceinture.
     ON REND AUSSI LA DISPERSION, parce que c'est elle qui dira plus bas ce
     qu'est un vrai mouvement et ce qui n'est que du bruit. */
  window.flFcReposStable=function(n){
   n=n||30;
   var v=[],i;
   for(i=0;i<n;i++){
    try{var r=flFcRepos(tk(-i)); if(r&&r.v>25&&r.v<120&&(r.src==='nuit'||r.src==='courbe'))v.push(r.v);}catch(e){}   /* 28 sept. 2026 — UNE NUIT DE CE JOUR-LÀ. Le repli « récente » recopie la dernière nuit sur chaque jour vide : deux nuits valaient « 30 nuits », et les zones se posaient pour un mois sur deux mesures (C2) (AUDIT-NOUVEAUX-PROFILS-28-SEPT.md) */
   }
   /* Sous sept nuits, une médiane ne mesure plus une habitude, elle mesure la
      semaine qu'on vient de passer. On préfère ne rien dire. */
   if(v.length<7)return null;
   var t=v.slice().sort(function(a,b){return a-b;});
   var med=t[t.length>>1];
   var moy=v.reduce(function(a,b){return a+b;},0)/v.length;
   var ec=Math.sqrt(v.reduce(function(a,b){return a+(b-moy)*(b-moy);},0)/v.length);
   return {v:med, nuits:v.length, dispersion:Math.round(ec*10)/10};
  };

  /* ═══ QUAND LES ZONES ONT-ELLES LE DROIT DE BOUGER ? ═══════════════════════
     Dino : « suffisamment intelligent pour ne pas bugger ni changer tous les
     jours ». Trois règles, et aucune n'est un délai posé au hasard.

     1 · UNE POINTE MESURÉE PLUS HAUTE PASSE TOUT DE SUITE. C'est un FAIT neuf,
         pas une dérive : le cœur a réellement atteint ce battement pendant une
         séance reconnue (`flFcMaxObservee` et ses quatre gardes). Et il est
         MONOTONE — une maximale observée ne redescend jamais, donc ce chemin ne
         peut pas osciller. C'est ce que fait Garmin, et c'est le bon moment :
         apprendre qu'on est monté à 188 doit servir le jour même.

     2 · LE RESTE ATTEND TRENTE JOURS. La condition physique se déplace à
         l'échelle des semaines, pas des nuits. WHOOP réajuste une fois par
         mois, pour cette raison-là. Une révision plus fréquente ne mesurerait
         que le bruit de la mesure.

     3 · ET IL FAUT QUE LE MOUVEMENT DÉPASSE LE BRUIT. Le seuil n'est pas
         choisi : c'est la DISPERSION de la fréquence de repos de la personne,
         mesurée sur ses propres nuits (2 battements chez Dino). Une borne qui
         se déplace de moins que le tremblement du signal qui la produit ne
         s'est pas déplacée, elle a frémi. Chez quelqu'un de plus régulier le
         seuil se resserre tout seul ; chez quelqu'un de plus instable il
         s'élargit. Le plancher d'un battement existe pour que le seuil ne
         puisse jamais tomber à zéro et laisser passer n'importe quoi.

     LE RÉSULTAT, dit simplement : les zones se posent une fois, montent le jour
     où le cœur prouve qu'il monte plus haut, et sinon ne bronchent pas d'un
     mois sur l'autre. */
  window.flZonesReglage=function(){try{
   /* ⚠️ LES TRENTE JOURS VIVENT DANS LA FONCTION, et c'est une leçon payée :
      une constante posée juste au-dessus tombe HORS du bloc que les bancs
      extraient. La fonction part alors dans son propre `catch` et rend une
      réponse polie — ici « bornes par défaut » — sans que rien ne le signale.
      Une règle qui dépend d'une valeur qu'on peut lui retirer n'est pas une
      règle, c'est une coïncidence de portée. */
   var _ZONES_REVISION_JOURS=30;
   /* LA MAIN PASSE DEVANT TOUT, ET NE SE FAIT JAMAIS RÉVISER. Quelqu'un qui a
      fait un vrai test d'effort en sait plus que nous ; on ne va pas corriger
      son laboratoire avec notre estimation. */
   var man=null; try{man=DB.get('zonesBpm',null);}catch(e){}
   if(Array.isArray(man)&&man.length===5)
    return {bornes:man.map(Number), source:'manuelles'};

   var reg=null; try{reg=DB.get('zonesReglage',null);}catch(e){}
   var fm=null; try{fm=flFcMax();}catch(e){}
   var rp=null; try{rp=flFcReposStable();}catch(e){}
   var cand=(fm&&rp)?flZonesDeReserve(fm.v,rp.v):null;

   /* Rien à calculer : on garde ce qui est déjà posé, sinon les bornes
      historiques. Une absence de mesure ne vide pas l'écran. */
   if(!cand){
    if(reg&&reg.bornes&&reg.bornes.length===5)
     return {bornes:reg.bornes,source:reg.source||'personnelles',
             fcMax:reg.fcMax,fcMaxSrc:reg.fcMaxSrc,fcRepos:reg.fcRepos,
             nuits:reg.nuits,pose:reg.pose,revu:reg.revu};

    /* ═══ v2183 — LA PREMIÈRE SEMAINE NE DONNE PLUS LES BORNES D'UN AUTRE ═══
       Sous sept nuits, `flZonesDefaut()` reprenait la main : les bornes d'UN
       corps (27 ans, 47 de repos, max 189). Mesuré sur huit corps — femme de
       52 ans et homme de 68 ans, maximale 160 : la Z4 commence à 162 et la Z5
       à 176, DEUX ZONES SUR CINQ hors d'atteinte une semaine durant.
       Deux échelons de plus, et aucun n'invente une mesure : la réserve des
       nuits déjà portées (`provisoires` — sa mesure, pas encore stable), puis
       50/60/70/80/90 % de SA maximale déduite de l'âge (`maximale`, toutes les
       bornes atteignables par construction). Le seuil de sept ne bouge pas, et
       rien ne se persiste ici : ce sont des états d'attente.
       Le pourquoi de chaque choix, et les nombres : CHANTIER-PREMIERE-SEMAINE.md §1 */
    if(fm&&fm.v>0){
     /* UNE SEULE NUIT SUFFIT ICI, et c'est mesuré : sur la journée épinglée
        du 23 août, la réserve d'UNE nuit rend un effort de 12,3 contre 12,5
        pour la série stable, quand le pourcentage de la maximale rend 13,8. */
     var _pv=[],_i;
     for(_i=0;_i<30;_i++){
      try{var _r1=flFcRepos(tk(-_i)); if(_r1&&_r1.v>25&&_r1.v<120&&(_r1.src==='nuit'||_r1.src==='courbe'))_pv.push(_r1.v);}catch(e){}   /* 28 sept. 2026 — des NUITS, comme la médiane stable plus haut : sans ce filtre, neuf jours portés seulement le jour comptaient « 11 nuits » et un repos de 67 au lieu de 48 (relecture adversariale, R5) */
     }
     if(_pv.length){
      var _t1=_pv.slice().sort(function(a,b){return a-b;});
      var _prov=flZonesDeReserve(fm.v,_t1[_t1.length>>1]);
      if(_prov)return {bornes:_prov,source:'provisoires',
                       fcMax:fm.v,fcMaxSrc:fm.src,fcRepos:_t1[_t1.length>>1],
                       nuits:_pv.length};
     }
     /* La réserve a pu être refusée pour amplitude absurde (< 40 battements) :
        le pourcentage de la maximale, lui, reste défini. */
     /* 7 déc. 2026 — ET JAMAIS SOUS LE REPOS. Âgé ou repos élevé, la réserve
        tombe sous 40 battements et le pourcentage de la maximale posait les
        zones 1 à 3 SOUS la fréquence de repos (85 ans, repos 95 : 66/79/92) —
        180 profils sur 996 au banc. Quand le repos est connu, chaque borne est
        au moins 5 battements au-dessus de la précédente, la première 5 au-dessus
        du repos ; et une réserve de 40 battements ou moins rend des zones « à
        confirmer » (`aConfirmer`) : l'écran ne doit pas les présenter comme
        mesurées (AUDIT-TOUS-LES-CORPS-7-dec.md, 7). */
     var _bx=[0.50,0.60,0.70,0.80,0.90].map(function(q){return Math.round(fm.v*q);}),
         _rv=(rp&&rp.v>0)?rp.v:(_pv.length?_pv.slice().sort(function(a,b){return a-b;})[_pv.length>>1]:null),
         _rz={bornes:_bx, source:'maximale', fcMax:fm.v, fcMaxSrc:fm.src};
     if(_rv>0){for(_i=0;_i<5;_i++)_bx[_i]=Math.max(_bx[_i],(_i?_bx[_i-1]:_rv)+5); _rz.fcRepos=_rv; if(fm.v-_rv<=40)_rz.aConfirmer=true;}
     return _rz;
    }
    return {bornes:flZonesDefaut(),source:'defaut'};
   }

   var now=Date.now();
   var neuf={bornes:cand, source:'personnelles',
             fcMax:fm.v, fcMaxSrc:fm.src, fcRepos:rp.v,
             nuits:rp.nuits, dispersion:rp.dispersion,
             pose:(reg&&reg.pose)||now, revu:now};

   if(!reg||!reg.bornes||reg.bornes.length!==5){
    try{DB.set('zonesReglage',neuf);}catch(e){}
    return neuf;
   }

   /* 1 · la pointe mesurée a monté → tout de suite */
   var _fs=String(fm.src||''), montee=(fm.v>(+reg.fcMax||0))||(_fs!==String(reg.fcMaxSrc||''))||(_fs==='mesurée'&&fm.v!==+reg.fcMax)||(/^estimée/.test(_fs)&&Math.abs(fm.v-(+reg.fcMax||0))>=3);   /* 28 sept. 2026 — une maximale SAISIE plus basse, un sexe ou une naissance corrigés attendaient trente jours : 14 bpm de trop en zone 5 (C4). Un anniversaire (0,7 bpm) ne déclenche rien */
   /* 2 · sinon, trente jours */
   var age=(now-(+reg.revu||0))/86400000;
   /* 3 · et un mouvement qui dépasse le bruit */
   var bruit=Math.max(1,Math.round(rp.dispersion||1));
   var bouge=0,i;
   for(i=0;i<5;i++)if(Math.abs(cand[i]-reg.bornes[i])>=bruit)bouge++;

   if(montee||(age>=_ZONES_REVISION_JOURS&&bouge>0)){
    try{DB.set('zonesReglage',neuf);}catch(e){} if(montee)try{localStorage.removeItem('zonesJour_'+tk(0));}catch(e){}
    return neuf;
   }
   return {bornes:reg.bornes,source:reg.source||'personnelles',
           fcMax:reg.fcMax,fcMaxSrc:reg.fcMaxSrc,fcRepos:reg.fcRepos,
           nuits:reg.nuits,pose:reg.pose,revu:reg.revu};
  }catch(e){return {bornes:flZonesDefaut(),source:'defaut'};}};

  /* ═══ ET LES ZONES D'UN JOUR PASSÉ NE CHANGENT PLUS JAMAIS ════════════════
     C'est la règle de la maison depuis la v1463 — « un score déjà vu ne change
     plus jamais » — et c'est ce qui rend ce chantier possible sans réécrire
     l'histoire. Les bornes d'une journée se figent avec elle, exactement comme
     `besoinJour_` fige le besoin de sommeil.

     ⚠️ UN JOUR D'AVANT LA POSE GARDE LES BORNES HISTORIQUES. On ne lui applique
     pas les zones d'aujourd'hui : ce n'est pas avec elles qu'il a été calculé.
     Sans cette ligne, tout l'historique d'effort se recalculerait au premier
     lancement de cette version. */
  window.flZonesBpm=function(k){
   k=k||tk(window.flDayOff||0);
   try{
    var fige=DB.get('zonesJour_'+k,null);
    if(Array.isArray(fige)&&fige.length===5)return fige.map(Number);
   }catch(e){}
   var reg=flZonesReglage();
   /* Le jour courant et les jours à venir se figent ; un jour passé se contente
      de lire, et à défaut rend les bornes qui avaient cours. */
   var _auj=tk(0);
   if(k===_auj){
    if(reg.source!=='defaut')try{DB.set('zonesJour_'+k,reg.bornes);}catch(e){}   /* 28 sept. 2026 — les bornes de référence ne se figent pas : le jour de l installation, l accueil se calcule AVANT que l âge soit écrit, et le jour 0 gardait les zones d un autre corps (C3) */
    return reg.bornes;
   }
   if(reg.source==='manuelles')return reg.bornes;
   if(reg.pose){
    try{
     var q=String(k).split('-');
     var t=new Date(+q[0],+q[1]-1,+q[2],23,59,59).getTime();
     if(t<reg.pose)return flZonesDefaut();
    }catch(e){}
   }
   return reg.bornes;
  };
  /* ═══ v1882 — LA PORTE MANUELLE, DEPUIS LES RÉGLAGES ══════════════════════
     `DB.zonesBpm` existait depuis la v1558 comme échappatoire documentée, sans
     aucun écran pour l'atteindre. Elle en a un.

     POURQUOI ELLE N'EST PAS UN ORNEMENT. Même exprimée en réserve, la
     correspondance entre un pourcentage et un vrai seuil physiologique varie
     d'une personne à l'autre : un coureur à 85 % peut être sous son premier
     seuil quand un autre est déjà au-dessus du second. Seul un test en
     laboratoire tranche, et quelqu'un qui en a fait un en sait plus que nous.
     On ne corrige pas son laboratoire avec notre estimation.

     ⚠️ ON DÉGÈLE LE JOUR COURANT, sinon la saisie ne prendrait effet que demain.
     On ne touche à AUCUN jour passé : leurs bornes sont figées et le restent —
     c'est la règle qui protège les scores déjà vus. */
  window.flZonesPoserManuelles=function(b){try{
   if(!Array.isArray(b)||b.length!==5)return false;
   var v=b.map(function(x){return Math.round(+x);});
   for(var i=0;i<5;i++){
    if(!(v[i]>=60&&v[i]<=230))return false;
    if(i&&v[i]<=v[i-1])return false;      /* strictement croissantes */
   }
   DB.set('zonesBpm',v);
   try{localStorage.removeItem('zonesJour_'+tk(0));}catch(e){}
   return true;
  }catch(e){return false;}};

  /* Revenir au calcul. Même dégel, même refus de toucher au passé. */
  window.flZonesEffacerManuelles=function(){try{
   try{localStorage.removeItem('zonesBpm');}catch(e){}
   try{localStorage.removeItem('zonesJour_'+tk(0));}catch(e){}
   return true;
  }catch(e){return false;}};

  /* La zone (0-5) qui contient ce battement, AVEC les bornes de son jour. */
  /* ═══ v1969 — LES BORNES PEUVENT ÊTRE PASSÉES, ET C'EST TOUT ═════════════
     LA RÈGLE NE CHANGE PAS. C'est la même comparaison, le même découpage, le
     même unique juge des zones. Ce qui change, c'est qu'un appelant qui les a
     DÉJÀ lues peut les donner au lieu de les faire relire.

     POURQUOI. Mesuré le 27 août sur la base réelle de Dino, en rejouant la fin
     d'une activité : `flAccueilData` faisait 26 154 lectures de base, dont
     9 666 sur `profile` et 4 810 sur `zonesBpm`. La pile disait toujours la
     même chose — `flZonesOf` classe chaque point de chaque journée, et chaque
     point redemandait les bornes du jour, qui sont pourtant les mêmes pour
     tous les points de ce jour.

     ⚠️ CE N'EST PAS UNE MÉMOIRE. Rien n'est gardé entre deux appels, donc rien
     ne peut se périmer : c'est la maison qui a déjà payé un cache resservant
     une nuit corrigée (v1414). Ici les bornes sont lues une fois PAR BOUCLE,
     par la même fonction qu'avant, et jetées avec elle. */
  /* ⚠️ ET LE REPLI EST VOLONTAIRE, PAS UNE POLITESSE. Si les bornes ne sont pas
     fournies, cette fonction les lit elle-même — c'est EXACTEMENT le
     comportement d'avant : même règle, même résultat, seulement plus de
     lectures. Ce n'est donc pas un `catch` qui avale une panne, c'est un chemin
     complet. Les appelants les passent quand ils les ont déjà, et quatre bancs
     prélèvent ces boucles sans fournir `flZonesBpm` : chez eux le repli joue,
     et ils mesurent la même chose qu'avant. */
  window.flZoneDeBpm=function(bpm,k,B){B=B||flZonesBpm(k);
   for(var i=4;i>=0;i--)if(bpm>=B[i])return i+1;
   return 0;};

  /* ═══ 27 oct. 2026 — LE SEUIL D'EFFORT DU MODE SPORT AUTOMATIQUE ══════════
     Le natif allume le mode sport du bracelet quand le pouls reste au-dessus
     de ce seuil deux minutes (ArmementEffort.swift). Ce seuil est le BAS DE TA
     ZONE 1 — la frontière que la détection des séances (`detectSessions`) et
     les zones affichées partagent déjà : un effort, c'est ce qui entre dans la
     première zone. Il part au natif à chaque connexion du bracelet (le routeur
     `flintNative('status')`), et seulement quand il change. Rend le seuil
     envoyé, ou null. Banc : test-seuil-effort.js.

     29 oct. 2026 (v2983) — DEUX SEUILS DE PLUS, LUS DANS LES MÊMES ZONES. Allumer à
     repos + 50 % de la réserve (le milieu de la zone 1), éteindre sous repos + 35 %.
     Les bornes 1 et 2 sont repos + 40 % et + 60 % : leur écart vaut 20 % de la réserve,
     d'où les deux seuils sans relire ni le repos ni la maximale — et des zones posées à
     la main donnent des seuils à leur image. Écart absurde (< 8 ou > 60 bpm) : +15 et
     −8 autour du bas de la zone 1. */
  window.flSeuilsEffort=function(z){
   if(!z||!(z[0]>=60&&z[0]<=220))return null;
   var s=Math.round(z[0]), d=(+z[1])-(+z[0]), e, o;
   if(d>=8&&d<=60){e=Math.round(z[0]+d*0.5);o=Math.round(z[0]-d*0.25);}
   else{e=s+15;o=s-8;}
   return {bpm:s,entree:Math.max(s,Math.min(220,e)),sortie:Math.max(60,Math.min(s,o))};
  };
  window.flEnvoyerSeuilEffort=function(){try{
   var z=(typeof window.flZonesBpm==='function')?window.flZonesBpm(tk()):null;
   var S=window.flSeuilsEffort(z);
   /* 10 DÉC. 2026 — QUE DU MANUEL (flint-porte.js). Le mode sport automatique
      s'allumait sur le faux pouls du bracelet au repos (Jessica : 5 LED en
      continu, sans séance). L'app 1.6 n'a pas d'interrupteur : on lui donne un
      seuil que personne n'atteint, 220 à l'allumage comme à l'extinction. Elle
      ne s'allume plus ; allumée, elle rend le quotidien après 10 min ; le Stop
      d'une séance lancée à la main éteint tout de suite (pouls frais < 220). */
   if(typeof window.flDetectionAutoCoupee==='function'&&window.flDetectionAutoCoupee())S={bpm:220,entree:220,sortie:220};
   if(!S)return null;
   var cle=S.bpm+'/'+S.entree+'/'+S.sortie;
   var h=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.flint;
   if(h&&cle!==window._flSeuilEffortEnvoye){h.postMessage({cmd:'seuilEffort',bpm:S.bpm,entree:S.entree,sortie:S.sortie});window._flSeuilEffortEnvoye=cle;}
   return S.bpm;
  }catch(e){return null;}};

/* ═══ 12 déc. 2026 — « CHAQUE CORPS » : LA FC MAX APPREND AUSSI HORS SÉANCE ═══════════════════════════
   Dino : chaque seuil doit venir de la personne. Louis : « l'effort monte vite, ma FC repos est haute ».
   Depuis le 10 déc., la détection automatique est coupée : sans séance lancée à la main, `_flFcMaxObserveeCalc`
   ne lisait plus aucun pic, et la FC max restait celle de l'âge pour toujours. Le cercle existait déjà avant :
   la séance se reconnaissait avec un seuil… tiré de la FC max.
   On lit donc AUSSI un effort SOUTENU n'importe où dans la journée éveillée (`flPtsEveil`), avec trois
   verrous contre le faux pouls ×2 du bracelet (3, 7, 8 déc. : 52 → 104, 97 → 148, toujours par un SAUT) :
     · tenu 3 minutes (le plus bas des 3 minutes, pas une pointe), et au moins 120 ;
     · une MONTÉE VISIBLE : en remontant le temps, sans trou de plus de 5 min ni saut de plus de 35 bpm d'un
       point au suivant, on retrouve le cœur sous 110 dans les 45 minutes ;
     · rien ne change sous l'estimation de l'âge (un pic reste un PLANCHER), et au-delà de l'estimation + 15
       il faut toujours une deuxième journée à 5 bpm près (`flFcMaxRetenue`).
   Rend le niveau tenu le plus haut de la journée, ou 0. Banc : tests/test-fc-max-apprise.js. */
window.flPicSoutenu = function (pts) {
  try {
    var l = (pts || []).filter(function (x) { return x && isFinite(x[0]) && isFinite(x[1]); })
      .sort(function (x, y) { return x[0] - y[0]; });
    var meil = 0;
    for (var i = 0; i < l.length; i++) {
      var t0 = l[i][0], mn = Infinity, n = 0, j = i, saut = false;
      while (j < l.length && l[j][0] < t0 + 3) {
        mn = Math.min(mn, l[j][1]);
        if (j > i && Math.abs(l[j][1] - l[j - 1][1]) > 35) saut = true;
        n++; j++;
      }
      if (n < 3 || saut || mn < 120 || mn <= meil) continue;
      var q = i, monte = false;
      while (q > 0) {
        if (l[q][0] - l[q - 1][0] > 5 || Math.abs(l[q][1] - l[q - 1][1]) > 35 || t0 - l[q - 1][0] > 45) break;
        if (l[q - 1][1] < 110) { monte = true; break; }
        q--;
      }
      if (monte) meil = mn;
    }
    return Math.round(meil);
  } catch (e) { return 0; }
};

/* ═══ 15 déc. 2026 — L'EFFORT DU JOUR A TOUJOURS UN MINIMUM, MÊME SANS SÉANCE LANCÉE ═══════════════════
   Félix (1.6.1), 15 déc. vers 17 h : « mon effort est à 0, je n'ai pas lancé de séance ; avant j'avais
   3,8, 4,5, 4,3 ». Dino : « il faut un minimum d'effort toujours » — comme WHOOP, une journée normale
   sans sport vaut environ 4-5 sur 20, « parce que tu bouges, parce que t'as une augmentation ».
   LA CAUSE : `flZonesJour` ne comptait la zone 0 QUE dans une séance (v1215, `dansUneSeance`). Hors
   séance, seules les minutes au-dessus du bas de la zone 1 (repos + 40 % de la réserve) entraient ;
   depuis que la détection automatique est coupée (10 déc.), plus aucune séance ne s'ouvre seule, et
   une journée calme qui ne passe jamais la zone 1 valait EXACTEMENT 0,0 (v3144 à v3148, même chiffre).
   LA RÈGLE : hors séance, une minute SOUS la zone 1 compte selon ce que le cœur est monté au-dessus du
   repos — q = (pouls − repos) / (bas de zone 1 − repos), borné à [0, 1], AU CARRÉ — et pèse le quart
   du poids calibré de la zone 0 (`FL_EFFORT_VIE_PART`, lu par `flEffortDeMinutes`). Assis près du
   repos, presque rien ; debout, en marche, un peu. Le défaut de la v1061 (quatorze heures assis = 14,8
   sur 20) ne revient pas : au banc, une journée à 72-92 donne 3,8 à 17 h et 5,2 à 23 h, couchée à 56-62 0,5.
   CE QUI NE BOUGE PAS : les six poids calibrés (`FL_POIDS_ZONE`), l'effort d'une séance
   (`flEffortSeance` n'a pas de `vie`), les minutes par zone affichées, la nuit (`flPtsEveil` part du
   réveil) — et un jour d'avant `FL_EFFORT_VIE_DEPUIS` : un score déjà vu ne change plus jamais.
   Rend la pondération d'un battement (0 à 1), ou null quand la règle ne s'applique pas à ce jour.
   Banc : tests/test-effort-sans-seance.js. */
window.FL_EFFORT_VIE_DEPUIS = '2026-12-15';
window.FL_EFFORT_VIE_PART = 0.25;
window.flVieCourante = function (k, repos, B) {
  try {
    var a = String(k || '').split('-'), d = String(window.FL_EFFORT_VIE_DEPUIS).split('-');
    if (a.length !== 3 || d.length !== 3) return null;
    var x = new Date(+a[0], +a[1] - 1, +a[2]).getTime(), y = new Date(+d[0], +d[1] - 1, +d[2]).getTime();   /* sur le calendrier, jamais en texte (« 2026-12-9 » > « 2026-12-15 ») */
    if (!(isFinite(x) && isFinite(y) && x >= y)) return null;
    var b1 = B ? +B[0] : NaN;
    if (!(repos > 0) || !(b1 > repos + 5)) return null;
    var L = b1 - repos;
    return function (bpm) { var q = (+bpm - repos) / L; if (!(q > 0)) return 0; if (q > 1) q = 1; return q * q; };
  } catch (e) { return null; }
};
