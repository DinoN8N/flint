/* Le metier de ce fichier : LE PORT DU BRACELET — le seul signal natif qui
   existe (les bits contact peau du protocole cardiaque BLE), note minute par
   minute, et sa lecture par nuit. Liaisons de script : `DB`, `tk`, `wGet` et
   `wSaveK` se lisent NUS (jamais window.* — garde-liaisons), comme
   flint-menage.js. Le banc : tests/test-porte.js, qui charge ce fichier en
   entier. Le routeur d'index.html appelle `flNoterSansContact` sur le status
   `nocontact` ; tout le reste vit ici.

   ═══ v2056 — LE CONTACT PEAU CESSAIT D'ÊTRE JETÉ ═══════════════════════════

   Le protocole cardiaque BLE standard porte deux bits dans CHAQUE trame : « la
   détection de contact existe » et « la peau est détectée ». Le pont natif les
   lit depuis toujours (FlintTestBand, flags 0x04/0x02) et émet
   `status: nocontact` quand la peau manque — et le moteur n'avait AUCUNE
   branche pour le recevoir : le seul signal NATIF de non-port mourait dans un
   journal, exactement comme le journal Bluetooth avant la v857.

   ON STOCKE LA MINUTE, RIEN DE PLUS. Pas de verdict, pas de fenêtre
   reconstruite, pas d'heuristique : le fait brut « à cette minute, trame
   cardiaque sans contact peau », horodaté, dédupliqué, dans la journée où il
   s'est produit. Les lecteurs décideront.

   ⚠️⚠️ ET SUR LE BRACELET DE DINO, IL NE VIT PAS DU TOUT (relevé le 31 août
   2026). Les bits contact voyagent dans la trame `0x2A37` du service cardiaque
   standard `180D`. Le dump GATT du dépôt dit `services de JCV8B ABFA63 :
   [FFF0,190E]` — pas de `180D`, donc aucune trame `0x2A37`, donc aucun bit :
   `flNoterSansContact` n'est JAMAIS appelée sur ce matériel. Ce n'est pas une
   raison de la retirer (toute montre exposant `180D` la fera vivre), c'en est
   une de ne rien bâtir dessus. Le détail et la façon de le revérifier sont
   dans INVENTAIRE-CAPTEURS.md.

   ⚠️ ET MÊME LÀ, CE SIGNAL NE VIT QU'EN DIRECT. Les trames à flags n'existent que pendant
   le streaming, app ouverte : la nuit, app fermée, il n'y a RIEN ici. La
   détection du non-port NOCTURNE reste un problème ouvert et documenté
   (INVENTAIRE-CAPTEURS.md) : sur 31 jours de la base de Dino, ZÉRO épisode
   réel de non-port — et 7,8 % des tranches PORTÉES passent sous 31 °C, donc un
   seuil de température inventé accuserait une tranche sur treize. Aucune
   heuristique n'est calibrable sans un exemple vrai ; on refuse d'en inventer
   une. Le protocole de calibration est écrit dans l'inventaire : un soir,
   bracelet posé deux heures en notant l'heure, et le seuil sera MESURÉ. */

window.flNoterSansContact=function(){try{
 var d=new Date(), mn=d.getHours()*60+d.getMinutes();
 var K=tk(), w=wGet(K);
 w.sansContact=w.sansContact||[];
 if(w.sansContact.indexOf(mn)<0){w.sansContact.push(mn);wSaveK(K);}
 return true;
}catch(e){return false;}};

/* LA PART DE LA NUIT SANS CONTACT PEAU, quand on la connaît.
   Rend null si la journée ne porte AUCUNE minute `sansContact` — ce qui est
   aujourd'hui le cas normal (le signal ne vit qu'en direct, cf. le pavé
   ci-dessus). Un null dit « on ne sait pas », JAMAIS « porté » : c'est la
   règle du cahier de Dino du 30 août — UNKNOWN ne devient jamais NORMAL. */
window.flPorteNuit=function(off){try{
 var K=tk(Math.min(0,off|0));
 var w=DB.get('watch_'+K,null);
 if(!w||!w.sansContact||!w.sansContact.length)return null;
 var n=w.night;
 if(!n||n.bedMin==null||n.wakeMin==null)return null;
 var b=n.bedMin,r=n.wakeMin;
 var duree=(r>=b)?(r-b):(1440-b+r);
 if(duree<=0)return null;
 var dedans=w.sansContact.filter(function(m){
   return (b<=r)?(m>=b&&m<=r):(m>=b||m<=r);
 }).length;
 return {minutesSansContact:dedans, dureeNuit:duree,
         part:Math.round(100*dedans/duree)/100};
}catch(e){return null;}};


/* ═══ v2057 — LE SILENCE DE LA MONTRE, ET CE QU ON A LE DROIT D EN DIRE ══════

   LE CAS. 30 aout 2026 : Sylvie retire son bracelet pour dormir. Aucun sommeil
   n est mesure, donc aucune frontiere ne tombe, et sa journee du 29 est encore
   ouverte le 30 a 14h51 — vingt-huit heures, deux jours de calories
   additionnes (3 362 kcal), l effort sature a 20/20, et le steak de la veille
   dans la frise d aujourd hui. Dino : « quand pas de bracelet, juste laisser un
   vide ».

   POURQUOI CE DEFAUT N EXISTE PAS CHEZ DINO. La regle « une journee va d un
   sommeil au suivant » (v1471) est nee de SA nuit blanche du 13 aout, bracelet
   au poignet. Elle repose sur une hypothese que personne n avait ecrite : une
   nuit finit toujours par etre mesuree. C est vrai pour qui porte son bracelet
   vingt-quatre heures sur vingt-quatre. C est faux pour tous les autres — et
   c est le premier ecran de l application qui se trompe.

   ⚠️ CE QUI SUIT NE DETECTE PAS LE NON-PORT, ET NE DOIT PAS SE LIRE AINSI.
   Le pave du haut de ce fichier a tranche la question et l inventaire la
   repete : le seul signal natif de port ne vit qu en direct, app ouverte, donc
   pas la nuit ; et aucune heuristique nocturne n est calibrable tant qu on n a
   pas un exemple positif (INVENTAIRE-CAPTEURS.md, « on refuse de l inventer »).
   Rien ici ne contredit ce refus, parce que rien ici ne prononce le mot
   NON-PORTE : on constate un SILENCE, et devant un silence on s ABSTIENT.
   « Je ne sais pas si tu as dormi, donc je ne prolonge pas ta journee » est un
   renoncement, pas un verdict — le meme que la journee logique tient depuis
   toujours sur les jours sans aucune trace. Le jour ou le contact peau vivra la
   nuit, `flPorteNuit` rendra le verdict VRAI et ceci restera dessous, en filet.

   ON NE MESURE PAS UN NOMBRE DE BATTEMENTS, ON MESURE UN TROU. Sylvie remet
   son bracelet a 09h02 : sa plage nocturne n est donc pas vide, et « aucun
   battement entre 21h et 10h » ne se serait jamais declenche. Ce qui la
   distingue d une nuit portee, c est la LONGUEUR DU SILENCE au milieu.

   LES DEUX CALIBRATIONS, ET IL FAUT DIRE LAQUELLE MANQUE.
     · Le cote NEGATIF est mesure, sur les trente jours de la base de Dino
       (releves/donnees-dino-2026-08-29.json) : plus grand trou dans la plage
       21h → 10h, douze nuits entre 3 et 8 minutes, 63 minutes le 7 aout, 180
       minutes le 3 aout — la pire jamais relevee ; et a l interieur des
       fenetres de nuit DECLAREES, le pire trou des trente jours est de DOUZE
       minutes. Le seuil est donc pose au-dessus de tout ce qu un poignet porte
       a jamais produit : aucune nuit de Dino ne peut disparaitre.
     · Le cote POSITIF — la signature d un bracelet reellement pose — n est PAS
       mesure : le cas de Sylvie est connu par ses captures d ecran, pas par une
       base. Ce lot garantit donc de ne pas ACCUSER a tort ; il ne garantit pas
       de tout attraper. Le protocole pour fermer ce trou tient en une soiree et
       il est ecrit dans INVENTAIRE-CAPTEURS.md.

   LA NUIT DU 26 AU 27 AOUT EST LA GARANTIE QUI REND CECI POSABLE. C est celle
   ou l application est morte de 22h06 a 09h01 (RAPPORT-LIEN-BRACELET-27-AOUT) :
   elle tient en QUATRE minutes de trou, parce que l historique de la montre
   comble au matin ce que le direct a manque. Une application endormie ne se
   confond donc pas avec un poignet nu — sans ce fait, ce garde serait dangereux.

   ET LA CONTRE-EPREUVE, PARTOUT : UN ZERO NE PROUVE RIEN TANT QUE LA MESURE N A
   PAS MONTRE QU ELLE SAIT RENDRE UN 1 (doctrine de `garde-pose.sh`, payee une
   journee entiere le 26 aout). Une base qui ne porte aucun battement — jamais
   synchronisee, journee importee, mode demo — ne prouve rien du tout : on ne
   conclut que si la montre a parle par ailleurs.

   Bancs : tests/test-jour-logique.js, cas 14 (les deux moities du cas : la nuit
   sans bracelet de Sylvie ET la nuit blanche PORTEE de Dino, qui appellent des
   reponses opposees) et cas 15 (les trois seuils ne peuvent pas diverger de
   ceux du moteur de sommeil). */

/* QUATRE HEURES. Ce n est pas un nombre de plus : c est
   `CLASSIF.dureeNuitEvidente` (flint-sommeil.js), le seuil qui dit deja
   ailleurs qu une periode de cette longueur EST une nuit a elle seule. Le sens
   se lit tout seul — si la montre s est tue assez longtemps pour qu une nuit
   entiere ait pu s y loger, on ne peut plus affirmer que personne n a dormi. */
var PORTE_TROU_NUIT=240;
/* Les heures ou l on cherche : `nuitDebutMin` et `nuitFinMin` du meme CLASSIF.
   Elles NE CLASSENT RIEN ici, elles disent OU regarder. On ne peut pas les
   demander au moteur — il n est pas injecte dans un navigateur nu ni dans les
   bancs, et une porte absente rendrait `undefined` sans un mot ; le cas 15 du
   banc verifie donc que les copies restent egales. */
var PORTE_NUIT_DEB=21*60, PORTE_NUIT_FIN=10*60;
/* En dessous, on ne conclut RIEN : c est la contre-epreuve ci-dessus. */
var PORTE_MESURE_MINI=10;
/* La meme profondeur que la journee logique : au-dela on consulte une archive. */
var PORTE_PROFONDEUR=30;

/* CE QUE LA MONTRE A MESURE DANS CETTE FENETRE ABSOLUE : combien de minutes, et
   surtout le plus long SILENCE. `watch_<K>.hr` porte des minutes de cadran ; on
   les ramene a un instant par le minuit local de leur cle, comme les six autres
   lecteurs de ce champ.
   LE TROU COMPTE LES DEUX BORDS — de l ouverture de la fenetre au premier
   battement, et du dernier a sa fermeture. Sans eux, un bracelet remis a 09h02
   apres une nuit entiere sur la table paraitrait avoir veille tout du long.
   ET UNE MINUTE `sansContact` N EST PAS UNE MESURE : quand le natif a vu la
   trame dire « pas de peau » (v2056), on la retire du compte au lieu de la
   croire. Le contact peau renforce ainsi le calcul sans qu on ait a lui
   inventer un seuil de part. */
/* LES JOURNEES DEJA LUES, LE TEMPS D UN ETAT DE BASE. Mesure du 30 aout sur la
   base de Dino : sans ce cache, juger trente nuits coutait 441 lectures de
   `watch_<K>` — donc 441 `JSON.parse` d objets de plusieurs dizaines de Ko dans
   le navigateur, la ou trente suffisent. Le CPU du calcul est negligeable
   (0,1 ms par jour) ; c est la RELECTURE qui coute, et l ouverture d un jour
   passe est deja le point douloureux de l app (chantier lenteur du 30 aout).
   Meme peremption que le reste : compteur d ecritures et nombre de cles. */
var _pnJour={}, _pnJourCle='';
function _porteMontre(K){
 var c=(window._flEcritures||0)+'|'+localStorage.length;
 if(c!==_pnJourCle){_pnJour={};_pnJourCle=c;}
 if(!(K in _pnJour))_pnJour[K]=DB.get('watch_'+K,null);
 return _pnJour[K];
}

window.flMesureDans=function(deb,fin){
 var out={n:0,trou:0,silence:0};
 try{
  if(!(fin>deb))return out;
  var vues={},min=[],t=deb-86400000,garde=0;
  for(;t<=fin+86400000&&garde<16;t+=43200000,garde++){
   var K=flCleLocaleDe(t,null); if(!K||vues[K])continue; vues[K]=1;
   var w=_porteMontre(K), L=(w&&w.hr&&w.hr.length)?w.hr:null;
   /* 11 nov. 2026 (v3075) — LE VOYAGE : le pouls d'une journée peut aussi vivre dans sa `suite` (après ses 24 h, vers
      l'Ouest) et dans `avant` (mis de côté à la bascule), et ses minutes d'APRÈS la bascule se comptent au décalage
      d'arrivée (`tz.bascule`, flint-fuseau.js). Sans cela la nuit dormie dans l'avion avait un « trou » de six heures
      et était refusée (« nuit sans mesure »). Une journée sans rien de tout cela : la boucle d'avant, à la lettre. */
   var Ls=(w&&w.suite&&w.suite.hr&&w.suite.hr.length)?w.suite.hr:null, La=(w&&w.avant&&w.avant.hr&&w.avant.hr.length)?w.avant.hr:null;
   if(!L&&!Ls&&!La)continue;
   var m0=flMinuitMsDe(K); if(m0==null||isNaN(m0))continue;
   var bs=(w.tz&&w.tz.bascule)||null, m0b=m0; if(bs){var pk=String(K).split('-');m0b=Date.UTC(+pk[0],+pk[1]-1,+pk[2])-bs.off*60000;}
   var nu={}; if(w.sansContact)for(var q=0;q<w.sansContact.length;q++)nu[w.sansContact[q]]=1;
   [L,Ls,La].forEach(function(Lx,rang){
    if(!Lx)return;
    for(var i=0;i<Lx.length;i++){
     var p=Lx[i]; if(!p||p[0]==null||p[1]==null||(rang===0&&nu[p[0]]))continue;
     var ms=((rang===0&&bs&&+p[0]>=bs.m)?m0b:m0)+(+p[0])*60000;
     if(ms>=deb&&ms<=fin)min.push(ms);
    }
   });
  }
  out.n=min.length;
  min.sort(function(a,b){return a-b;});
  var prec=deb, seuil=PORTE_TROU_NUIT*60000;
  for(var j=0;j<min.length;j++){
   if(min[j]-prec>out.trou)out.trou=min[j]-prec;
   if(min[j]-prec>=seuil)out.silence+=(min[j]-prec);   /* un silence assez long pour n etre plus un trou de mesure */
   prec=min[j];
  }
  if(fin-prec>out.trou)out.trou=fin-prec;
  if(fin-prec>=seuil)out.silence+=(fin-prec);
  out.trou=Math.round(out.trou/60000);
  out.silence=Math.round(out.silence/60000);
 }catch(e){}
 return out;
};

/* ═══ v2058 — LE METABOLISME NE SE DEPENSE PAS DANS UN TIROIR ════════════════

   Dino, 5 aout : il perd sa WHOOP et la retrouve en milieu de journee. Son
   export le montre noir sur blanc — cycle du 5 aout ouvert a MINUIT (pas au
   moment ou il la remet), sommeil et recuperation VIDES, et 1 045 kcal contre
   2 204 le lendemain. WHOOP n a rien compte pendant que la montre etait perdue,
   pas meme le metabolisme de base.

   FLINT faisait l inverse : `flCaloriesDetail` proratise le metabolisme sur le
   temps ECOULE depuis minuit, porte ou non. Les deux se defendent — « je ne
   montre que ce que j ai mesure » contre « ton corps brule meme sans bracelet »
   — et Dino a tranche pour la premiere : c est ce que le chiffre doit vouloir
   dire, et c est celui auquel il compare son autre poignet.

   ON NE DECOMPTE QUE LES SILENCES LONGS, ET C EST TOUT LE SOIN DE CETTE REGLE.
   Un decompte minute par minute retirerait a Dino le dixieme de sa journee : son
   bracelet mesure environ 1 300 minutes sur 1 440, le reste etant des trous de
   quelques minutes qui ne sont PAS des absences. On ne retire donc que les
   plages d au moins quatre heures — le meme seuil que la nuit muette, calibre
   sur les memes donnees : son plus grand silence de journee jamais releve est de
   180 minutes. Ses chiffres passes ne bougent pas d une calorie ; une demi-
   journee sans bracelet en perd la moitie.

   ET LA MEME CONTRE-EPREUVE : une journee sans aucun battement ne prouve rien
   (base importee, mode demo, bracelet jamais synchronise). On rend zero, et le
   metabolisme se compte comme avant. */
/* ═══ 1er oct. 2026 — LA MATIÈRE D'UNE NUIT FINIE AVANT MINUIT ════════════════

   L'insomnie du 30 sept. au 1er oct. : endormi à 22:32, la montre ferme ses
   pages à 23:49, éveillé ensuite jusqu'au milieu de la nuit. Cette nuit est
   rangée au 1er (flint-sommeil.js, « la nuit du soir appartient au
   lendemain ») avec des minutes NÉGATIVES (coucher −88, réveil −11).

   SA MATIÈRE N'EST PAS DANS LA CLÉ DU 1er. Battements, intervalles R-R, VFC de
   la puce, oxygène, température : tout ce qui a été mesuré entre 22:32 et
   23:49 vit dans `watch_2026-9-30`. Les lecteurs de la nuit (`sensorOf`,
   `flRmssdNuit`, `flRespirationNuit`, `flSpo2NuitDe`, `flPuceNuit`,
   `flMesureNuitComplete`) filtrent tous `watch_<K>.<canal>` sur la fenêtre du
   cadran de K : ils trouvaient ZÉRO mesure, et la récupération rendait null.

   ON NE RÉÉCRIT AUCUN LECTEUR, ON LEUR PRÉSENTE LA BONNE MATIÈRE. Pour une nuit
   du soir, `flMatiereNuit` rend une montre « vue depuis K » dont les canaux sont
   ceux de la VEILLE (soirée seulement, à partir de midi), décalés de −1440 :
   22:32 la veille devient −88, exactement la minute que porte la nuit. Le
   filtre de toujours, `(b<=r)?(m>=b&&m<=r):…`, retombe juste sans changer d'un
   caractère.

   POUR TOUTE AUTRE NUIT, l'objet rendu EST l'objet reçu — même référence, pas
   une copie : aucune valeur existante ne peut bouger. Le jour où l'on voudra
   que les nuits commencées avant minuit lisent AUSSI leur première heure dans
   la veille (elles l'ignorent aujourd'hui), ce sera ici, et ce sera une
   génération de récupération — pas un effet de bord de ce correctif.
   21 nov. 2026 — ce jour est venu pour la VFC, la respiration tirée des
   battements et la puce, et pour elles seules : `flMatiereACheval`, plus bas.
   Cette fonction-ci n'a pas changé d'un caractère. */
window.flNuitDuSoir=function(n){return !!(n&&n.bedMin!=null&&n.wakeMin!=null&&+n.wakeMin<0);};
var FL_CANAUX_NUIT=['hr','hrvMontre','rrH','spo2','temp','tempPhoto'];   /* 28 oct. 2026 — la température des photos (flTempNuitPhoto) */
window.flMatiereNuit=function(K,w){try{
 if(!w||w._matiereNuit||!flNuitDuSoir(w.night))return w;
 var m0=flMinuitMsDe(K); if(m0==null||isNaN(m0))return w;
 var Kv=flCleLocaleDe(m0-43200000,null), wv=_porteMontre(Kv)||{};
 var v={_matiereNuit:true,K:K,night:w.night};
 for(var i=0;i<FL_CANAUX_NUIT.length;i++){
  var ch=FL_CANAUX_NUIT[i], L=wv[ch]||[], o=[];
  for(var j=0;j<L.length;j++){
   var x=L[j]; if(!x||x[0]==null||+x[0]<720)continue;
   var y=x.slice(); y[0]=+x[0]-1440; o.push(y);
  }
  v[ch]=o;
 }
 return v;
}catch(e){return w;}};

/* ═══ 21 nov. 2026 — UNE NUIT COMMENCÉE AVANT MINUIT LIT SA SOIRÉE DANS LA VEILLE ═══

   L'audit de la VFC du 21 nov. : `flRmssdNuit` ne lisait que les R-R du jour du
   RÉVEIL. Ceux d'avant minuit sont rangés dans la veille (un battement est
   classé à son instant, v2093) et n'étaient jamais lus. Rejeu sur une vraie
   nuit complète, décalée dans l'horloge : coucher 23:30 → 68,5 ms, 22:15 → 69,9,
   20:45 → REFUS « nuit trouée 20:45→00:00 ». Chez un couche-tôt, la VFC était
   refusée chaque nuit.

   ET LA BRANCHE « À CHEVAL » DU FILTRE LISAIT LE MAUVAIS SOIR. Les lecteurs
   filtrent `(am<=bm)?(m>=am&&m<=bm):(m>=am||m<=bm)` sur le jour K : pour une
   nuit 23:30 → 07:00, `m>=am` prenait 23:30-23:59 du jour K — le début de la
   nuit SUIVANTE — comme la première demi-heure de celle-ci.

   LA MÊME RECETTE QUE `flMatiereNuit`, pour la nuit à cheval sur minuit et pour
   les SEULS canaux demandés : on ne réécrit aucun lecteur, on lui présente la
   bonne matière. La veille à partir de la minute d'endormissement, décalée de
   −1440 (23:30 la veille devient −30), PUIS le jour K sans sa soirée (minutes
   ≥ l'endormissement : elles sont à la nuit d'après). Les minutes sont dans
   l'ordre du temps, aucune n'existe deux fois, et le filtre de toujours retombe
   juste (une minute négative est ≤ le réveil). Tout le reste de la journée est
   celui de K, inchangé.

   `parLit` : la fenêtre du lecteur — `bedMin`/`wakeMin` (la puce, `sensorOf`)
   ou, par défaut, `sleepStart`/`sleepEnd` (`flRmssdNuit`, `flRespirationNuit`).
   POUR TOUTE AUTRE NUIT (entière après minuit, nuit du soir, pas de nuit),
   l'objet rendu EST l'objet reçu : aucune valeur existante ne peut bouger.
   `_nVeille` (ce que la veille apporte) entre dans la clé de mémoire des
   lecteurs : une nuit à cheval se recalcule quand la veille change.

   LA PUCE D'UN AUTRE BRACELET N'ENTRE PAS. Un intervalle R-R ou un pouls sont
   des millisecondes et des battements, quel que soit le poignet ; la VFC de la
   puce (`hrvMontre`), elle, a l'échelle de son bracelet (`flInstrumentVfc`).
   Le soir où l'on change de bracelet, la veille ne prête donc pas sa puce —
   même règle que l'oxygène recollé (flint-oxygene.js).

   CE QUI NE PASSE PAS PAR ICI, exprès : le pouls du repos, l'oxygène, la
   température du `.slep`, la respiration de la puce — `flMatiereNuit` leur rend
   toujours le jour K seul. Les y amener déplacerait la récupération entière ;
   ce serait une génération, pas un correctif de la VFC.
   Banc : tests/test-vfc-nuit-avant-minuit.js. */
window.flMatiereACheval=function(K,w,canaux,parLit){try{
 var n=w&&w.night; if(!n||w._matiereNuit||w._aCheval||!canaux||!canaux.length||flNuitDuSoir(n))return w;
 var am,bm;
 if(parLit){ if(n.bedMin==null||n.wakeMin==null)return w; am=+n.bedMin; bm=+n.wakeMin; }
 else{ if(n.sleepStart==null||n.sleepEnd==null)return w;
  var a=new Date(n.sleepStart), b=new Date(n.sleepEnd); am=a.getHours()*60+a.getMinutes(); bm=b.getHours()*60+b.getMinutes(); }
 if(!(am>bm)||!(am<1440)||!(bm>=0))return w;
 var m0=flMinuitMsDe(K); if(m0==null||isNaN(m0))return w;
 var Kv=flCleLocaleDe(m0-43200000,null), wv=((typeof watchOf==='function')?watchOf(Kv):_porteMontre(Kv))||{};
 var v={}, nv=0, c; for(c in w)if(Object.prototype.hasOwnProperty.call(w,c))v[c]=w[c];
 var autre=(typeof window.flInstrumentVfc==='function')&&window.flInstrumentVfc(wv.marque)!==window.flInstrumentVfc(w.marque);
 for(var i=0;i<canaux.length;i++){
  var ch=canaux[i], Lv=(ch==='hrvMontre'&&autre)?[]:(wv[ch]||[]), Lj=w[ch]||[], o=[], j, x;
  for(j=0;j<Lv.length;j++){
   x=Lv[j]; if(!x||x[0]==null||!(+x[0]>=am)||!(+x[0]<1440))continue;
   var y=x.slice(); y[0]=+x[0]-1440; o.push(y); nv++;
  }
  for(j=0;j<Lj.length;j++){ x=Lj[j]; if(x&&x[0]!=null&&+x[0]>=am)continue; o.push(x); }
  v[ch]=o;
 }
 v._aCheval=Kv; v._nVeille=nv;
 return v;
}catch(e){return w;}};

window.flMinutesNonPortees=function(deb,fin){try{
 var m=flMesureDans(deb,fin);
 return (m.n<PORTE_MESURE_MINI)?0:m.silence;
}catch(e){return 0;}};

/* LA PREMIERE NUIT MUETTE DEPUIS CE REVEIL, ou null. Rend la CLE du jour dont
   la nuit precedente s est passee dans le silence — c est elle que l appelant
   nomme a l ecran, parce qu un renoncement qui ne dit pas ou il a eu lieu n en
   est pas un.
   ON NE JUGE QUE LES PLAGES ENTIEREMENT ECOULEES : celle de cette nuit ne
   compte qu au matin, une fois finie. Sinon on couperait a 23h la journee de
   quelqu un qui n a simplement pas encore dormi — c est-a-dire exactement le
   cas de Dino, celui pour lequel la journee logique a ete ecrite. */
window.flNuitMuette=function(debut,maintenant){try{
 if(debut==null||!(maintenant>debut))return null;
 if(flMesureDans(debut,maintenant).n<PORTE_MESURE_MINI)return null;   /* la contre-epreuve */
 for(var d=0;d>-PORTE_PROFONDEUR;d--){
  var K=tk(d), m0=flMinuitMsDe(K); if(m0==null||isNaN(m0))continue;
  var nd=m0-86400000+PORTE_NUIT_DEB*60000;   /* 21h la veille */
  var nf=m0+PORTE_NUIT_FIN*60000;            /* 10h ce jour-la */
  if(nf>maintenant)continue;                 /* elle n est pas encore finie */
  if(nd<debut)break;                         /* on a remonte jusqu au reveil */
  if(flMesureDans(nd,nf).trou>=PORTE_TROU_NUIT)return K;
 }
 return null;
}catch(e){return null;}};

/* UNE NUIT QUE PERSONNE N A MESUREE NE S AFFICHE PAS.
   La puce n a aucune facon de savoir si le bracelet est au poignet : pose sur
   une table il ne bouge plus, et l absence de mouvement est exactement sa
   definition du sommeil. Elle a donc envoye a Sylvie une nuit de 04h25 a 10h45
   que personne n a dormie, et le moteur l a gardee — il se contentait de la
   marquer `source:'montre'` (flint-sommeil.js, `stageSrc`), une provenance que
   l ecran n a jamais montree a personne.
   ICI NON PLUS CE N EST PAS UN VERDICT DE PORT, C EST UN REFUS DE CONCLURE :
   une nuit dont la fenetre contient quatre heures sans une seule mesure n a pas
   la qualite requise pour etre affichee comme un fait — ses stades viennent de
   la puce sans un battement pour les corriger, et sa variabilite n existe pas.
   Le projet refuse deja de conclure sous couverture insuffisante (Malik 20 %,
   minimums de mesures, generations de formules) ; c est le meme geste.
   `sensorOf` est la seule porte qui l interroge, et tout en decoule : la duree,
   la VFC, la frequence de repos, le score, les moyennes. */
var _pnCache={}, _pnCle='';
/* ═══ 7 sept. 2026 — MEMOIRE PAR NUIT PASSEE (flNuitSansMesure). 671 appels par ouverture, 103 ms.
   Meme sceau que flFcRepos (v1957) : les compteurs d ecritures des familles lues ; une
   ecriture les jette tous. Le calcul d origine est INTACT dans `_calcul`, a l interieur
   de la fonction (les bancs prelevent par le nom). Sans DB.tampon, memoire inactive. */
window._flNuitSansMesureMemo={__sceau:null};
/* ═══ 9 sept. 2026 — LA NUIT QUE LE MOTEUR REFUSE, ET POURQUOI ══════════════
   `sensorOf` rend null sur une nuit du bracelet dont les battements ont un trou
   de quatre heures — et l ecran retombe sur la veille sans un mot. Or quand la
   montre est liee, ce trou n est presque jamais une nuit sans mesure : c est
   une page de FC continue perdue entre la radio et le moteur (la nuit du 8 au
   9 : 421 min de sommeil, 15 % de couverture cardiaque, refusee). Le natif
   demande ici, apres chaque charge de sommeil du jour, s il y a une nuit
   refusee pour ce motif ; si oui, il fait redonner la fenetre par la montre.
   Rend null quand il n y a rien a redemander. */
window.flNuitRefuseeFC=function(K){try{
 K=K||((typeof tk==='function')?tk(0):null); if(!K)return null;
 var w=_porteMontre(K), n=w&&w.night, m0=flMinuitMsDe(K);
 if(!n||n.source!=='ble'||n.bedMin==null||n.wakeMin==null||m0==null||isNaN(m0))return null;
 var fin=m0+n.wakeMin*60000, deb=m0+n.bedMin*60000; if(deb>=fin)deb-=86400000;
 var m=flMesureDans(deb,fin);
 /* Depuis le meme jour, une nuit a stades n est plus REFUSEE pour ce trou : elle
    s affiche, et c est ce trou-ci — le meme seuil — qui declenche la relecture. */
 if(!flNuitSansMesure(K)&&!(m.trou>=PORTE_TROU_NUIT))return null;
 return {K:K, deb:deb, fin:fin, trou:m.trou, n:m.n, sleepMin:n.sleepMin, couverture:n.hrCoverage};
}catch(e){return null;}};
window.flNuitSansMesure=function(K){
 var _calcul=function(K){try{
 if(!K)return false;
 /* La meme peremption que `flJourLogique` : le compteur d ecritures et le
    nombre de cles. `sensorOf` est appelee pour chaque nuit d une moyenne sur
    soixante jours — sans memoire, on relirait soixante fois mille battements. */
 var c=(window._flEcritures||0)+'|'+localStorage.length;
 if(c!==_pnCle){_pnCache={};_pnCle=c;}
 if(_pnCache[K]!=null)return _pnCache[K];
 var out=false, w=_porteMontre(K), n=w&&w.night, m0=flMinuitMsDe(K);
 /* ═══ 9 sept. 2026 — UNE NUIT QUE LA MONTRE A DECOUPEE EN STADES EST PORTEE ═══
    La garantie qui rendait ce garde posable (« l historique de la montre comble
    au matin ce que le direct a manque ») a cede le 9 septembre : les pages de
    FC continue de la nuit ont ete perdues entre la radio et le moteur, et une
    nuit de 421 min, 59 tranches livrees par le bracelet, a ete REFUSEE ici
    pour un trou de 393 min — accueil a « — » toute la matinee. Or ces tranches
    (`stagesV8`, `sleepMinV8`) sont le jugement de la montre elle-meme, qui sait
    si elle est au poignet (zeros J-Style, v2058) : le cas de Sylvie n en avait
    aucune (son decor porte `night` sans stade). Les battements, eux, se
    rattrapent ensuite (`flNuitRefuseeFC` → relecture ciblee) et la VFC se
    scelle quand ils sont la. On ne refuse donc plus une nuit que la montre a
    mesuree, quel que soit le trou de ses battements. */
 /* ═══ 14 sept. 2026 — L EXEMPTION DES STADES DEMANDE UN BATTEMENT ═══════════
    Le 9 septembre a raison sur son cas et trop large d une marche. Ce qu il a
    mesure, c est une nuit ou la montre avait livre ses tranches ET ses
    battements (421 min, 15 % de couverture cardiaque) ; ce que la ligne
    ecrivait, c est « des stades suffisent, quoi qu il arrive ». Or la puce
    stade sur l IMMOBILITE : un bracelet pose sur une table est parfaitement
    immobile, et c est exactement la nuit de 04h25 que Sylvie n a jamais
    dormie. L exemption rouvrait donc la porte que la v2057 avait fermee, pour
    toute montre qui decoupe ses nuits — c est-a-dire la notre.
    ON NE DEVINE TOUJOURS RIEN, ON DEMANDE LE MEME FAIT QUE PARTOUT AILLEURS :
    un battement. Pas quatre heures de battements, pas un seuil de temperature,
    pas une part de non-port — UN. Les zeros du bracelet nu sont jetes en
    amont (v2058) : une fenetre de sept heures sans un seul battement dit que
    la peau n etait pas la, elle ne l estime pas.
    LA CONTRE-EPREUVE DU FICHIER S APPLIQUE ICI AUSSI : une base qui ne porte
    aucun battement (mode demo, journees importees) ne prouve rien, et ses
    nuits restent affichables.
    MESURE AVANT LIVRAISON — rejeu sur les cinq exports du depot, 220 jours
    cumules, dont 44 nuits a stades chez Dino : ZERO nuit change de verdict.
    La nuit du 9 septembre garde ses 421 minutes. Le cas que cette ligne
    attrape ne s est jamais produit dans nos bases ; c est justement celui
    qu on ne veut pas voir arriver en silence.
    ET LE REFUS ARME LA REPARATION : `flNuitRefuseeFC` se declenche sur ce
    meme verdict, donc une nuit dont les pages se sont perdues entre la radio
    et le moteur est REDEMANDEE a la montre, puis s affiche des qu elle
    arrive. Refuser n est pas perdre. */
 if(n&&n.stagesV8&&n.stagesV8.length&&n.sleepMinV8>0){
  if(!(n.bedMin!=null&&n.wakeMin!=null&&m0!=null&&!isNaN(m0)))return (_pnCache[K]=false);
  var _f8=m0+n.wakeMin*60000, _d8=m0+n.bedMin*60000;
  if(_d8>=_f8)_d8-=86400000;
  if(!(_f8>_d8))return (_pnCache[K]=false);
  if(flMesureDans(m0,m0+86400000).n<PORTE_MESURE_MINI)return (_pnCache[K]=false);
  return (_pnCache[K]=(flMesureDans(_d8,_f8).n===0));
 }
 if(n&&n.bedMin!=null&&n.wakeMin!=null&&m0!=null&&!isNaN(m0)){
  var fin=m0+n.wakeMin*60000, deb=m0+n.bedMin*60000;
  if(deb>=fin)deb-=86400000;                 /* le coucher etait la veille */
  if(fin>deb&&flMesureDans(m0,m0+86400000).n>=PORTE_MESURE_MINI)
   out=(flMesureDans(deb,fin).trou>=PORTE_TROU_NUIT);
 }
 return (_pnCache[K]=out);
}catch(e){return false;}};
 try{
  var _auj=(typeof tk==='function')?tk():null;
  if(!K||K===_auj)return _calcul(K);
  var _sc=null; try{_sc=DB.tampon('sensor_')+'|'+DB.tampon('watch_')+'|'+DB.tampon('sessions_')+'|'+DB.tampon('hrfine_')+'|'+DB.tampon('recov');}catch(e){_sc=null;}
  if(_sc==null)return _calcul(K);
  var _m=window._flNuitSansMesureMemo; if(!_m||_m.__sceau!==_sc){_m=window._flNuitSansMesureMemo={__sceau:null};_m.__sceau=_sc;}
  if(Object.prototype.hasOwnProperty.call(_m,K)){var _g=_m[K];return (_g&&typeof _g==='object')?JSON.parse(JSON.stringify(_g)):_g;}
  var _r=_calcul(K);
  _m[K]=(_r&&typeof _r==='object')?JSON.parse(JSON.stringify(_r)):_r;
  return _r;
 }catch(e){return _calcul(K);}
};


/* ═══ v2188 — LA BANNIÈRE AVAIT UNE MÉCANIQUE ET AUCUNE SOURCE ═════════════

   `setWatchWorn`, `notifyWatchOff` et #flintWatchBanner existent dans
   index.html depuis longtemps, et n'étaient appelés QUE par le bouton
   « Simuler : retirer le bracelet » — un outil de banc, caché sur le
   téléphone (`location.protocol !== 'flintapp:'`). C'est le TROISIÈME membre
   mort du même chantier, avec `flNoterSansContact` (v2056, jamais appelée
   faute de service 180D) et le zéro de l'octet 21 côté natif : à chaque fois
   la mécanique était là, complète, et le fait n'arrivait jamais jusqu'à elle.

   ⚠️ SEULE LA PHASE « tenue » MONTRE LE BANDEAU. Le premier zéro n'est qu'un
   soupçon : 29 % des échantillons que la montre garde en mémoire sont des
   zéros, à toute heure, mesuré sur cinq jours (outils/mesure-non-port.js).
   Un bandeau rouge plein écran à chaque rafale serait bien pire que le
   silence d'avant. « tenue » veut dire que le pont a vu DIX MINUTES pleines
   sans une seule peau — le moment exact où la notification part.

   ⚠️ ET IL NE SURVIT PAS À UNE RELANCE. `addWatchBanner` restaurait
   `watchWorn` au démarrage, ce qui était juste tant que seul le bouton de
   simulation l'écrivait. Depuis que le natif l'alimente, restaurer serait
   dangereux : l'app relancée le lendemain, bracelet au poignet, rouvrirait un
   bandeau que plus aucune mesure ne justifie, et qu'il faudrait fermer à la
   main. AU DÉMARRAGE ON NE SAIT RIEN — et « on ne sait pas » n'est pas
   « retiré » (règle du cahier du 30 août : UNKNOWN ne devient jamais un
   verdict). Si le bracelet est vraiment posé, le prochain verdict tenu
   rouvrira le bandeau dans les dix minutes.

   ⚠️ CE BANDEAU EST UN APLAT ROUGE (#F0492E, index.html). La maison ne peint
   pas le rouge en aplat — il est réservé aux métriques — et cette règle est
   antérieure à ce lot. Tant qu'il n'était montré qu'au banc, personne ne le
   voyait ; il est maintenant visible pour de vrai, et sa forme est à revoir.
   Signalé, pas corrigé ici : ce lot ne redessine rien.                      */
window.flPortBanniere=function(porte){try{
 if(typeof window.setWatchWorn!=='function')return false;
 /* On ne parle QUE sur changement : `setWatchWorn(false)` renotifie à chaque
    appel (`if(!worn&&was)window.notifyWatchOff()`), et la phase « tenue »
    revient une fois par minute tant que la peau manque. */
 var avant=(window._watchWorn!==false);
 if(avant===!!porte)return false;
 window.setWatchWorn(!!porte);
 return true;
}catch(e){return false;}};

/* ═══ 7 SEPT. 2026 — LE CYCLE : D'UN SOMMEIL AU SUIVANT, EN MILLISECONDES ══════════

   POURQUOI ICI. Ce fichier porte déjà les frontières de la journée — la nuit
   muette, les minutes non portées, les silences longs. La borne du cycle est de
   la même famille : elle dit OÙ commence et où finit une journée vécue, et rien
   d'autre ne doit avoir à la redevenir.

   CE QU'ELLE REND. Le cycle du jour K va de l'endormissement qui OUVRE la nuit
   rangée sous K (celle qui se termine au matin de K) jusqu'à l'endormissement
   suivant. C'est la même frontière que `flPtsEveil` donne déjà aux calories
   actives, augmentée de la nuit qui l'ouvre — pas une seconde n'est comptée
   deux fois, pas une seconde n'est perdue entre deux journées.

   « HIER SOIR » SE DÉDUIT DU RÉVEIL, PAS D'UNE HEURE FIXE. Un coucher rangé
   sous le jour K précède forcément le réveil qui le termine : s'il tombe APRÈS
   ce réveil dans le cadran, c'est qu'on a franchi minuit entre les deux — il
   est donc d'hier. `bedMin > wakeMin`, et rien d'autre.

   ⚠️ LA RÈGLE D'AVANT ÉTAIT `bedMin > 720`, c'est-à-dire « après midi = hier
   soir ». Juste pour qui se couche le soir, FAUSSE pour qui se couche
   l'après-midi : un coucher à 14h10 était daté de la veille et la fenêtre
   partait à l'envers. Le banc des corps virtuels l'a chiffré le 7 septembre
   2026 — le travailleur de nuit (coucher 8h00 ± 150 min) perdait 4 cycles sur
   60, deux nuits d'après-midi cassant chacune le cycle qui la précède ET celui
   qui la suit. La nouvelle règle n'a plus de constante à régler et vaut pour
   tout le monde : CHANTIER-COUCHER-APRES-MIDI.md.

   `wakeMin` MANQUANT : on retombe sur l'ancienne règle plutôt que de renoncer.
   Une nuit sans réveil connu est rare et l'ancien test la traitait déjà.

   LE JOUR EN COURS S'ARRÊTE À MAINTENANT, jamais à un coucher qui n'a pas eu
   lieu : le total d'aujourd'hui monte au fil des heures, comme avant.

   ⚠️ LES BORNES DE SÛRETÉ NE SONT PAS DÉCORATIVES. Une nuit non mesurée ne
   produit pas un « long cycle », elle produit une ABSENCE de frontière — et
   sans garde, deux nuits manquantes donneraient un cycle de trois jours et un
   métabolisme triple. Mesuré sur les 21 jours de Dino (7 septembre 2026) : le
   plus court fait 17h39 (le 21 août, réveil à 09h41 après un coucher à 06h22),
   le plus long 29h34 (le 20 août, la nuit blanche qui l'a précédé). On accepte
   de 12 h à 36 h ; au-delà, on rend `null` et l'appelant garde le cadran civil.
   Rendre null n'est pas un échec : c'est le refus de facturer un métabolisme
   sur une frontière qu'on n'a pas mesurée. */
var PORTE_CYCLE_MIN=12*60, PORTE_CYCLE_MAX=36*60;

window.flCycleJour=function(K){try{
 if(typeof sleepNight!=='function'||typeof flMinuitMsDe!=='function')return null;
 var _deb=function(k){
  var n=sleepNight(k); if(!n||n.bedMin==null)return null;
  var m=flMinuitMsDe(k); if(m==null||isNaN(m))return null;
  var hier=(n.wakeMin!=null)?(n.bedMin>n.wakeMin):(n.bedMin>720);
  return m+(hier?n.bedMin-1440:n.bedMin)*60000;
 };
 var n0=sleepNight(K); if(!n0)return null;
 var deb=_deb(K); if(deb==null)return null;
 var p=(''+K).split('-'), d2=new Date(+p[0],(+p[1])-1,+p[2]); d2.setDate(d2.getDate()+1);
 var K2=d2.getFullYear()+'-'+(d2.getMonth()+1)+'-'+d2.getDate();
 var fin=_deb(K2), enCours=false;
 /* Pas de coucher au lendemain : c'est aujourd'hui (on s'arrête à maintenant),
    ou une nuit qui manque (on ne devine pas une frontière). */
 if(fin==null&&typeof tk==='function'&&K===tk()){fin=Date.now();enCours=true;}
 if(fin==null)return null;
 var min=Math.round((fin-deb)/60000);
 if(min<=0||min>PORTE_CYCLE_MAX)return null;
 /* ⚠️ LE PLANCHER NE VAUT QUE POUR UN CYCLE CLOS. Un cycle EN COURS est court
    par construction — il se remplit — et le lui reprocher ferait sauter le
    total du jour au moment précis où il franchit douze heures. Le cas n'est pas
    théorique : endormi à 04h23 le 5 septembre, le repli civil et le cycle réel
    donnaient 744 et 396 kcal à 10 h du matin ; le compteur aurait chuté de
    350 kcal en une seconde vers 16h23. Un plancher qui protège d'une nuit non
    mesurée n'a rien à dire sur une journée qui commence. */
 if(!enCours&&min<PORTE_CYCLE_MIN)return null;
 return {deb:deb, fin:fin, minutes:min, dormi:Math.max(0,+n0.asleep||0)};
}catch(e){return null;}};

/* ═══ 28 SEPT. 2026 — SANS BRACELET, AUCUNE MESURE NE S'AFFICHE ════════════════

   Dino, à propos d'une amie qui a installé FLINT depuis l'App Store avant
   d'avoir reçu son bracelet : « elle a déjà ses calories dépensées dans la
   journée […] comment elle est censée avoir ses calories alors qu'il n'y a
   pas de montre ? […] ils ne sont pas censés avoir accès à des choses. À la
   limite, le scan repas et l'IA du coach. »

   CE QU'ELLE VOYAIT, MESURÉ (moteur entier monté sur un compte neuf : profil,
   pas de l'iPhone, zéro bracelet) : « 1 120 kcal brûlées · Faible » — 990 de
   métabolisme tiré du profil + 130 tirés de 11 059 pas de l'iPhone —, ses pas,
   un effort « Léger », et une Balance qui rangeait ces calories sous le
   « podomètre du bracelet ». AUCUN SERVEUR là-dedans : un calcul local, sur
   des sources qui ne sont pas le bracelet.

   LA RÈGLE : sans bracelet, pas de mesure. Le scan repas, le journal de
   nutrition (dont le plan vient du profil, pas d'une mesure) et le Coach
   restent ouverts. Tout le reste attend le bracelet.

   QUI EST « SANS BRACELET » — trois conditions, toutes nécessaires :
     1. le natif l'a DIT : `window.flMontreConnue === false`, posé au
        `didFinish` par les trois binaires App Store (le témoin date de la
        v2405, la 1.0 est la v2533). `undefined` — page qui démarre, natif
        muet — ne ferme RIEN : on ne retire pas un chiffre sur un silence ;
     2. pas de démo en cours : elle montre tout, et le dit ;
     3. la base ne porte AUCUNE mesure de bracelet. Une propriétaire qui a
        fait « Oublier ce bracelet », réinstallé ou changé de téléphone garde
        son histoire ; c'est aussi le filet qui protège un porteur le jour où
        le témoin natif se tromperait.
   Le verdict est mémorisé jusqu'à la prochaine écriture de `watch_`
   (`DB.tampon`) : la première trame du bracelet le lève aussitôt.
   Le banc : tests/test-sans-bracelet.js. */
/* ⚠️ L'ARCHIVE `secours.json` NE COMPTE PAS. Le natif (`restaurerSecours`,
   1,2 s après chaque chargement, sans garde dans le code) verse dans toute base
   où elles manquent six journées de bracelet du 3 au 8 août 2026 et huit clés
   de séances — sur un build de DÉVELOPPEMENT : en Release (App Store),
   `garde-hermeticite.sh` retire le fichier du paquet et l'appel ne trouve rien.
   Sans cette exclusion, un téléphone de l'entourage posé par câble passerait
   pour une base « mesurée ». Leur vraie propriétaire porte d'autres mesures :
   l'exclusion ne lui retire rien. */
var FL_SECOURS_CLES={'watch_2026-8-3':1,'watch_2026-8-4':1,'watch_2026-8-5':1,'watch_2026-8-6':1,'watch_2026-8-7':1,'watch_2026-8-8':1};
window.flBaseAMesureBracelet=function(){try{
 for(var i=0;i<localStorage.length;i++){
  var k=localStorage.key(i)||'';
  if(FL_SECOURS_CLES[k])continue;
  if(k.indexOf('hrfine_')===0||k.indexOf('hrbrut_')===0)return true;
  if(k.indexOf('watch_')!==0)continue;
  var v=localStorage.getItem(k)||'';
  /* une courbe ou un bloc d'activité : le bracelet, sans discussion */
  if(/"(hr|actDet|rrH|spo2|temp)":\[\[/.test(v))return true;
  if(!/"night":\{|"(kcal|steps)":/.test(v))continue;
  /* un compteur du bracelet, ou une nuit qu'il a livrée. ⚠️ PAS une nuit
     SAISIE À LA MAIN (`source:'manuel'`, flint-sommeil.js) : le crayon de
     « Ma nuit » l'écrit dans la même case, et elle ne prouve aucun bracelet. */
  var w=null; try{w=JSON.parse(v);}catch(e){continue;}
  if(!w)continue;
  if((+w.kcal>0)||(+w.steps>0))return true;
  var n=w.night; if(n&&n.source!=='manuel'&&(+n.sleepMin>0||n.stagesV8||+n.asleep>0))return true;
 }
 return false;
}catch(e){return true;}};   /* dans le doute, on ne ferme rien */

/* ═══ 29 sept. 2026 — L'APERÇU EST POUR QUI N'A JAMAIS LIÉ DE BRACELET ═══════
   Dino : « Les écrans qu'on a faits là, c'est pour les gens qui n'ont jamais
   connecté de montre sur l'application, uniquement. À partir du moment où il y
   a déjà une montre qui a été connectée, ils n'ont plus ces écrans. Ils n'ont
   juste du vide. » Un bracelet qui décroche — Bluetooth, batterie, « Oublier
   ce bracelet », base vidée — ne ramène JAMAIS l'aperçu.
   DEUX VERDICTS, donc :
     · `flSansBracelet()` — aucune mesure : la porte se ferme, les pages sont
       VIDES. Inchangé : il ne lit pas le souvenir (un ancien porteur sans
       bracelet ni mesure n'a pas plus de calories qu'une nouvelle venue) ;
     · `flApercuBracelet()` — vide ET jamais lié ici : les pages floutées du
       natif v2715+ (`apercuBracelet` dans flAccueilData).
   LE SOUVENIR, deux sources, aucune n'est la base (la démo y sème des jours) :
     1. le natif v2717+ lit son propre disque (lien ouvert une fois, nom
        mémorisé) et pose `window.flMontreDejaLiee = true` ;
     2. le moteur lui-même : dès qu'il voit `flMontreConnue === true`, il
        l'écrit (`flBraceletDejaVu` = 1) — ce qui couvre les binaires App Store
        qui ne posent pas le témoin 1.
   Seul « Réinitialiser » (localStorage.clear) l'efface ; le natif v2717+ le
   garde, lui, hors de la base. Le banc : tests/test-sans-bracelet.js § 3.
   UNE lecture de la base par vie de page, au plus : `flSansBracelet` est lu
   des centaines de fois par rendu, et des bancs plafonnent les lectures. */
window.flBraceletDejaVu=function(){try{
 if(window.flMontreDejaLiee===true)return true;
 if(window.flMontreConnue===true){
  if(!window._flBraceletVuNote){if(DB.get('flBraceletDejaVu',0)!==1)DB.set('flBraceletDejaVu',1);window._flBraceletVuNote=1;}
  window._flBraceletVuLu=true;
  return true;
 }
 if(window._flBraceletVuLu===undefined)window._flBraceletVuLu=DB.get('flBraceletDejaVu',0)===1;
 return window._flBraceletVuLu;
}catch(e){return true;}};   /* dans le doute, pas d'aperçu : il ne doit jamais tomber sur un porteur */

window.flSansBracelet=function(){try{
 if(window.flMontreConnue!==false){if(window.flMontreConnue===true){flBraceletDejaVu();if(!window._flDepuisNote)flBraceletDepuisNoter();}return false;}   /* témoin vrai : le souvenir s'écrit ; 9 déc. 2026 — et l'instant où les données commencent, une fois (plus bas) */
 if(typeof flDemoActive==='function'&&flDemoActive())return false;
 try{if(localStorage.getItem('flintDemoData')==='1')return false;}catch(e){}
 var t=(DB&&DB.tampon)?DB.tampon('watch_'):0, m=window._flSansBraceletMemo;
 if(m&&m.t===t)return m.v;
 var v=!flBaseAMesureBracelet();
 window._flSansBraceletMemo={t:t,v:v};
 if(v&&!window._flSansVuNote){window._flSansVuNote=1;try{if(DB.get('flSansBraceletVu',null)==null)DB.set('flSansBraceletVu',Date.now());}catch(e){}}   /* 14 déc. 2026 — le compte a été vu sans bracelet : son lien sera l'instant où les données commencent (flBraceletDepuisNoter) */
 return v;
}catch(e){return false;}};

window.flApercuBracelet=function(){try{
 return flSansBracelet()===true&&!flBraceletDejaVu();
}catch(e){return false;}};   /* dans le doute, pas d'aperçu */

/* Ce que `flCaloriesDetail` rend sans bracelet : la MÊME forme qu'un jour sans
   aucune source (`vide`), pour que chaque lecteur existant — tuile, Balance,
   hebdo, Coach, fiches — se taise par le chemin qu'il connaît déjà. Aucune
   dépense, aucun métabolisme vécu, aucun seau : `manque` nomme le bracelet. */
window.flCaloriesSansBracelet=function(k){
 var z=[];for(var i=0;i<96;i++)z.push(0);
 return {vide:true,sansBracelet:true,actives:0,marche:0,effort:0,comble:0,pasComble:0,
         minutesEffort:0,metaBase:null,metaBaseVecue:null,metaBaseRetiree:0,partJour:null,
         seuil:null,total:null,montre:null,seances:[],seaux:z,seauxOk:false,complet:false,
         manque:'ton bracelet'};
};

/* ═══ 9 DÉC. 2026 — LES DONNÉES COMMENCENT AVEC LE BRACELET ════════════════════
   Dino, Félix tout juste inscrit : « il a 1 996 calories, activité de 12 h 26 à
   13 h 12 et de 13 h 48 à 14 h 10. On n'en a pas besoin. En vrai, on veut les
   données à partir du moment où on a le bracelet. »
   D'OÙ ELLES VENAIENT : dès que le bracelet est connu, la porte ci-dessus s'ouvre
   sur TOUTE la journée — le métabolisme compté depuis minuit (`flCaloriesDetail`,
   prorata du cadran), les pas de l'iPhone (Santé) en calories comblées et en pas,
   et les marches que le détecteur tire de ces pas (`detectSessions`, « sante »).
   LA RÈGLE : un instant, `flBraceletDepuis`, posé UNE fois, la première fois que
   le moteur voit le bracelet connecté (`flMontreConnue === true`) :
     · aucune mesure du bracelet dans la base : MAINTENANT, le moment du lien ;
     · des mesures récentes seulement (rien avant J−2) : la PREMIÈRE d'entre elles —
       un compte lié avant cette version (Félix), dont personne n'a noté l'heure ;
     · une mesure du bracelet à J−3 ou avant : 0, un porteur installé. On ne touche
       à rien : les journées d'avant son bracelet restent les siennes (les 28 au
       31 juillet de la propriétaire, gardés exprès dans `flCaloriesDetail`).
   AVANT CET INSTANT : ni dépense, ni pas, ni activité détectée. Les séances
   DÉCLARÉES (saisie, GPS, geste) restent : on ne retire jamais ce qu'on a écrit.
   Le sommeil n'est pas concerné : une nuit, il n'y en a qu'avec le bracelet.
   Le banc : tests/test-depuis-bracelet.js. */
var FL_DEPUIS_ANCIEN_J=3;
/* ═══ 14 DÉC. 2026 — « J−3 » SE COMPTE DEPUIS LA NAISSANCE DE LA RÈGLE, PAS DEPUIS AUJOURD'HUI
   Félix, au micro : « quand Pierre a connecté son bracelet, ça lui a mis des
   calories, je pense qu'on tire les données de l'iPhone ». Pierre (compte du
   9 déc., bracelet lié le 14 sur la 1.6) n'a PAS cette règle : la 1.6 (build
   2063) et l'OTA v3144 sont d'avant elle. Le jour où la 1.6.1 arrive chez lui,
   la règle cherche sa première mesure ; or ce jour-là sera presque sûrement à
   J−3 ou plus, et il passait pour un « porteur installé » : ses journées
   iPhone d'avant le bracelet gardaient leurs calories. Pareil pour chaque
   compte lié sur la 1.6 en attendant la 1.6.1.
   LA LIMITE EST DONC FIXE : 2,5 jours avant le 9 déc. 2026, jour où la règle
   est née. Une mesure plus vieille : un vrai porteur d'avant elle (la
   propriétaire, les testeurs d'octobre-novembre) — rien ne bouge. Plus
   récente : un compte lié sur un moteur sans la règle — ses données
   commencent à sa première mesure. Banc : tests/test-depuis-bracelet.js § 6. */
var FL_DEPUIS_NEE='2026-12-9';
/* ═══ 14 DÉC. 2026 — UN COMPTE VU SANS BRACELET : L'INSTANT EST LE LIEN, QUOI QUE LE BRACELET APPORTE
   Un bracelet neuf a déjà une mémoire (activé ailleurs, porté avant d'être
   lié) : si elle arrive avant que le moteur ait noté l'instant, la « première
   mesure » remontait avant le lien — et une mesure de plus de 3 jours en
   faisait un porteur installé, sans règle du tout. Quand CE téléphone a vu le
   compte sans aucun bracelet (`flSansBracelet` vrai, `flSansBraceletVu`), le
   bracelet est arrivé après : l'instant est celui où le moteur voit le lien.
   Banc : tests/test-depuis-bracelet.js § 7. */
window.flBraceletDepuis=function(){try{
 if(window._flDepuisMemo!==undefined)return window._flDepuisMemo;
 var v=DB.get('flBraceletDepuis',null);
 return (window._flDepuisMemo=(typeof v==='number'&&v>0)?v:0);
}catch(e){return 0;}};

/* L'instant le plus tôt qu'une case du bracelet atteste, ou null. Rend 'ancien'
   dès qu'une mesure tombe à J−3 ou avant : inutile de lire le reste. */
function _depuisPremiereMesure(){
 var m0=flMinuitMsDe(tk(0)), limite=m0-(FL_DEPUIS_ANCIEN_J-0.5)*86400000, prem=null;
 var nee=flMinuitMsDe(FL_DEPUIS_NEE); if(nee!=null&&isFinite(nee))limite=Math.min(limite,nee-(FL_DEPUIS_ANCIEN_J-0.5)*86400000);   /* 14 déc. 2026 — la limite part de la naissance de la règle (plus haut) */
 var garder=function(t){if(t!=null&&isFinite(t)&&(prem==null||t<prem))prem=t;};
 for(var i=0;i<localStorage.length;i++){
  var k=localStorage.key(i)||'';
  if(FL_SECOURS_CLES[k])continue;
  var mh=/^(watch|hrfine|hrbrut)_(\d{4}-\d{1,2}-\d{1,2})$/.exec(k); if(!mh)continue;
  var mK=flMinuitMsDe(mh[2]); if(mK==null||isNaN(mK))continue;
  if(mh[1]!=='watch'){if(mK<limite)return 'ancien';continue;}   /* battements fins : le bracelet, mais pas d'heure lisible ici */
  var raw=localStorage.getItem(k)||'';
  var sur=/"(hr|actDet|rrH|spo2|temp)":\[\[/.test(raw);
  if(!sur&&!/"night":\{|"(kcal|steps)":/.test(raw))continue;
  var w=null; try{w=JSON.parse(raw);}catch(e){continue;}
  if(!w)continue;
  var n=w.night, nuit=!!(n&&n.source!=='manuel'&&(+n.sleepMin>0||n.stagesV8||+n.asleep>0));
  if(!sur&&!nuit&&!(+w.kcal>0)&&!(+w.steps>0))continue;   /* une nuit saisie au crayon ne prouve aucun bracelet */
  if(mK<limite)return 'ancien';
  var avant=prem, j;
  if(w.hr&&w.hr.length)for(j=0;j<w.hr.length;j++){var p=w.hr[j];if(p&&p[0]!=null)garder(mK+(+p[0])*60000);}
  if(w.actDet&&w.actDet.length)for(j=0;j<w.actDet.length;j++){var c=w.actDet[j];if(c&&+c[0]>0)garder(+c[0]*1000);}
  if(nuit)garder((typeof n.sleepStart==='number')?n.sleepStart:mK-6*3600000);
  if(prem===avant&&(sur||+w.kcal>0||+w.steps>0))garder(mK);   /* un compteur sans heure : le début du jour, le plus prudent */
 }
 return prem;
}

window.flBraceletDepuisNoter=function(){try{
 window._flDepuisNote=1;
 if(DB.get('flBraceletDepuis',null)!=null)return;
 if(typeof flDemoActive==='function'&&flDemoActive())return;
 try{if(localStorage.getItem('flintDemoData')==='1')return;}catch(e){}
 var p=_depuisPremiereMesure(), now=Date.now();
 var dep=(p==='ancien')?0:((typeof p==='number'&&p<now)?p:now);
 if(DB.get('flSansBraceletVu',null)!=null)dep=now;   /* 14 déc. 2026 — ce téléphone a vu le compte sans bracelet : l'instant est le lien (plus haut) */
 DB.set('flBraceletDepuis',dep);
 window._flDepuisMemo=dep;
 if(dep>0){
  try{console.log('[flint] les données commencent avec le bracelet : '+new Date(dep).toString());}catch(e){}
  flAvantBraceletPurger();
 }
}catch(e){}};

/* Pour la journée `k` : 'jour' si elle est tout entière avant le bracelet, la
   MINUTE (depuis son minuit) où il arrive si c'est ce jour-là, null sinon. */
window.flAvantBracelet=function(k){try{
 var dep=flBraceletDepuis(); if(!(dep>0)||!k)return null;
 var q=String(k).split('-'), m0=flMinuitMsDe(k);
 var x=new Date(+q[0],+q[1]-1,+q[2]+1), m1=flMinuitMsDe(x.getFullYear()+'-'+(x.getMonth()+1)+'-'+x.getDate());
 if(m0==null||isNaN(m0)||m1==null||isNaN(m1))return null;
 if(dep>=m1)return 'jour';
 if(dep>m0)return Math.floor((dep-m0)/60000);
 return null;
}catch(e){return null;}};

/* Une séance que la personne a DÉCLARÉE (saisie, GPS, geste) ne part jamais. */
function _seanceDeclaree(s){return !!(s&&(s.auto===false||s.gps||s.geste||s.manuel));}
window.flSansAvantBracelet=function(K,L){try{
 var a=flAvantBracelet(K); if(a==null||!L||!L.length)return L;
 return L.filter(function(s){
  if(!s||_seanceDeclaree(s))return true;
  if(a==='jour')return false;
  return !(s.startMin!=null&&+s.startMin<a);
 });
}catch(e){return L;}};

/* ═══ 10 DÉC. 2026 — QUE DU MANUEL : LA DÉTECTION AUTOMATIQUE EST COUPÉE ═══════

   Jessica, au micro (Dino avec son téléphone, 1.6) : « une activité détectée ce
   matin de 10h39 à 11h33… pourtant j'ai pas fait grand-chose, et elle est notée
   12,1/20 ». Et les 5 LED du mode sport allumées en continu sans séance. Dino :
   « pour l'instant, on va le désactiver. On fait que du manuel. Parce que là,
   il croit lire un effort. » Le pouls du bracelet au repos n'est pas fiable
   (×2 prouvé contre la H10 le 3 déc., activité fantôme à 03:10 le 8 déc.).

   TANT QUE `FL_DETECTION_AUTO` EST FAUX :
    · plus aucune détection fraîche n'entre dans une journée (pouls, pas de
      l'iPhone ou du bracelet) — `syncSessions` ;
    · à partir du 10 déc., une journée ne garde que le DÉCLARÉ : séance lancée ou
      notée à la main, GPS, geste, nom donné à « C'était quoi ? », et les
      siestes. Les journées d'avant ne bougent pas ;
    · plus d'« activité en cours » devinée sur l'accueil (`flActiviteEnCours`) ;
    · le mode sport automatique reçoit un seuil que personne n'atteint, 220
      (`flEnvoyerSeuilEffort`) : il ne s'allume plus, et un bracelet allumé
      repasse au quotidien dans les 10 min. Le Stop d'une séance l'éteint tout
      de suite (pouls frais sous 220).
   Les pas, les calories et l'effort du jour restent comptés.
   RALLUMER : `window.FL_DETECTION_AUTO = true`. Banc : test-que-du-manuel.js. */
window.FL_DETECTION_AUTO=false;
window.FL_DETECTION_COUPEE_DEPUIS='2026-12-10';
window.flDetectionAutoCoupee=function(){return window.FL_DETECTION_AUTO===false;};
/* Le jour `K` (« 2026-12-9 ») est-il au 10 déc. ou après ? Lu sur le calendrier,
   jamais en texte (« 2026-12-9 » > « 2026-12-10 » en ordre alphabétique). */
window.flJourSansDetection=function(K){try{
 if(!window.flDetectionAutoCoupee())return false;
 var a=String(K||'').split('-'), b=String(window.FL_DETECTION_COUPEE_DEPUIS).split('-');
 if(a.length!==3||b.length!==3)return false;
 var x=new Date(+a[0],+a[1]-1,+a[2]).getTime(), y=new Date(+b[0],+b[1]-1,+b[2]).getTime();
 return isFinite(x)&&isFinite(y)&&x>=y;
}catch(e){return false;}};
function _seanceGardee(s){
 if(!s)return false;
 if(_seanceDeclaree(s)||s.type==='nap')return true;
 var S=s.sources||[];
 for(var i=0;i<S.length;i++)if(S[i]==='saisie'||S[i]==='user'||S[i]==='tracker')return true;
 return false;
}
window.flSeulementDeclare=function(K,L){try{
 if(!L||!L.length||!window.flJourSansDetection(K))return L;
 return L.filter(_seanceGardee);
}catch(e){return L;}};

window.flAvantBraceletPurger=function(){try{
 var n=0;
 for(var d=0;d<=35;d++){
  var K=tk(-d), L=DB.get('sessions_'+K,null); if(!L||!L.length)continue;
  var f=flSansAvantBracelet(K,L); if(f.length!==L.length){DB.set('sessions_'+K,f);n+=L.length-f.length;}
 }
 if(n)try{console.log('[flint] '+n+' activité(s) d\'avant le bracelet retirée(s)');}catch(e){}
 try{if(typeof flCaloriesOublier==='function')flCaloriesOublier();}catch(e){}
 return n;
}catch(e){return 0;}};

/* Une journée d'avant le bracelet : la forme d'un jour vide, comme sans
   bracelet, mais sans le nommer — le bracelet est là, il n'était pas encore là. */
window.flCaloriesAvantBracelet=function(k){
 var r=flCaloriesSansBracelet(k); r.sansBracelet=false; r.avantBracelet=true; r.manque=null; return r;
};

/* ═══ 28 SEPT. 2026 — L'ARCHIVE `secours.json` QUITTE LES BASES DES AUTRES ══════

   CE QUI SE PASSE, VÉRIFIÉ SUR 1.0 (d2942b4e), 1.1 (b4b68adc) ET main
   (8ae4891b) : 1,2 s après chaque chargement, le natif appelle
   `restaurerSecours()` sans aucune garde dans le code. Il lit `secours.json`
   — 344 Ko, l'archive personnelle d'APP-STORE.md § 5 — et verse dans toute
   base où elles manquent quatorze clés : les séances du 1er au 8 août 2026 et
   six journées de bracelet (≈ 900 battements par jour). LE CLIENT APP STORE
   EST À L'ABRI : en Release, `garde-hermeticite.sh` retire le fichier du
   paquet (phase de build présente dans les trois binaires publiés) et l'appel
   ne trouve rien. RESTENT EXPOSÉS les builds de DÉVELOPPEMENT posés par câble
   — le téléphone de quiconque dans l'entourage n'est pas la propriétaire.

   CE QUE ÇA FAIT CHEZ QUI N'EST PAS SA PROPRIÉTAIRE, mesuré sur un compte
   neuf : « 6 séances · 5 nuits suivies · 6 jours sur FLINT » au Profil, et des
   nuits étrangères dans les normales de soixante nuits (VFC, FC au repos)
   jusqu'au début d'octobre.

   DEUX GESTES, et le moteur peut les faire seul (le natif qui appelle reste
   en circulation) :
     1. FERMER LA PORTE : une base qui n'a jamais reçu l'archive reçoit
        `flSecours = 1285` au chargement, avant que le natif ne passe
        (1,2 s après `didFinish`) ; il répond alors « deja » et ne verse rien ;
     2. RETIRER CE QUI A ÉTÉ VERSÉ, une fois, et SEULEMENT si l'archive est
        étrangère : la propriétaire porte d'autres mesures de bracelet en
        juillet ou en août 2026, un compte ouvert depuis l'App Store (21 sept.)
        n'en a aucune. On efface — une copie des données d'une autre personne
        n'a rien à faire sur ce téléphone — et on le note (`flSecoursRetire`).
   Le banc : tests/test-sans-bracelet.js. */
var FL_SECOURS_SAISIES=/^(meals_|sante_|journal_|fljrnl_)/;
window.flSecoursEtranger=function(){try{
 if(DB.get('flSecours',null)!==1285)return false;
 var aArchive=false;
 for(var i=0;i<localStorage.length;i++){
  var k=localStorage.key(i)||'';
  if(FL_SECOURS_CLES[k]){aArchive=true;continue;}
  if(/^(hrfine_|hrbrut_)2026-[78]-\d+$/.test(k))return false;       /* sa propriétaire */
  if(!/^watch_2026-[78]-\d+$/.test(k))continue;
  if(/"(hr|actDet|rrH)":\[\[|"night":\{/.test(localStorage.getItem(k)||''))return false;
 }
 return aArchive;
}catch(e){return false;}};

window.flSecoursRetirer=function(){try{
 if(DB.get('flSecoursRetire',null)!=null)return 0;
 if(DB.get('flSecours',null)!==1285){DB.set('flSecours',1285);DB.set('flSecoursRetire','ferme');return 0;}
 if(!flSecoursEtranger()){DB.set('flSecoursRetire','garde');return 0;}
 var cles=[];
 for(var i=0;i<localStorage.length;i++){
  var k=localStorage.key(i)||'';
  if(/_2026-8-[1-8]$/.test(k)&&!FL_SECOURS_SAISIES.test(k))cles.push(k);
 }
 cles.forEach(function(k){try{DB.marque(k);localStorage.removeItem(k);}catch(e){}});
 try{if(typeof flWatchOublier==='function')flWatchOublier();}catch(e){}
 try{if(typeof flCaloriesOublier==='function')flCaloriesOublier();}catch(e){}
 window._flSansBraceletMemo=null;
 DB.set('flSecoursRetire',{t:Date.now(),n:cles.length});
 try{console.log('[flint] archive secours retirée de cette base : '+cles.length+' clés');}catch(e){}
 return cles.length;
}catch(e){return 0;}};

/* ═══ v2990 — LE BRACELET RETIRÉ : SES MINUTES EN QUARANTAINE, JAMAIS À LA POUBELLE ═══

   Dino, 29 oct. 2026 : « fais-moi un chantier qui règle le problème, pour que ce
   soit nickel quand le bracelet est retiré… pense bien à tout ». Le soir même, il
   retire son bracelet 45 min (21:26 → 22:11) : le lien tombe quatre fois, chaque
   coupure faisait oublier le retrait, et 18 minutes de faux pouls (96 figé, puis
   75-121 inventés) sont entrées dans sa journée. Avant, c'était l'inverse : le
   froid de son foot l'avait dit « posé », et 75 minutes PORTÉES avaient disparu
   — coupées de la mémoire du bracelet à l'import, sans retour possible.

   LE NATIF JUGE (`RegleNonPortFitcare`, RegleNonPort.swift) ; ICI ON APPLIQUE, ET
   TOUT EST RÉVERSIBLE. Le canal `nonport` porte des fenêtres {id, debut, fin
   (secondes), raison, statut}. Une fenêtre ouverte ou fermée met ses minutes en
   QUARANTAINE : `watch_K.hrMasque` [[minute, bpm, id]] pour le pouls,
   `watch_K.masques[canal]` pour la VFC, la SpO2, le stress, la respiration et la
   peau du bracelet. Une fenêtre RETIRÉE (le natif a trouvé, après coup, des pas
   avec un pouls dedans) les rend à leur canal. La mémoire du bracelet n'est plus
   découpée à l'import : elle arrive entière, et ce fichier la trie.

   POURQUOI LES LECTEURS N'ONT RIEN À SAVOIR. Les minutes masquées sortent de
   `hr` : la courbe du jour montre un trou (pas de hachures — un trou), les
   calories actives ne voient pas de faux 121, le stress n'a rien à estimer, la
   nuit au cœur (`flNuitDuCoeur`) et les siestes ne trouvent pas de pouls donc pas
   de nuit, la FC de repos, les normales, la VFC et la récup n'ont rien d'autre à
   lire, la détection des séances non plus. Un seul écrivain du masque, ici ;
   cent soixante-neuf lecteurs de `hr` intacts.

   LA PORTE. Le routeur d'index.html diffuse chaque message natif en
   `flintWatch` APRÈS l'avoir rangé : on écoute `nonport` (les fenêtres),
   `hrhistory` (la mémoire du bracelet) et `nightlog` (le brut rejoué, dont
   `hrSuspect`, les trames reçues pendant le retrait). La nuit est recoupée
   quand une minute a bougé. Banc : tests/test-retrait.js. */
var RETRAIT_CLE='flRetraitFenetres', RETRAIT_JOURS=8,
    RETRAIT_CANAUX=['hrvMontre','spo2','stressMontre','respMontre','tempPhoto'];

window.flRetraitFenetres=function(){try{var l=DB.get(RETRAIT_CLE,[]);return Array.isArray(l)?l:[];}catch(e){return [];}};

/* Les jours qu'une fenêtre touche (clés locales). */
function _retraitJours(f){
 var out={},a=(+f.debut)*1000,b=(+f.fin)*1000;
 if(!(b>=a))return [];
 for(var t=a;t<b+43200000;t+=43200000){var K=flCleLocaleDe(Math.min(t,b),null);if(K)out[K]=1;}
 return Object.keys(out);
}

/* Les fenêtres reçues : rangées par id (la dernière version gagne), 8 jours, puis
   appliquées aux jours qu'elles touchent — y compris une fenêtre retirée, qui rend. */
window.flRetraitNoter=function(data){try{
 var neuves=(data&&Array.isArray(data.fenetres))?data.fenetres:(data&&data.id!=null?[data]:[]);
 if(!neuves.length)return 0;
 var l=flRetraitFenetres(),par={},jours={},lim=Date.now()/1000-RETRAIT_JOURS*86400;
 l.forEach(function(f){if(f&&f.id!=null)par[f.id]=f;});
 neuves.forEach(function(f){
  if(!f||f.id==null||!(+f.fin>=+f.debut))return;
  var a=par[f.id];
  if(a&&a.debut===f.debut&&a.fin===f.fin&&a.statut===f.statut)return;   /* déjà là, telle quelle */
  if(a)_retraitJours(a).forEach(function(K){jours[K]=1;});
  par[f.id]={id:+f.id,debut:+f.debut,fin:+f.fin,raison:f.raison||'',statut:f.statut||'ouverte',preuve:f.preuve||''};
  _retraitJours(par[f.id]).forEach(function(K){jours[K]=1;});
 });
 var garde=Object.keys(par).map(function(k){return par[k];}).filter(function(f){return f.fin>lim;});
 DB.set(RETRAIT_CLE,garde);
 var n=0;Object.keys(jours).forEach(function(K){if(flRetraitAppliquer(K))n++;});
 return n;
}catch(e){return 0;}};

/* LA RE-MATÉRIALISATION D'UN JOUR : chaque minute dans une fenêtre active va en
   quarantaine, chaque minute en quarantaine hors de toute fenêtre active revient.
   Idempotente : rejouée cent fois, elle rend le même jour. */
window.flRetraitAppliquer=function(K){try{
 if(typeof wGet!=='function'||typeof wSaveK!=='function')return false;
 var m0=flMinuitMsDe(K);if(isNaN(m0))return false;m0=m0/1000;
 var act=flRetraitFenetres().filter(function(f){return f.statut!=='retiree';});
 var w=wGet(K);if(!w)return false;
 /* v2993 — LA MINUTE DU JOUR EST UNE HEURE LOCALE, PAS « MINUIT + N × 60 » : un jour de changement
    d'heure (25 h le 25 oct.) décalait toutes les minutes d'après 3 h d'une heure. */
 var _kp=String(K).split('-').map(Number);
 function idDe(min){var t=new Date(_kp[0],_kp[1]-1,_kp[2],Math.floor(min/60),min%60,30).getTime()/1000;for(var i=0;i<act.length;i++)if(act[i].debut<=t&&t<act[i].fin)return act[i].id;return null;}
 function trier(serie,quar){
  var garde=[],sort=[],rend=[],reste=[],vues={};
  (serie||[]).forEach(function(p){if(!p)return;var id=idDe(p[0]);if(id==null)garde.push(p);else sort.push([p[0],p[1],id]);});
  (quar||[]).forEach(function(p){if(!p)return;var id=idDe(p[0]);if(id==null)rend.push([p[0],p[1]]);else reste.push(p);});
  if(!sort.length&&!rend.length)return null;
  garde.forEach(function(p){vues[p[0]]=1;});
  rend.forEach(function(p){if(!vues[p[0]])garde.push(p);});
  garde.sort(function(a,b){return a[0]-b[0];});
  var q={};reste.forEach(function(p){q[p[0]]=p;});sort.forEach(function(p){q[p[0]]=p;});   /* une minute, une valeur : la plus récente */
  return {serie:garde,quar:Object.keys(q).map(function(k){return q[k];}).sort(function(a,b){return a[0]-b[0];})};
 }
 var bouge=false,r=trier(w.hr,w.hrMasque);
 if(r){w.hr=r.serie;w.hrMasque=r.quar;bouge=true;}
 RETRAIT_CANAUX.forEach(function(c){
  var q=(w.masques&&w.masques[c])||null;
  if(!(w[c]&&w[c].length)&&!(q&&q.length))return;
  var x=trier(w[c],q);if(!x)return;
  w[c]=x.serie;w.masques=w.masques||{};w.masques[c]=x.quar;bouge=true;
 });
 if(!bouge)return false;
 wSaveK(K);
 try{if(typeof window.flNuitRecouper==='function')window.flNuitRecouper(K);}catch(e){}
 try{console.log('[flint] retrait du bracelet : '+K+' — '+(w.hrMasque||[]).length+' minute(s) de pouls en quarantaine');}catch(e){}
 return true;
}catch(e){return false;}};

/* LES TRAMES REÇUES PENDANT LE RETRAIT ([[ts, bpm, id]], `SerieBrute.suspects`) :
   une minute (la médiane) en quarantaine, avec l'id de sa fenêtre — jamais dans
   `hr`. Si la fenêtre est un jour retirée, la re-matérialisation les rend. */
window.flRetraitSuspects=function(pts){try{
 if(!pts||!pts.length||typeof wGet!=='function'||typeof wSaveK!=='function')return 0;
 var par={};
 pts.forEach(function(p){
  if(!p||p.length<2||!(p[1]>25&&p[1]<240))return;
  var K=flCleLocaleDe(p[0]*1000,null),mn=flMinuteLocaleDe(p[0]*1000,null);if(!K||mn==null)return;
  var j=(par[K]=par[K]||{});(j[mn]=j[mn]||{v:[],id:p[2]}).v.push(p[1]);
 });
 var n=0;
 Object.keys(par).forEach(function(K){
  var w=wGet(K),q=w.hrMasque||[],vues={},neuf=0;
  q.forEach(function(p){vues[p[0]]=1;});
  (w.hr||[]).forEach(function(p){vues[p[0]]=1;});
  Object.keys(par[K]).forEach(function(mn){
   if(vues[mn])return;
   var a=par[K][mn].v.sort(function(x,y){return x-y;});
   q.push([+mn,a[(a.length-1)>>1],par[K][mn].id]);neuf++;
  });
  if(!neuf)return;
  w.hrMasque=q;wSaveK(K);n+=neuf;
  flRetraitAppliquer(K);   /* une fenêtre déjà retirée les rend tout de suite */
 });
 return n;
}catch(e){return 0;}};

/* Les minutes masquées d'un jour : ce qu'un écran ou l'export peut dire (« bracelet
   retiré 45 min »), sans jamais les compter comme mesurées. */
window.flMinutesRetirees=function(K){try{var w=DB.get('watch_'+K,null);return (w&&w.hrMasque)?w.hrMasque.length:0;}catch(e){return 0;}};

(function(){
 if(typeof document==='undefined'||!document.addEventListener)return;
 document.addEventListener('flintWatch',function(ev){try{
  var d=ev&&ev.detail;if(!d)return;
  if(d.type==='nonport'){flRetraitNoter(d.data);return;}
  if(d.type!=='hrhistory'&&d.type!=='nightlog')return;
  if(d.type==='nightlog'&&d.data&&d.data.hrSuspect)flRetraitSuspects(d.data.hrSuspect);
  var l=flRetraitFenetres();if(!l.length)return;
  var jours={};l.forEach(function(f){_retraitJours(f).forEach(function(K){jours[K]=1;});});
  Object.keys(jours).forEach(function(K){flRetraitAppliquer(K);});
 }catch(e){}});
})();
