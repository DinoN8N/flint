/* ═══════════════════════════════════════════════════════════════════════════
   flint-classement.js — CE QU'UNE DÉTECTION A LE DROIT DE S'APPELER,
   ET LES PAS QU'UNE ACTIVITÉ A LE DROIT DE COMPTER

   ═══ 28 SEPTEMBRE 2026 — LA RÈGLE CHANGE DE CENTRE ════════════════════════

   DINO : « énormément de marches remontent simplement comme Activité […] Une
   vraie marche doit être reconnue comme Marche beaucoup plus souvent », et
   dans la même demande « pendant une séance de musculation, le système peut
   compter 1 437 pas alors que l'utilisateur n'a évidemment pas marché autant ».
   Le principe qu'il pose : « Marche certaine → Marche · Activité certaine
   mais type inconnu → Activité · Pas certains → compter · Pas incertains →
   ne pas compter ».

   LA RÈGLE DU 20 SEPTEMBRE (plus bas) ÉTAIT JUSTE SUR LES SPORTS ET FAUSSE
   SUR LES MARCHES. Elle exigeait que les trois quarts des MINUTES soient à
   40 pas : une marche qui s'arrête à un feu, dans une boutique, devant une
   vitrine ne les tient pas. Mesuré sur la base du téléphone du 28 septembre :
   des cinq fenêtres que Dino a lui-même nommées « Marche » via la question,
   AUCUNE ne passait. Et un seul maximum cardiaque parasite suffisait à tout
   refuser.

   LA MESURE, `outils/audit-nom-detection.js`, contre ce que Dino a nommé :
       base                   segments   « Marche » 20 sept. → 28 sept.   sports nommés Marche
       téléphone, 28 sept.       158           16  →  87                        0
       export, 16 sept.          127           15  →  77                        0
       Félix, 18 sept.           102            8  →  76                        0
   Marches nommées par Dino : 0 sur 5 → 3 sur 5. Les deux qui restent
   « Activité » (0,59 et 0,65 de leurs pas en déplacement) sont des flâneries
   faites surtout d'arrêts : c'est le prix de la marge gardée du côté des sports.

   CE QUI LA REMPLACE, À LA MINUTE (le chemin par tranches n'a pas bougé) :
   on ne demande plus « la cadence est-elle tenue partout ? » mais « d'où
   viennent les pas ? ». Une marche avec des arrêts reste une marche si ses
   pas viennent d'un DÉPLACEMENT — trois minutes d'affilée à la cadence de
   déclaration, la preuve même qui allume le détecteur. Une séance de salle
   produit ses pas par minutes isolées, et c'est ce qui la trahit.

     ① LE DÉPLACEMENT — quatre pas sur cinq au moins viennent d'enchaînements
        de marche (`flMinutesLocomotion`, voir § LE DÉPLACEMENT).
     ② L'ALLURE — pas deux minutes à cadence de course (140 pas et plus).
        Une marche rapide en touche une ; le football tranquille du
        14 septembre en a deux (212 et 149), les courses de 7 à 48.
     ③ LE CŒUR — neuf battements mesurés sur dix sous la Z2, au lieu de
        TOUS : un seul point parasite ne condamne plus une marche. Et une
        fenêtre que `flFcFiable` déclare incohérente ne prouve toujours rien.

   ET LES PAS SUIVENT LA MÊME PREUVE. Une activité qui n'est pas un
   déplacement (« Activité », Musculation, Vélo…) ne compte que les pas de
   ses enchaînements de marche — `flPasConfirmes`. Une Marche, une Course,
   une Randonnée comptent tout (`flPasCompteEntier`). Le total du JOUR ne
   bouge pas : c'est le podomètre du bracelet, et il reste la référence.
   Dossier et mesures : CHANTIER-ACTIVITE-DETECTEE.md § IX.

   ═══ LE 20 SEPTEMBRE — L'HISTOIRE QUI A POSÉ LA DISSYMÉTRIE ════════════════

   DINO, 20 SEPTEMBRE 2026 : « je suis allé jouer tranquillement au football
   avec des amis […] Flint a pourtant classé automatiquement cette période
   comme une marche. […] Je préfère largement que Flint dise "j'ai détecté
   quelque chose mais je ne sais pas exactement quoi" plutôt qu'il fournisse
   une information fausse avec assurance. »

   LA RÈGLE PRODUIT, ET ELLE EST DISSYMÉTRIQUE PAR DÉCISION :
       un faux « Activité détectée » coûte moins qu'un faux « Marche ».
   On ne cherche donc pas le nom le plus probable, on cherche le nom qu'on
   peut DÉMONTRER. Sans démonstration, le doute se dit.

   ═══ POURQUOI LA RÈGLE D'AVANT NE SUFFISAIT PAS ═══════════════════════════

   Le matin même, `nomDetecte` demandait UNE chose : que la cadence MOYENNE du
   segment tienne les 40 pas/min qu'il faut pour déclarer une marche. Ça a
   suffi à écarter la musculation (21 à 33 pas/min sur les quatre séances
   étiquetées du relevé du 16 septembre). Ça n'écarte pas le football :

       Football 13 sept ·  75 min · 5 587 pas ·  74 pas/min  → « Marche »
       Football 14 sept ·  61 min · 3 370 pas ·  55 pas/min  → « Marche »
       Football 15 sept · 153 min · 7 474 pas ·  49 pas/min  → « Marche »

   UNE MOYENNE NE DIT RIEN D'UNE ALTERNANCE. Une brésilienne, c'est courir dix
   secondes, s'arrêter, repartir — beaucoup de pas, jamais une marche. La
   moyenne d'un quart d'heure de course et d'un quart d'heure debout ressemble
   trait pour trait à une demi-heure de marche tranquille. C'est ce que le
   détecteur lisait, et c'est ce qu'il annonçait.

   ═══ LES TROIS CRITÈRES, ET AUCUN N'INVENTE DE SEUIL ══════════════════════

   ① LA CADENCE MOYENNE TIENT LE SEUIL DE DÉCLARATION (`forte`, 40 pas/min).
     C'est la règle du matin, conservée telle quelle. Elle écarte la salle.

   ② ELLE LE TIENT PARTOUT, PAS EN MOYENNE. Les trois quarts au moins des
     fenêtres mesurées du segment — minutes, ou tranches quand la montre n'a
     envoyé que des blocs — sont à `forte`. C'est LE critère neuf, et le seul
     qui sépare un terrain de foot d'un trottoir. La fraction n'est pas
     choisie ici : c'est déjà celle de `MARCHE_MIN_PAS`, « les trois quarts de
     ce qu'une marche tout juste acceptable produirait ».

   ③ LE CŒUR NE DIT PAS LE CONTRAIRE. Deux façons pour lui de contredire, et
     aucune n'invente de nombre :
       · le battement le plus haut de la fenêtre atteint la Z2 de la personne
         — la borne que `flZonesBpm` calcule déjà sur SA réserve cardiaque
         (Karvonen), pas un pourcentage posé ici. Une marche ne fait pas monter
         le cœur en zone d'effort ; un foot tranquille, si, par salves ;
       · ou la fenêtre est celle que `flFcFiable` déclare INCOHÉRENTE : « N
         minutes à cadence de course (130 pas/min et plus) avec un pouls sous
         la Z2 100 % du temps — le capteur a probablement perdu le pouls ».
         Un calme qu'on a déjà démontré faux ne peut pas servir de preuve de
         calme. C'est le seul cas du relevé où ① et ② tiennent sur une course :
         le 9 septembre, 112 pas/min pour 62 de moyenne cardiaque.

   MESURE SUR LES 127 SEGMENTS DU RELEVÉ DU 16 SEPTEMBRE (`outils/audit-nom-detection.js`),
   jugée contre les séances que Dino a lui-même nommées :

       règle                              « Marche »   faux sur un sport connu
       ① seule (la règle du matin)            85              13
       ① + ②                                  23               8
       ① + ② + ③                              15               0

   LES TROIS FOOTBALLS TOMBENT, LES QUATRE MUSCULATIONS AUSSI, et les sept
   courses avec — une course n'est pas une marche non plus.

   ET AUCUNE DES QUINZE MARCHES SURVIVANTES N'EST UN SPORT ÉTIQUETÉ : ce que la
   règle retire, elle le retire à des segments que personne n'avait nommés. La
   plus lente fait 58 pas/min, la plus rapide 112, et pas une n'a poussé le
   cœur en Z2.

   CE QUE LA RÈGLE COÛTE, ET IL FAUT LE DIRE : 85 segments s'appelaient
   « Marche », il en reste 15. Les 70 autres deviennent « Activité détectée ».
   Aucune mesure ne bouge — ni bornes, ni pas, ni calories, ni effort — et
   l'utilisateur peut nommer chacune d'un doigt. C'est le marché que Dino a
   explicitement demandé : « je préfère largement que Flint dise j'ai détecté
   quelque chose mais je ne sais pas exactement quoi ».

   ═══ CE QU'UNE ABSENCE DE MESURE A LE DROIT DE FAIRE ══════════════════════

   Elle empêche de conclure « Marche », elle ne la prouve jamais. Et les deux
   critères mesurés ne sont pas de même nature, donc leur absence ne se traite
   pas pareil :

     · ② est une PREUVE. Sans répartition des pas dans le temps, on n'a rien
       démontré du tout : le segment reste « Activité ». C'est le sens même de
       la demande — on ne nomme pas ce qu'on n'a pas vu.
     · ③ est une CONTRADICTION. Sans courbe cardiaque, il n'y a rien qui
       contredise ; on ne dégrade pas un segment parce qu'un capteur s'est tu.
       C'est la règle de la maison — une absence n'est pas une mesure — et la
       renverser ici effacerait toutes les marches des jours sans bracelet.

   ═══ CE QUE CE FICHIER NE FAIT PAS, ET NE FERA PAS ════════════════════════

   IL NE DEVINE AUCUN SPORT. Il répond à une seule question — « est-ce une
   marche ? » — par oui ou par « je ne sais pas ». Le nom d'un sport vient du
   détecteur cardiaque (qui lit ce que la montre annonce) ou de l'utilisateur
   lui-même. Ce fichier n'a pas de troisième réponse et n'en aura pas.

   IL NE LIT PAS LE REGISTRE D'APPRENTISSAGE. `flApprentissageClassement` range
   les corrections de l'utilisateur pour qu'on puisse un jour les MESURER ;
   s'en servir ici pour nommer plus hardiment serait exactement ce que Dino
   interdit dans la même demande : « ne jamais utiliser cet apprentissage pour
   commencer à classifier agressivement des activités ambiguës ».

   IL NE TOUCHE NI AUX BORNES, NI À L'EFFORT, NI AUX CALORIES. La fenêtre que
   le détecteur trouve est juste — c'est le constat du 20 septembre au matin,
   et il n'a pas bougé. On ne corrige que le MOT.

   ═══ § LE GARDE : CE QUI ARRIVE SI CE FICHIER N'EST PAS LÀ ════════════════

   MESURÉ, PAS SUPPOSÉ. Les trois appels du détecteur vers ce module sont gardés
   par un `typeof`, et la première version ne l'était pas. Sur le banc du
   23 août, la marche de 10h39 — 73 minutes, 5 073 pas mesurés — n'est pas
   devenue « Activité » : elle a DISPARU. `syncSessions` enveloppe la détection
   au pas dans un `try/catch` muet ; un `ReferenceError` sur une seule fenêtre
   emporte donc TOUTES les marches de la journée, sans une trace.

   LE MODULE PEUT MANQUER POUR DE VRAIES RAISONS : une mise à jour OTA à moitié
   arrivée, un cache de service worker en travers, un banc qui prélève une
   fonction sans son voisin. Aucune ne justifie de perdre cinq mille pas.

   LE REPLI EST LE NOM CONSERVATEUR, et c'est la même règle que partout ici :
   sans le module, aucune preuve n'est calculable, donc rien n'est démontré,
   donc « Activité ». La rangée vit, ses mesures sont intactes, et l'utilisateur
   peut la nommer. Le repli inverse — « Marche » par défaut — rendrait le défaut
   que ce fichier existe pour corriger.

   ═══ § LA PORTE : QUI A LE DROIT DE SE VOIR POSER LA QUESTION ═════════════

   Dire « Activité » ne sert à rien si personne ne peut répondre. La question
   (`needsClassification`, dans `flEtatActivite`) était réservée aux activités
   dont le moteur avait crédité au moins une minute d'effort CARDIAQUE —
   `kcalEtat` à `cardio` ou `mixte`. Ce garde existe pour une bonne raison,
   mesurée en v1729 : cinq séances de la base arrivaient sans nom, dont une de
   129 minutes à 71 bpm SANS UN PAS. La montre avait déclaré une séance, rien
   ne la soutenait, et poser « C'était quoi ? » dessus aurait fait cliquer
   quelqu'un dans le vide.

   IL VISAIT UNE SÉANCE DÉCLARÉE PAR LA MONTRE, PAS UNE DÉTECTION AU PAS. Une
   activité que le détecteur de marche a trouvée a déjà franchi ses planchers —
   600 pas et 15 minutes, et trois minutes consécutives de cadence soutenue
   pour seulement s'allumer. Le mouvement EST la preuve qu'il s'est passé
   quelque chose ; c'est même la seule chose dont on soit sûr. `source:'pas'`
   ouvre donc la porte au même titre que le cœur — sans quoi le football que
   ce fichier refuse de nommer resterait muet, et la règle produit n'aurait
   rien changé pour Dino.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* La même fraction que `MARCHE_MIN_PAS` dans index.html : les trois quarts.
     Elle y dit « les trois quarts de ce qu'une marche acceptable produirait »,
     elle dit ici « les trois quarts de ses fenêtres à cette cadence ». Un seul
     chiffre, deux applications de la même idée — pas un seuil de plus. */
  var PART_TENUE = 0.75;

  /* La Z2 du jour, en battements. `flZonesBpm` gèle les bornes par jour et les
     dérive de la réserve cardiaque réelle : deux personnes de même maximale
     n'ont pas la même Z2, et c'est précisément ce qu'on veut ici. Absente —
     profil incomplet, réserve absurde — on rend `null`, et le critère ③ se
     tait au lieu de trancher sur une borne inventée. */
  function zone2(jour) {
    try {
      var z = (typeof window.flZonesBpm === 'function') ? window.flZonesBpm(jour) : null;
      return (Array.isArray(z) && z.length === 5 && z[1] > 0) ? +z[1] : null;
    } catch (e) { return null; }
  }

  /* ═══ 28 SEPT. — LE DÉPLACEMENT : CE QUI PROUVE QU'ON A MARCHÉ ═════════════

     L'ACTIVITÉ ET LE DÉPLACEMENT SONT DEUX QUESTIONS. Le détecteur de pas dit
     qu'il s'est passé quelque chose ; il ne dit pas que les jambes ont porté
     le corps d'un point à un autre. Le podomètre du bracelet compte des
     mouvements du POIGNET — une série de développé couché, un haltère, une
     vibration de guidon lui ressemblent. Ce qui ne lui ressemble pas, c'est la
     DURÉE : on ne soulève pas une barre trois minutes d'affilée à quarante
     « pas » par minute, on marche.

     LA PREUVE EST CELLE DU DÉTECTEUR, SANS UN SEUIL DE PLUS. Une minute est un
     déplacement quand elle appartient à un enchaînement :
       · ALLUMAGE_MIN minutes CONSÉCUTIVES à MARCHE_FORTE (3 × 40 pas) — c'est
         l'allumage de `marchesALaMinute`, « traverser une pièce » n'y suffit
         pas ;
       · prolongé des deux côtés par les minutes contiguës à MIN_PLANCHER
         (10 pas) — la traîne de `fermerRompu`, le ralentissement au bout
         d'une rue. Une minute vide coupe : l'élan ne traverse pas un arrêt.
     Les trois nombres sont PASSÉS par index.html (`flSeuilsMarche`) ; les
     valeurs par défaut ci-dessous ne servent qu'à un web où ils manquent.

     MESURÉ sur la musculation du 28 septembre, 12:16 → 13:09 : le bracelet
     compte 1 437 pas, dont 573 dans l'arrivée à la salle (12:16 → 12:22, 73 à
     112 pas par minute — l'enchaînement commence à 12:14, avant la fenêtre).
     Le reste est fait de minutes isolées — 26, 50, 10,
     12, 32, 29, 40, 7, 45… — et de deux salves de deux minutes : aucune ne
     tient trois minutes. ⚠️ Le téléphone de Dino, dans sa poche, a compté
     1 304 pas sur 12:10 → 12:59 : une partie de ces mouvements étaient de
     vrais pas. La règle ne sait pas lesquels, elle ne compte donc que ceux
     qu'elle peut DÉMONTRER — c'est la consigne (« pas incertains → ne pas
     compter »), et c'est un choix prudent, pas une mesure exacte. */
  var SEUILS_DEFAUT = { forte: 40, allumage: 3, plancher: 10 };
  function seuils() {
    var s = window.flSeuilsMarche;
    return (s && s.forte > 0 && s.allumage > 0 && s.plancher > 0) ? s : SEUILS_DEFAUT;
  }

  /* Les 1 440 minutes d'une journée, vrai = déplacement. Le résultat vit sur
     l'objet `p` lui-même, non énumérable : `flPasParMinute` en fabrique un neuf
     à chaque appel, donc la mémoire meurt avec la donnée qu'elle résume —
     aucune chance de servir une journée qui a bougé. */
  window.flMinutesLocomotion = function (p) {
    if (!p || !p.m || !p.vu) return null;
    if (p._flLoco) return p._flLoco;
    var S = seuils(), n = p.m.length, en = new Array(n), i, j, a, b, q;
    for (i = 0; i < n; i++) en[i] = false;
    function v(k) { return p.vu[k] ? (+p.m[k] || 0) : -1; }
    i = 0;
    while (i < n) {
      if (v(i) < S.forte) { i++; continue; }
      j = i; while (j < n && v(j) >= S.forte) j++;
      if (j - i >= S.allumage) {
        a = i; b = j - 1;
        while (a - 1 >= 0 && v(a - 1) >= S.plancher) a--;
        while (b + 1 < n && v(b + 1) >= S.plancher) b++;
        for (q = a; q <= b; q++) en[q] = true;
      }
      i = j;
    }
    try { Object.defineProperty(p, '_flLoco', { value: en, enumerable: false }); } catch (e) {}
    return en;
  };

  /* UNE MINUTE DE COURSE. La marche de Dino plafonne vers 120 pas par minute
     et touche 140 une fois, au plus, sur une sortie rapide (19 août). Au-delà,
     les jambes courent — ou le poignet s'agite plus vite qu'un pas. */
  var CADENCE_COURSE = 140;

  /* CE QU'UNE FENÊTRE DIT DU DÉPLACEMENT — la matière du verdict et des pas.
     `pauses` : les arrêts d'un tracker (bruts ou normalisés), qui ne sont pas
     la séance. `hr` : la série `[minute, bpm]` de la journée, facultative.
     Rend `null` quand le bracelet n'a décrit aucune minute : il n'était pas
     là, il n'a pas mesuré une absence de pas. */
  window.flLocomotion = function (p, deb, fin, pauses, hr) {
    try {
      var en = window.flMinutesLocomotion(p);
      if (!en || !(fin > deb)) return null;
      var ps = null;
      if (pauses && pauses.length) {
        ps = (typeof window.flPausesDe === 'function') ? window.flPausesDe({ pauses: pauses }) : pauses;
      }
      var arret = function (m) {
        return !!(ps && ps.length && typeof window.flEnPause === 'function' && window.flEnPause(m, ps));
      };
      var d = Math.max(0, Math.round(deb)), f = Math.min(en.length, Math.round(fin));
      var pas = 0, conf = 0, vues = 0, course = 0;
      for (var i = d; i < f; i++) {
        if (!p.vu[i] || arret(i)) continue;
        var x = +p.m[i] || 0;
        vues++; pas += x;
        if (en[i]) conf += x;
        if (x >= CADENCE_COURSE) course++;
      }
      if (!vues) return null;
      var o = { pas: pas, pasConfirmes: conf, part: (pas > 0 ? conf / pas : null),
                minutesCourse: course, minutesVues: vues, p90Hr: null, nHr: 0 };
      /* LE NEUVIÈME DÉCILE, PAS LE MAXIMUM. Le capteur optique d'un poignet
         qui marche lâche des points isolés — 55 puis 117 puis 56 dans trois
         minutes voisines, sur la marche du 21 septembre. Un maximum les prend
         pour un effort ; le neuvième décile les laisse passer et garde un
         effort tenu, qui en occupe bien plus d'un dixième. */
      if (hr && hr.length) {
        var v = [];
        for (var k = 0; k < hr.length; k++) {
          var h = hr[k];
          if (h && h[1] > 0 && h[0] >= d && h[0] < f && !arret(h[0])) v.push(+h[1]);
        }
        o.nHr = v.length;
        if (v.length >= 3) { v.sort(function (x, y) { return x - y; }); o.p90Hr = v[Math.floor(v.length * 0.9)]; }
      }
      return o;
    } catch (e) { return null; }
  };

  /* Les pas qu'une fenêtre peut DÉMONTRER, ou `null` sans canal à la minute. */
  window.flPasConfirmes = function (p, deb, fin, pauses) {
    var l = window.flLocomotion(p, deb, fin, pauses, null);
    return l ? l.pasConfirmes : null;
  };

  /* ═══ LES ACTIVITÉS DONT LES PAS SONT L'ACTIVITÉ ══════════════════════════
     Marcher, courir, monter : chaque pas en fait partie, on les compte TOUS
     (« Marche claire → compter les pas normalement »). Le reste — l'inconnu
     « Activité », la salle, le vélo, la natation, les sports de balle —
     ne compte que les pas de ses enchaînements. Un football garde ainsi
     presque tout (on y court sans arrêt : 95 à 100 % de ses pas sont des
     enchaînements sur les quatre matchs de fin septembre) ; une salle de
     musculation garde ses allées et venues.
     La liste est celle du catalogue, famille « course & marche » (Marche
     digestive comprise), plus l'Alpinisme que Dino a déjà répondu une fois. */
  var NOMS_DEPLACEMENT = /^(marche|randonnee|rando|course|trail|sprint|athletisme|escalier|footing|jogging|alpinisme)/;
  function simple(t) {
    var s = String(t || '').toLowerCase();
    try { s = s.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
    return s.trim();
  }
  window.flPasCompteEntier = function (s) {
    return NOMS_DEPLACEMENT.test(simple(s && (s.name || s.nom)));
  };

  /* RECOMPTER LES PAS D'UNE ACTIVITÉ SELON SON NOM — la porte des écritures
     qui n'en passent pas par `flDeriverMetriques` : un renommage, la passe de
     l'historique. `p` se passe quand l'appelant l'a déjà (une journée entière
     à recompter) ; sans canal à la minute on ne touche à rien. Rend vrai
     quand le nombre a changé. */
  window.flRecompterPas = function (k, s, p) {
    try {
      /* Une activité sans pas n'en reçoit pas ; une fenêtre que le moteur
         refuse (`fenetreOk:false`) ne porte rien, on ne lui rend rien. */
      if (!s || s.type === 'nap' || s.startMin == null || s.pas == null || s.fenetreOk === false) return false;
      p = p || ((typeof window.flPasParMinute === 'function') ? window.flPasParMinute(k) : null);
      if (!p || !p.m) return false;
      var fin = (s.endMin != null) ? +s.endMin : (+s.startMin + (+s.dur || 0));
      var l = window.flLocomotion(p, +s.startMin, fin, s.pauses, null);
      if (!l) return false;
      /* ON NE TRANSFORME QUE CE QU'ON SAIT LIRE. Le nombre rangé doit être le
         brut OU le démontré de cette même fenêtre ; sinon il vient d'un autre
         calcul — les totaux de blocs d'avant la v1413, quand la montre ne
         décrivait pas encore ses minutes. Mesuré sur la base du 28 sept. : un
         Badminton du 4 août rangé à 2 757 pas dont 66 seulement sont décrits à la
         minute ; le recompter aurait écrit 0 sur une mesure qu'on n'a pas. */
      if (+s.pas !== l.pas && +s.pas !== l.pasConfirmes) return false;
      var n = window.flPasCompteEntier(s) ? l.pas : l.pasConfirmes;
      if (s.pas === n) return false;
      s.pas = n;
      return true;
    } catch (e) { return false; }
  };

  /* ═══ LA PREUVE : COMBIEN DE FENÊTRES TIENNENT VRAIMENT LA CADENCE ════════

     Les deux formes que le détecteur sait produire, et pas une de plus. Elles
     vivent ICI et non dans le détecteur parce que c'est la règle du nom qui
     les consomme : le jour où le critère ② change de forme, un seul fichier
     bouge.

     LES CREUX TOLÉRÉS COMPTENT COMME DES ÉCHECS, et c'est tout l'objet. Le
     détecteur ACHÈTE du silence pour ne pas couper une sortie en trois à un
     feu rouge — la fenêtre qui en sort est juste. Mais ce silence acheté est
     exactement ce qui distingue un terrain de foot d'un trottoir, et le
     compter comme de la marche reviendrait à effacer la seule différence
     qu'on cherche à voir.

     Rendent `null` quand il n'y a rien à compter : pas de fenêtre, pas de
     preuve, et le verdict en tire la conséquence. */
  window.flPartMinutesTenues = function (p, deb, fin, forte) {
    if (!p || !p.vu || !p.m || !(fin > deb) || !(forte > 0)) return null;
    var t = 0, n = 0;
    for (var i = deb; i < fin; i++) { n++; if (p.vu[i] && p.m[i] >= forte) t++; }
    return n ? t / n : null;
  };

  window.flPartTranchesTenues = function (tr, largeur, forte) {
    if (!tr || !tr.length || !(largeur > 0) || !(forte > 0)) return null;
    var t = 0;
    for (var i = 0; i < tr.length; i++) if (tr[i][1] / largeur >= forte) t++;
    return t / tr.length;
  };

  /* ═══ LE VERDICT ══════════════════════════════════════════════════════════

     `seg`   le segment tel que le détecteur le rend. Au chemin À LA MINUTE on
             y lit `loco` (`flLocomotion` sur sa fenêtre) et `fcIncoherent` ;
             au chemin PAR TRANCHES, `partForte`, `maxHr` et `fcIncoherent`.
             Nul : aucune preuve, et le verdict le dit.
     `pas`   le nombre de pas, `dur` la durée en minutes, `K` la clé du jour.
     `forte` le seuil de déclaration du détecteur (MARCHE_FORTE), PASSÉ plutôt
             que recopié : une seule vérité, et elle vit dans index.html.

     Rend `{nom, ti, tenus, manques}`. `manques` nomme les critères qui n'ont
     pas été démontrés — c'est ce qui permet à un diagnostic de dire POURQUOI
     une activité est restée sans nom, plutôt que de le faire deviner. */
  /* QUATRE PAS SUR CINQ. Mesuré sur la base du téléphone du 28 septembre et
     l'export de Félix du 18 : aucune séance de salle ou de renforcement
     étiquetée ne dépasse 0,72 parmi celles que le cœur et l'allure laissent
     passer (le football et la course, eux, tombent sur le cœur ou l'allure) ;
     les marches que Dino a nommées et que la règle retrouve sont à 0,87 et
     plus. Le seuil tient la marge du côté des sports. */
  var PART_DEPLACEMENT = 0.8;
  /* Deux minutes de course suffisent à dire qu'on a couru : une marche rapide
     en touche une au plus, le football tranquille du 14 septembre deux. */
  var MINUTES_COURSE = 2;

  window.flVerdictMarche = function (seg, pas, dur, K, forte) {
    var g = seg || {};
    pas = +pas; dur = +dur; forte = +forte;
    var tenus = [], manques = [];
    var z2 = zone2(K);

    /* ═══ 9 déc. 2026 — DES PAS DE L'IPHONE, C'EST UNE MARCHE ══════════════════
       Dino : « 2 activités sont apparues, très probablement de mon iPhone ; il ne
       capte pas mes battements, donc c'est juste des pas… il faut les noter comme
       marches. C'est pas des activités. Faut pas les afficher comme quand la
       montre détecte une activité avec une augmentation du battement cardiaque. »
       Le téléphone ne voit que des pas : la cadence, la régularité, le
       déplacement sont des critères pour départager une marche d'un sport VU AU
       POIGNET, pas pour juger une poche. Il reste un seul juge : le cœur du
       bracelet. S'il est monté (au-dessus de la Z2), c'est une activité ; sinon,
       une marche. Une mesure du cœur démontrée fausse ne compte ni pour ni contre. */
    if (g.capteur === 'sante') {
      var hr = (g.loco && g.loco.p90Hr != null) ? g.loco.p90Hr : g.maxHr;
      if (g.fcIncoherent === true || hr == null || z2 == null) tenus.push('coeurMuet');
      else if (+hr < z2) tenus.push('coeur');
      else manques.push('coeur');
      var mi = !manques.length;
      return { nom: mi ? 'Marche' : 'Activité', ti: mi ? 'walk' : null,
               tenus: ['iphone'].concat(tenus), manques: manques };
    }

    /* ═══ À LA MINUTE — la règle du 28 septembre ═══════════════════════════ */
    if (g.loco && g.loco.part != null) {
      /* ① le déplacement : d'où viennent les pas */
      if (g.loco.part >= PART_DEPLACEMENT) tenus.push('deplacement');
      else manques.push('deplacement');
      /* ② l'allure : une marche ne court pas */
      if ((+g.loco.minutesCourse || 0) < MINUTES_COURSE) tenus.push('allure');
      else manques.push('course');
      /* ③ le cœur : neuf battements sur dix sous la Z2. Une absence ne prouve
         rien contre ; une mesure que le moteur a démontrée fausse, rien pour. */
      if (g.fcIncoherent === true) manques.push('coeurIncoherent');
      else if (g.loco.p90Hr == null || z2 == null) tenus.push('coeurMuet');
      else if (+g.loco.p90Hr < z2) tenus.push('coeur');
      else manques.push('coeur');
      var m1 = !manques.length;
      return { nom: m1 ? 'Marche' : 'Activité', ti: m1 ? 'walk' : null,
               tenus: tenus, manques: manques };
    }

    /* ═══ PAR TRANCHES — la règle du 20 septembre, inchangée ═════════════════
       Sans répartition à la minute, aucun enchaînement ne se démontre : on
       garde les trois critères d'avant, qui sont PLUS stricts. */
    /* ① la cadence moyenne */
    if (dur > 0 && pas > 0 && forte > 0 && (pas / dur) >= forte) tenus.push('cadence');
    else manques.push('cadence');

    /* ② la cadence TENUE — une preuve : son absence interdit de conclure */
    if (g.partForte == null) manques.push('repartition');
    else if (g.partForte >= PART_TENUE) tenus.push('regularite');
    else manques.push('regularite');

    /* ③ le cœur — une contradiction : son absence ne prouve rien contre, mais
       une mesure que le moteur a démontrée fausse ne prouve rien pour. */
    if (g.fcIncoherent === true) manques.push('coeurIncoherent');
    else if (g.maxHr == null || z2 == null) tenus.push('coeurMuet');
    else if (+g.maxHr < z2) tenus.push('coeur');
    else manques.push('coeur');

    var marche = !manques.length;
    return { nom: marche ? 'Marche' : 'Activité',
             ti: marche ? 'walk' : null,
             tenus: tenus, manques: manques };
  };

  /* L'appel court, pour les deux endroits du moteur qui écrivent une rangée.
     Le nom seul — le reste du verdict n'intéresse que les diagnostics. */
  window.flNomDetecte = function (seg, pas, dur, K, forte) {
    return window.flVerdictMarche(seg, pas, dur, K, forte).nom;
  };

  /* ═══ LE REGISTRE DES CORRECTIONS ═════════════════════════════════════════

     CE QU'IL EST : la trace de ce que l'utilisateur a répondu quand Flint ne
     savait pas, avec ce que les capteurs disaient à ce moment-là. Un corpus
     pour régler la détection plus tard, sur des cas réels plutôt que sur une
     intuition — c'est exactement la leçon de `cas-reels.json` et du détecteur
     de marche, réglé le 5 août sur UNE soirée reconstruite.

     CE QU'IL N'EST PAS : une source de décision. Rien ici n'est lu par
     `flVerdictMarche`, et ce n'est pas un oubli (voir l'en-tête).

     LE PLAFOND EST DUR, ET IL A UNE RAISON MESURÉE. La base du web vit sous un
     quota de 5 Mo, et l'a déjà atteint le 23 août : treize enregistrements de
     séance refusés d'affilée. Un registre qui grossit sans fin finirait par
     coûter une séance à quelqu'un. Cent vingt entrées d'une dizaine de champs
     courts tiennent sous vingt kilo-octets, et les plus anciennes sortent par
     l'avant. Ce qu'on perd alors, c'est la correction la plus ancienne — pas
     une mesure : l'activité, elle, garde son nom dans `srcs.user`. */
  /* `DB` EST UNE `const` D'INDEX.HTML, PAS UNE PROPRIÉTÉ DE LA FENÊTRE — et la
     différence coûte une version quand on l'oublie : passer par la fenêtre rend
     `undefined` dans l'app et QUELQUE CHOSE dans un banc, donc le défaut est vert
     partout et mort sur le téléphone. `marche.js` l'a payé une fois,
     `flint-recup-cycle.js` le 30 août. On la lit nue, au geste, comme
     `flint-zones.js` lit `tk`. Gardé par `garde-liaisons.js`, qui a refusé la
     première version de ce fichier — c'est lui qui a trouvé la faute, pas une
     relecture, et c'est exactement à ça qu'il sert. */
  var CLE = 'apprentissageClassement';
  var PLAFOND = 120;

  window.flNoterCorrection = function (entree) {
    try {
      if (!entree || !entree.choisi) return 'sans choix';
      var L = [];
      try { L = DB.get(CLE, []) || []; } catch (e) { L = []; }
      if (!Array.isArray(L)) L = [];
      /* Une même activité ne s'inscrit qu'une fois : se raviser corrige
         l'entrée, il n'en naît pas une seconde qui contredirait la première. */
      var id = String(entree.id || '');
      L = L.filter(function (x) { return !(x && String(x.id || '') === id && id); });
      L.push({ id: id, jour: entree.jour || null, le: entree.le || null,
               choisi: String(entree.choisi).slice(0, 40),
               avant: entree.avant || null,
               dur: (entree.dur != null ? +entree.dur : null),
               pas: (entree.pas != null ? +entree.pas : null),
               /* arrondie au centième : on garde un signal, pas une décimale
                  de plus que ce que la mesure vaut */
               partForte: (entree.partForte != null
                           ? Math.round(+entree.partForte * 100) / 100 : null),
               /* 28 sept. — la part des pas qui viennent d'un déplacement : la
                  preuve du nom depuis la règle du jour, gardée au même grain */
               deplacement: (entree.deplacement != null
                             ? Math.round(+entree.deplacement * 100) / 100 : null),
               avgHr: (entree.avgHr != null ? +entree.avgHr : null),
               maxHr: (entree.maxHr != null ? +entree.maxHr : null),
               manques: (Array.isArray(entree.manques) ? entree.manques.slice(0, 4) : null) });
      while (L.length > PLAFOND) L.shift();
      try { DB.set(CLE, L); } catch (e) { return 'écriture refusée'; }
      return 'notée · ' + entree.choisi + ' · ' + L.length + ' au registre';
    } catch (e) { return 'ECHEC · ' + (e && e.message ? e.message : '?'); }
  };

  /* ═══ LA PORTE DU NATIF : « il a répondu X, note ce qu'on voyait » ════════

     L'ÉCRAN NE PORTE AUCUNE MESURE, ET C'EST TOUT L'INTÉRÊT. Il envoie trois
     chaînes — quelle activité, quel nom elle portait, quel nom l'utilisateur a
     choisi — et le moteur relit LUI-MÊME ce que les capteurs disaient de cette
     fenêtre. Un écran qui recopierait la part des minutes tenues ou le
     battement le plus haut en fabriquerait une deuxième version, et c'est la
     panne qu'on ferme partout ailleurs : une seule autorité par mesure.

     ON RELIT LA DÉTECTION, PAS LA RANGÉE. La rangée stockée ne porte ni
     `partForte` ni `fcIncoherent` — ce sont des propriétés du SEGMENT, pas de
     la séance. On redemande donc au détecteur ce qu'il voit sur ce jour et on
     retrouve la fenêtre par ses bornes. Si le jour est trop vieux pour que ses
     pas à la minute existent encore, on n'invente rien : la correction est
     notée avec ce qu'on a, et les champs absents restent nuls.

     ELLE NE MODIFIE RIEN. Le renommage est déjà fait par `flReclasserActivite`,
     qui est la seule écriture sur l'activité. Celle-ci n'écrit que le registre. */
  window.flNoterCorrectionActivite = function (id, avant, choisi) {
    try {
      if (!id || !choisi) return 'sans id ou sans choix';
      for (var j = 0; j <= 30; j++) {
        var k = tk(-j), L = DB.get('sessions_' + k, []) || [];
        for (var i = 0; i < L.length; i++) {
          var x = L[i];
          if (!x || x.type === 'nap') continue;
          var sid = x.id || ((typeof flIdActivite === 'function') ? flIdActivite(x, k) : null);
          if (String(sid) !== String(id)) continue;
          var fin = (x.endMin != null) ? x.endMin : (x.startMin + (+x.dur || 0));
          var g = null;
          try {
            (window.flDetectMarches(k) || []).forEach(function (seg) {
              if (x.startMin != null && Math.abs(seg.startMin - x.startMin) <= 2) g = seg;
            });
          } catch (e) {}
          var dur = (x.startMin != null && fin > x.startMin) ? fin - x.startMin : null;
          return window.flNoterCorrection({
            id: String(id), jour: k, le: tk(),
            choisi: choisi, avant: (avant || x.name || null),
            dur: dur, pas: (x.pas != null ? x.pas : (g ? g.pasTotal : null)),
            partForte: (g && g.partForte != null ? g.partForte : null),
            deplacement: (g && g.loco && g.loco.part != null ? g.loco.part : null),
            avgHr: (x.avgHr != null ? Math.round(x.avgHr) : (g ? g.avgHr : null)),
            maxHr: (g && g.maxHr != null ? g.maxHr : null),
            manques: (g && dur ? window.flVerdictMarche(g, g.pasTotal, dur, k, 40).manques : null)
          });
        }
      }
      return 'introuvable · ' + id;
    } catch (e) { return 'ECHEC · ' + (e && e.message ? e.message : '?'); }
  };

  /* ═══ REJUGER CE QUI EST DÉJÀ EN BASE ═════════════════════════════════════

     LE PROBLÈME EST RÉEL. `flReconcilierSeances` GARDE l'existant : c'est ce qui
     protège une correction à la main, et c'est donc aussi ce qui fige les
     anciens noms. La règle du nom ne vaut que pour les détections À VENIR — un
     football joué ce matin et déjà rangé sous « Marche » le reste, et la
     correction demandée n'est visible que demain.

     CE QUE CETTE FONCTION FAIT, ET RIEN D'AUTRE. Elle REJUGE, elle ne
     redétecte pas. Aucune activité n'apparaît, aucune ne disparaît, aucune
     borne ne bouge, aucune calorie, aucun effort. Elle relit le nom avec la
     règle du jour, sur la même preuve qu'une détection fraîche.

     28 SEPT. — ELLE VA DÉSORMAIS DANS LES DEUX SENS. Le 21 elle n'écrivait que
     « Marche » → « Activité », et l'en-tête disait pourquoi : promouvoir sur une
     redérivation aurait été nommer sans preuve. La preuve a changé de nature —
     un enchaînement de marche se DÉMONTRE à la minute, exactement comme pour une
     détection fraîche — et la demande aussi : « une vraie marche doit être
     reconnue comme Marche beaucoup plus souvent ». Les marches rangées sous
     « Activité » par la règle du 20 septembre retrouvent donc leur nom ; celles
     que la règle refuse le perdent, comme avant. Et SES PAS SUIVENT SON NOM
     (`flRecompterPas`) : une « Activité » ne garde que ses pas démontrés, une
     « Marche » les retrouve tous.

     CE QU'ELLE NE TOUCHE JAMAIS :
       · une activité qui porte `srcs.user` — quelqu'un l'a nommée, point ;
       · tout ce qui n'est pas `auto` + `source:'pas'` : la montre, le GPS, le
         tracker et les saisies à la main sont hors de son champ, comme dans la
         migration v1419 ;
       · un jour dont les pas à la minute ne sont plus sur le disque : sans eux
         la preuve est incalculable, donc on ne conclut rien. Ne pas savoir
         n'autorise pas à renommer.

     ELLE ÉCRIT LE NOM AUX DEUX ENDROITS, et c'est le point de mécanique qui a
     fait échouer la tentative du matin : muter `x.name` seul ne tient pas, la
     réconciliation le reconstruit depuis la contribution rangée dans `srcs`.
     On corrige donc la CONTRIBUTION `auto` — celle qui a dit « Marche » — et la
     vue plate avec elle.

     ELLE EST APPELÉE UNE FOIS, PAR `flCorrigerAnciensNoms` (plus bas). Le
     20 septembre elle ne l'était par personne : réécrire soixante journées de
     données rangées n'était pas une décision de code, et ce n'en est toujours
     pas une — c'est Dino qui l'a prise, le 21 : « branche flRejugerNomsDetectes
     pour que mes anciennes marches se corrigent ».
     Elle reste appelable à la main (`flRejugerNomsDetectes()` à la console,
     `flRejugerNomsDetectes(0)` pour le seul jour courant), elle rend un compte
     rendu, et elle est annulable par la redétection normale.
     Cf. CHANTIER-ACTIVITE-DETECTEE.md. */
  window.flRejugerNomsDetectes = function (jours) {
    try {
      var haut = (jours == null) ? 30 : Math.max(0, Math.min(120, jours | 0));
      var vus = 0, versMarche = 0, versActivite = 0, sansPreuve = 0, details = [];
      for (var j = 0; j <= haut; j++) {
        var k = tk(-j), L = DB.get('sessions_' + k, []) || [], touche = false;
        var segs = null, p = null;
        for (var i = 0; i < L.length; i++) {
          var x = L[i];
          if (!x || x.type === 'nap') continue;
          if (!(x.auto === true && x.source === 'pas')) continue;
          if (x.srcs && x.srcs.user) continue;
          if (x.name !== 'Marche' && x.name !== 'Activité') continue;
          vus++;
          if (segs === null) { try { segs = window.flDetectMarches(k) || []; } catch (e) { segs = []; } }
          var g = null;
          for (var q = 0; q < segs.length; q++)
            if (x.startMin != null && Math.abs(segs[q].startMin - x.startMin) <= 2) g = segs[q];
          /* Pas de segment retrouvé = le jour ne porte plus ses pas à la minute.
             On ne rejuge pas sur rien. */
          if (!g || (g.loco == null && g.partForte == null)) { sansPreuve++; continue; }
          var fin = (x.endMin != null) ? x.endMin : (x.startMin + (+x.dur || 0));
          var dur = fin - x.startMin;
          if (!(dur > 0)) { sansPreuve++; continue; }
          var nom = window.flVerdictMarche(g, (x.pas != null ? x.pas : g.pasTotal), dur, k, 40).nom;
          if (nom === x.name) continue;
          var ic = (nom === 'Marche') ? '🚶' : '✨';
          x.name = nom; x.icon = ic;
          if (nom === 'Marche') x.ti = 'walk'; else delete x.ti;
          if (x.srcs && x.srcs.auto) {
            x.srcs.auto.name = nom; x.srcs.auto.icon = ic;
            if (nom === 'Marche') x.srcs.auto.ti = 'walk'; else delete x.srcs.auto.ti;
          }
          if (p === null) p = (typeof window.flPasParMinute === 'function') ? (window.flPasParMinute(k) || false) : false;
          if (p) window.flRecompterPas(k, x, p);
          touche = true;
          if (nom === 'Marche') versMarche++; else versActivite++;
          details.push(k + ' ' + (x.start || x.startMin) + ' · ' + dur + ' min → ' + nom);
        }
        if (touche && !DB.set('sessions_' + k, L)) details.push(k + ' · ÉCRITURE REFUSÉE');
      }
      return 'rejugé · ' + vus + ' détections lues · ' + versMarche + ' devenues Marche · '
        + versActivite + ' devenues Activité · ' + sansPreuve + ' sans preuve (inchangées)'
        + (details.length ? '\n  ' + details.join('\n  ') : '');
    } catch (e) { return 'ECHEC · ' + (e && e.message ? e.message : '?'); }
  };

  /* ═══ 28 SEPT. — LES PAS DÉJÀ RANGÉS SUIVENT LA RÈGLE DES PAS ════════════
     `pas` est ÉCRIT sur l'activité à la réconciliation, et une journée passée
     ne se resynchronise jamais : la musculation de ce matin garderait ses
     1 437 pas dans Ma journée pendant que sa fiche, qui recompte à
     l'ouverture, en dirait 573. On recompte donc une fois, par journée, les
     activités qui ne sont PAS un déplacement — c'est la seule population que
     la règle change. Une Marche, une Course, une Randonnée gardent leur nombre
     au pas près. On ne crée aucun champ : une activité sans pas en reste sans. */
  window.flRecompterPasAnciens = function (jours) {
    try {
      var haut = (jours == null) ? 30 : Math.max(0, Math.min(120, jours | 0));
      var lus = 0, changes = 0, retires = 0, avant = 0;
      for (var j = 0; j <= haut; j++) {
        var k = tk(-j), L = DB.get('sessions_' + k, []) || [], touche = false, p = null;
        for (var i = 0; i < L.length; i++) {
          var x = L[i];
          if (!x || x.type === 'nap' || x.pas == null || x.fenetreOk === false) continue;
          if (window.flPasCompteEntier(x)) continue;
          lus++;
          if (p === null) p = (typeof window.flPasParMinute === 'function') ? (window.flPasParMinute(k) || false) : false;
          if (!p) continue;
          var n0 = +x.pas;
          if (window.flRecompterPas(k, x, p)) { touche = true; changes++; avant += n0; retires += n0 - (+x.pas || 0); }
        }
        if (touche) DB.set('sessions_' + k, L);
      }
      return 'pas recomptés · ' + lus + ' activités sans déplacement lues · ' + changes
        + ' corrigées · ' + retires + ' pas non démontrés retirés sur ' + avant;
    } catch (e) { return 'ECHEC · ' + (e && e.message ? e.message : '?'); }
  };

  /* ═══ LA PASSE QUI CORRIGE L'HISTORIQUE — UNE FOIS, ET ELLE SE MARQUE ═════

     Dino, 21 septembre : « branche flRejugerNomsDetectes pour que mes anciennes
     marches se corrigent ».

     CE QU'ELLE AJOUTE À `flRejugerNomsDetectes`, ET RIEN DE PLUS : un drapeau.
     Le rejugement lui-même ne change pas d'un octet — mêmes gardes, même sens
     unique, mêmes exclusions. Ce qui était une décision à prendre à la main
     devient une passe qui s'exécute UNE fois et se souvient de l'avoir fait.

     LE DRAPEAU PORTE SA VERSION, comme `flSommeilRecalculV1910`. Le jour où la
     règle du nom bougera encore, un drapeau neuf rejouera la passe sur la
     nouvelle règle ; celui-ci restera, témoin de ce qui a déjà été corrigé.

     ON N'ESSAIE PAS DE RATTRAPER CE QU'ON NE PEUT PAS PROUVER. Les journées
     dont les pas à la minute ont quitté le disque sont comptées « sans preuve »
     et laissées telles quelles — elles gardent « Marche » sans qu'on sache si
     elles le méritent. Les rejuger sur rien serait pire que de ne rien faire.

     ELLE NE SE RELANCE PAS À CHAQUE LANCEMENT, et c'est tout l'objet du
     drapeau : la passe lit trente journées et écrit celles qu'elle corrige.
     Répétée à chaque montage, elle coûterait ce prix pour zéro changement — et
     le troisième symptôme de la v1910 nous a déjà appris que « rien à faire »
     ne se découvre qu'après avoir tout lu.

     28 SEPT. — LE DRAPEAU NEUF QUE CE PARAGRAPHE ANNONÇAIT. La règle du nom a
     bougé (voir l'en-tête) : la passe se rejoue une fois sur la nouvelle, dans
     les deux sens, et recompte avec elle les pas des activités qui ne sont pas
     un déplacement. L'ancien drapeau `flNomsRejugesV2566` reste en base,
     témoin de la première correction. Le natif l'appelle à chaque montage du
     moteur depuis la v2566 : le drapeau neuf suffit à la relancer, sur tous
     les binaires, par le seul canal du web. */
  var CLE_REJUGE = 'flNomsEtPasRejuges20260928';

  window.flCorrigerAnciensNoms = function () {
    try {
      var fait = false;
      try { fait = !!DB.get(CLE_REJUGE, false); } catch (e) {}
      if (fait) return 'déjà fait';
      var r = window.flRejugerNomsDetectes(120);
      /* LE DRAPEAU SE POSE APRÈS, ET SEULEMENT SI LA PASSE A ABOUTI. Une
         écriture refusée (quota) doit pouvoir être retentée au lancement
         suivant — sinon la correction serait perdue sans que personne ne le
         sache. `flRejugerNomsDetectes` dit « ECHEC · … » dans ce cas. */
      if (/^ECHEC/.test(String(r))) return r;
      /* Les pas APRÈS les noms : une Marche devenue Activité doit être
         recomptée avec son nom neuf, pas avec l'ancien. */
      var r2 = window.flRecompterPasAnciens(120);
      if (/^ECHEC/.test(String(r2))) return r2;
      try { DB.set(CLE_REJUGE, true); } catch (e) {}
      var t = String(r), nl = t.indexOf('\n');
      return (nl < 0 ? t + '\n' + r2 : t.slice(0, nl) + '\n' + r2 + t.slice(nl));
    } catch (e) { return 'ECHEC · ' + (e && e.message ? e.message : '?'); }
  };

  /* La lecture, pour les outils de mesure et l'export. Une copie, jamais la
     référence : un lecteur ne doit pas pouvoir muter le registre. */
  window.flApprentissageClassement = function () {
    try {
      var L = DB.get(CLE, []) || [];
      return Array.isArray(L) ? JSON.parse(JSON.stringify(L)) : [];
    } catch (e) { return []; }
  };
  /* ═══ 25 nov. 2026 — LE POULS DOUBLÉ N'EST PAS UNE SÉANCE ═══════════════════════════════════════════════
     Soir du 25 nov. : « Activité 22:06 → 22:42, 223 kcal » — Dino : « j'ai rien fait ». Le bracelet lui-même
     (son instant présent, objet 95) disait 113 à 121 de 22:07 à 22:29 ; avant 22:02 et après 22:44, 56 à 62.
     113 ≈ 2 × 57 : le pouls DOUBLÉ du capteur optique (déjà vu la nuit), arrivé franchement, reparti en
     3 minutes, sans UN pas au téléphone. Le détecteur au cœur (`detectSessions`, index.html) n'y voyait
     qu'un effort de 36 minutes. Dino : « je veux vraiment que tu gères tout ».
     LA RÈGLE (les quatre ensemble, sinon rien ne change) :
       · le pouls DANS la séance vaut 1,7 à 2,3 fois celui d'AVANT et d'APRÈS (médianes de 20 min, le plus bas) ;
       · ce pouls de part et d'autre est un pouls de repos (78 au plus) ;
       · le téléphone n'a pas compté 150 pas pendant la séance, ALORS QU'IL COMPTAIT dans l'heure autour (sans
         téléphone, « aucun pas » ne prouve rien : la séance reste — c'est ce qui garde les séances des bancs) ;
       · la SORTIE est franche : 3 minutes après la fin, le pouls est revenu à 1,2 fois le repos au plus.
         Un vrai effort ne retombe pas au repos en 3 minutes après une demi-heure à 113 ; un capteur qui
         cesse de doubler, si. C'est ce qui épargne la musculation sans pas, dont le pouls redescend lentement.
     Banc : tests/test-pouls-double-seance.js. */
  window.flPoulsDoubleSeance = function (K, s) {
    try {
      var d = +s.startMin, f = +s.endMin;
      if (!(f > d)) return false;
      var w = DB.get('watch_' + K, null) || {}, hr = {};
      (w.hr || []).forEach(function (p) { if (p && +p[1] > 0) hr[+p[0]] = +p[1]; });
      var med = function (a, b) {
        var v = [];
        for (var m = a; m <= b; m++) if (hr[m] != null) v.push(hr[m]);
        if (v.length < 4) return null;
        v.sort(function (x, y) { return x - y; });
        return v[v.length >> 1];
      };
      var dedans = med(d, f - 1), avant = med(d - 22, d - 3), apres = med(f + 2, f + 22);
      var ref = (avant != null && apres != null) ? Math.min(avant, apres) : (avant != null ? avant : apres);
      if (dedans == null || ref == null || ref > 78) return false;
      var k = dedans / ref;
      if (k < 1.7 || k > 2.3) return false;
      var sa = DB.get('sante_' + K, null) || {}, pas = 0, autour = 0;
      (sa.pas || []).forEach(function (p) {
        var m0 = +p[0], n = +p[1] || 0;
        if (m0 >= d - 4 && m0 < f) pas += n;
        else if (n > 0 && m0 >= d - 60 && m0 < f + 60) autour += n;
      });
      if (pas >= 150) return false;
      // « Aucun pas » ne prouve rien si le téléphone ne comptait pas : il faut qu'il ait compté des pas dans
      // l'heure autour (le 25 nov. : 38 et 13 pas juste avant). Sans téléphone, on ne conclut pas — la séance reste.
      if (autour <= 0) return false;
      // La sortie : le plus BAS des 5 minutes qui suivent (le capteur se tait parfois juste après, 25 nov. 22:45).
      var sortie = null;
      for (var m2 = f + 1; m2 <= f + 5; m2++) if (hr[m2] != null && (sortie == null || hr[m2] < sortie)) sortie = hr[m2];
      if (sortie == null || sortie > ref * 1.2) return false;
      try { console.log('[flint] séance ' + K + ' ' + d + '→' + f + ' écartée : pouls doublé (' + Math.round(dedans) + ' contre '
                        + Math.round(ref) + ' au repos, ' + Math.round(pas) + ' pas, ' + Math.round(sortie) + ' trois minutes après)'); } catch (e2) {}
      return true;
    } catch (e) { return false; }
  };
})();

/* ═══ 28 OCT. 2026 — UNE SÉANCE DÉCLARÉE BORNE LA MARCHE, MÊME SANS PAS À LA MINUTE ═══

   Le soir du 28 : « Musculation » déclarée 19:24 → 19:52, et une « Activité »
   détectée aux pas 19:48 → 19:58 (448 pas de l'iPhone) — quatre minutes DANS la
   séance, une carte en double dans Ma journée. `flPartitionnerMarches` découpe
   une marche aux frontières des séances déclarées… mais seulement quand le pas
   est connu MINUTE PAR MINUTE : sans lui (« finesse tranche » — le Fitcare donne
   ses pas à l'heure, la Santé de l'iPhone par tranches), elle rendait la marche
   ENTIÈRE. On ne peut alors ni enrichir la séance, ni rejuger les restes sur
   leurs minutes ; on peut toujours ne pas mentir : la part dans la séance tombe
   (la séance porte ces minutes), et un reste ne survit que s'il a la durée d'une
   marche (`minDuree`), ses pas au prorata. Banc : test-marche-bornee-sans-minute.js. */
window.flBornerMarchesSansMinute = function (marches, frontieresTout, tol, minDuree) {
  try {
    /* Seules les séances déclarées SANS tracé : un Tracker (gps) se marie à la marche
       qui le chevauche (amorçage, test-partition-debordement § 6-bis) ; une saisie
       à la main ne se marie à rien (v1859), c'est elle qui fait le doublon. */
    var murs = (frontieresTout || []).filter(function (t) { return t && !t.gps; });
    if (!marches || !marches.length || !murs.length) return marches || [];
    var out = [];
    marches.forEach(function (m) {
      var touches = murs.filter(function (t) { return t.fin + tol > m.startMin && t.deb - tol < m.endMin; });
      if (!touches.length) { out.push(m); return; }
      var ranges = [[m.startMin, m.endMin]];
      touches.forEach(function (t) {
        var nr = [], d = t.deb - tol, f = t.fin + tol;
        ranges.forEach(function (r) {
          var a = r[0], b = r[1];
          if (f <= a || d >= b) { nr.push(r); return; }
          if (d > a) nr.push([a, Math.min(b, d)]);
          if (f < b) nr.push([Math.max(a, f), b]);
        });
        ranges = nr;
      });
      var tot = Math.max(1, m.endMin - m.startMin);
      ranges.forEach(function (r) {
        if (r[1] - r[0] < minDuree) return;
        var c = JSON.parse(JSON.stringify(m));
        c.startMin = r[0]; c.endMin = r[1]; c.avgHr = null; c.maxHr = null;
        if (c.pasTotal != null) c.pasTotal = Math.round(c.pasTotal * (r[1] - r[0]) / tot);
        out.push(c);
      });
    });
    return out;
  } catch (e) { return marches; }
};

/* ═══ 28 OCT. 2026 — ET CE QUI EST DÉJÀ EN BASE S'EN VA AUSSI ═══════════════════
   `flReconcilierSeances` garde toute détection au pas stockée que la détection
   fraîche ne recouvre pas (v1238 : une absence de mesure n'est pas une mesure
   d'absence). Juste — sauf pour celle que la règle ci-dessus vient d'interdire :
   l'« Activité » 19:48 du 28 restait, puisque plus rien de frais ne la recouvrait.
   Une détection au pas STOCKÉE qui chevauche une séance DÉCLARÉE à la main (sans tracé)
   est donc retirée ; ce qui en dépasse, s'il a la durée d'une marche, revient par
   la détection fraîche. Rien d'autre ne bouge : ni le frais, ni les déclarées,
   ni la montre. */
window.flRetirerDetectionsDansSeances = function (contribs, debutDe, finDe, estDetectionPas, k) {
  try {
    /* 28 oct. (relecture) — aujourd'hui et hier seulement : la règle est neuve, elle ne
       réécrit pas l'historique des journées passées à chaque fusion. */
    if (k) {
      var cle = function (o) { var d = new Date(); d.setDate(d.getDate() - o); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
      var kk = String(k).replace(/-0(\d)/g, '-$1');
      if (kk !== cle(0) && kk !== cle(1)) return contribs;
    }
    var murs = [];   /* saisies à la main sans tracé seulement (voir ci-dessus) */
    contribs.forEach(function (c) { if (c && c.geste === true && !c.gps) murs.push([debutDe(c), finDe(c)]); });
    if (!murs.length) return contribs;
    return contribs.filter(function (c) {
      if (!c || c._frais || !estDetectionPas(c)) return true;
      var d = debutDe(c), f = finDe(c);
      return !murs.some(function (w) { return d < w[1] && w[0] < f; });
    });
  } catch (e) { return contribs; }
};

/* ═══ 14 nov. 2026 — « MA JOURNÉE » NE MONTRE QUE LES VRAIES SORTIES ════════════

   FÉLIX, devant sa journée du 13 : « c'est pas possible de déclencher une marche
   pour 100 mètres […] je vais chez le coiffeur, je m'assois 5 minutes et je repars
   — ça compte en une seule marche ». Neuf lignes ce jour-là, dont six détections
   automatiques : deux marches à quatorze minutes d'écart, une « Activité » de dix
   minutes à 1,2/20, une marche de nuit à 2,1.

   RÈGLE DE LA MAISON : on obéit au bracelet, on travaille l'AFFICHAGE. Rien ici ne
   touche à la détection, à `sessions_<jour>`, à l'effort du jour (il se lit sur la
   courbe du cœur de toute la journée : cacher une ligne n'en retire rien), aux nuits,
   aux siestes, ni aux séances saisies ou lancées au tracker. Ce qui ne s'affiche plus
   reste en base, identique.

   LA RÈGLE, calibrée sur les 30 jours de la base du téléphone du 14 nov. (rejeu sur
   le moteur entier — 65 détections affichées → 19 lignes ; jours à 3 lignes ou
   plus : 10 → 1) :
     1. REGROUPER — deux détections « Marche » / « Activité » (sources `auto` seules,
        sans tracé, état conclu, identifiant connu, même jour de rangement) séparées
        de ≤ 15 min forment une seule sortie, en chaîne. Sur les 30 jours, les écarts
        tombent à 0, 7 et 14 min puis plus rien avant 21 : quinze minutes coupent
        dans le vide. Une séance (saisie, tracker, sieste, ou détection que la
        personne a nommée) ferme le groupe : on ne regroupe jamais par-dessus. Un
        repas, lui, ne coupe pas une sortie.
     2. NE GARDER QUE CE QUI VAUT UNE LIGNE — la sortie compte si (mouvement ≥ 20 min
        ET note ≥ 4/20) OU note ≥ 6/20. La note d'une sortie regroupée est celle de
        la maison sur SA fenêtre, pauses retirées (`flEffortSeance`) : 4,3 + 4,6 le
        13 nov. donnent 6,6 sur 14:13-15:31. Sans note mesurée, la durée seule
        décide (≥ 20 min) : on ne cache pas ce qu'on n'a pas pu juger.
     3. JAMAIS EN COURS — une entrée qui attend encore sa mesure (`waitingForData`,
        tout état autre que conclu) n'entre dans aucun groupe et s'affiche telle
        quelle ; elle sera jugée quand elle aura conclu.
     4. JAMAIS SUR UNE HEURE AMBIGUË — une séance rangée sous la veille avec une
        minute au-delà de minuit (`startMin` 1478 pour un `start` « 00:38 ») ne se
        lit pas pareil selon qu'on prend l'un ou l'autre : la fiche prend `start`,
        la note prend `startMin`. Une telle entrée n'entre dans aucun groupe et
        s'affiche telle quelle (`flMarcheSure`).

   LA LISTE ENVOYÉE NE PERD AUCUNE ENTRÉE. La charge `journee` nourrit aussi les
   halos de la page Cardio, la sonde de finalisation, le cycle des activités : on
   n'y retire rien (`test-cardio-frise-jours-passes.js` garde ses 62 événements).
   `flMarchesAnnoter` POSE DES CHAMPS sur les entrées, et ce sont les deux listes
   natives (« Ma journée », « Activités du jour » — `EntreeJournee.lignesAffichees`)
   qui en tirent l'affichage :
     · `discret` — l'entrée ne fait pas de ligne ; `discretMin` sur la première
       d'une sortie cachée porte ses minutes de mouvement (la ligne « N petits
       déplacements ») ;
     · `groupe` — l'identifiant de la sortie, `grp:<id1>+<id2>…`, sur chaque
       morceau ; la tête (`groupeTete`) porte la ligne entière : `gDebut`, `gFin`,
       `gNom`, `gValeur`, `gDur`, `gIcone`, et `gRangs` pour « Supprimer ».
   Une ligne regroupée s'ouvre par son identifiant : `flActiviteData` reçoit
   `grp:…` et `flSeanceDeGroupe` lui rend la sortie entière, les arrêts en pauses —
   la machinerie des pauses du tracker (14 sept.) fait le reste. */
window.FL_MARCHES = { pauseMax: 15, durMin: 20, noteMin: 4, noteSeule: 6 };
/* Règle 4. Vraie quand la séance stockée sous `jour`/`rang` est bien celle de la
   ligne et que son `startMin` dit la même minute que son `start`. Sans base
   (bac à sable d'un banc), rien ne peut être ambigu. */
window.flMarcheSure = function (e) {
  try {
    if (typeof DB === 'undefined' || !DB || typeof DB.get !== 'function') return true;
    var s = (DB.get('sessions_' + e.jour, []) || [])[e.rang];
    if (!s || s.id !== e.id) return false;
    if (s.startMin == null) return true;
    var p = String(s.start || '').split(':');
    return s.startMin === (+p[0]) * 60 + (+p[1] || 0);
  } catch (x) { return false; }
};
window.flGroupesMarches = function (entrees, opts) {
  opts = opts || window.FL_MARCHES;
  var P = opts.pauseMax, DM = opts.durMin, NM = opts.noteMin, NS = opts.noteSeule;
  var sure = (typeof opts.sure === 'function') ? opts.sure : window.flMarcheSure;
  function mn(t) { if (!t) return null; var p = String(t).split(':'); return (+p[0]) * 60 + (+p[1] || 0); }
  function num(v) { if (v == null) return null; var x = parseFloat(String(v).replace(',', '.')); return isFinite(x) ? x : null; }
  /* La longueur se lit sur les heures affichées (fin - début), comme la ligne. */
  function len(e) { var a = mn(e.debut), b = mn(e.fin); if (a != null && b != null) return ((b - a) % 1440 + 1440) % 1440; return +e.dur || 0; }
  function famille(e) {
    return !!e && e.source === 'seance' && e.genre === 'auto'
      && (e.nom === 'Marche' || e.nom === 'Activité')
      && (e.srcs == null || e.srcs === 'auto') && !e.gps
      && (e.etat === 'ready' || e.etat === 'needsClassification')
      && !!e.id && e.rang != null && sure(e);
  }
  var groupes = [], autres = [], cur = null;
  function fermer() {
    if (!cur) return;
    var g = cur; cur = null;
    var p0 = g.morceaux[0], d0 = mn(p0.debut), span = g.fin - g.debut, mouv = 0, pauses = [], bout = p0.tri;
    for (var i = 0; i < g.morceaux.length; i++) {
      var q = g.morceaux[i]; mouv += len(q);
      if (i > 0 && q.tri > bout) pauses.push([d0 + (bout - p0.tri), d0 + (q.tri - p0.tri)]);
      bout = Math.max(bout, q.tri + len(q));
    }
    var note = null;
    if (g.morceaux.length === 1) note = num(p0.valeur);
    else {
      try {
        var r = (typeof flEffortSeance === 'function') ? flEffortSeance(p0.jour, d0, d0 + span, pauses) : null;
        if (r && r.effort != null) note = Math.round(r.effort * 10) / 10;
      } catch (e) { note = null; }
    }
    var gardee = (note == null) ? (mouv >= DM) : ((mouv >= DM && note >= NM) || note >= NS);
    groupes.push({ morceaux: g.morceaux, debut: p0.debut, fin: g.morceaux[g.morceaux.length - 1].fin,
      jour: p0.jour, debutMin: d0, finMin: d0 + span, pauses: pauses, mouvement: mouv,
      note: note, marche: g.morceaux.some(function (q) { return q.nom === 'Marche'; }), gardee: gardee });
  }
  (entrees || []).forEach(function (e) {
    if (!famille(e)) {
      /* Une séance ferme le groupe ; un repas ne le coupe pas. */
      if (e && e.source === 'seance') fermer();
      autres.push(e); return;
    }
    var fin = e.tri + len(e);
    /* Un seul jour de rangement par sortie : ses morceaux se retrouvent tous dans
       la même `sessions_<jour>`, là où la fiche et « Supprimer » vont les chercher. */
    if (cur && e.tri - cur.fin <= P && e.jour === cur.morceaux[0].jour) { cur.morceaux.push(e); if (fin > cur.fin) cur.fin = fin; }
    else { fermer(); cur = { debut: e.tri, fin: fin, morceaux: [e] }; }
  });
  fermer();
  return { groupes: groupes, autres: autres };
};
/* Pose les champs d'affichage (voir le pavé). Rend la MÊME liste, mêmes objets,
   même ordre ; toute panne la rend telle qu'elle est arrivée. */
window.flMarchesAnnoter = function (entrees, opts) {
  try {
    if (!entrees || !entrees.length) return entrees;
    var sep = (typeof flSeparateurDecimal === 'function') ? flSeparateurDecimal() : ',';
    window.flGroupesMarches(entrees, opts).groupes.forEach(function (g) {
      if (!g.gardee) {
        g.morceaux.forEach(function (q) { q.discret = true; });
        g.morceaux[0].discretMin = g.mouvement;
        return;
      }
      if (g.morceaux.length < 2) return;
      var gid = 'grp:' + g.morceaux.map(function (q) { return q.id; }).join('+');
      var t = g.morceaux[0], m = g.morceaux.filter(function (q) { return q.nom === 'Marche'; })[0] || t;
      g.morceaux.forEach(function (q) { q.groupe = gid; });
      t.groupeTete = true;
      t.gDebut = g.debut; t.gFin = g.fin; t.gNom = g.marche ? 'Marche' : 'Activité';
      t.gValeur = (g.note == null) ? null : String(g.note).replace('.', sep);
      t.gDur = g.mouvement; t.gIcone = m.icone || null;
      t.gRangs = g.morceaux.map(function (q) { return q.rang; });
    });
    return entrees;
  } catch (e) { return entrees; }
};
/* Le nombre de lignes qu'affichent les deux listes natives — celui du « N entrées ». */
window.flMarchesCompte = function (entrees) {
  var n = 0;
  (entrees || []).forEach(function (e) { if (e && !e.discret && !(e.groupe && !e.groupeTete)) n++; });
  return n;
};
/* La liste telle qu'elle s'affiche, en objets NEUFS (une ligne par sortie) : la
   visite guidée désigne les lignes de « Ma journée », elle doit voir les mêmes. */
window.flMarchesLignes = function (entrees, opts) {
  try {
    if (!entrees || !entrees.length) return entrees;
    var copie = entrees.map(function (e) { if (!e || typeof e !== 'object') return e; var c = {}; for (var k in e) c[k] = e[k]; return c; });
    window.flMarchesAnnoter(copie, opts);
    var out = [];
    copie.forEach(function (e) {
      if (!e || typeof e !== 'object') { out.push(e); return; }
      if (e.discret) return;
      if (e.groupe && !e.groupeTete) return;
      if (e.groupeTete) {
        e.id = e.groupe; e.debut = e.gDebut; e.fin = e.gFin; e.nom = e.gNom;
        e.valeur = e.gValeur; e.dur = e.gDur; e.icone = e.gIcone || e.icone; e.etat = 'ready';
      }
      out.push(e);
    });
    return out;
  } catch (e) { return entrees; }
};
/* La séance d'une ligne regroupée, pour sa fiche. `ss` = `sessions_<jour>` de la
   tête. Chaque morceau est retrouvé par SON identifiant ; s'il en manque un (la
   journée a bougé depuis l'affichage), on rend `null` et la fiche dit qu'elle ne
   trouve plus l'activité — jamais une sortie à moitié. Un objet NEUF : rien n'est
   écrit dans la base. */
window.flSeanceDeGroupe = function (ss, id) {
  try {
    if (!id || String(id).indexOf('grp:') !== 0) return null;
    var ids = String(id).slice(4).split('+'), m = [];
    for (var i = 0; i < ids.length; i++) {
      var s = null;
      for (var j = 0; j < (ss || []).length; j++) if (ss[j] && ss[j].id === ids[i]) { s = ss[j]; break; }
      if (!s || s.type === 'nap' || s.startMin == null || s.endMin == null) return null;
      m.push(s);
    }
    if (m.length < 2) return null;
    m.sort(function (a, b) { return a.startMin - b.startMin; });
    var t = m.filter(function (q) { return q.name === 'Marche'; })[0] || m[0], v = {};
    for (var k in t) v[k] = t[k];
    var deb = m[0].startMin, bout = m[0].endMin, pauses = [];
    for (var n = 1; n < m.length; n++) {
      if (m[n].startMin > bout) pauses.push([bout, m[n].startMin]);
      bout = Math.max(bout, m[n].endMin);
    }
    var arret = 0; pauses.forEach(function (p) { arret += p[1] - p[0]; });
    function hh(x) { x = ((x % 1440) + 1440) % 1440; return String(Math.floor(x / 60)).padStart(2, '0') + ':' + String(x % 60).padStart(2, '0'); }
    v.id = String(id); v.name = t.name; v.start = hh(deb); v.startMin = deb; v.endMin = bout;
    v.dur = Math.max(1, bout - deb - arret);
    if (pauses.length) v.pauses = pauses; else delete v.pauses;
    /* Les mesures rangées sont celles d'UN morceau : la fiche les recalcule. Sauf
       les calories, quand chaque morceau a les siennes : la sortie dépense leur
       SOMME — la dérivation, elle, compterait la fenêtre sans ses pauses. */
    var kc = 0; m.forEach(function (q) { kc = (kc == null || q.kcal == null || !isFinite(+q.kcal)) ? null : kc + (+q.kcal); });
    ['avgHr', 'maxHr', 'trimp', 'kcal', 'pas', 'steps', 'eff', 'fcFiable'].forEach(function (c) { delete v[c]; });
    if (kc != null) v.kcal = kc;
    v.morceaux = m.map(function (q) { return q.id; });
    return v;
  } catch (e) { return null; }
};
/* « Supprimer » sur une ligne regroupée : chaque morceau retrouvé par SON
   identifiant au moment de couper, du dernier au premier, et coupé par
   `flSupprimerEntree` — la même coupe, le même registre anti-résurrection. Rend
   le nombre de morceaux coupés. */
window.flSupprimerGroupe = function (id, jour) {
  try {
    if (!id || String(id).indexOf('grp:') !== 0 || typeof flSupprimerEntree !== 'function') return 0;
    var K = jour || ((typeof tk === 'function') ? tk(0) : null);
    var ids = String(id).slice(4).split('+'), L = DB.get('sessions_' + K, []) || [], idx = [];
    ids.forEach(function (x) { for (var i = 0; i < L.length; i++) if (L[i] && L[i].id === x) { idx.push(i); break; } });
    idx.sort(function (a, b) { return b - a; });
    var n = 0;
    idx.forEach(function (i) { if (flSupprimerEntree('seance', i, K)) n++; });
    return n;
  } catch (e) { return 0; }
};
/* ═══ 16 nov. 2026 — LE POULS HAUT SANS MOUVEMENT, ÉCRIT ET RIEN DE PLUS ═══════════════════════════
   Audit de la détection (detection-activite-16nov.md, règle B) : un pouls au-dessus de la zone 1 sans
   aucun pas (stress assis, bracelet desserré) devient une « Activité ». Le 1er nov. 22:13 : 19 min à
   112, 0 pas au bracelet, puis 15 min figées à 100. Retirer ces séances est un réglage que Dino
   tranchera sur des chiffres : cette fonction ne fait QUE les ranger. Elle ne touche ni la séance, ni
   l'écran, ni la base des séances.
   Pour chaque détection AU CŒUR (ni déclarée, ni tracée, ni comptée aux pas), elle note : jour, début,
   durée, pouls moyen et max, part de la réserve, pas du téléphone et du bracelet pendant la fenêtre,
   le nom (s'il a été donné) et CE QUE LA RÈGLE AURAIT FAIT : sous 50 % de la réserve, moins de
   3 pas/min au téléphone comme au bracelet → « retirerait » ; aucun capteur de pas → « sans preuve ».
   Le registre `flJournalSansMouvement` (150 lignes au plus) survit à la rotation du journal ; une
   séance qui disparaît (supprimée, redétectée autrement) y reste, marquée `partie` — c'est un indice. */
window.flJournalSansMouvement = function (K, canon) {
  try {
    if (!K || !Array.isArray(canon) || typeof DB === 'undefined') return 0;
    var fm = (typeof flFcMax === 'function') ? flFcMax() : null, rp = (typeof flFcRepos === 'function') ? flFcRepos(K) : null;
    var repos = rp && rp.v, R = (fm && fm.v && repos) ? fm.v - repos : null;
    var sante = null, w = null;
    try { sante = DB.get('sante_' + K, null); } catch (e) {}
    try { w = (typeof watchOf === 'function') ? watchOf(K) : null; } catch (e) {}
    var tranches = (sante && Array.isArray(sante.pas)) ? sante.pas : null;
    var photos = (w && Array.isArray(w.pasPhoto)) ? w.pasPhoto : null;
    function pasTel(a, b) {
      if (!tranches) return null;
      var n = 0; tranches.forEach(function (p) { if (p && p[0] >= a - 2 && p[0] < b) n += (+p[1] || 0); }); return Math.round(n);
    }
    function pasBracelet(a, b) {   /* le compteur de l'heure de la photo : on somme ce qui AVANCE, une baisse = l'heure d'après */
      if (!photos) return null;
      var dedans = photos.filter(function (p) { return p && p[0] >= a - 15 && p[0] <= b + 15; }).sort(function (x, y) { return x[0] - y[0]; });
      if (dedans.length < 2) return null;
      var n = 0; for (var i = 1; i < dedans.length; i++) { var d = (+dedans[i][1] || 0) - (+dedans[i - 1][1] || 0); n += d >= 0 ? d : (+dedans[i][1] || 0); }
      return n;
    }
    var reg = DB.get('flJournalSansMouvement', []) || [], change = false, vus = {}, lignes = [];
    canon.forEach(function (s) {
      if (!s || s.type === 'nap' || s.auto !== true || s.geste || s.gps || s.source === 'pas' || s.startMin == null || s.endMin == null) return;
      if (s.src === 'montre') return;   /* un compte-rendu du bracelet n'est pas une détection au cœur ; une détection renommée (« C'était quoi ? ») reste notée, avec son nom */
      var dur = s.endMin - s.startMin; if (!(dur > 0)) return;
      var pct = (R && s.avgHr) ? Math.round(100 * (s.avgHr - repos) / R) : null;
      var tel = pasTel(s.startMin, s.endMin), brac = pasBracelet(s.startMin, s.endMin);
      var bouge = (tel != null && tel >= 3 * dur) || (brac != null && brac >= 3 * dur);
      var verdict = pct == null ? 'inconnu' : (pct >= 50 ? 'garderait' : (bouge ? 'garderait' : ((tel == null && brac == null) ? 'sans preuve' : 'retirerait')));
      var id = s.id || (K + '@' + s.startMin);
      vus[id] = 1;
      var neuf = { id: id, jour: K, debut: s.start || null, dur: dur, moy: s.avgHr || null, max: s.maxHr || null, pct: pct, pasTel: tel, pasBracelet: brac,
                   nom: (s.name && s.name !== 'Activité') ? s.name : null, verdict: verdict };
      var i = -1; for (var j = 0; j < reg.length; j++) if (reg[j] && reg[j].id === id) { i = j; break; }
      var avant = i >= 0 ? reg[i] : null;
      var pareil = avant && ['dur', 'moy', 'max', 'pct', 'pasTel', 'pasBracelet', 'nom', 'verdict'].every(function (c) { return avant[c] === neuf[c]; }) && !avant.partie;
      if (pareil) return;
      neuf.vu = Date.now(); neuf.premier = avant ? (avant.premier || avant.vu) : neuf.vu;
      if (i >= 0) reg[i] = neuf; else reg.push(neuf);
      change = true;
      if ((verdict === 'retirerait' || verdict === 'sans preuve') && (!avant || avant.verdict !== verdict))
        lignes.push('pouls sans mouvement · ' + K + ' ' + (s.start || s.startMin) + ' · ' + dur + ' min · moy ' + s.avgHr + ' (' + pct + ' % de la réserve) · pas téléphone ' + (tel == null ? '—' : tel) +
                    ', bracelet ' + (brac == null ? '—' : brac) + ' · la règle B l\'aurait ' + (verdict === 'retirerait' ? 'RETIRÉE' : 'retirée faute de capteur') + ' — rien n\'est retiré');
    });
    reg.forEach(function (e) { if (e && e.jour === K && !vus[e.id] && !e.partie) { e.partie = Date.now(); change = true; } });
    if (reg.length > 150) { reg = reg.slice(reg.length - 150); change = true; }
    if (change) DB.set('flJournalSansMouvement', reg);
    lignes.forEach(function (m) {
      try { console.log('[flint] ' + m); } catch (e) {}
      try { var h = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.flint; if (h) h.postMessage({ cmd: 'journal', texte: m }); } catch (e) {}
    });
    return lignes.length;
  } catch (e) { return 0; }
};

/* ═══ 28 nov. 2026 — UNE SÉANCE DÉCLARÉE SE REPOSE, ELLE NE SE PERD PAS ════════════════════════════

   FÉLIX, 28 nov. (Fitcare, logiciel 2.3.7) : « Démarrer une activité » → Musculation, la séance, le
   Stop… et dans Ma journée une « Activité » qui lui redemande le sport (« il a dû remettre musculation,
   alors qu'il avait déjà dit »).

   LA CHAÎNE. Une séance du mode 2 n'existe pour le moteur qu'à l'écriture du Stop
   (`terminerSeanceMode2` → `flCreerActivite`, avec l'identité posée au geste). Le natif DÉSARMAIT
   AVANT d'avoir la réponse — l'armement était la seule trace sur le disque du nom, de l'heure et de
   l'identité — et ne retentait qu'une fois, tout de suite. Que cette écriture échoue (moteur en train
   de renaître : WebKit tué pendant la séance téléphone verrouillé, app relancée et « Terminer » tenu
   avant que la page soit prête ; disque plein ; réponse perdue) et la séance déclarée n'existait plus
   nulle part. Sept à huit minutes après le Stop, le `.sport` du bracelet (2.3.7) verse le pouls à la
   seconde ; la détection au cœur (`detectSessions`) y trouve l'effort, sans nom : `name:'Activité'`,
   `auto:true` → `needsClassification` → « Quelle activité faisiez-vous ? ». Le moteur avait raison
   sur ce qu'il voyait ; c'est la parole de la personne qui manquait.

   LE REMÈDE, CÔTÉ MOTEUR, tient dans ces deux fonctions ; le natif garde la séance sur son disque
   jusqu'à ce que le moteur en accuse l'écriture (`SeancesDeclareesAEcrire`, PontModeSport.swift) et
   la REPOSE par ici à chaque moteur prêt. Reposée, elle amorce son groupe à la réconciliation (v2431)
   et avale l'« Activité » qui portait ses minutes : le nom, l'identité et l'icône redeviennent les
   siens. Banc : tests/test-seance-declaree-durable.js. */

/* La séance déclarée est-elle déjà dans sa journée ? Par son identité (la vue plate), ou par sa
   contribution — rangée dans `srcs` sans identité, elle garde `geste`, son nom et sa minute. */
window.flSeanceDeclareePresente = function (jour, id, debutMin, nom) {
  try {
    if (!jour || !id) return false;
    var L = DB.get('sessions_' + jour, []) || [];
    for (var i = 0; i < L.length; i++) {
      var x = L[i];
      if (!x || x.type === 'nap') continue;
      if (x.id === id) return true;
      var cs = (x.srcs && typeof x.srcs === 'object') ? Object.keys(x.srcs).map(function (n) { return x.srcs[n]; }) : [x];
      for (var j = 0; j < cs.length; j++) {
        var c = cs[j];
        if (c && c.geste === true && +c.startMin === +debutMin && (nom == null || c.name === nom)) return true;
      }
    }
    return false;
  } catch (e) { return false; }
};

/* Reposer une séance déclarée : rien si elle est déjà là (une deuxième écriture ferait une
   contribution « saisie2 » en double), sinon la MÊME porte que le Stop, mêmes arguments. Rend le
   compte rendu de `flCreerActivite` (« ok · … » / « ECHEC-… »), ou « ok · déjà là · … ». */
window.flReposerSeanceDeclaree = function (nom, debut, duree, intensite, icone, jour, idgeste, pauses) {
  try {
    var p = String(debut || '').split(':'), dm = (+p[0] || 0) * 60 + (+p[1] || 0);
    if (window.flSeanceDeclareePresente(jour, idgeste, dm, nom))
      return 'ok · déjà là · ' + jour + ' · id ' + idgeste;
    if (typeof window.flCreerActivite !== 'function') return 'ECHEC-PONT · flCreerActivite absente';
    return window.flCreerActivite(nom, debut, duree, intensite, icone, '', true, jour, false, idgeste, pauses || null);
  } catch (e) { return 'ECHEC-EXCEPTION · ' + (e && e.message ? e.message : '?'); }
};
