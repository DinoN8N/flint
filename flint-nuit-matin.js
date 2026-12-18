/* ═══════════════════════════════════════════════════════════════════════════
   LA NUIT DU MATIN — UNE SESSION, UN ÉTAT, UNE PUBLICATION           v2184

   LE CAS FONDATEUR, DICTÉ PAR DINO LE 3 SEPTEMBRE 2026 :

     « Le matin est beaucoup trop confus : chargements longs, mauvaise nuit
       affichée temporairement, plusieurs changements d'état, journal qui
       arrive trop tard, traits ou placeholders incompréhensibles, score
       sommeil/récupération qui apparaît puis change. »

   Et l'ordre qu'il veut, mot pour mot :

     clic Traiter → journal immédiatement → validation journal → traitement
     nuit → calcul sommeil → calcul récupération → publication atomique

   ═══ POURQUOI CE FICHIER N'EST PAS UN CORRECTIF DE PLUS ════════════════════

   Le moteur savait déjà répondre à « la nuit peut-elle encore bouger »
   (`flNuitCycle`, v2037) et à « ai-je de quoi la juger »
   (`flMesureNuitComplete`, v2139). Ce qui manquait n'est aucune de ces deux
   questions : c'est le fait qu'il n'existait AUCUN objet nommé « la nuit de ce
   matin ». Sans lui, chaque écran répondait pour lui-même, et il y avait donc
   autant de vérités que de lecteurs :

     · `flAccueilData` se repliait sur la nuit ET le score de la VEILLE dès que
       ceux du jour manquaient — le repli se déclarait (v1874) mais il
       s'affichait quand même, gros, au centre de l'écran ;
     · `flRecupPublier` publiait en `grace`, republiait jusqu'à trois fois au
       delà de trois points (v2134), et gardait une réouverture après le sceau :
       c'est-à-dire jusqu'à CINQ nombres pour une seule nuit, tous justes, tous
       présentés comme définitifs ;
     · le journal du matin avait TROIS déclencheurs indépendants
       (`verifierJournalDuMatin` en natif, `verifierInviteJournal` pour la
       carte, `flJournalMaybeAutoOpen` dans le web) qui ne se connaissaient
       pas ;
     · et rien ne reliait le journal à la finalisation : il pesait sur le score
       (v1846) mais il arrivait APRÈS lui, ce qui obligeait à republier.

   ON NE RETIRE AUCUN DE CES MÉCANISMES : ils mesurent des faits vrais. On leur
   met une PORTE devant, et la porte est une session de nuit.

   ═══ LA MACHINE D'ÉTAT ════════════════════════════════════════════════════

        SANS_NUIT
            │  une nuit est DUE (journée ouverte la veille, réveil déclaré
            │  passé, ce poignet dort avec nous) — v2308, `flNuitAttendue`
            ▼
        EXPECTED
            │  un sommeil principal du bracelet existe sur ce jour
            │  (et l'identifiant ne change pas : c'est la même nuit)
            ▼
        DETECTED ───────────► WAITING_FOR_USER
        (la nuit peut encore   (plus rien ne la fera bouger toute seule :
         s'allonger : cycle     cycle `grace` ou `finale`)
         `sommeil`/`collecte`)      │                    │
                                    │ clic « Traiter »   │ le corps est levé
                                    ▼                    ▼   depuis longtemps
                          JOURNAL_IN_PROGRESS      AUTO_FINALIZING
                                    │ journal validé      │
                                    ▼                     │
                              FINALIZING ─────────────────┤
                                    │                     │
                                    ▼                     ▼
                                      FINALIZED

   L'IDENTIFIANT EST STABLE ET FRAPPÉ UNE FOIS. `ns_<jour de réveil>_<epoch>` :
   le jour de réveil est la clé sous laquelle la nuit est rangée et il ne bouge
   pas (une nuit appartient au jour où l'on se lève) ; l'estampille est posée à
   la frappe et recopiée ensuite. Deux détections de la même nuit rendent donc
   le MÊME identifiant — c'est ce qui permet de suivre une nuit d'un bout à
   l'autre du journal, et c'est ce qui interdit deux cartes « Sommeil détecté »
   pour une seule session.

   CHAQUE ÉTAPE EST IDEMPOTENTE, ET CE N'EST PAS UNE PRÉCAUTION DE STYLE : le
   pont natif rappelle `flNuitPasse` à chaque retour au premier plan, à chaque
   fin de synchro et à chaque réveil de minuterie. Un second appel ne doit rien
   recréer, rien republier, rien rouvrir.

   ═══ CE QUE CE FICHIER NE PEUT PAS FAIRE, ET IL FAUT LE DIRE ══════════════

   « finaliser en background, même si l'application n'est pas ouverte » ne peut
   pas s'exécuter ICI : le moteur web est SUSPENDU par iOS dès que l'app passe
   derrière (c'est le défaut des trous de courbe, corrigé en v2010 par un rejeu
   depuis le journal natif, pas par un moteur qui tournerait en fond). Ce qui
   est vrai, et suffisant pour ce que Dino décrit :

     · le bracelet réveille l'app en arrière-plan (bluetooth-central) et le
       natif ENGRANGE tout ce qui arrive — la matière est donc là ;
     · `flNuitPasse('BACKGROUND_AUTO')` part à la première milliseconde où le
       moteur est vivant, AVANT le premier rendu ;
     · la porte de publication empêche quoi que ce soit de paraître avant.

   Conséquence pour l'utilisateur qui n'ouvre pas l'app de la matinée : à
   14 h 00 il voit sa nuit finalisée, directement, sans carte à traiter et sans
   valeur intermédiaire. C'est exactement le comportement demandé ; c'est
   l'instant du calcul qui diffère, pas le résultat.

   ═══ CE QUE LA PORTE CHANGE ICI (les points d'appel dans index.html) ══════

   Trois lignes seulement, et elles sont toutes des REFUS :

     · `flAccueilData` — `flNuitPasse('accueil')` part AVANT `flRecovLu` (sinon
       la charge qui déclenche la finalisation servirait encore l'état d'avant :
       deux images pour un seul événement). Puis, tant que la publication est
       fermée : `n=null; rv=null;` — la nuit du jour à moitié calculée est mise
       de côté — et le repli sur la VEILLE ne joue pas. C'est ce repli-là qui
       mettait 72 au centre de l'écran le 26 août et la nuit de samedi sur la
       tuile d'un lundi matin.
     · `flSommeilData` — la MÊME porte, parce que deux écrans qui répondent
       chacun pour soi à « où en est ma nuit » finissent par se contredire.
     · `flJournalMaybeAutoOpen` — muette dans la coquille : elle écrit
       `fljrnl_`, le natif écrit `journal_`, et c'est `journal_` seul qui entre
       dans le score. Elle reste entière pour le web servi seul.

   Banc : `tests/test-nuit-matin.js`.

   ⚠️ LIAISONS. `DB` et `tk` sont des `const` de script d'index.html : ils se
   lisent NUS, jamais par `window` (garde-liaisons.js, et la leçon de marche.js
   puis de flint-recup-cycle.js). Tout ce qui vient d'ailleurs se teste par
   `typeof` avant d'être appelé : une liaison de fichier ne se suppose pas.
   ═══════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  /* La génération de la MACHINE. Si les états ou ce qui autorise une
     transition changent, les sessions d'avant ne décrivent plus la même chose :
     elles portent leur génération et se relisent en connaissance de cause. On
     ne les rejuge pas — une nuit finalisée reste finalisée. */
  var SESSION_GEN = 1;

  var CLE = 'nuitSess_';            /* la session, par jour de réveil */
  var CLE_NUIT = 'nuitFige_';       /* l'instantané scellé de la nuit */
  var CLE_SCORE = 'nuitScoreFige_'; /* le score de sommeil scellé */
  var CLE_REVEIL = 'reveilDit_';    /* le réveil DÉCLARÉ, par jour */
  var CLE_LIVRE = 'nuitSommeilLivre_'; /* la montre a TOUT donné du sommeil, par jour */
  var CLE_FILET = 'nuitFiletVu_';      /* 15 déc. 2026 — la première passe où le filet du jour était dû (voir `filetDuJour`) */
  var CLE_LAPSE = 'nuitAttenteLapsee_'; /* l'attente du matin a lapsé ce jour-là — la nuit qui arrive ensuite est CELLE-LÀ, pas une migration */
  var CLE_LIVRE_DIFF = 'nuitLivreeApresReport_'; /* 12 oct. 2026 — la nuit GARDÉE par la montre (lecture différée) vient d'être rendue, par jour */
  var CLE_RENDORMI = 'rendormiDit_';   /* 29 sept. 2026 — la réponse à « Tu t'es rendormi ? », par jour (lue aussi par la porte du matin, flint-sommeil.js) */
  var JRN = 'nuitMatinJrn';         /* le journal horodaté, une nuit de bout en bout */
  var JRN_CAP = 200;

  /* Les causes, telles que Dino les a nommées. Elles voyagent dans le journal
     ET dans la session : « qui a décidé » se relit des mois après. */
  var USER = 'USER';
  var AUTO = 'BACKGROUND_AUTO';
  /* 9 sept. 2026 (v2295) — LA TROISIÈME PORTE DE L'AUTO-FINALISATION. Dino,
     le 9 au soir : « Traiter, c'est vraiment quand tu viens de te réveiller ;
     midi, c'est tard. » Sans marche franche, le fond attendait quatre heures
     (`reveilCoupeNuit`). Une heure debout sans rendormissement, avec la matière
     de la nuit complète, suffit : le rendormissement tardif garde son unique
     réouverture après sceau (`flNuitRendormissement`). */
  var AUTO_APRES_REVEIL_MIN = 60;
  var RENDORMI = 'RENDORMISSEMENT';
  /* v2210 — la quatrième, et elle n'est pas une décision de l'utilisateur ni du
     fond : c'est le bracelet qui a fini par livrer SA nuit, après qu'on en a
     scellé une déduite de la fréquence cardiaque. */
  var MESURE = 'MESURE_ARRIVEE';
  /* 15 déc. 2026 — la cinquième : personne n'a décidé, l'HEURE a décidé. Voir `filetDuJour`. */
  var FILET = 'FILET_DU_JOUR';

  /* 12 sept. 2026 — L'ÂGE À PARTIR DUQUEL UNE PUBLICATION EST CELLE D'UNE AUTRE
     VERSION. En deçà, c'est la nôtre, et elle ne prouve donc rien sur « la nuit
     a déjà été traitée ». Vingt minutes : trois fois le plafond d'attente d'une
     finalisation (3 min) plus la fenêtre d'observation, très au-dessus de toute
     course entre le cycle et la machine du matin, et très en dessous de l'âge
     d'une nuit publiée avant une mise à jour. Le pavé de la migration raconte
     le matin qui l'a fait écrire. */
  var MIGRATION_VIEILLE_MS = 20 * 60 * 1000;

  /* ═══ 11 nov. 2026 — « TRAITER » EN PLEINE NUIT, COMME WHOOP ═══════════════
     Dino, réveillé à 3 h 22, WHOOP à côté : « nous, il y a juste un écran, comme
     si c'était interdit de se réveiller en pleine nuit ». WHOOP traite sur un
     appui à toute heure (4 h 32 de sommeil, récup 29 %) et corrige seul si on se
     rendort.
     Le geste de nuit (`flNuitTraiterDeNuit`) scelle ce qui est dormi, SANS
     journal, et pose une marque `rec.provisoire`. Tant qu'elle est ouverte, un
     seul juge regarde la suite (`veillerProvisoire`) :
       · le sommeil a repris → l'aperçu est RETIRÉ en entier (session, sceau,
         score, récup, réveil déclaré) ; la nuit redevient une nuit qui court et
         le matin la traite comme si le geste n'avait pas eu lieu ;
       · la journée a vraiment commencé → la marque se clôt, la nuit reste.
     En minutes. `silence` : rien ne se juge juste après le geste. `pas` : le
     juge relit au plus toutes les 5 min quand le pouls n'a pas changé.
     `rendormiFin` / `rendormiGain` : la nuit lue au cœur doit finir 20 min après
     le geste ET compter 15 min de plus. `donnees` : on ne clôt que sur un pouls
     lu jusqu'à 30 min d'ici. `abandon` : sans pouls 12 h après, on clôt quand
     même. `vie` : une marque de plus de 18 h ne compte plus.
     v3070 — UNE MARQUE CLOSE SE REJUGE SUR UNE PREUVE DU BRACELET. Rejoué heure
     par heure sur la nuit du 11 nov. : « Traiter » à 03:25, levé à 05:00 (pas
     du téléphone connus à 05:10), rendormi de 06:03 à 09:19. À 07:10 le cycle
     est final et le lever aux pas cache la reprise : la marque se clôt. Le
     second fichier de sommeil du bracelet n'arrive qu'à 09:10, et plus personne
     ne regardait — la nuit restait à 22:15 → 03:10, 4 h 27 pour 8 h. `rejuge` :
     un fichier du bracelet qui couvre 60 min derrière le geste rouvre la
     question, une fois par état des fichiers (`provisoireARejuger`), avec le
     même test de reprise et le même retrait. Jamais une nuit corrigée à la main. */
  var PROVISOIRE = { silence: 20, pas: 5, rendormiFin: 20, rendormiGain: 15,
                     donnees: 30, abandon: 12 * 60, vie: 18 * 60, rejuge: 60 };
  function provisoireOuverte(rec, now) {
    var p = rec && rec.provisoire;
    if (!p || p.clos || !p.t) return false;
    return (now - p.t) < PROVISOIRE.vie * 60000;
  }

  /* ─────────────────────────────────────────────────────────────────────────
     LE JOURNAL — huit lignes pour suivre une nuit entière

     Dino a dicté les huit événements. Ils s'écrivent en anglais parce que c'est
     ainsi qu'il les a demandés, et parce qu'un nom d'événement qui ne se
     traduit pas se cherche mieux dans un fichier de trois cents lignes.
     Chaque ligne porte l'identifiant de session : c'est ce qui permet de
     dérouler UNE nuit sans lire les autres. */
  function ligne(l) {
    return l.t + '  ' + l.id + '  ' + l.ev
         + '  [' + (l.cause || '—') + ']'
         + (l.etat ? '  ' + l.etat : '')
         + (l.detail ? '  · ' + l.detail : '');
  }

  function tracer(id, ev, cause, etat, detail) {
    var l = { t: new Date().toISOString(), id: id || '—', ev: ev,
              cause: cause || null, etat: etat || null, detail: detail || null };
    try {
      var j = DB.get(JRN, []) || [];
      if (!Array.isArray(j)) j = [];
      /* 13 oct. 2026 — UN REFUS QUI SE RÉPÈTE EFFACE LA NUIT QUI L'EXPLIQUE.
         Le matin du 13, « reopen refused » est tombé cent quarante fois en
         treize minutes : le journal plafonne à 200 lignes, et la veille — la
         détection, les sceaux, les livraisons — avait été poussée dehors.
         Deux événements identiques de suite se replient en un seul, daté du
         DERNIER et compté. On ne perd pas l'information : on perd la redite. */
      var prec = j.length ? j[j.length - 1] : null;
      if (prec && prec.id === l.id && prec.ev === l.ev && prec.detail === l.detail
          && prec.cause === l.cause && prec.etat === l.etat) {
        prec.t = l.t; prec.n = (+prec.n || 1) + 1;
        DB.set(JRN, j);
        try { console.log('[nuit] ' + ligne(l) + ' (×' + prec.n + ')'); } catch (e) {}
        return prec;
      }
      j.push(l);
      if (j.length > JRN_CAP) j = j.slice(j.length - JRN_CAP);
      DB.set(JRN, j);
    } catch (e) {}
    try { console.log('[nuit] ' + ligne(l)); } catch (e) {}
    try { if (window.flBleLog) window.flBleLog('🌙 ' + ligne(l)); } catch (e) {}
    return l;
  }

  window.flNuitMatinJournal = function (n) {
    var j = [];
    try { j = DB.get(JRN, []) || []; } catch (e) {}
    if (!Array.isArray(j)) j = [];
    return n ? j.slice(Math.max(0, j.length - n)) : j;
  };
  /* Le déroulé d'UNE nuit, du « sleep detected » au « morning state published ».
     C'est la réponse à « qu'est-ce qui s'est passé ce matin-là ». */
  window.flNuitMatinJournalTexte = function (id, n) {
    var j = window.flNuitMatinJournal();
    if (id) j = j.filter(function (l) { return l.id === id; });
    return j.slice(Math.max(0, j.length - (n || 60))).map(ligne).join('\n');
  };

  /* ═══════════════════════════════════════════════════════════════════════════
     LE RÉVEIL DÉCLARÉ — v2210, et c'est la pièce qui manquait au matin

     LE CAS, MESURÉ SUR LE TÉLÉPHONE DE DINO LE 4 SEPTEMBRE 2026. Le bracelet
     n'avait livré aucun sommeil de la nuit (interrupteur « montre nue » resté
     allumé depuis la veille au soir). Le moteur est donc retombé sur la nuit
     ESTIMÉE, celle que `computeNight` déduit de la seule fréquence cardiaque en
     retenant la plus longue plage sous `base + 12`. La FC de repos de Dino vaut
     45 : le seuil tombe vers 57, et sa fréquence de matinée assis — 49, 55, 54,
     57, 55, 53, 56 — reste dessous.

     LA « NUIT » A DONC AVANCÉ AVEC L'HORLOGE. Son réveil est passé de 04:20 à
     07:55, puis 08:05, puis 08:10, gagnant cinq minutes toutes les cinq
     minutes. Trois conséquences, toutes lues dans le journal ou dans la base :

       · `flNuitCycle` rend `sommeil` (la fin de nuit est DEVANT nous), donc la
         finalisation se gare — 111 tentatives, vingt minutes de « Traitement » ;
       · `flJourLogique` n'accepte d'ouvrir une journée que sur un sommeil dont
         la fin est PASSÉE : la journée de la veille est restée ouverte, avec
         son effort à 10,8, ses 3 232 calories et sa frise d'hier ;
       · et la nuit ayant grandi de cinq minutes après le sceau, le détecteur de
         rendormissement a rouvert la session sur un rendormissement qui n'a
         jamais eu lieu.

     LA RÉPONSE N'EST PAS UN SEUIL DE PLUS. Elle est dans une doctrine que cette
     maison applique déjà partout : UN GESTE VAUT DÉCLARATION (TRAITER sur une
     séance, v1236 ; TRAITER sur la nuit, v2184). Quand Dino appuie sur
     « Traiter », il ne demande pas un calcul : il DIT qu'il est levé. Ce fait
     est plus sûr que n'importe quelle estimation de fréquence cardiaque, et
     rien dans le moteur ne l'écoutait.

     ON L'ÉCRIT DONC UNE FOIS, ET IL BORNE TOUT LE RESTE :
       · la nuit estimée ne peut plus s'étendre au-delà (voir `flNuitBorneFin`,
         appelée par `computeNight`) ;
       · la finalisation n'a plus de fenêtre d'observation à payer, puisque les
         bornes de la nuit ne peuvent plus bouger ;
       · et la journée logique bascule dans la seconde.

     ⚠️ LA PREMIÈRE DÉCLARATION GAGNE. Deux appuis, ou un appui doublé par une
     repasse du pont, ne doivent pas déplacer le réveil de trente secondes à
     chaque fois : ce serait rendre à la nuit la mobilité qu'on vient de lui
     retirer. On garde la plus ANCIENNE, et elle ne s'efface qu'avec la session
     (`flNuitOublier`).

     ⚠️ ET ELLE NE VAUT QUE POUR LE JOUR COURANT. Un jour passé se relit, il ne
     se retraite pas (doctrine v1463) : y déclarer un réveil n'aurait aucun
     sens et couperait rétroactivement une nuit déjà scellée. */
  window.flNuitReveilDeclarer = function (K, quand, source) {
    K = K || tk(0);
    var ts = quand || Date.now();
    try {
      if (K !== tk(0)) return null;             /* un jour passé ne se déclare pas */
      var deja = DB.get(CLE_REVEIL + K, null);
      if (deja && deja.ts) return deja;         /* la première déclaration gagne */
      var rec = { ts: ts, src: source || USER, gen: SESSION_GEN };
      DB.set(CLE_REVEIL + K, rec);
      var d = new Date(ts);
      tracer(window.flNuitSessionId(K), 'wake declared', source || USER, null,
             'réveil déclaré à ' + ('0' + d.getHours()).slice(-2) + ':'
             + ('0' + d.getMinutes()).slice(-2) + ' — la nuit ne s\'étendra plus au-delà');
      /* La nuit estimée est déjà écrite avec un réveil trop tardif : on la fait
         relire tout de suite, sinon la déclaration n'agirait qu'à la prochaine
         livraison du bracelet — c'est-à-dire, un matin comme celui-ci, jamais. */
      try { if (typeof window.flNuitRecouper === 'function') window.flNuitRecouper(K, ts); }
      catch (e) {}
      return rec;
    } catch (e) { return null; }
  };

  /* Le réveil déclaré de ce jour, en millisecondes — `null` s'il n'y en a pas. */
  window.flNuitReveilDit = function (K) {
    K = K || tk(0);
    try {
      var r = DB.get(CLE_REVEIL + K, null);
      return (r && r.ts) ? +r.ts : null;
    } catch (e) { return null; }
  };

  /* ═══ LA BORNE : AU-DELÀ D'ICI, IL N'Y A PAS DE SOMMEIL ═══════════════════

     Deux faits, et aucun n'est un réglage :

       ① MAINTENANT. Une nuit qui se termine dans le futur n'est pas une nuit,
          c'est une erreur d'arrondi : `computeNight` ferme sa dernière tranche
          de cinq minutes en ajoutant 300 s, ce qui projette la fin jusqu'à cinq
          minutes devant l'horloge. Ces cinq minutes-là suffisent à faire dire
          `sommeil` au cycle et à retenir la journée logique tout entière.
       ② LE RÉVEIL DÉCLARÉ, quand il existe. Voir le pavé ci-dessus.

     Appelée par `computeNight` (index.html) à travers un `typeof` : une liaison
     de fichier ne se suppose pas, et le moteur doit rester servable seul. */
  window.flNuitBorneFin = function (K, maintenant) {
    var now = maintenant || Date.now();
    var b = now;
    try {
      var dit = window.flNuitReveilDit(K || tk(0));
      if (dit != null && dit < b) b = dit;
    } catch (e) {}
    return b;
  };

  /* ─────────────────────────────────────────────────────────────────────────
     CE QUE LE MOTEUR SAIT DE LA NUIT — lectures, jamais de calcul ici */

  /* Un sommeil principal MESURÉ PAR LE BRACELET existe-t-il sur ce jour ?
     `sensorOf` porte déjà tous les refus de la maison (nuit sans mesure,
     journée muette) : on ne les rejoue pas, on s'y adosse.
     `_watch` distingue la nuit du bracelet d'une nuit SAISIE ou SEMÉE — cette
     dernière arrive complète et d'un coup, elle n'a rien à traiter. */
  function nuitDuBracelet(K) {
    try {
      var s = (typeof window.sensorOf === 'function') ? window.sensorOf(K) : null;
      if (!s || s.sleepMin == null) return null;
      if (!s._watch) return null;
      return s;
    } catch (e) { return null; }
  }

  function cycleDe(K) {
    try { if (typeof window.flNuitCycle === 'function') return window.flNuitCycle(K); }
    catch (e) {}
    return null;
  }

  /* ═══════════════════════════════════════════════════════════════════════════
     LA NUIT EST DUE AVANT D'ÊTRE LIVRÉE — 10 septembre 2026 (v2308)

     LE CAS, EN DEUX CAPTURES DE DINO, À CINQ MINUTES D'INTERVALLE :

       07:49  récupération 83, sommeil 6h57 « Nuit précédente », effort 11,3,
              calories 2 576 — la journée d'HIER, en grand, au centre.
       07:54  « SOMMEIL DÉTECTÉ · Ta nuit est prête · TRAITER », les quatre
              chiffres retenus.

     Dino : « je ne veux plus jamais voir cet état. Je me réveille, j'ouvre
     Flint, le premier écran que je vois est déjà celui de la nuit à traiter.
     Aucune stat de la veille, même pendant une fraction de seconde. »

     POURQUOI LA PORTE DE LA v2184 NE POUVAIT PAS L'ATTRAPER. Elle se ferme sur
     une SESSION, et la session se frappe sur un sommeil du bracelet
     (`nuitDuBracelet`). Or à 07:49 le bracelet n'avait encore rien livré : la
     montre se reconnecte au réveil, le canal sommeil arrive en huit secondes
     APRÈS la connexion, et la file de trames de la nuit se rejoue derrière
     (mesuré le 7 septembre : connexion 08:09, détection 08:10:16). Entre
     l'ouverture de l'app et cette seconde-là, `flNuitEtat` répond honnêtement
     `SANS_NUIT`, la porte reste ouverte — et le repli sur la veille joue,
     exactement comme il est écrit qu'il doit jouer.

     Le défaut n'est donc pas un ordre d'exécution : `flNuitPasse('accueil')`
     part déjà avant `flRecovLu`, et `flNuitPasse('premier plan')` à la première
     milliseconde du moteur. Le défaut est que la porte ATTENDAIT UNE MESURE
     pour se fermer, alors que le fait qui la justifie est antérieur : une nuit
     est DUE bien avant d'être lue.

     ═══ CE QUI FAIT QU'UNE NUIT EST DUE, ET AUCUN DE CES FAITS N'EST INVENTÉ ══

       ① LA JOURNÉE LOGIQUE OUVERTE EST NÉE UN AUTRE JOUR CIVIL. C'est ce que
          l'écran affichait déjà en toutes lettres sur la capture de 07:49 :
          « 9 SEPTEMBRE À AUJOURD'HUI ». Une journée FLINT va d'un sommeil au
          suivant (v1471) ; celle-là n'a pas été fermée, donc un sommeil lui est
          dû. Son ancre est une LECTURE, pas un calcul de plus.
       ② ON EST PASSÉ LE RÉVEIL DÉCLARÉ AU PROFIL (`getProfile().wake`). C'est
          le seul fait qui sépare « 00 h 21, sorti hier soir, je n'ai pas encore
          dormi » — la journée du 13 août, celle qui a fondé la règle v1471, et
          qui doit continuer de compter — de « 07 h 49, je viens de me lever ».
          On ne devine pas un réveil : l'utilisateur l'a écrit lui-même.
       ③ CE POIGNET A DÉJÀ RENDU DES NUITS. Au moins une des trois dernières
          journées porte un sommeil principal du BRACELET. Sans ça, attendre une
          nuit qui ne viendra jamais viderait l'écran de quelqu'un qui n'a pas
          de bracelet, ou qui vient de l'enlever pour de bon.

     ET LA FENÊTRE SE REFERME TOUTE SEULE : deux heures après le réveil déclaré,
     l'attente lapse et tout le comportement d'avant reprend. Deux heures est
     le nombre de la maison — c'est déjà l'échappatoire bornée de `flNuitMatiere`
     (v2139) — et ce n'est pas un réglage de confort : LE SEUL ÉCHEC
     INACCEPTABLE EST CELUI QUI RETIENT L'ÉCRAN POUR TOUJOURS. Une nuit blanche,
     un bracelet resté sur la table, un voyage : au pire on aura tu les chiffres
     d'hier pendant la fenêtre où ils étaient effectivement ceux d'hier.

     ⚠️ CETTE FONCTION NE CROIT RIEN ET N'AFFIRME RIEN. Elle ne dit pas « une
     nuit existe » — elle dit « une nuit est due, et tant qu'on ne sait pas, on
     ne montre pas la veille ». C'est pour ça que l'état qu'elle ouvre s'appelle
     `EXPECTED` et pas `DETECTED`, que la carte écrit « TA NUIT ARRIVE » et non
     « SOMMEIL DÉTECTÉ », et que le bouton TRAITER n'y paraît pas : on ne
     propose pas de sceller ce qu'on n'a pas encore lu.

     ⚠️ CE QU'ELLE NE COUVRE PAS, ET IL FAUT LE DIRE. Qui se lève RÉGULIÈREMENT
     avant l'heure qu'il a écrite à son profil verra, dans cet intervalle-là, le
     comportement d'avant — la veille, déclarée comme telle. Le réveil MESURÉ
     des nuits passées ferait mieux ; il coûte trois lectures de base à chaque
     appel de la porte, c'est-à-dire plusieurs par charge et toute la journée
     (voir l'ordre des refus plus bas). On préfère un fait que l'utilisateur a
     écrit lui-même et qu'il peut corriger en dix secondes, à une déduction
     payée vingt-quatre heures sur vingt-quatre.

     ⚠️ ELLE S'EFFACE DEVANT LA MESURE. Dès que `nuitDuBracelet` répond, la
     session passe `EXPECTED → DETECTED` en gardant SON identifiant : c'est la
     même nuit qui devient lisible, donc la même carte qui change de mot — pas
     une seconde carte (interdit n° 7). */

  /* Deux heures, en millisecondes. Le nombre vient de `flNuitMatiere` (v2139),
     il n'est pas choisi ici.

     ⚠️ LE NOM PORTE SON SUJET, ET CE N'EST PAS DU STYLE. Ce fichier déclare
     déjà `ATTENTE_MAX_MS` (180 000 ms, le plafond de la FINALISATION, plus
     bas). Deux `var` du même nom dans la même portée ne lèvent rien : le
     dernier chargé gagne, et la borne des deux heures se serait comparée au
     plafond des trois minutes — l'attente lapsait donc trois minutes après le
     réveil déclaré, en silence. Le banc l'a dit en une ligne ; une relecture
     ne l'aurait pas vu. */
  var ATTENTE_NUIT_DUE_MS = 2 * 60 * 60 * 1000;
  /* ═══ 22 sept. 2026 — ON SE RÉVEILLE AVANT SON RÉVEIL ══════════════════════
     Dino a ouvert l'app à 07:59:18 ; son réveil déclaré au profil est 08:00.
     Quarante-deux secondes trop tôt, et la porte du matin l'a traité comme une
     soirée ordinaire : `MATIN · nuit SANS_NUIT · sommeil 5h31 (veille) · score
     67`. Il a vu les chiffres de la VEILLE pendant les secondes qu'il a fallu
     au bracelet pour livrer la nuit.
     L'heure déclarée est une ESTIMATION, pas un fait — personne ne se réveille
     à la minute de son alarme. On lui donne donc une marge avant, du même ordre
     que les deux heures qu'elle a déjà après.
     CE QUE ÇA NE CHANGE PAS : rien de la RÈGLE. Le pavé de `flNuitAttendue` le
     dit — cette fenêtre horaire est là pour le COÛT, « elle passe devant les
     quatre lectures de base ». Ce qui décide vraiment vient après : la journée
     ouverte un autre jour civil (②) et le bracelet qui dort avec nous (③).
     Élargir la fenêtre laisse seulement la fonction ATTEINDRE ses vraies
     conditions une heure plus tôt. */
  var AVANT_REVEIL_MS = 60 * 60 * 1000;

  /* Le réveil DÉCLARÉ au profil, en minutes depuis minuit. `getProfile` porte
     déjà son propre défaut ('07:00') ; on ne le redouble pas, on refuse plutôt
     de conclure quand la lecture n'a pas de sens. */
  function reveilProfilMin() {
    try {
      if (typeof window.getProfile !== 'function') return null;
      var p = window.getProfile();
      var q = String((p && p.wake) || '').split(':');
      if (q.length < 2) return null;
      var h = +q[0], m = +q[1];
      if (!isFinite(h) || !isFinite(m)) return null;
      var v = h * 60 + m;
      return (v >= 0 && v < 1440) ? v : null;
    } catch (e) { return null; }
  }

  /* Ce poignet a-t-il rendu une nuit récemment ? On regarde les trois journées
     qui précèdent, et une seule suffit : il ne s'agit pas de mesurer une
     assiduité, mais d'écarter le cas « pas de bracelet du tout ». */
  function leBraceletDortAvecNous(K) {
    try {
      var p = String(K).split('-');
      if (p.length < 3) return false;
      for (var j = 1; j <= 3; j++) {
        var d = new Date(+p[0], (+p[1]) - 1, +p[2]);
        d.setDate(d.getDate() - j);
        var kk = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
        if (nuitDuBracelet(kk)) return true;
      }
    } catch (e) {}
    return false;
  }

  /* ═══ LA MONTRE A TOUT DONNÉ — 10 sept. 2026 ═════════════════════════════

     Dino, le 10 septembre : « si je suis en nuit blanche, je veux TOUJOURS les
     stats de la veille. »

     C'est le pendant exact de `flNuitAttendue`, et sans lui l'attente était
     bornée par la seule horloge : deux heures d'écran retenu à quelqu'un qui
     n'a pas dormi. Le fait qui tranche existe déjà, et il vient de la montre
     elle-même — `sleepactEnd`, « la montre a tout donné » (`FlintTestBand`,
     pagination du canal `sleepact`). Après lui, s'il n'y a pas de nuit, c'est
     qu'il n'y a PAS DE NUIT : c'est la définition de `absente` dans
     `flEtatNuit`, et ce n'est plus une attente.

     ⚠️ ON NE FAIT PAS DÉPENDRE L'ATTENTE DE CE SEUL MARQUEUR, et la raison est
     mesurée : le 1er septembre entre 07:56 et 08:04, `sleepactEnd` est arrivé
     pour l'oxygénation, la température, l'activité et la VFC — JAMAIS pour le
     sommeil (la lecture des pages 1→20 dure ~5 min et une nouvelle lecture la
     redémarre avant la fin). Il RACCOURCIT la fenêtre des deux heures ; il ne
     la remplace pas. Un raccourci qui n'arrive jamais coûte le comportement
     d'avant, pas un écran bloqué.

     ⚠️ ET LE PONT NE L'ENVOIE QUE FILE VIDE. Les trames voyagent par paquets et
     la notification, elle, part tout de suite : envoyée pendant que la nuit
     attend encore dans la file de débordement, elle dirait « pas de nuit » sur
     une nuit qui arrive à la ligne suivante. Le refus vit côté natif, là où le
     compte est tenu (`ShellBridge.sommeilTotalementLivre`). */
  window.flNuitSommeilLivre = function (K, quand) {
    K = K || tk(0);
    var ts = quand || Date.now();
    try {
      if (K !== tk(0)) return null;              /* un jour passé ne s'attend plus */
      var deja = DB.get(CLE_LIVRE + K, null);
      if (deja && deja.ts) return deja;          /* la première fois suffit */
      var rec = { ts: ts, gen: SESSION_GEN };
      DB.set(CLE_LIVRE + K, rec);
      tracer(window.flNuitSessionId(K), 'sleep delivery closed', null, null,
             'le bracelet a tout donné du sommeil');
      return rec;
    } catch (e) { return null; }
  };

  window.flNuitAttendue = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var out = { due: false, raison: null, reveilMin: null, depuisReveilMin: null };
    try {
      /* ⚠️ L'ORDRE DES REFUS EST CELUI DE LEUR COÛT, et ce n'est pas du
         confort : cette fonction est appelée par `flNuitPublicationOuverte`,
         c'est-à-dire par `flAccueilData`, `flSommeilData` ET `flRecupPublier`,
         donc plusieurs fois par charge, toute la journée. La fenêtre horaire ne
         coûte qu'une lecture d'horloge ; elle passe donc devant les quatre
         lectures de base des trois autres. Hors de deux heures autour du réveil
         déclaré — c'est-à-dire vingt-deux heures sur vingt-quatre — on sort
         avant d'avoir lu quoi que ce soit. La leçon de `charges-refusees.txt` :
         ce qui est lent, ce n'est jamais le calcul, c'est ce qu'on relit. */

      /* Un jour passé n'attend rien : il se relit (doctrine v1463). */
      if (K !== tk(0)) { out.raison = 'jour passé'; return out; }

      /* ═══ 25 oct. 2026 — UN CAPTEUR STANDARD N'A PAS DE NUIT À RENDRE ══════
         Vu sur FLINT noir ce matin-là : l'écran est resté sur « traitement en
         cours ». L'attente ci-dessous tient la porte de publication fermée
         jusqu'à deux heures après le réveil déclaré, et elle ne se lève que sur
         `nuitDuBracelet`, qui exige `s._watch` — la nuit MESURÉE par le
         bracelet du fabricant.

         Un capteur qui parle la langue commune du Bluetooth DIFFUSE et ne
         stocke rien : cette nuit-là n'arrivera jamais, et l'attente irait donc
         toujours jusqu'à son terme, deux heures durant, tous les matins. Or la
         nuit lue au cœur est déjà constituée — c'est elle qu'on attendrait.

         On n'attend pas ce qui ne peut pas venir. Le mélange (`standard+v8`)
         n'entre pas ici : seul le capteur COURANT décide, et s'il est J-Style
         l'attente joue inchangée. */
      try {
        /* La page peut venir de naitre : on relit le disque a defaut. */
        var _mq = window.flMarqueCapteur;
        if (_mq == null) { try { _mq = DB.get('flMarqueCapteur', null); } catch (e) {} }
        if (_mq === 'standard') {
          out.raison = 'capteur en langue commune : aucune nuit de bracelet à attendre';
          return out;
        }
      } catch (e) {}

      /* ① on est passé le réveil déclaré au profil, et pas de plus de deux heures */
      var rev = reveilProfilMin();
      if (rev == null) { out.raison = 'aucun réveil déclaré au profil'; return out; }
      out.reveilMin = rev;
      var d = new Date(now);
      var nowMin = d.getHours() * 60 + d.getMinutes();
      out.depuisReveilMin = nowMin - rev;
      if ((rev - nowMin) * 60000 > AVANT_REVEIL_MS) {
        out.raison = 'plus d\'une heure avant le réveil déclaré';
        return out;
      }
      if ((nowMin - rev) * 60000 > ATTENTE_NUIT_DUE_MS) {
        out.raison = 'deux heures après le réveil déclaré, le bracelet n\'a rien livré';
        return out;
      }

      /* La mesure gagne toujours : dès qu'elle est là, la machine ordinaire
         prend le relais et cette fonction n'a plus rien à dire. */
      if (nuitDuBracelet(K)) { out.raison = 'la nuit du bracelet est là'; return out; }

      /* Et la montre a peut-être déjà dit qu'elle n'avait rien. On l'écoute
         APRÈS la mesure, jamais avant : un marqueur ne prime pas un fait. */
      /* ═══ 23 sept. 2026 — UN « PAS DE NUIT » NE SE DÉCIDE PAS À MINUIT ════

         Dino, trois matins de suite : « j'ai encore les stats de la veille
         pendant cinq secondes, alors qu'on est censé juste rien avoir ». Sa
         base, le 23 :

             nuitSommeilLivre_2026-9-23  posé à 00:03:38
             la nuit détectée             à 09:09:34

         À trois minutes après minuit, pendant qu'il DORMAIT, le canal sommeil
         a fini une passe sans rien livrer pour le jour qui venait de
         commencer — évidemment, la nuit n'était pas finie — et l'app en a
         conclu « la montre a tout donné, il n'y a pas de nuit aujourd'hui ».
         Ce verdict tenait ensuite toute la matinée : la porte restait ouverte,
         et le repli sur la veille jouait jusqu'à l'arrivée de la vraie nuit.
         Ce n'est pas un cas isolé : le 21 le marqueur est posé à 00:48, le 20
         à 22:45 — la veille au soir.

         LE MARQUEUR RESTE VRAI, C'EST SA LECTURE QUI ÉTAIT FAUSSE. Il dit « la
         montre a vidé sa mémoire de sommeil ». Cette phrase ne devient un
         VERDICT SUR LA JOURNÉE qu'une fois le réveil déclaré passé : avant, la
         nuit du jour n'a simplement pas encore eu lieu, et « rien livré » ne
         veut rien dire.

         ON CORRIGE LA LECTURE, PAS L'ÉCRITURE, et c'est délibéré : la règle
         vaut aussi pour les marqueurs DÉJÀ posés dans la base — celui de ce
         matin y est encore. Changer seulement l'écriture aurait laissé le
         défaut jusqu'à demain.

         LA NUIT BLANCHE EST INTACTE : à 09:00 pour un réveil déclaré à 08:00,
         un marqueur posé après 08:00 est honoré, la porte s'ouvre, et la
         journée d'hier continue de compter — c'est l'arbitrage du 10 sept. */
      try {
        var mrq = DB.get(CLE_LIVRE + K, null);
        if (mrq) {
          var mMin = null;
          try { var dm = new Date(mrq.ts || 0); mMin = dm.getHours() * 60 + dm.getMinutes(); }
          catch (e) { mMin = null; }
          if (mrq.ts && mMin != null && mMin < rev) {
            /* posé avant le réveil déclaré : il ne dit rien de cette journée */
          } else {
            out.raison = 'le bracelet a tout donné, et il n\'y a pas de nuit';
            return out;
          }
        }
      } catch (e) {}

      /* ② la journée ouverte est née un autre jour civil */
      var jl = null;
      try { if (typeof window.flJourLogique === 'function') jl = window.flJourLogique(); }
      catch (e) {}
      if (!jl) { out.raison = 'journée logique indisponible'; return out; }
      if (jl.origine === 'inconnu') {
        out.raison = 'aucun sommeil jamais mesuré — rien à attendre'; return out;
      }
      if (!jl.cleAncre || jl.cleAncre === K) {
        out.raison = 'la journée du jour a déjà son sommeil'; return out;
      }

      /* ③ ce poignet dort avec nous */
      if (!leBraceletDortAvecNous(K)) {
        out.raison = 'aucune nuit du bracelet sur les trois jours précédents';
        return out;
      }

      out.due = true;
      out.raison = 'journée ouverte le ' + jl.cleAncre + ', réveil déclaré passé';
      return out;
    } catch (e) { out.raison = 'attente : ' + e.message; return out; }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     OÙ EN EST LA NUIT ? — déménagé d'index.html le 3 septembre 2026 (cliquet
     du découpage web). C'est le métier de ce fichier, et rien de sa logique
     n'a changé : seule la lecture de `watchOf` passe par `window`, parce
     qu'un fichier du moteur ne peut pas lire une liaison déclarée dans
     `if(SHELL){…}` (garde-liaisons.js, seconde moitié). */
  /* ═══ v1793 — OÙ EN EST LA NUIT, CE MATIN ? ═══════════════════════════════
     Dino : « au réveil, l utilisateur ne doit jamais se demander est-ce que
     c est ma nuit d hier, est-ce que ca charge, est-ce que ca a plante ».

     LE DEFAUT N EST PAS UN LOADER MANQUANT, C EST UNE QUESTION SANS REPONSE.
     Aujourd hui l ecran lit `sensorOf(jour)` : plein ou vide, et rien entre les
     deux. Or entre les deux il y a au moins quatre situations qui ne se
     ressemblent pas — la montre n a rien livre, elle a livre une nuit qu on n a
     pas encore calculee, la nuit peut encore s allonger, et la vraie nuit
     blanche. Les confondre est ce qui fait clignoter l ecran.

     CETTE FONCTION NE DESSINE RIEN ET NE CALCULE AUCUNE METRIQUE. Elle repond a
     une seule question — ou en est-on — et elle est pure : on lui donne le jour
     et l instant, elle lit le stockage, elle rend un etat. Un banc la rejoue
     mille fois sans attendre un vrai matin.

     LES SEPT ETATS, ET AUCUN N EST UN REPLI :
       `attenteMontre`  la montre n a rien livre pour ce jour. On PEUT montrer la
                        nuit precedente, mais elle doit se dire ancienne.
       `detectee`       un sommeil existe, les metriques ne sont pas la. Calcul.
       `partielle`      la nuit existe et peut encore s allonger : le reveil est
                        recent, un rendormissement la prolongerait.
       `complete`       mesuree, calculee, stable.
       `absente`        DEMONTREE : la montre a rendu tout son sommeil apres la
                        fenetre, et rien n y couvre la nuit.
       `erreur`         le stockage ou le calcul a echoue. Recuperable.
       `inconnu`        le defaut, et il ne se dessine jamais comme une absence.

     ⚠️ UNE NUIT BLANCHE NE S AFFIRME PAS PAR DEFAUT. Tant que la montre n a pas
     dit « je n ai plus rien » APRES la fenetre de nuit, l absence n est pas
     demontree — c est une attente. C est la meme regle que le contrat de la
     v1790 sur la fiche Activite : le defaut est « inconnu », jamais « absent ». */
  window.flEtatNuit=function(K,maintenantMin,repasseSommeilTs){
   try{
    K=K||tk();
    var now=(maintenantMin==null)?(function(){var d=new Date();return d.getHours()*60+d.getMinutes();})()
                                 :+maintenantMin;
    var w=null; try{w=window.watchOf(K);}catch(e){return {etat:'erreur',raison:'stockage illisible'};}

    /* 1 · LA MONTRE A-T-ELLE LIVRE QUOI QUE CE SOIT POUR CE JOUR ? */
    var L=(w&&Array.isArray(w.sommeils))?w.sommeils:[];
    var nuits=L.filter(function(x){return x&&x.type==='mainSleep';});
    if(!nuits.length){
     /* Rien livre. Est-ce une nuit blanche, ou la montre n a pas encore parle ?
        On ne peut trancher que si la montre a VIDE sa memoire de sommeil APRES
        le reveil presume. Sans ce fait, c est une attente, pas une absence. */
     var vide=(repasseSommeilTs!=null&&repasseSommeilTs>0);
     if(vide)return {etat:'absente',
       raison:'Le bracelet a rendu tout son sommeil, et rien ne couvre cette nuit.'};
     return {etat:'attenteMontre',
       raison:'Le bracelet n a pas encore livre cette nuit.'};
    }

    /* 2 · UNE NUIT EXISTE. EST-ELLE CALCULEE ? */
    var n=nuits[0];
    /* ═══ ON LIT LA MÊME SOURCE QUE LA TUILE, ET C'EST TOUT L'ENJEU ════════
       La première version testait `sensorOf(K).sleepMin`. MESURÉ AU SIMULATEUR :
       `sensor_<jour>` valait `null` pendant que la tuile affichait 7h00 — parce
       que la tuile lit `sleepNight(K).asleep`, pas le capteur. On aurait donc
       annoncé « analyse en cours » sur une nuit entièrement calculée.
       Deux lecteurs pour une même question, c'est la faute que ce projet
       connaît déjà : on prend le lecteur de la tuile, et lui seul. */
    var nuitCalc=null;
    try{ nuitCalc=(typeof sleepNight==='function')?sleepNight(K):null; }catch(e){}
    var calculee=!!(nuitCalc&&nuitCalc.asleep!=null);

    /* 3 · PEUT-ELLE ENCORE S ALLONGER ?
       Le reveil est recent : un rendormissement prolongerait la meme nuit. On
       reutilise la fenetre de surveillance du Mode Sport — trente minutes,
       deja justifiee — plutot que d inventer une duree de plus. */
    var finMin=null;
    try{ var f=new Date(n.fin); finMin=f.getHours()*60+f.getMinutes(); }catch(e){}
    var recente=(finMin!=null && now>=finMin && (now-finMin)<=30);

    if(!calculee)return {etat:'detectee', finMin:finMin,
      dormiMin:(n.sleepMin!=null?n.sleepMin:null),
      raison:'Nuit detectee, calcul en cours.'};
    if(recente)return {etat:'partielle', finMin:finMin, dormiMin:nuitCalc.asleep,
      raison:'Nuit en cours de consolidation.'};
    return {etat:'complete', finMin:finMin, dormiMin:nuitCalc.asleep};
   }catch(e){return {etat:'erreur',raison:(e&&e.message)||'inconnue'};}
  };

  /* ─────────────────────────────────────────────────────────────────────────
     LA SESSION — frappée une fois, relue ensuite */

  function lire(K) {
    try { var r = DB.get(CLE + K, null); return (r && r.id) ? r : null; }
    catch (e) { return null; }
  }
  function ecrire(K, rec) {
    try { return !!DB.set(CLE + K, rec); } catch (e) { return false; }
  }

  /* L'IDENTITÉ EST FRAPPÉE À LA DÉTECTION, PAS DÉDUITE À CHAQUE LECTURE.
     Une identité déduite d'une mesure (les bornes de la nuit, par exemple)
     changerait à chaque re-staging du bracelet — et le re-staging déplace les
     bornes de deux à trois minutes à CHAQUE synchro (mesuré le 30 août). On
     aurait alors une nouvelle « nuit » toutes les minutes, donc une nouvelle
     carte, donc exactement ce qu'on ferme ici. */
  function frapper(K, now) {
    return 'ns_' + K + '_' + now;
  }

  window.flNuitSessionId = function (K) {
    K = K || tk(0);
    var r = lire(K);
    return r ? r.id : null;
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ① LA DÉTECTION — une session, et une seule, par nuit */

  window.flNuitDetecter = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var deja = lire(K);
    /* ═══ 3 nov. 2026 — UNE DÉTECTION DONT LA NUIT N'EST PLUS LÀ S'EFFACE ═══════════
       Le 2 nov. au soir, « SOMMEIL DÉTECTÉ » sur une soirée au téléphone. La nuit lue
       au cœur seul que le bracelet ne confirme pas est maintenant retirée
       (`flNuitConfirmee`, flint-sommeil.js) ; sa session, frappée avant, ne doit pas
       lui survivre — sinon la carte resterait sur une nuit qui n'existe plus. On ne
       retire QUE ce que personne n'a touché : un geste de la personne est un fait. */
    if (deja && (deja.etat === 'DETECTED' || deja.etat === 'WAITING_FOR_USER')
        && deja.tUser == null && !nuitDuBracelet(K)) {
      tracer(deja.id, 'detection withdrawn', null, 'SANS_NUIT',
             'la nuit lue au cœur seul n\'est plus là (le bracelet ne la confirme pas)');
      try { DB.set(CLE + K, null); } catch (e) {}
      deja = null;
    }
    /* Une session EXPECTED n'est pas une session close : elle attend la mesure,
       et c'est ici qu'elle la reçoit. Toutes les autres se relisent telles
       quelles — l'idempotence est le contrat de cette fonction. */
    if (deja && deja.etat !== 'EXPECTED') return deja;

    var s = nuitDuBracelet(K);

    if (!s) {
      /* ═══ RIEN DE LU ENCORE — MAIS LA NUIT EST-ELLE DUE ? ════════════════
         Voir le pavé de `flNuitAttendue`. Deux issues seulement, et aucune ne
         laisse l'écran suspendu : ou l'attente est légitime et on frappe la
         session (la porte se ferme, la veille disparaît), ou elle a lapsé et
         on l'efface (tout le comportement d'avant reprend). */
      var att = window.flNuitAttendue(K, now);
      if (att.due) {
        if (deja) return deja;                 /* déjà frappée : rien à refaire */
        var attRec = {
          id: frapper(K, now), K: K, gen: SESSION_GEN,
          etat: 'EXPECTED', cause: null,
          tDetect: null, tAttendue: now,
          tUser: null, tJournalOuvert: null, tJournalFini: null,
          tFinal0: null, tFinal: null,
          raison: att.raison, essais: 0
        };
        ecrire(K, attRec);
        tracer(attRec.id, 'night expected', null, attRec.etat, att.raison);
        return attRec;
      }
      if (deja) {
        /* L'ATTENTE LAPSE, ET ELLE LE DIT. Une session effacée en silence
           ferait réapparaître les chiffres d'hier sans que rien n'explique
           pourquoi — et c'est précisément le clignotement qu'on ferme ici. */
        tracer(deja.id, 'expectation lapsed', null, 'SANS_NUIT', att.raison);
        try { DB.set(CLE + K, null); } catch (e) {}
        /* 12 septembre 2026 — ON SE SOUVIENT D'AVOIR ATTENDU. Dino a dormi
           deux heures de plus que le réveil déclaré à son profil : l'attente a
           lapsé à 10:03:08, la session est effacée, le cycle publie et scelle
           la récupération à 10:03:11.356 sur la nuit ESTIMÉE (185 min,
           01:30 → 04:40), et la montre livre à 10:03:11.907. Sans session, la
           branche MIGRATION de `flNuitDetecter` prend la nuit qui arrive pour
           « déjà publiée avant cette version » et la frappe FINALIZED d'emblée
           — sans traitement, sans sceau. La v2367 la refuse quand la
           publication a moins de vingt minutes ; mais une montre qui livre
           UNE HEURE après le lapse (réveil déclaré 07:00, lever réel 10:00, app
           ouverte à 09:05) retombait dans le même trou, et la récupération
           restait scellée sur l'estimation pour toujours. Le marqueur dit ce
           que la session effacée ne peut plus dire : une nuit ÉTAIT due
           aujourd'hui. Ce qui arrive ensuite pour ce jour est cette nuit-là. */
        try { DB.set(CLE_LAPSE + K, now); } catch (e) {}
      }
      return null;
    }

  /* DEPUIS COMBIEN DE TEMPS LE SCORE DE CE JOUR A-T-IL ÉTÉ PUBLIé ? — en ms, ou
     `null` quand rien ne le date. Deux témoins, tous deux écrits par
     `flint-recup-cycle.js` à chaque publication : `recovEtat_<K>.ts` (toute
     publication, provisoire comprise) et `recovFige_<K>.ts` (le sceau). On
     garde la PLUS RÉCENTE : c'est la dernière fois que quelqu'un a écrit ce
     nombre. Un web ancien n'écrivait ni l'un ni l'autre — `null` rend alors
     exactement le comportement d'avant, et c'est ce qui laisse les vraies
     migrations passer. */
  function agePublication(K, maintenant) {
    var now = maintenant || Date.now();
    var recent = null;
    ['recovEtat_', 'recovFige_'].forEach(function (pre) {
      try {
        var o = DB.get(pre + K, null);
        if (!o || !o.ts) return;
        var t = Date.parse(o.ts);
        if (isNaN(t)) return;
        if (recent == null || t > recent) recent = t;
      } catch (e) {}
    });
    if (recent == null) return null;
    return Math.max(0, now - recent);
  }

    /* ═══ LA MESURE EST ARRIVÉE SUR UNE ATTENTE : MÊME NUIT, MÊME CARTE ═════
       On ne frappe PAS un second identifiant. La nuit n'a pas commencé
       maintenant : elle vient seulement de devenir lisible. Un identifiant
       neuf ferait naître une seconde carte « Sommeil détecté » pour une seule
       session — l'interdit n° 7 de Dino, atteint par le bas. */
    if (deja) {
      deja.etat = 'DETECTED';
      deja.tDetect = now;
      deja.raison = null;
      ecrire(K, deja);
      tracer(deja.id, 'sleep detected (was expected)', null, deja.etat,
             'coucher ' + s.bedMin + ' → réveil ' + s.wakeMin + ', ' + s.sleepMin + ' min');
      return deja;
    }

    /* ═══ LA MIGRATION, ET ELLE COMPTE PLUS QU'ELLE N'EN A L'AIR ═══════════
       Cette version arrive sur des téléphones où des nuits sont DÉJÀ scellées
       (`recovFige_`) ou déjà publiées. Leur frapper une session neuve les
       ferait repasser par « Sommeil détecté » — c'est-à-dire redemander de
       traiter une nuit dont le score est affiché depuis des heures. On frappe
       donc la session à l'état où la nuit est vraiment : FINALIZED. */
    var scelle = null;
    try { scelle = DB.get('recovFige_' + K, null); } catch (e) {}
    var publie = null;
    try { publie = DB.get('recov_' + K, null); } catch (e) {}
    var neuve = (scelle && scelle.s != null) || (publie != null && !isNaN(+publie));

    /* ═══ 12 SEPTEMBRE 2026 — UN SCORE PUBLIÉ IL Y A UNE DEMI-SECONDE
       N'A PAS ÉTÉ PUBLIÉ PAR UNE VERSION PRÉCÉDENTE ════════════════════

       LE MATIN DE DINO, minute par minute, lu dans `nuitMatinJrn` et la base
       de son téléphone. Il dort jusqu'à 10 h 04 — deux heures après le réveil
       déclaré à son profil.

         08:05:45  night expected        — la nuit est DUE, la porte se ferme
         10:03:08  expectation lapsed    — deux heures, la montre n'a rien livré :
                                           la session est EFFACÉE, la porte rouvre
         10:03:11.356  le cycle publie et SCELLE la récupération : 23, sur la
                       nuit que le moteur rendait à cette seconde-là — 185 min,
                       01:30 → 04:40, un fragment
         10:03:11.907  la montre livre enfin. Aucune session n'existe plus, donc
                       on tombe ICI ; `recov_` est là ; on conclut « déjà
                       publiée avant cette version » et on frappe FINALIZED.

       CINQ CENT CINQUANTE MILLISECONDES. La migration existe pour ne pas
       redemander de traiter une nuit d'AVANT cette version ; elle a endossé un
       score que cette version venait d'écrire.

       CE QUE ÇA COÛTE, et c'est ce que Dino a vu à 10 h 28 : une session née
       FINALIZED ne passe JAMAIS par `flNuitFinaliser` — son verrou rend « déjà
       finalisée ». Donc aucun `nuitFige_`. Donc `flNuitServir` n'a rien à
       servir et chaque écran suit le calcul VIVANT, qui bouge à chaque tranche
       que la montre livre : la tuile Sommeil a affiché 4h05 puis 3h13 sous ses
       yeux, dans la même minute, pendant que le score restait à 23. Et la
       réparation automatique ne pouvait rien : `flNuitMesureArrivee` répond
       « aucune nuit scellée », la promotion ne part pas.

       LA RÈGLE. Une publication DATÉE de moins de vingt minutes est la nôtre,
       pas celle d'une version précédente : la nuit arrive, elle n'a été ni
       traitée ni scellée, elle est DETECTED et suit le chemin normal — carte
       « Traiter », finalisation sur la nuit STABLE, sceau, score. Sans date
       (les vraies migrations, écrites par un web qui ne datait pas ses
       publications), le comportement d'avant tient. */
    if (neuve) {
      var _agePub = agePublication(K, now);
      if (_agePub != null && _agePub < MIGRATION_VIEILLE_MS) {
        neuve = false;
        tracer(null, 'migration refused', null, 'DETECTED',
               'le score de ce jour a été publié il y a ' + Math.round(_agePub / 1000)
               + ' s : cette nuit n\'a pas été traitée, elle arrive');
      }
    }
    /* 12 septembre 2026 — UNE ATTENTE QUI A LAPSÉ AUJOURD'HUI N'EST PAS UNE
       MIGRATION, quel que soit l'âge de la publication. Voir le pavé du
       marqueur, dans `flNuitDetecter`. */
    if (neuve) {
      var _lapse = null;
      try { _lapse = DB.get(CLE_LAPSE + K, null); } catch (e) {}
      if (_lapse != null) {
        neuve = false;
        tracer(null, 'migration refused', null, 'DETECTED',
               'l\'attente du matin a lapsé à ' + new Date(+_lapse).toISOString()
               + ' : la nuit qui arrive est celle qu\'on attendait, elle se traite');
      }
    }

    var rec = {
      id: frapper(K, now), K: K, gen: SESSION_GEN,
      etat: neuve ? 'FINALIZED' : 'DETECTED',
      cause: neuve ? 'MIGRATION' : null,
      tDetect: now, tUser: null, tJournalOuvert: null, tJournalFini: null,
      tFinal0: neuve ? now : null, tFinal: neuve ? now : null,
      raison: neuve ? 'nuit déjà publiée avant cette version — rien à retraiter' : null,
      essais: 0
    };
    ecrire(K, rec);
    tracer(rec.id, neuve ? 'sleep detected (already published)' : 'sleep detected',
           rec.cause, rec.etat,
           'coucher ' + s.bedMin + ' → réveil ' + s.wakeMin + ', ' + s.sleepMin + ' min');
    return rec;
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ② L'ÉTAT — LE LECTEUR UNIQUE

     Tout ce qui affiche quoi que ce soit du matin passe par ici, et par rien
     d'autre. C'est la « seule source de vérité » que Dino a demandée : deux
     lecteurs pour une même question, c'est la faute que cette maison connaît
     déjà par cœur (la tuile qui lisait `sensorOf` pendant que `flEtatNuit`
     lisait `sleepNight`).

     Les états DÉCLARÉS (l'utilisateur a touché, la finalisation court, la nuit
     est finalisée) sont des FAITS : ils se relisent tels quels. Les deux
     premiers, eux, se DÉRIVENT du cycle — c'est lui qui sait si la nuit peut
     encore s'allonger, et il le sait mieux qu'un horaire. */
  window.flNuitEtat = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var out = { K: K, id: null, etat: 'SANS_NUIT', cause: null, raison: null,
                gen: SESSION_GEN, depuisReveilMin: null, cycle: null,
                enTraitement: false, aTraiter: false, finalisee: false,
                attendue: false };
    try {
      var rec = lire(K);
      /* ═══ v2456 — L'HEURE DE RÉVEIL VOYAGE AVEC TOUS LES ÉTATS LIVRÉS ══════
         Elle n'était remplie que dans la branche DETECTED / WAITING_FOR_USER,
         tout en bas. Or une nuit finalisée (FINALIZED) — l'état où les matins
         de Dino atterrissent, et où ils RESTENT tout le jour — repartait avec
         `depuisReveilMin: null`, la valeur de l'initialiseur. Idem pour
         FINALIZING, AUTO_FINALIZING et JOURNAL_IN_PROGRESS.
         CE QUE ÇA A COÛTÉ : `PontNotifs` note l'heure de réveil de la nuit
         (`HistoriqueReveils.noter`) à partir de ce seul champ, et
         `RegleCoucher` exige cinq nuits mesurées avant de conseiller une heure
         de coucher. Le 14 septembre, les préférences du téléphone de Dino ne
         portaient NI `flReveils.minutes` NI `flReveils.jours` : zéro nuit
         enregistrée depuis la pose, donc un conseil du soir qui ne pouvait pas
         sonner — ni ce soir-là, ni jamais. « Le soir, jamais », disait-il.
         Le cycle SAIT l'heure du réveil dans tous ces états ; on la lit une
         fois, ici, et chaque branche la porte. La branche du bas garde son
         affectation : elle dit la même chose. */
      var cyReveil = cycleDe(K);
      if (cyReveil && cyReveil.depuisReveil != null) {
        out.depuisReveilMin = cyReveil.depuisReveil;
      }
      if (!rec) {
        var s = nuitDuBracelet(K);
        if (s) {
          out.etat = 'DETECTED';
          out.raison = 'nuit détectée, session pas encore frappée';
          return out;
        }
        /* CETTE FONCTION NE FRAPPE RIEN — elle lit. Mais elle doit dire la
           MÊME chose que la porte de publication, sinon on retombe sur deux
           lecteurs qui se contredisent (la faute que ce fichier existe pour
           fermer). `flNuitAttendue` est pure : les deux l'appellent. */
        var a0 = window.flNuitAttendue(K, now);
        if (a0.due) {
          out.etat = 'EXPECTED'; out.attendue = true; out.raison = a0.raison;
          return out;
        }
        out.raison = 'aucune nuit du bracelet sur ce jour';
        return out;
      }
      /* 3 nov. 2026 — même règle que `flNuitDetecter`, en lecture pure : une détection
         dont la nuit a été retirée ne s'affiche plus, même avant d'être effacée. */
      if ((rec.etat === 'DETECTED' || rec.etat === 'WAITING_FOR_USER') && rec.tUser == null
          && !nuitDuBracelet(K)) {
        out.raison = 'détection retirée : la nuit lue au cœur seul n\'est plus là';
        return out;
      }
      out.id = rec.id; out.cause = rec.cause || null;

      /* ═══ EXPECTED — LA NUIT EST DUE, ELLE N'EST PAS ENCORE LUE ══════════
         Ni « à traiter » (on ne scelle pas ce qu'on n'a pas lu) ni « en
         traitement » (rien ne calcule). Ce qu'elle vaut est ailleurs : la
         porte de publication est FERMÉE, donc les chiffres d'hier ne
         reparaissent pas. Voir le pavé de `flNuitAttendue`. */
      if (rec.etat === 'EXPECTED') {
        out.etat = 'EXPECTED'; out.attendue = true;
        out.raison = rec.raison || 'le bracelet n\'a pas encore livré cette nuit';
        return out;
      }

      if (rec.etat === 'FINALIZED') {
        out.etat = 'FINALIZED'; out.finalisee = true;
        out.raison = rec.raison || 'nuit finalisée';
        /* 17 nov. 2026 — la nouvelle du matin attend une nuit sûre : voir `nuitSure`. */
        var ns = nuitSure(K, rec, now);
        out.sure = ns.sure; out.sureRaison = ns.raison; out.sceau = ns.sceau;
        /* 11 nov. 2026 — un aperçu de nuit ne pose pas la question : son juge
           (`veillerProvisoire`) retire l'aperçu seul si le sommeil a repris. */
        if (provisoireOuverte(rec, now)) { out.provisoire = true; return out; }
        /* 29 sept. 2026 — la question ne se pose que sur une nuit PUBLIÉE : avant,
           la carte du matin a la main, et « Traiter » d'abord. */
        var qr = window.flNuitRendormiQuestion(K);
        if (qr) out.rendormi = qr;
        return out;
      }
      if (rec.etat === 'JOURNAL_IN_PROGRESS' || rec.etat === 'FINALIZING'
          || rec.etat === 'AUTO_FINALIZING') {
        out.etat = rec.etat;
        out.enTraitement = (rec.etat !== 'JOURNAL_IN_PROGRESS');
        out.raison = rec.raison || null;
        if (provisoireOuverte(rec, now)) out.provisoire = true;   /* le geste de nuit calcule : pas de plein écran */
        /* v3110 — LE GESTE ATTEND LA FILE, ET L'ÉCRAN LE SAIT. La condition même du « 1 ter » de
           `flNuitFinaliser` (geste du matin, la file du pont non vide, moins de 2 min), en lecture : l'écran
           « Ta nuit arrive » ne coche pas « Ton bracelet a tout envoyé » pendant que le moteur attend. */
        else if (rec.etat === 'FINALIZING' && rec.cause === USER && rec.tFinal0 && (now - rec.tFinal0) < ATTENTE_FILE_GESTE_MS
                 && fileDuPont(now)) out.attendFile = true;
        /* 19 nov. 2026 — de même pendant qu'on attend le fichier de nuit entier du bracelet (`fichierNuitAttendu`). */
        else if (rec.etat === 'FINALIZING' && rec.cause === USER && rec.tFinal0) {
          var fnE = fichierNuitAttendu(K, now, rec.tFinal0);
          if (fnE && !fnE.echu) out.attendFile = true;
        }
        return out;
      }

      /* DETECTED ou WAITING_FOR_USER : c'est le cycle qui tranche, et lui seul.
         `grace` veut dire « la livraison est close, un rendormissement pourrait
         encore recoller » ; `finale`, « plus rien ne peut la changer ». Dans les
         deux cas la nuit est assez posée pour qu'on ait le droit de la traiter
         sur un geste. Avant, elle arrive encore : la proposer serait promettre
         un traitement sur une matière incomplète. */
      var cyc = cycleDe(K);
      out.cycle = cyc ? cyc.etat : null;
      out.depuisReveilMin = cyc ? cyc.depuisReveil : null;
      if (cyc && (cyc.etat === 'grace' || cyc.etat === 'finale')) {
        out.etat = 'WAITING_FOR_USER'; out.aTraiter = true;
        out.raison = cyc.raison;
      } else {
        out.etat = 'DETECTED';
        out.raison = cyc ? cyc.raison : 'la nuit arrive encore';
        /* ═══ ON NE PROPOSE PAS DE CLORE UNE NUIT QUI COURT ENCORE ══════════
           Le cas : réveil à 4 h, on prend son téléphone, la montre a déjà posé
           un sommeil principal dont le réveil est DEVANT nous (`depuisReveil`
           négatif → cycle `sommeil`). Offrir « Traiter » là revient à proposer
           de sceller une nuit de quatre heures pour un aller-retour aux
           toilettes — et le geste vaut déclaration, donc il scellerait pour de
           bon.
           11 nov. 2026 — ce pavé vaut pour le geste du MATIN (journal, sceau
           définitif). La nuit, `traiterDeNuit` offre un aperçu qui se retire
           seul si le sommeil reprend : voir le pavé de `PROVISOIRE`.
           La carte paraît quand même (« ta nuit est détectée »), parce que
           c'est vrai et que Dino veut la voir dès la détection ; c'est le
           BOUTON qui attend. En `collecte`, en revanche, le réveil a bien eu
           lieu et la livraison finit d'arriver : le geste est légitime, et la
           finalisation se gare proprement le temps que la matière tombe. */
        /* 5 nov. 2026 — LE GESTE N'ATTEND PLUS LE FICHIER DU BRACELET (Dino : « quand j'ouvre l'app, il faut
           qu'il y ait écrit Ta nuit est là, je déverrouille directement, sans même passer par l'accueil »).
           Ce fichier arrive 5 à 30 s après l'ouverture : l'accueil paraissait d'abord. Le geste peut venir
           tout de suite, c'est le SCEAU qui attend le fichier (`flNuitFinaliser`, v2994, sous son plafond). */
        out.aTraiter = !!(cyc && cyc.etat !== 'sommeil');
      }
      /* ═══ 18 oct. 2026 — L'ÉCRAN DU MATIN « TA NUIT EST LÀ » (natif) ═══════
         Dino a choisi un geste plein écran à la place du bouton « Traiter ».
         Deux faits à lui donner, et l'écran n'en devine aucun :
           · `reveil` — l'heure où la nuit finit, lue par la MONTRE (fin du
             cycle). Le geste ne la fixe pas : il ne fait que la plafonner
             (`flNuitBorneFin`), donc l'oublier jusqu'à 17 h ne rallonge rien ;
           · `matin` — le plein écran n'a sa place qu'au matin : le cycle est
             final (vraie marche, ou quatre heures), ou l'heure du réveil
             déclaré au profil est à moins d'une heure et demie. Une levée de
             3 h garde la petite carte, sinon un geste à moitié endormi
             scellerait une nuit coupée. Sans réveil au profil, on ne sait pas
             juger : `matin` reste vrai, comme avant la règle. */
      try {
        /* Pendant que la montre rend encore la nuit, l'heure n'est pas sûre (le
           cycle lit encore la nuit partielle) : on ne la donne pas. */
        var _enLivraison = !!livraisonDiffereeEnCours(K, now);
        if (cyc && cyc.finNuit != null && out.aTraiter && !_enLivraison) {
          var _dR = new Date(cyc.finNuit);
          out.reveil = ('0' + _dR.getHours()).slice(-2) + ':' + ('0' + _dR.getMinutes()).slice(-2);
        }
        var _rP = reveilProfilMin(), _m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
        out.matin = !!((cyc && cyc.etat === 'finale') || _rP == null || _m0 == null || isNaN(_m0)
                       || now >= _m0 + (_rP - 90) * 60000);
        /* `glisser` — LE seul fait que l'écran lit pour montrer le geste. Le
           matin, une nuit prête, et la personne VIENT de se réveiller. Levée
           depuis une heure (réveil déclaré passé) ou après une vraie marche, le
           fond valide seul : pas de geste, l'écran passe au calcul puis au
           score.
           PENDANT LA LIVRAISON (les dix secondes où la montre rend la nuit à
           l'ouverture), on ne juge pas « levée depuis une heure » sur la nuit
           partielle : le geste paraît, sans heure ; glissé tôt, il attend la
           nuit entière (`flNuitFinaliser` garde le geste, trois minutes au
           plus). C'est aussi ce qui garde une SURFACE à une nuit qui attend un
           doigt quand la montre se tait : le bouton « Traiter » du MATIN
           n'existe plus (Dino, 18 oct. : « au lieu de cliquer sur Traiter, on
           slide »). */
        var _autoPret = !!(cyc && (cyc.etat === 'finale'
                          || (cyc.depuisReveil != null && cyc.depuisReveil >= AUTO_APRES_REVEIL_MIN
                              && journeeReprise(K, now, cyc).ok)));
        /* 16 déc. 2026 — et tant que la fermeture automatique est retenue (`fermetureAutoRetenue`), le fond ne
           valide pas seul : le geste reste proposé. */
        if (_autoPret && out.aTraiter && out.matin && !_enLivraison) {
          var _faE = fermetureAutoRetenue(K, now, true);
          if (_faE) { _autoPret = false; out.autoRetenue = _faE.raison; }
        }
        out.glisser = !!(out.aTraiter && out.matin && (_enLivraison || !_autoPret));
        /* 11 nov. 2026 — `traiterDeNuit` : hors du matin, la petite carte porte
           une action (Dino : « comme WHOOP »). Jamais en même temps que
           `glisser`. Fitcare seulement : c'est le bracelet dont le pouls arrive
           à la minute, donc le seul où « le sommeil a repris » se lit. */
        /* 29 nov. 2026 — ET SEULEMENT SUR UNE NUIT QUE LA RÈGLE DU 3 NOV. ACCEPTE (`nuitDeNuitConfirmee`).
           Dino : « pourquoi il y avait un bouton Traiter avec une nuit, s'il n'y avait pas de sommeil ? ».
           Parce que la carte disait « SOMMEIL DÉTECTÉ » dès que le pouls seul voyait un sommeil. Refusée par la
           règle, la nuit n'est plus montrée du tout la nuit (`sansSommeilVu` : la charge d'accueil ne la porte
           pas) ; le matin, le chemin ordinaire la juge comme avant. La session reste : rien d'autre ne change. */
        var _horsRegle = !!(out.aTraiter && !out.matin && jourFitcare(K) && !nuitDeNuitConfirmee(K, now).ok);
        out.sansSommeilVu = _horsRegle;
        out.traiterDeNuit = !!(out.aTraiter && !out.matin && jourFitcare(K) && !_horsRegle);
      } catch (e) {}
      return out;
    } catch (e) { out.panne = e.message; out.raison = 'état : ' + e.message; return out; }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ③ LE CLIC « TRAITER » — il n'ouvre rien, il DÉCLARE

     Le journal, lui, s'ouvre côté natif dans la même image que le doigt : il
     n'attend pas cette fonction, et c'est tout l'objet de l'ordre demandé.
     Ici on ne fait qu'enregistrer l'intention, et c'est ce qui rend le geste
     idempotent : deux appuis (ou un appui doublé par une repasse du pont) ne
     produisent qu'une session en cours de journal. */
  window.flNuitTraiter = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var rec = lire(K) || window.flNuitDetecter(K, now);
    if (!rec) return { ok: false, raison: 'aucune nuit du bracelet à traiter' };
    /* On ne scelle pas ce qu'on n'a pas lu. La vue ne montre pas le bouton dans
       cet état — mais un pont peut appeler, et une règle qui n'existe que dans
       un écran n'est pas une règle (même doctrine que le refus juste dessous). */
    if (rec.etat === 'EXPECTED')
      return { ok: false, id: rec.id, etat: rec.etat,
               raison: 'le bracelet n\'a pas encore livré cette nuit' };
    if (rec.etat === 'FINALIZED')
      return { ok: true, deja: true, id: rec.id, etat: rec.etat,
               raison: 'nuit déjà finalisée' };
    if (rec.etat === 'JOURNAL_IN_PROGRESS' || rec.etat === 'FINALIZING')
      return { ok: true, deja: true, id: rec.id, etat: rec.etat,
               raison: 'traitement déjà en cours' };
    /* P6 (contrôle du 16 déc.) — LE GESTE POSÉ PENDANT UNE FERMETURE AUTOMATIQUE N'EST JAMAIS OUBLIÉ. On répondait
       « déjà en cours » ; si les filtres reportaient ensuite cette fermeture (`fermetureAutoRetenue`), la session
       redevenait « détectée » et le doigt était perdu (10 nuits sur 10, état forcé). Le geste reprend la main : la
       session passe en cause USER par le chemin ordinaire du geste, juste dessous. La fermeture automatique avait
       déjà jugé la nuit finie : on ne redemande pas à l'écran si elle court encore. */
    var gesteSurAuto = (rec.etat === 'AUTO_FINALIZING');
    /* Le refus vit ICI aussi, et pas seulement dans l'écran : un pont peut
       appeler, et une règle qui n'existe que dans une vue n'est pas une règle.
       Voir le pavé de `flNuitEtat` — une nuit qui court encore ne se clôt pas
       sur un geste. */
    var e0 = gesteSurAuto ? null : window.flNuitEtat(K, now);
    if (!gesteSurAuto && e0.aTraiter !== true)
      return { ok: false, id: rec.id, etat: rec.etat,
               raison: 'la nuit court encore — ' + (e0.raison || '') };
    if (gesteSurAuto) { rec.tFinal0 = null; rec.essais = 0; }

    if (rec.provisoire) delete rec.provisoire;   /* 11 nov. 2026 — le geste du matin est définitif */
    /* v3070 — … SAUF SI LE BRACELET ÉCRIT UN SOMMEIL DERRIÈRE LUI. Valider sa
       nuit à 7 h pendant un réveil bref puis se rendormir jusqu'à 9 h 20 : la
       nuit restait scellée à l'ancien réveil, 2 h 20 de sommeil perdues et une
       fausse sieste. Rien ne rejugeait une nuit du Fitcare scellée le matin
       (`rendormiParLePouls` ne lit que le V8 ; une nuit dont l'horizon de 3 h
       a été vu ne se recoupe plus). On laisse donc une marque NÉE CLOSE :
       `provisoireOuverte` la refuse — ni aperçu, ni veille au pouls seul. Seul
       `provisoireARejuger` la lit : un fichier de sommeil du bracelet qui
       couvre 60 min derrière le geste, commencé moins de 2 h après lui (au-delà
       c'est une sieste, règle du 2 nov.), ET le cœur d'accord. Fitcare seul. */
    if (jourFitcare(K)) {
      var dormiM = null, finM = null;
      try { var sM = nuitDuBracelet(K); if (sM && sM.sleepMin != null) dormiM = +sM.sleepMin; } catch (e) {}
      try { var cM = cycleDe(K); if (cM && cM.finNuit != null) finM = Math.min(+cM.finNuit, now); } catch (e) {}
      rec.provisoire = { t: now, dormi0: dormiM, fin0: finM, clos: now, matin: true };
    }
    try { demanderLaNuitSiBesoin(now, 'geste du matin'); } catch (e) {}   /* 19 nov. 2026 — le fichier de nuit entier, dès le doigt */
    rec.etat = 'JOURNAL_IN_PROGRESS';
    rec.cause = USER;
    rec.tUser = now;
    rec.tJournalOuvert = now;
    rec.raison = 'l\'utilisateur a demandé le traitement';
    ecrire(K, rec);
    tracer(rec.id, 'user tapped process', USER, rec.etat, gesteSurAuto ? 'pendant une fermeture automatique — le geste reprend la main' : null);
    /* LE GESTE DIT « JE SUIS LEVÉ », ET ON L'ÉCRIT. Sans ça, la nuit estimée
       continue de s'étendre pendant qu'on la traite — c'est exactement ce qui a
       fait durer le matin du 4 septembre vingt minutes, puis déclaré un faux
       rendormissement sur la nuit qu'on venait de sceller. Voir le pavé du
       réveil déclaré, plus haut. La ligne se pose APRÈS le geste et avant le
       journal : c'est sa conséquence, et le déroulé doit se lire dans cet ordre. */
    try { window.flNuitReveilDeclarer(K, now, USER); } catch (e) {}
    tracer(rec.id, 'journal opened', USER, rec.etat, null);
    return { ok: true, deja: false, id: rec.id, etat: rec.etat };
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ③ bis — LE GESTE DE NUIT : « TRAITER » À TOUTE HEURE (11 nov. 2026)

     Voir le pavé de `PROVISOIRE`. Le geste scelle ce qui est dormi et lance la
     chaîne tout de suite : pas de journal à 3 h du matin. Il pose la marque
     AVANT de finaliser, parce que c'est elle qui dispense la finalisation
     d'attendre le fichier du bracelet. Il retient ce que valait la nuit au
     moment du geste (`dormi0`, `fin0`) : c'est à ça que le juge mesure, plus
     tard, si le sommeil a repris.

     Les refus vivent ici, comme pour `flNuitTraiter` : un pont peut appeler, et
     une règle qui n'existe que dans une vue n'est pas une règle. */
  /* ═══ 29 nov. 2026 — « TRAITER » NE SCELLE PLUS UNE NUIT QUE LE BRACELET N'A PAS VUE ═══════════════════
     LE FAIT. Nuit du 28 au 29 : Dino en voiture puis assis, jamais endormi ; le bracelet n'a écrit aucun
     sommeil (F24H : Sleep « -- »). À 01:58 la carte proposait « Traiter » ; un toucher, et le moteur a scellé
     « 1 h 58, 23:15 → 01:57, récup 5 » (journal : « aperçu de nuit … finalisée par USER »). Le même moteur,
     sur la même matière, REFUSAIT cette nuit par son chemin ordinaire (« lue au cœur seul, le bracelet ne la
     confirme pas »).
     LA CAUSE. Le geste de nuit scelle « au cœur » (il ne lit pas le fichier du bracelet : le lire la nuit le
     coupe) et passait À CÔTÉ de la règle du 3 nov. (`flNuitConfirmee`, flint-sommeil.js) : une nuit lue au
     cœur seul sur un Fitcare n'existe que si le bracelet la confirme, ou si elle est évidente (4 h dormies
     dont un bloc de 90 min, au plancher habituel). Toutes les autres portes de la nuit la consultent.
     LA RÈGLE : la même, ici. Pas confirmée : pas de geste (la carte ne propose rien), et le geste appelé quand
     même ne scelle rien. Dino réveillé à 3 h 22 après 4 h 05 de sommeil garde son « Traiter ».
     Banc : tests/test-traiter-de-nuit.js § « en voiture ». */
  function nuitDeNuitConfirmee(K, now) {
    try {
      if (typeof window.flNuitDuCoeur !== 'function' || typeof window.flNuitConfirmee !== 'function') return { ok: true };
      var n = window.flNuitDuCoeur(K, now);
      if (!n) return { ok: true };
      if (!n.lecteur) n = Object.assign({}, n, { lecteur: 'coeur' });
      return window.flNuitConfirmee(K, n) || { ok: true };
    } catch (e) { return { ok: true }; }
  }

  window.flNuitTraiterDeNuit = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    if (K !== tk(0))
      return { ok: false, raison: 'le geste de nuit ne vaut que pour la nuit en cours' };
    var rec = lire(K) || window.flNuitDetecter(K, now);
    if (!rec) return { ok: false, raison: 'aucune nuit du bracelet à traiter' };
    if (rec.etat === 'EXPECTED')
      return { ok: false, id: rec.id, etat: rec.etat,
               raison: 'le bracelet n\'a pas encore livré cette nuit' };
    if (rec.etat === 'FINALIZED')
      return { ok: true, deja: true, id: rec.id, etat: rec.etat,
               provisoire: provisoireOuverte(rec, now), raison: 'nuit déjà finalisée' };
    if (rec.etat === 'JOURNAL_IN_PROGRESS' || rec.etat === 'FINALIZING'
        || rec.etat === 'AUTO_FINALIZING')
      return { ok: true, deja: true, attente: true, id: rec.id, etat: rec.etat,
               provisoire: provisoireOuverte(rec, now), raison: 'traitement déjà en cours' };
    var cf0 = nuitDeNuitConfirmee(K, now);
    if (!cf0.ok)
      return { ok: false, id: rec.id, etat: rec.etat, raison: 'pas de nuit à sceller — ' + (cf0.raison || 'non confirmée') };
    var e0 = window.flNuitEtat(K, now);
    if (e0.traiterDeNuit !== true)
      return { ok: false, id: rec.id, etat: rec.etat,
               raison: 'pas de geste de nuit ici — ' + (e0.raison || '') };

    var dormi0 = null, fin0 = null;
    try {
      var n0 = (typeof window.flNuitDuCoeur === 'function') ? window.flNuitDuCoeur(K, now) : null;
      if (n0) {
        if (n0.sleepMin != null) dormi0 = +n0.sleepMin;
        if (n0.sleepEnd != null) fin0 = +n0.sleepEnd;
      }
    } catch (e) {}
    if (dormi0 == null) { var s0 = nuitDuBracelet(K); if (s0) dormi0 = +s0.sleepMin; }
    if (fin0 == null) { var c0 = cycleDe(K); if (c0 && c0.finNuit != null) fin0 = +c0.finNuit; }

    rec.provisoire = { t: now, dormi0: dormi0, fin0: fin0 };
    rec.cause = USER;
    rec.tUser = now;
    rec.raison = 'l\'utilisateur a demandé le traitement en pleine nuit';
    ecrire(K, rec);
    tracer(rec.id, 'user tapped process at night', USER, rec.etat,
           (dormi0 != null ? dormi0 + ' min dormies' : 'durée inconnue') + ' — aperçu, sans journal');
    /* Le geste vaut déclaration, comme le matin : la nuit lue s'arrête ici, et
       elle ne s'étend plus pendant qu'on la scelle. Le juge, lui, relira le
       cœur SANS cette borne. */
    var ditAvant = null;
    try { ditAvant = window.flNuitReveilDit(K); } catch (e) {}
    try { window.flNuitReveilDeclarer(K, now, USER); } catch (e) {}
    var r = window.flNuitFinaliser(K, USER, now) || {};
    /* La finalisation n'a pas démarré (verrou de réentrance) : ni la marque ni
       le réveil déclaré par CE geste ne doivent traîner sur une nuit qui court
       — la borne couperait la nuit à 3 h 24 jusqu'au matin. */
    var rec2 = lire(K);
    if (rec2 && (rec2.etat === 'DETECTED' || rec2.etat === 'WAITING_FOR_USER')) {
      delete rec2.provisoire;
      ecrire(K, rec2);
      if (ditAvant == null) {
        try { DB.set(CLE_REVEIL + K, null); } catch (e) {}
        try { if (typeof window.flNuitRecouper === 'function') window.flNuitRecouper(K, now, true); }
        catch (e) {}
      }
      return { ok: false, id: rec2.id, etat: rec2.etat,
               raison: r.raison || 'la finalisation n\'a pas démarré' };
    }
    return { ok: true, deja: false, id: rec.id, etat: r.etat || 'FINALIZING',
             attente: r.attente === true, provisoire: true, raison: r.raison || null,
             recup: (r.recup != null ? r.recup : null),
             scoreSommeil: (r.scoreSommeil != null ? r.scoreSommeil : null) };
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ④ LE JOURNAL EST VALIDÉ — et c'est LUI qui lance la chaîne

     Dino : « dès que le journal est terminé/validé, lancer derrière un seul
     pipeline de finalisation ». Le journal fermé SANS être rempli passe aussi
     par ici : il n'est pas une condition, il est une occasion. Ce qu'il change,
     c'est qu'il entre dans le score (v1846) AVANT la publication au lieu de la
     forcer à se corriger après. */
  window.flNuitJournalTermine = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var rec = lire(K);
    if (!rec) return { ok: false, raison: 'aucune session' };
    if (rec.etat === 'FINALIZED')
      return { ok: true, deja: true, id: rec.id, etat: rec.etat };
    rec.tJournalFini = now;
    ecrire(K, rec);
    tracer(rec.id, 'journal completed', rec.cause || USER, rec.etat, null);
    return window.flNuitFinaliser(K, USER, now);
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ⑤ LA DÉCISION D'AUTO-FINALISATION — pure, donc éprouvable

     « Si le backend détermine avec suffisamment de certitude que l'utilisateur
     est levé depuis longtemps et que le sommeil est terminé. »

     LES DEUX CERTITUDES SONT DÉJÀ MESURÉES, on ne réinvente pas de seuil :
       · `flNuitCycle` rend `finale` quand — et seulement quand — plus aucun
         recollement n'est possible. Deux chemins, tous deux des faits : le
         réveil dépasse `reveilCoupeNuit` (le seuil au-delà duquel le moteur de
         sommeil REFUSE déjà de recoller deux sommeils), ou la journée a repris
         par une marche franche (`marcheSuiteMini` minutes, `marchePasMini`
         pas). « Levé depuis longtemps », c'est exactement ça.
       · `flMesureNuitComplete` rend `complet` quand la matière est là (la fin
         de la nuit est arrivée, la densité de battements est celle d'une nuit
         entière).

     ET DEUX ÉCHAPPATOIRES BORNÉES, parce que le seul échec inacceptable est
     celui qui ne finalise JAMAIS : la livraison silencieuse depuis cinq
     minutes, et deux heures après le réveil. Ce sont les mêmes que la première
     publication (v2139) — un seul jeu de bornes dans la maison.

     ⚠️ ON N'AUTO-FINALISE PAS EN `grace`. Un geste de l'utilisateur vaut
     déclaration (« ma nuit est finie », doctrine de TRAITER depuis la v1236) ;
     une absence de geste ne vaut rien du tout. */
  /* ═══ 20 sept. 2026 — LA DÉCISION AUTOMATIQUE PARLE ENFIN ══════════════════

     Elle refusait en silence. Le 20 septembre, pour savoir POURQUOI le matin de
     Dino n'avait pas de sortie automatique, il a fallu rapatrier sa base et
     rejouer le moteur en Node — une heure, pour une phrase que la fonction
     connaissait déjà et jetait. Le journal du téléphone, lui, ne montrait qu'un
     refus SANS RAPPORT, sur un autre diagnostic (« la montre rend encore »),
     qui a d'abord envoyé chercher au mauvais endroit.

     C'est la même faute que `garde-build.sh` le 16 septembre — un mécanisme qui
     échoue sans nommer sa raison — et elle coûte la même chose : du temps, et
     une conclusion fausse en chemin.

     UNE LIGNE PAR JOUR ET PAR RAISON, pas plus : cette décision est prise à
     chaque charge d'accueil, à chaque fin de synchro et à chaque retour au
     premier plan. Le journal n'est pas une trace d'appel (règle v1335). */
  function direLaDecision(K, raison) {
    try {
      if (!raison) return;
      var cle = 'nuitAutoDite_' + K;
      var vu = null; try { vu = DB.get(cle, null); } catch (e) {}
      if (vu === raison) return;
      try { DB.set(cle, raison); } catch (e) {}
      var m = 'MATIN · automatique refusé (' + K + ') : ' + raison;
      try { console.log('[flint] ' + m); } catch (e) {}
      var n = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.flint;
      if (n) n.postMessage({ cmd: 'journal', texte: m });
    } catch (e) {}
  }

  /* ═══ 2 oct. 2026 — LA NUIT N'EST PAS RELUE EXPRÈS (firmware 0120) ═══════

     Sous le firmware 0120, lire le sommeil d'une personne qui dort la fait
     SORTIR du sommeil (`exitSleepNow`, appelé par la première page des
     lectures 0x53/0x6b — désassemblé). Le pont natif ne lit donc plus la nuit
     tant que la montre ne montre aucun pas récent (`premierePageSommeil`), et
     il le dit ici : `ms` = depuis quand la lecture attend, 0 = elle a repris.

     CE QUE ÇA CHANGE POUR LE MATIN. « Plus de page depuis une heure » voulait
     dire « levé depuis une heure » ; pendant une lecture différée, ça ne veut
     plus rien dire. La nuit du 2 oct. a été close à 02:03 et scellée à 03:13
     par le dernier recours (« détectée depuis plus d'une heure ») sur 1 h 52
     de sommeil — exactement ce que cette porte interdit. */
  window.flSommeilDiffere = function (ms, derrierePages) {
    try {
      var avant = +DB.get('flSommeilDiffere', 0) || 0, t = Date.now();
      DB.set('flSommeilDiffere', (+ms > 0) ? +ms : 0);
      /* 0 n'est envoyé qu'à la livraison (« tout donné », « page déjà
         connue »). `derrierePages` (18 oct. 2026) : le pont garantit que
         l'appel passe DERRIÈRE toutes les tranches — il vide leur retenue,
         puis emprunte la même file. Les poses d'avant ne le garantissaient
         pas (tranches retenues jusqu'à 45 s pendant une fiche en vol) : elles
         ne passent pas l'argument, et gardent le calme de six secondes. */
      /* 13 oct. 2026 — ON A ESSAYÉ DE RETIRER LA MARQUE « tout donné » quand la
         montre reprend la nuit (le 13, elle l'a reprise à 01:13, 01:39, 01:50
         après avoir dit l'avoir tout donnée à 01:02). Le banc a montré que la
         marque sert AUSSI la porte de publication : la retirer cachait une nuit
         déjà publiée dès qu'une lecture différée partait l'après-midi. Et elle
         ne servait à rien : la promotion sait désormais lire la mesure du
         bracelet sans attendre le découpage (voir `dureeMesuree`), ce qui rend
         la nuit promouvable quoi qu'en dise la marque. */
      /* 12 oct. 2026 — LE PASSAGE À ZÉRO EST UN FAIT : la montre vient de
         rendre la nuit qu'elle gardait. Le pont ne remet le drapeau à zéro
         qu'à la LIVRAISON (« tout donné », « page déjà connue »), jamais à
         l'envoi. On le date : c'est la preuve que la nuit est là en entier ET
         que la personne est debout (la lecture ne reprend que sur des pas ou
         sur l'app ouverte en journée). Voir `livraisonDiffereeEnCours`. */
      if (!(+ms > 0) && avant > 0 && t - avant >= 0 && t - avant < 18 * 3600000) {
        var K0 = tk(0);
        DB.set(CLE_LIVRE_DIFF + K0, { ts: t, depuis: avant });
        var d0 = new Date(avant);
        tracer(window.flNuitSessionId(K0), 'held night delivered', null, null,
               'le bracelet a rendu la nuit gardée depuis ' + ('0' + d0.getHours()).slice(-2) + ':'
               + ('0' + d0.getMinutes()).slice(-2));
      }
      if (!(+ms > 0) && derrierePages === true) marquerLivraisonClose(t);
    } catch (e) {}
    return true;
  };

  /* ═══ 12 oct. 2026 — PAS DE NUIT SCELLÉE PENDANT QUE LA MONTRE LA GARDE ═══

     LA NUIT DU 8 AU 9 OCTOBRE, LUE DANS LE JOURNAL DU TÉLÉPHONE DE DINO :

       03:57  la nuit est détectée sur ses premières pages (00:19 → 03:25,
              176 min) — il s'était levé à 03:54 ;
       04:27  le fond lance la finalisation (« debout depuis 60 min ») onze
              secondes AVANT que le pont ne diffère la lecture du sommeil ;
       04:37  « parking timed out » : la nuit de 2h56 est SCELLÉE, récup 24,
              alors que Dino dort jusqu'à 09:20 ;
       09:26  l'app s'ouvre, la montre rend la nuit page par page. Dès la
              PREMIÈRE page, le rendormissement rouvre la nuit (176 → 200 min)
              et la rescelle : 3h20, récup 17 — c'est l'écran que Dino a vu ;
       09:27  les pages suivantes arrivent, la réouverture est REFUSÉE
              soixante-dix fois (une seule par nuit) ;
       09:52  la promotion de la mesure rattrape enfin : 7h11, récup 50.

     Dino : « on est juste censé avoir la version finale ». Deux règles :
       · tant que la montre garde la nuit (lecture différée, firmware 0120),
         rien ne se scelle pour le compte du fond, et rien ne se rouvre ;
       · quand elle vient de la rendre, on attend que les dernières pages
         soient posées (quinze secondes sans tranche) avant de juger.
     Le geste de la personne (« Traiter ») garde son plafond de trois
     minutes : on ne lui tient jamais l'écran plus longtemps. */
  /* Six secondes : les pages d'une nuit rendue arrivent à moins de 1,2 s
     d'intervalle (9 oct. : 46,6 → 47,7 → 48,8 s). Quinze faisaient attendre le
     geste pour rien (18 oct. : 7 s de « traitement » après le journal). */
  var CALME_PAGES_MS = 6000;
  /* ═══ 18 oct. 2026 — LA MONTRE A TOUT DONNÉ : ON REPART À LA SECONDE ═════
     Dino : « je ne veux plus jamais qu'il soit là, le but c'est que ça charge
     instantanément ». Ce qui restait entre la dernière page et le score n'était
     pas du calcul : six secondes de calme comptées après la dernière tranche,
     puis l'échelle de reprise (4 s, 8 s…) de la finalisation garée. Ce matin-là
     (18 oct.) : « tout donné » à 10:07:55, la nuit scellée à 10:08:12.
     La marque est datée, et la nuit qui attendait repart tout de suite — la
     décision automatique comme le geste. Une nuit déjà scellée n'est pas
     touchée : la montre rend sa nuit gardée toute la journée. */
  function marquerLivraisonClose(t) {
    try { (window._watchLive = window._watchLive || {}).tClos = t; } catch (e) {}
    try {
      var rec = lire(tk(0));
      if (!rec || rec.etat === 'FINALIZED') return;
      if (repriseT) { try { clearTimeout(repriseT); } catch (e) {} repriseT = null; }
      setTimeout(function () { try { window.flNuitPasse('REPRISE'); } catch (e) {} }, 0);
    } catch (e) {}
  }
  function livraisonDiffereeEnCours(K, now) {
    try {
      /* ═══ 14 oct. 2026 (v2856) — CE GARDE PARLE DE LA NUIT EN COURS ═══════
         `flSommeilDiffere` est un drapeau GLOBAL : « la montre n'a pas encore
         rendu sa nuit ». Il n'a rien à dire d'une nuit d'avant-hier, dont la
         montre a déjà donné tout ce qu'elle avait. Posé sur un jour passé il
         bloquait le rattrapage : la nuit du 12 au 13 octobre, rouverte à
         6h23 après l'arrivée de sa page de 01:22 (v2855), restait indéfiniment
         en FINALIZING et l'écran gardait 3h41.
         On le borne donc au jour courant. Le chemin du matin — le seul pour
         lequel il a été écrit — ne change pas d'un iota. */
      if (K !== tk(0)) return null;
      var d = +DB.get('flSommeilDiffere', 0) || 0;
      if (d > 0 && now - d >= 0 && now - d < 18 * 3600000) {
        var dd = new Date(d);
        return { gardee: true,
                 raison: 'le bracelet garde la nuit depuis ' + ('0' + dd.getHours()).slice(-2) + ':'
                 + ('0' + dd.getMinutes()).slice(-2) + ' — on ne scelle pas une nuit qu\'on n\'a pas lue' };
      }
      var l = DB.get(CLE_LIVRE_DIFF + K, null);
      if (l && l.ts && now - l.ts >= 0 && now - l.ts < 120000) {
        var t = (window._watchLive && +window._watchLive.tNuit) || 0;
        /* 18 oct. 2026 — la marque « tout donné » posée APRÈS la dernière
           page dit exactement ce que le calme devinait : plus rien n'arrive.
           Le calme ne reste que pour une page tombée après la marque. */
        var tc = (window._watchLive && +window._watchLive.tClos) || 0;
        if (t && now - t >= 0 && now - t < CALME_PAGES_MS && !(tc && tc >= t))
          return { raison: 'les dernières pages de la nuit arrivent' };
      }
    } catch (e) {}
    return null;
  }
  /* La nuit gardée vient d'être rendue (moins de trente minutes) : c'est une
     déclaration au même titre qu'un geste — la nuit est complète et la
     personne est debout. 13 oct. : SEULEMENT si la journée a repris — une
     levée de nuit rend aussi la nuit gardée (voir `journeeReprise`). */
  /* ═══ 13 oct. 2026 — LE FOND NE SCELLE PAS UNE NUIT QUI N'EST PAS FINIE ══

     LA NUIT DU 12 AU 13 OCTOBRE, lue dans le journal du téléphone. À 01:15
     Dino se lève (98 pas), la montre reprend la lecture et rend la nuit
     qu'elle gardait ; à 01:38 le fond SCELLE une nuit estimée de 2h35
     (21:15 → 00:15, récup 25) — « la montre vient de rendre toute la nuit
     gardée, la personne est debout » (v2846). Debout, il l'était : deux
     minutes, pour aller aux toilettes. Sans la v2846 le même sceau tombait
     trois minutes plus tard (« parking timed out ») : c'est le défaut du 9
     octobre à 04:37, qui ne passait pas par le drapeau de la montre.

     LA RÈGLE : la décision AUTOMATIQUE n'existe que si la journée a repris —
     le cycle le dit (`finale` : une vraie marche depuis le réveil, ou quatre
     heures sans recollement possible), ou l'heure du réveil DÉCLARÉ au profil
     est passée. Une levée de nuit n'est ni l'une ni l'autre. Le geste de la
     personne (« Traiter ») n'est pas concerné : il décide quand il veut.
     Sans réveil au profil lisible, rien ne change (on ne sait pas juger). */
  function journeeReprise(K, now, cyc) {
    try {
      if (cyc && cyc.etat === 'finale') return { ok: true, raison: cyc.raison || 'cycle final' };
      var r = reveilProfilMin();
      if (r == null) return { ok: true, raison: 'aucun réveil déclaré lisible' };
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0)) return { ok: true, raison: 'jour illisible' };
      var hh = ('0' + Math.floor(r / 60)).slice(-2) + ':' + ('0' + (r % 60)).slice(-2);
      if (now >= m0 + r * 60000) return { ok: true, raison: 'le réveil déclaré (' + hh + ') est passé' };
      return { ok: false, raison: 'la nuit n\'est pas finie — ni vraie marche depuis le réveil, ni le réveil déclaré ('
               + hh + ') — une levée de nuit ne clôt rien' };
    } catch (e) { return { ok: true, raison: 'jugement impossible : ' + e.message }; }
  }

  /* ═══ 31 oct. 2026 — LA MÉMOIRE DU BRACELET ARRIVE : LE FOND NE FINALISE PAS ═══════════════
     Le rejeu « téléphone loin » (retour le 31 à 15:00) : la passe tournait entre deux paquets de
     la mémoire et finalisait une nuit lue à moitié — 110 min, puis la réouverture unique à 183 min,
     pour une nuit de 487 min ; le lendemain, rien ne la réparait. Deux raisons d'attendre, pour le
     FOND seulement (le geste de la personne décide quand il veut, voir `journeeReprise`) :
       · le natif dit que la synchro de la mémoire court (`flMemoireSynchroA`, posé par index.html
         sur le signal `synchro` marqué `memoire`, entretenu par chaque paquet, flint-sommeil.js) —
         10 min au plus après le dernier signe de vie : un drapeau sans borne finit par coller
         (30 août, `synchroActive`) ;
       · la nuit touche le bord de ce qu'elle a lu (`flNuitBordDesDonnees`, flint-sommeil.js).
     Elles retiennent la décision automatique, la reprise d'une finalisation automatique garée, la
     promotion et la réouverture d'une nuit scellée, et le rattrapage des nuits passées.
     Banc : tests/test-nuit-bord-des-donnees.js. */
  /* ═══ 17 nov. 2026 — LA FILE DU PONT : ON NE JUGE NI NE CORRIGE UNE NUIT QUI ARRIVE ENCORE ═══
     LA NUIT DU 16 AU 17 NOVEMBRE, lue dans le journal et la base du téléphone de Dino.
       05:30:00  le fond s'ouvre, 183 trames au disque ; le premier paquet réveille la passe, qui
                 scelle seule une nuit de 3 h 46 (21:25 → 01:30, récup 20) — le « réveil » de 01:30
                 avait 240 min, mais c'était le bord de ce que le moteur avait lu ;
       09:40:36  l'app s'ouvre, 847 trames au disque ; `corrigerSiStable` applique un candidat
                 vieux de deux heures (01:01 → 07:26) ; à 09:40:38 le tampon est versé et la vraie
                 nuit (02:30 → 09:22) doit attendre trente minutes derrière ce sceau périmé.
     Le cycle savait déjà ne pas juger tant que la file n'est pas vide (29 oct.) ; mais il
     apprenait sa taille APRÈS le premier paquet, et ni la correction ni le silence du bord des
     données ne la lisaient. Le pont l'annonce maintenant avant chaque paquet et dès que la page
     est prête (`annoncerLaFile`, PontPouls ; `flPontDitSaFile`, CoquilleWeb). Ici, une seule
     lecture pour ceux qui décident seuls : la file annoncée non vide (10 min de fraîcheur, comme
     le cycle), ou pas encore annoncée par un pont qui sait le faire (30 s au plus depuis la
     naissance de la page, à l'horloge de la machine). Bancs : tests/test-nuit-gardee.js § 8 bis, test-nuit-matin.js § 10 bis, test-nuit-bord-des-donnees.js § 1 et § 3. */
  if (!window.flMoteurNeA) window.flMoteurNeA = Date.now();
  function fileDuPont(now) {
    try {
      var n = +window.flTramesEnAttente || 0, a = +window.flTramesEnAttenteA || 0;
      if (!a && window.flPontDitSaFile === 1 && Date.now() - (+window.flMoteurNeA || 0) >= 0 && Date.now() - (+window.flMoteurNeA || 0) < 30000)
        return { inconnue: true, raison: 'le pont n\'a pas encore dit ce qu\'il tient en file — on ne juge pas une demi-nuit' };
      if (n > 0 && a > 0 && now - a >= 0 && now - a < 600000)
        return { n: n, raison: 'les mesures de la nuit arrivent encore (' + n + ' en file) — on ne juge pas une demi-nuit' };
    } catch (e) {}
    return null;
  }
  window.flNuitFileDuPont = function (maintenant) { return fileDuPont(maintenant || Date.now()); };

  var MEMOIRE_MAX_MS = 10 * 60000;
  function memoireEnCours(now) {
    var a = +window.flMemoireSynchroA || 0;
    return (a > 0 && now - a >= 0 && now - a < MEMOIRE_MAX_MS) ? a : 0;
  }
  window.flMemoireEnCours = function (maintenant) { return memoireEnCours(maintenant || Date.now()); };
  function attenteDesDonnees(K, now) {
    try {
      var a = memoireEnCours(now);
      if (a) {
        var d = new Date(a);
        return { memoire: true, raison: 'la mémoire du bracelet arrive (synchro en cours, dernier signe à '
                 + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2)
                 + ') — on ne finalise pas une nuit qu\'elle complète peut-être' };
      }
      var f = fileDuPont(now);   /* 17 nov. 2026 — voir `fileDuPont` */
      if (f) return { file: true, raison: f.raison };
      var b = (typeof window.flNuitBordDesDonnees === 'function') ? window.flNuitBordDesDonnees(K, now) : null;
      if (b) return { raison: b.raison };
    } catch (e) {}
    return null;
  }
  window.flNuitAttenteDesDonnees = function (K, maintenant) { return attenteDesDonnees(K || tk(0), maintenant || Date.now()); };

  function livreeApresReport(K, now) {
    try {
      var l = DB.get(CLE_LIVRE_DIFF + K, null);
      return !!(l && l.ts && now - l.ts >= 0 && now - l.ts < 30 * 60000);
    } catch (e) { return false; }
  }

  /* ═══ 17 nov. 2026 — LE FOND NE SCELLE PAS UN ENDORMISSEMENT LU AU CŒUR AVANT LE FICHIER DU BRACELET ═══
     LA MÊME NUIT. À 01:30 le moteur lit une « nuit » au cœur seul (la soirée, 21:25 → 01:30) ; le
     bracelet, lui, n'a rien écrit. `flNuitAttendBracelet` attend son fichier trente minutes après
     le réveil — mais le Fitcare ne l'écrit pas avant 5 h (objet 96 refusé) : pour un « réveil »
     d'avant 4 h 30, l'attente lapse sans pouvoir rien demander, puis le cycle dit « finale » à
     quatre heures et le fond scelle à 05:30. Le fichier, lu à 06:30, disait : endormi à 02:30.
     Dino, trois fois le 5 nov. : l'endormissement, c'est le bracelet.

     LA RÈGLE — pour la décision AUTOMATIQUE seulement ; le geste « Traiter » décide quand il veut,
     de nuit comme de jour (v3068). Un jour Fitcare, une nuit lue au cœur dont l'endormissement
     n'est pas celui du bracelet n'est pas scellée par le fond tant que le bracelet n'a pas rendu
     ses fichiers de nuit APRÈS 5 h ce jour-là. À 5 h passées on les lui demande, une fois par
     nuit (la même demande que `flNuitAttendBracelet`, la même clé). BORNÉE : `attente` minutes
     après 5 h (bracelet déchargé, hors de portée, ou qui n'écrit rien), on revient aux règles
     d'avant. Banc : tests/test-nuit-bord-des-donnees.js § 3.

     17 nov. 2026 (G4 de l'audit du code) — LA BORNE ATTEND QUE LE BRACELET AIT PU RÉPONDRE, PAS
     L'HEURE. Bluetooth coupé toute la nuit, bracelet déchargé, téléphone dans une autre pièce : à
     7 h la borne lâchait, et le fond scellait l'endormissement lu au cœur. Désormais, passé les
     `attente` minutes, on ne lâche que si une synchro de la MÉMOIRE du Fitcare commencée après 5 h
     s'est finie (`flMemoireFinie`, posé par index.html à la fin de synchro qui suit un début marqué
     `memoire` — le capteur standard n'en émet pas, la coupure par le lien non plus) sans rendre de
     fichier de nuit : il n'en a pas. Sinon on attend jusqu'à `finale`. Jamais plus tôt qu'avant
     (7 h reste le plancher). Banc : tests/test-nuit-bord-des-donnees.js § 2 et § 3.

     v3110 — LA BORNE FINALE EST 11 H 15, PLUS MIDI. La nouvelle du matin (`nuitSure`) part à 11 h 30
     au plus tard, mais seulement sur une nuit SCELLÉE ; et la fenêtre du bilan ferme à midi. Une nuit
     que cette règle gardait jusqu'à midi faisait donc sauter la nouvelle (relecture adverse de la v3109,
     GÊNANT 2). Après 11 h 15, une passe de fond scelle ; la nouvelle part avant midi (non vérifié sur un
     téléphone : iOS choisit l'heure des séances de fond). Et le
     signal « le bracelet a répondu » ne se perd plus en arrière-plan : la fin de la synchro porte
     l'heure de son début (`memoireDebut`, index.html et CapteurStandard.swift). */
  var FICHIER_BRACELET = { heure: 5, attente: 120, finale: 11 * 60 + 15 };
  function hmFinale() { var m = FICHIER_BRACELET.finale; return Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : ''); }
  var CLE_MEMOIRE_FINIE = 'flMemoireFinie_';
  window.flMemoireFinie = function (debut, fin) {
    try {
      if (!(+debut > 0) || !(+fin >= +debut)) return null;
      var K = tk(0), m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0) || +debut < m0 + FICHIER_BRACELET.heure * 3600000) return null;
      var r = { debut: +debut, fin: +fin };
      DB.set(CLE_MEMOIRE_FINIE + K, r);
      return r;
    } catch (e) { return null; }
  };
  function memoireFinieApres(K, cinq, now) {
    try {
      var r = DB.get(CLE_MEMOIRE_FINIE + K, null);
      return !!(r && +r.debut >= cinq && +r.fin <= now);
    } catch (e) { return false; }
  }
  window.flNuitFichierBraceletReglages = FICHIER_BRACELET;
  /* 17 nov. 2026 — le fait seul, sans borne ni demande : un jour Fitcare, la nuit est lue au cœur seul
     et le bracelet n'a rendu aucun fichier de nuit depuis 5 h. Lu par `fichierDuBraceletALire` (la
     décision du fond, bornée) et par `nuitSure` (la nouvelle du matin). */
  function coeurSansFichier(K) {
    var w = DB.get('watch_' + K, null) || {};
    var n = w.night;
    if (!n || n.source === 'manuel' || n.lecteur !== 'coeur' || n.onsetSrc === 'bracelet') return null;
    var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
    if (m0 == null || isNaN(m0)) return null;
    var cinq = m0 + FICHIER_BRACELET.heure * 3600000;
    var rendu = 0, wv = null;
    try { if (typeof flCleLocaleDe === 'function') wv = DB.get('watch_' + flCleLocaleDe(m0 - 43200000, null), null); } catch (e) {}
    /* 17 nov. 2026 (le jour même) — LE JOUR QUI COMMENCE N'EST PAS ENCORE MARQUÉ « fitcare » : il ne
       le devient qu'à l'arrivée de la mémoire du bracelet pour ce jour, donc après l'heure où cette
       règle doit jouer. Sans marque, ou marqué du seul canal « standard », il est Fitcare si sa
       veille l'est (`flJourFitcare`, flint-sommeil.js — redit ici : ce fichier se monte seul au banc). */
    var mqJ = String(w.marque || ''), mqV = String((wv && wv.marque) || '');
    if (!(/fitcare/.test(mqJ) || ((!mqJ || mqJ === 'standard') && /fitcare/.test(mqV)))) return null;
    [w, wv].forEach(function (j) {
      if (!j) return;
      [j.nuitFitcare].concat(Array.isArray(j.siestesFitcare) ? j.siestesFitcare : []).forEach(function (x) {
        if (x && +x.recu * 1000 > rendu) rendu = +x.recu * 1000;
      });
    });
    if (rendu >= cinq) return null;
    return { m0: m0, cinq: cinq };
  }
  function fichierDuBraceletALire(K, now) {
    try {
      var c0 = coeurSansFichier(K);
      if (!c0) return null;
      var cinq = c0.cinq, borne = cinq + FICHIER_BRACELET.attente * 60000;
      var finale = c0.m0 + FICHIER_BRACELET.finale * 60000;
      if (now >= finale) return null;
      var repondu = memoireFinieApres(K, cinq, now);
      if (now >= borne && repondu) return null;
      if (now >= cinq) {
        try {
          var cle = 'flAttenteBraceletDemande_' + K;
          if (!localStorage.getItem(cle)) {
            localStorage.setItem(cle, String(now));
            window.webkit.messageHandlers.flint.postMessage({ cmd: 'relireMemoire', pourquoi: 'nuit du bracelet attendue' });
          }
        } catch (e) {}
      }
      return { jusqua: borne,
               raison: 'le bracelet n\'a pas encore rendu son fichier de nuit (il ne l\'écrit pas avant '
                       + FICHIER_BRACELET.heure + ' h) — le fond ne scelle pas un endormissement lu au cœur seul'
                       + (now >= borne ? ', le bracelet n\'a pas encore rendu sa mémoire depuis 5 h : on l\'attend jusqu\'à '
                                         + hmFinale() + ' au plus'
                          : (now >= cinq ? ', ' + Math.ceil((borne - now) / 60000) + ' min au moins'
                                           + (repondu ? '' : ', puis jusqu\'à ce qu\'il ait rendu sa mémoire (' + hmFinale() + ' au plus)') : '')) };
    } catch (e) { return null; }
  }
  window.flNuitFichierBraceletALire = function (K, maintenant) { return fichierDuBraceletALire(K || tk(0), maintenant || Date.now()); };

  /* ═══ 17 nov. 2026 — LA NOUVELLE DU MATIN ATTEND UNE NUIT SÛRE ════════════════════════════════
     Ce matin-là, 07:30 : « Ta nuit : 3h46 de sommeil » et « Récupération à 20 % », sur un sceau
     automatique faux (nuit lue au cœur seul, 183 trames encore au disque) ; 09:40 : une autre
     nouvelle sur la nuit périmée. Le natif (`guetterNotifs`) annonçait dès qu'une nuit du jour
     était là. Ce fait-ci lui dit si elle est SÛRE : scellée (FINALIZED), et
       · scellée par le geste de la personne (ou au stylo) : sûre par définition ;
       · sinon : la file du pont vide (`fileDuPont`), pas de nuit lue au cœur seul sans fichier du
         bracelet un jour Fitcare (`coeurSansFichier`, le test de `fichierDuBraceletALire` sans sa
         borne), et aucune correction qui attend (`corrStable` encore vu par le moteur, qui
         diffère du sceau, sous le plafond `CORR_MAX`) ;
       · un aperçu de nuit encore ouvert ne l'est pas (son juge peut le retirer).
     BORNE : à 11 h 30 la nouvelle part sur ce qu'on a — la fenêtre du bilan ferme à midi, et une
     séance de fond ou un retour au premier plan doit encore pouvoir la porter.
     `sceau` (coucher-réveil-minutes du sceau) laisse le natif retirer une bannière déjà livrée
     quand la nuit du jour est rescellée. Absent (moteur d'avant) : le natif fait comme avant.
     Bancs : tests/test-nuit-matin.js § 10 ter. */
  var NUIT_SURE = { borne: 11 * 60 + 30 };
  window.flNuitSureReglages = NUIT_SURE;
  function nuitSure(K, rec, now) {
    var o = { sure: false, raison: null, sceau: null };
    try {
      var f = DB.get(CLE_NUIT + K, null);
      if (f && f.bedMin != null && f.wakeMin != null) o.sceau = f.bedMin + '-' + f.wakeMin + '-' + f.asleep;
      if (!rec || rec.etat !== 'FINALIZED') { o.raison = 'nuit pas encore scellée'; return o; }
      if (provisoireOuverte(rec, now)) { o.raison = 'aperçu de nuit ouvert'; return o; }
      if (rec.cause === USER || (f && (f.src === 'manuel' || f.rescelle === 'manuel'))) {
        o.sure = true; o.raison = 'scellée par ton geste'; return o;
      }
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 != null && !isNaN(m0) && now >= m0 + NUIT_SURE.borne * 60000) {
        o.sure = true; o.raison = 'borne de ' + hhmmDe(NUIT_SURE.borne) + ' : la nouvelle part sur ce qu\'on a'; return o;
      }
      var fp = fileDuPont(now);
      if (fp) { o.raison = fp.raison; return o; }
      if (coeurSansFichier(K)) { o.raison = 'nuit lue au cœur seul, le bracelet n\'a pas encore rendu son fichier de nuit'; return o; }
      var c = rec.corrStable;
      if (c && (+rec.corrN || 0) < CORR_MAX && f) {
        var proche = function (a, b, circ) {
          if (a == null || b == null) return a == b;
          var d = Math.abs(a - b); if (circ) d = Math.min(d % 1440, 1440 - d % 1440);
          return d <= SEUIL_RENDORMI_MIN;
        };
        var n = null;
        try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
        var diffSceau = !(proche(c.asleep, f.asleep) && proche(c.bedMin, f.bedMin, true) && proche(c.wakeMin, f.wakeMin, true));
        var vu = !!(n && proche(c.asleep, n.asleep) && proche(c.bedMin, n.bedMin, true) && proche(c.wakeMin, n.wakeMin, true));
        if (diffSceau && vu) { o.raison = 'une correction de la nuit attend (' + hhmmDe(c.bedMin) + ' → ' + hhmmDe(c.wakeMin) + ')'; return o; }
      }
      o.sure = true; o.raison = 'nuit scellée, rien n\'attend';
    } catch (e) { o.sure = true; o.raison = 'nuit sûre : ' + e.message; }
    return o;
  }
  window.flNuitSure = function (K, maintenant) { K = K || tk(0); return nuitSure(K, lire(K), maintenant || Date.now()); };

  window.flNuitAutoDecision = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var out = { auto: false, raison: null };
    try {
      var rec = lire(K);
      if (!rec) { out.raison = 'aucune session'; return out; }
      if (rec.etat === 'FINALIZED') { out.raison = 'déjà finalisée'; return out; }
      /* Un journal ouvert appartient à l'utilisateur : on ne lui coupe pas
         l'herbe sous le pied pendant qu'il répond. */
      if (rec.etat === 'JOURNAL_IN_PROGRESS') {
        out.raison = 'le journal est ouvert — la main est à l\'utilisateur';
        return out;
      }
      /* 31 oct. 2026 — la mémoire du bracelet arrive, ou la nuit touche le bord de ce qu'elle a lu. */
      var _att = attenteDesDonnees(K, now);
      if (_att) { out.raison = _att.raison; direLaDecision(K, out.raison); return out; }
      /* 2 oct. 2026 — la montre n'est pas relue exprès : on attend le premier
         pas (voir `flSommeilDiffere`). Borne de 18 h : un drapeau oublié par un
         pont qui s'est tu ne doit pas bloquer le matin pour toujours. */
      var _diff = 0;
      try { _diff = +DB.get('flSommeilDiffere', 0) || 0; } catch (e) {}
      if (_diff > 0 && now - _diff >= 0 && now - _diff < 18 * 3600000) {
        var _d = new Date(_diff);
        out.raison = 'le bracelet n\'est pas relue depuis ' + ('0' + _d.getHours()).slice(-2) + ':'
          + ('0' + _d.getMinutes()).slice(-2) + ' — on ne lit pas le sommeil de quelqu\'un qui dort (firmware 0120)';
        direLaDecision(K, out.raison);
        return out;
      }
      /* 17 nov. 2026 — un jour Fitcare, le fichier de nuit du bracelet d'abord. Voir `fichierDuBraceletALire`. */
      var _fb = fichierDuBraceletALire(K, now);
      if (_fb) { out.raison = _fb.raison; direLaDecision(K, out.raison); return out; }
      var cyc = cycleDe(K);
      /* 13 oct. 2026 — la journée a-t-elle repris ? Voir `journeeReprise`. */
      var jr = journeeReprise(K, now, cyc);
      if (!jr.ok) { out.raison = jr.raison; direLaDecision(K, out.raison); return out; }
      /* 19 nov. 2026 — ni tant que le fichier de nuit du bracelet ne couvre pas la nuit (borné : `fichierNuitAvantDeDecider`).
         APRÈS « la journée a repris » (relecture) : une levée à 5 h 20 suivie d'un rendormissement ne dépense pas les
         trois essais du fond — ni ne fait rouvrir le lien — pendant que la personne dort. */
      var _fnD = fichierNuitAvantDeDecider(K, now);
      if (_fnD) { out.raison = _fnD.raison; direLaDecision(K, out.raison); return out; }
      /* 18 oct. 2026 — « debout » vaut aussi en `collecte` quand la montre vient
         de rendre la nuit gardée : la signature bouge parce que les pages
         arrivent, pas parce que la personne dort. */
      var debout = !!(cyc && cyc.depuisReveil != null && cyc.depuisReveil >= AUTO_APRES_REVEIL_MIN
                      && (cyc.etat === 'grace' || (cyc.etat === 'collecte' && livreeApresReport(K, now))));
      /* ═══ 20 sept. 2026 — LE DERNIER RECOURS NE DEMANDE RIEN AU CYCLE ═════

         CE MATIN-LÀ, la session est restée WAITING_FOR_USER de 08:32 à 09:55 —
         83 minutes — et `tFinal0` n'a été posé qu'à 09:55 : la finalisation
         n'a JAMAIS été lancée. Donc cette décision-ci a répondu « non » à
         chaque passe, et personne ne peut dire pourquoi : elle n'écrivait
         rien. Rejouée sur la base rapatriée elle répond « oui », donc l'état
         du cycle à cet instant-là ne s'y retrouve plus — la seule chose
         certaine est qu'elle a refusé.

         LE FILET NE PEUT PAS DÉPENDRE DE CE QU'ON N'ARRIVE PAS À RELIRE. Les
         deux conditions ci-dessus interrogent toutes les deux le CYCLE ; si le
         cycle n'est pas là, ou n'est pas dans l'état attendu, le matin n'a plus
         aucune sortie automatique et tout repose sur le doigt de Dino — c'est
         exactement ce qui a fait de ma régression du bouton un mur de 83
         minutes au lieu d'une gêne.

         ON AJOUTE DONC UNE SORTIE QUI NE DEMANDE RIEN À PERSONNE : la nuit est
         détectée depuis plus d'une heure et elle n'est toujours pas finalisée.
         Aucune constante neuve — c'est la même heure que `debout`, celle que
         Dino a dictée le 11 septembre (« Traiter c'est vraiment quand tu viens
         de te réveiller »).

         CE QUE ÇA NE CONTOURNE PAS, et c'est ce qui rend la règle sûre : la
         MATIÈRE (`flNuitMatiere`, deuxième porte) et le plafond d'attente de
         trois minutes restent devant. On ne scelle donc jamais sur une nuit
         dont les intervalles arrivent encore — on cesse seulement d'attendre
         un état de cycle qu'on ne sait pas lire. Et si la nuit s'allonge
         vraiment ensuite, le rendormissement garde son unique réouverture.
         Mesuré sur la base du 20 septembre : finalisation à 09:25, et le score
         est 68 — le même que celui qu'il a fini par obtenir. */
      var detectDepuis = (rec.tDetect != null) ? Math.round((now - rec.tDetect) / 60000) : null;
      /* ═══ 18 oct. 2026 — LE RECOURS COMPTE DEPUIS LE RÉVEIL QUAND ON LE SAIT ══
         Dino : « si la personne vient à peine de se réveiller et veut voir sa
         nuit, elle glisse ; si elle a eu le temps de marcher, d'aller au
         travail, une heure après, elle n'a pas besoin de glisser ». Or ses
         nuits sont souvent détectées à 2 ou 3 h du matin : « détectée depuis
         plus d'une heure » était vrai à la seconde du réveil, et le fond
         scellait avant qu'il puisse glisser (8 oct. : 09:23, réveil 08:52). Le
         recours reste le filet d'un cycle MUET (20 sept.) ; quand le cycle
         connaît le réveil et qu'il date de moins d'une heure, la main est à
         la personne. */
      var recours = (detectDepuis != null && detectDepuis >= AUTO_APRES_REVEIL_MIN)
                    && !(cyc && cyc.depuisReveil != null && cyc.depuisReveil < AUTO_APRES_REVEIL_MIN);
      /* I4 (16 déc.) — ni quand le bracelet, relu après une demande, a rendu sa nuit FERMÉE : voir `braceletARenduSaNuit`. */
      if (!recours && (!cyc || (cyc.etat !== 'finale' && !debout)) && !braceletARenduSaNuit(K, now)) {
        out.raison = 'la nuit peut encore bouger (' + (cyc ? cyc.etat : 'cycle absent') + ')';
        direLaDecision(K, out.raison);
        return out;
      }
      var pret = window.flNuitMatiere(K, now);
      if (!pret.pret) { out.raison = pret.raison; direLaDecision(K, out.raison); return out; }
      /* 16 déc. 2026 — la fermeture automatique au bon moment : voir `fermetureAutoRetenue`. */
      var _fa = fermetureAutoRetenue(K, now);
      if (_fa) { out.raison = _fa.raison; out.filtre = _fa.filtre; direLaDecision(K, out.raison); return out; }
      out.auto = true;
      out.raison = (recours && !debout && !(cyc && cyc.etat === 'finale'))
        ? ('détectée depuis ' + detectDepuis + ' min, sans attendre le cycle — ' + pret.raison)
        : ((debout ? 'debout depuis ' : 'levé depuis ')
           + ((cyc && cyc.depuisReveil != null) ? cyc.depuisReveil : detectDepuis) + ' min — ' + pret.raison);
      return out;
    } catch (e) { out.raison = 'décision : ' + e.message; return out; }
  };

  /* LA MATIÈRE EST-ELLE LÀ ? — la porte de la v2139, sortie et nommée.
     Elle était enfermée dans `flRecupPublier` et ne servait qu'à sa première
     publication ; c'est la même question ici, et elle ne doit exister qu'une
     fois. Les trois issues sont inchangées, y compris leurs bornes. */
  window.flNuitMatiere = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var mes = null;
    try { if (typeof window.flMesureNuitComplete === 'function') mes = window.flMesureNuitComplete(K); }
    catch (e) {}
    /* `null` = on ne peut pas juger (pas de battements gardés) : le doute est
       un feu vert, jamais un blocage. C'est la règle du dossier. */
    if (!mes || mes.complet !== false)
      return { pret: true, raison: (mes && mes.raison) || 'rien ne s\'oppose au jugement' };

    /* ① la livraison s'est tue : on ne gagnera plus rien à attendre. */
    var vu = null;
    try { vu = DB.get('recovMes_' + K, null); } catch (e) {}
    if (!vu || vu.n !== mes.minutes) {
      try { DB.set('recovMes_' + K, { n: mes.minutes, t: now }); } catch (e) {}
      vu = { n: mes.minutes, t: now };
    }
    if ((now - (vu.t || 0)) >= 300000)
      return { pret: true, raison: 'livraison silencieuse depuis 5 min' };

    /* ② deux heures après le réveil : on publie ce qu'on a, quoi qu'il arrive. */
    var cyc = cycleDe(K);
    if (cyc && cyc.depuisReveil != null && cyc.depuisReveil >= 120)
      return { pret: true, raison: 'deux heures après le réveil — on prend ce qu\'on a' };

    return { pret: false, raison: 'les battements de la nuit arrivent encore — ' + mes.raison };
  };

  /* ═══ v2246 — LA MATIÈRE, C'EST AUSSI LES INTERVALLES R-R ═══════════════════

     LE 5 SEPTEMBRE À 08H02, `flNuitMatiere` a dit « prêt » : le pouls minute
     était complet. Mais les intervalles R-R — qui arrivent par un autre canal,
     plus lent — n'étaient pas là : moins de cinq minutes exploitables, donc
     `flRmssdNuit` refusait de conclure, donc `sensorOf` a servi la PUCE, et la
     récupération a été scellée sur le repli. À 10h36 les R-R sont là.

     Le sceau a tenu, et il a bien fait — mais il a scellé un nombre né sur un
     repli, par chance le bon. WHOOP, le 7 septembre : « on ne publie pas sur un
     signal incomplet ; on attend la nuit consolidée ». C'est la règle ici.

     LA QUESTION N'EST POSÉE QU'UNE FOIS, À CET ENDROIT — c'est la leçon de la
     v2211 : deux portes sur la même question finissent par se contredire, et
     une nuit se retrouve scellée sans score. `flRecupPublier` ne rejuge pas.

     ET ELLE EST BORNÉE, parce que le seul échec inacceptable est celui qui ne
     publie jamais : les mêmes deux portes que pour le pouls — le canal R-R
     s'est tu depuis cinq minutes (la livraison est finie ou en panne, on ne
     gagnera rien à attendre), ou deux heures ont passé depuis le réveil. Et
     deux abstentions : le bracelet n'a pas mesuré de variabilité cette nuit
     (rien à attendre), ou le RMSSD est déjà calculable (rien à attendre non
     plus). Le doute reste un feu vert.

     Le compteur de silence a sa propre clé (`recovRr_`) : celui du pouls
     (`recovMes_`) se remettrait à zéro à chaque minute de FC arrivée, et
     masquerait un canal R-R parfaitement muet. */
  var _matiereHr = window.flNuitMatiere;
  window.flNuitMatiere = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var hr = _matiereHr(K, now);
    if (!hr.pret) return hr;
    try {
      var w = (typeof watchOf === 'function') ? watchOf(K) : null;
      if (!w || !w.night || !w.hrvMontre || !w.hrvMontre.length) return hr;
      if (typeof flRmssdNuit !== 'function') return hr;
      var r = flRmssdNuit(K);
      if (r && r.ok) return hr;
      var nb = (w.rrH || []).length;
      var vu = null;
      try { vu = DB.get('recovRr_' + K, null); } catch (e) {}
      if (!vu || vu.n !== nb) {
        try { DB.set('recovRr_' + K, { n: nb, t: now }); } catch (e) {}
        vu = { n: nb, t: now };
      }
      if ((now - (vu.t || 0)) >= 300000)
        return { pret: true, raison: 'les intervalles R-R se sont tus depuis 5 min — on prend ce qu\'on a' };
      var cyc = cycleDe(K);
      /* 9 SEPTEMBRE 2026 — LA BORNE DES DEUX HEURES NE COUPE PAS UNE LIVRAISON EN COURS.
         Le bracelet a livré les trames de la nuit à 10 h 10-10 h 13, deux heures huit
         après le réveil. À 10 h 13 la borne était passée : elle a dit « prêt » pendant
         que les R-R arrivaient (23 minutes reçues à 10 h 12, RMSSD calculable trois
         minutes plus tard), et le sceau a pris six valeurs de puce — 83 quand la nuit
         complète dit 79 (dossier §28-29). La borne reste (un bracelet absent doit
         laisser sceller) mais elle n'a de sens que sur un silence : tant que des R-R
         viennent d'arriver (moins d'une minute), on est en train de recevoir la nuit —
         sans aucun R-R, la borne reste libre (bracelet absent) — et le plafond de trois minutes de la finalisation borne l'attente de toute
         façon. Banc : test-nuit-matin.js §16 (« deux heures après, mais ça arrive »). */
      if (cyc && cyc.depuisReveil != null && cyc.depuisReveil >= 120 && (nb === 0 || (now - (vu.t || 0)) >= 60000))
        return { pret: true, raison: 'deux heures après le réveil — on prend ce qu\'on a' };
      return { pret: false, raison: 'les intervalles R-R de la nuit arrivent encore — '
                                    + ((r && r.raison) || 'RMSSD pas encore calculable') };
    } catch (e) { return hr; }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ⑥ LE PIPELINE — un seul, atomique, idempotent

     L'ORDRE EST CELUI QUE DINO A ÉCRIT, et il n'est pas décoratif :
       1. verrouiller définitivement la session ;
       2. calculer/finaliser les données de la nuit ;
       3. calculer le score de sommeil ;
       4. calculer la récupération À PARTIR de cette nuit finalisée ;
       5. sauvegarder ;
       6. mettre à jour l'UI UNE FOIS.

     Le point 4 est celui qui n'existait pas. La récupération se calculait sur
     l'état COURANT de la base, sans jamais savoir si la nuit sur laquelle elle
     portait était finie — c'est la cause racine du 87 → 70 → 71 du 30 août, et
     du 38 → 27 du 2 septembre. Ici elle est appelée APRÈS le sceau de la nuit,
     et une seule fois.

     ⚠️ SI LA MATIÈRE N'EST PAS LÀ, ON RESTE EN FINALIZING. On ne publie pas un
     à-peu-près et on ne retombe pas en arrière : l'écran garde son état de
     traitement — celui que Dino veut « extrêmement clair et unique » — et le
     réveil de fin de livraison rappellera. C'est la seule attente visible du
     matin, et elle a un nom. */
  /* ═══ LA REPRISE D'UNE FINALISATION GARÉE — v2184b ═════════════════════════

     VU AU SIMULATEUR, LE 3 SEPTEMBRE À 09 H 22. Le journal validé, la
     finalisation se gare proprement (« la nuit n'est pas encore posée
     (collecte) ») — c'est le comportement voulu. Puis PLUS RIEN : sept minutes
     de « Traitement de ta nuit » sans que la reprise n'ait lieu une seule fois.

     LA CAUSE ÉTAIT DANS MA PROPRE CORRECTION. La finalisation garée appelait
     `flRecupReveilArmer`, dont la première ligne est `clearTimeout`. Or
     `flNuitPasse` repasse à CHAQUE charge d'accueil — et l'accueil se pousse
     bien plus souvent que toutes les 125 secondes. Chaque passage repoussait
     donc l'échéance qu'il croyait poser : une minuterie qui se réarme plus vite
     qu'elle ne sonne ne sonne jamais.

     C'EST LA MÊME FAMILLE QUE LES TROIS VERROUS MORTS DE LA v2045, et il faut
     le dire ainsi : là-bas, trois faits d'ARRIVÉE gardaient la collecte
     éternellement fraîche ; ici, une échéance repoussée par sa propre relecture.
     Dans les deux cas, le mécanisme se nourrit de ce qui devrait le faire finir.

     LA RÈGLE : une minuterie de reprise s'arme UNE FOIS et ne se repousse pas.
     Elle appartient à la nuit du matin, pas au cycle de la récupération — d'où
     sa présence ici et le retrait de `flRecupReveilArmer` du chemin de la
     finalisation, où il n'avait rien à faire.

     TRENTE SECONDES, et ce n'est pas un réglage : la plus longue attente qu'une
     finalisation garée puisse subir est la fenêtre d'observation de la nuit
     (120 s, `flNuitCycle`). Quatre tirs la couvrent, et un tir coûte deux
     lectures de base quand il n'y a rien à faire. */
  var repriseT = null;
  /* ═══ v2190 — L'ÉCHELLE, ET POURQUOI CE N'EST PAS « 30 s » ════════════════

     Trente secondes en plat, c'était la bonne borne HAUTE et la mauvaise borne
     BASSE. La finalisation garée attend un feu qui peut s'allumer à n'importe
     quel instant de la fenêtre d'observation : si elle ne regarde que toutes
     les 30 s, elle ajoute en moyenne QUINZE SECONDES de « Traitement de ta
     nuit » après que tout est prêt. C'est du temps mort pur — Dino le voit,
     et rien ne se calcule pendant.

     Un tir qui n'a rien à faire coûte deux lectures de base. On peut donc
     regarder souvent AU DÉBUT, quand la probabilité que le feu passe est la
     plus forte, et s'espacer ensuite : 4 s, 8 s, 15 s, puis 30 s en palier.
     Les quatre premiers tirs couvrent la première minute pour le prix de
     huit lectures ; le palier de 30 s reprend la main pour les attentes
     longues (livraison qui traîne, deux heures après le réveil).

     L'ÉCHELLE SE REMET À ZÉRO au démarrage d'une finalisation, jamais à
     chaque tir : sinon on retomberait sur une minuterie qui se réarme plus
     vite qu'elle ne sonne — le défaut du 3 septembre, ligne 7 bis du banc. */
  /* ═══ v2190 — CE QUI PERMET DE NE PAS ATTENDRE LA FENÊTRE D'OBSERVATION ═══

     LA DÉPENSE, MESURÉE AU SIMULATEUR LE 3 SEPTEMBRE. Journal validé à
     09:55:20, publication à 09:56:54 : 94 secondes d'écran « Traitement de ta
     nuit » pendant lesquelles il ne se calculait RIEN. Le pipeline lui-même
     tient en quelques dizaines de millisecondes ; tout le reste, c'était la
     fenêtre d'observation de `flNuitCycle` — deux minutes de signature stable
     avant de sortir de `collecte`.

     CETTE FENÊTRE EST JUSTE, ET ELLE RÉPOND À UNE AUTRE QUESTION. Elle existe
     parce que juger l'ARRIVÉE des données par des événements a produit trois
     verrous morts en une matinée (v2045) : la seule façon fiable de savoir que
     la montre a fini de livrer était de constater que la nuit ne bouge plus
     pendant deux minutes. C'est une mesure INDIRECTE — un délai faute de
     preuve.

     OR LA PREUVE DIRECTE EXISTE, et elle est déjà écrite à côté :
     `flMesureNuitComplete` regarde les BATTEMENTS eux-mêmes et répond « la
     dernière minute mesurée tombe à moins de 15 min du réveil, à 9/h ou plus ».
     Quand elle dit OUI, il n'y a plus rien à attendre : la matière de la nuit
     est là en entier. Attendre encore la fenêtre, c'est réclamer un délai pour
     établir ce qui est déjà établi.

     TROIS VERROUS SUR CE RACCOURCI, et chacun a sa raison :

       ① `cause === USER` (ou RENDORMI). Le raccourci échange une marge de
          sécurité contre de la vitesse — seul un humain qui attend devant
          l'écran justifie ce troc. La finalisation AUTOMATIQUE, elle, a tout
          son temps : elle garde la fenêtre entière. C'est aussi ce qui fait
          que le raccourci ne peut pas s'appliquer dans le dos de personne.

       ② `complet === true` STRICTEMENT. `flMesureNuitComplete` rend `null`
          quand elle ne peut pas juger (aucun battement gardé, `rrH` purgé à
          sept jours). Ailleurs dans ce fichier le doute est un feu vert —
          `flNuitMatiere` le dit et c'est la règle du dossier, parce qu'un
          doute qui bloque ferme la porte pour toujours. ICI C'EST L'INVERSE,
          et l'asymétrie est voulue : on ne RACCOURCIT une fenêtre de sécurité
          que sur une preuve POSITIVE. Sans battements, on attend comme avant.

       ③ `cyc.depuisReveil != null`. La `collecte` a deux causes : la fenêtre
          d'observation, et « fin de nuit inconnue ». Dans le second cas on ne
          sait même pas quand la nuit s'est terminée — aucune mesure de
          complétude ne veut dire quoi que ce soit, et `depuisReveil` reste
          nul. Le raccourci ne s'y applique pas.

     ET LE FILET EST DÉJÀ TENDU DERRIÈRE. Si la montre livrait après coup une
     demi-heure de sommeil supplémentaire — le seul cas où ce raccourci aurait
     scellé trop tôt — `flNuitRendormissement` la voit (5 min d'écart suffisent)
     et `flNuitRouvrir` reprend la nuit. C'est le mécanisme que Dino a demandé
     pour le rendormissement ; il couvre celui-ci par construction. */
  function nuitLivreeEntiere(K) {
    try {
      if (typeof window.flMesureNuitComplete !== 'function') return false;
      var m = window.flMesureNuitComplete(K);
      return !!(m && m.complet === true);
    } catch (e) { return false; }
  }

  /* v2210 — LE PLAFOND DE L'ATTENTE VISIBLE. Trois minutes : au-delà, la
     fenêtre d'observation du cycle (120 s) est écoulée de toute façon, donc
     attendre davantage n'apprend plus rien — ça ne fait que tenir un écran de
     traitement devant quelqu'un qui vient de se lever. */
  var ATTENTE_MAX_MS = 180000;
  /* ═══ 5 nov. 2026 — LE GESTE, SUR UN FITCARE : DOUZE SECONDES AU PLUS ═══════════════════════════
     Matin du 5 : geste à 07:48:39, nuit publiée à 07:53:23, et rien de plus qu'à 07:48:50. Le bracelet
     rend sa mémoire 5 s après l'ouverture, son lien a tenu toute la nuit : trois minutes n'apprennent
     rien. Dino : « il faut que les chargements du matin soient beaucoup plus rapides ». Si le fichier
     arrive après le plafond (bracelet loin), la nuit se rescelle seule (`rescellerSiBesoin`). */
  var ATTENTE_GESTE_FITCARE_MS = 12000;
  /* 17 nov. 2026 — le geste du matin attend la fin du déversement de la file du pont : voir « 1 ter » de `flNuitFinaliser`. */
  var ATTENTE_FILE_GESTE_MS = 120000;
  function jourFitcare(K) {
    try {
      var w = (typeof window.watchOf === 'function') ? window.watchOf(K) : DB.get('watch_' + K, null);
      return /fitcare/.test(String((w && w.marque) || ''));
    } catch (e) { return false; }
  }
  function plafondAttente(K, cause) {
    return (cause === USER && jourFitcare(K)) ? ATTENTE_GESTE_FITCARE_MS : ATTENTE_MAX_MS;
  }

  /* ═══ 19 nov. 2026 — LE MATIN N'AFFICHE QU'UNE NUIT : ON ATTEND LE FICHIER ENTIER DU BRACELET ═══
     LE MATIN DU 19, lu dans le journal du téléphone et celui du bracelet. Dino glisse à 09:27:37 ;
     la nuit est scellée à 09:27:40 au pouls seul (7 h 37, 1 h 04 d'éveil) ; à 09:28:17 le morceau
     de 05:29 du bracelet déplace l'endormissement (7 h 19) ; à 09:28:35 la nuit entière arrive et
     les règles du témoin la relisent (7 h 45, 38 min) — trois nuits en 55 s, et des titres restés
     sur la deuxième. « Il faut trouver une solution : on recalcule et on recalcule. » Les six
     matins du 14 au 19 se ressemblent : le fichier entier arrive 28 à 43 s après l'ouverture (le
     bracelet fige sa mémoire le temps d'une connexion, HistoriqueFitcare.swift).

     LA RÈGLE. Un jour Fitcare, après 5 h, tant que le fichier de nuit du bracelet ne COUVRE pas la
     nuit lue (`flNuitFichierCouvre`, flint-sommeil.js), on ne la scelle pas :
       · LE GESTE reste garé sur l'écran « Ta nuit arrive » — `ATTENTE_FICHIER_NUIT_MS` au plus
         depuis le doigt, et seulement tant que le bracelet donne signe de vie (synchro, pouls,
         lien) : sans aucun signe depuis `SIGNE_FRAIS_MS`, passé `ATTENTE_FICHIER_SILENCE_MS`, on
         scelle ce qu'on a (Bluetooth coupé, bracelet loin — comme avant) ;
       · LA DÉCISION AUTOMATIQUE attend de même, app ouverte (la même fenêtre, comptée depuis que
         la page est visible) ; en fond, elle demande le fichier et rend la main, trois essais au
         plus par nuit, huit minutes entre deux, et seulement quand la journée a repris.
     On DEMANDE le fichier au natif (`relireMemoire`, `nuit: true` : il fait écrire le bracelet et
     rouvre le lien dès le 97 — un binaire d'avant ignore `nuit` et relit comme il sait). Si le
     plafond lâche, la nuit se scelle et le fichier tardif la rescelle d'un bloc, titres compris
     (`rescellerSiBesoin`, v3114). Le geste DE NUIT (aperçu) n'attend rien, comme avant.
     Bancs : tests/test-nuit-fichier-entier.js. */
  var ATTENTE_FICHIER_NUIT_MS = 75000;
  /* Relecture du 19 nov. — LE FICHIER NEUF NE VIENT QU'APRÈS UNE COUPURE DU LIEN. Si le natif ne le rouvre pas
     (bracelet sur son chargeur, séance possible, deux minutes depuis la dernière coupure, binaire d'avant sur un
     lien jeune), attendre 75 s n'apporte rien. Sans coupure vue (`status` disconnected / reconnecting) depuis
     une minute avant le début de l'attente, on lâche à 30 s : le temps qu'un binaire d'avant finisse de lire sa
     liste figée et rouvre le lien de lui-même (10 à 25 s, mesuré du 14 au 19 nov.). */
  var ATTENTE_COUPURE_MS = 30000;
  var COUPURE_AVANT_MS = 60000;
  var DEVERROUILLAGE_ECART_MS = 15 * 60000;
  var ATTENTE_FICHIER_SILENCE_MS = ATTENTE_GESTE_FITCARE_MS;   /* 12 s : le plafond du 5 nov., gardé pour un bracelet qui ne répond pas */
  var SIGNE_FRAIS_MS = 30000;
  var FICHIER_REDEMANDE_MS = 30000;
  var FICHIER_FOND = { essais: 3, ecart: 8 * 60000 };
  var signeBraceletA = 0, fichierDemandeA = 0, visibleDepuis = 0, fichierRepriseT = null, fichierRafaleT = null;
  var coupureVueA = 0, retourVuA = 0, deverrouillageDemandeA = 0, fondVolatil = {};
  window.flNuitCoupureVue = function (t) { coupureVueA = +t || Date.now(); };
  window.flNuitFichierEntierReglages = { plafond: ATTENTE_FICHIER_NUIT_MS, silence: ATTENTE_FICHIER_SILENCE_MS, signe: SIGNE_FRAIS_MS };
  window.flNuitSigneBracelet = function (t) { signeBraceletA = +t || Date.now(); noterRetour(signeBraceletA); };
  /* 17 déc. 2026 — le premier signe du lien REVENU après la dernière coupure vue (voir `reluApresDemande`) */
  function noterRetour(t) { if (coupureVueA > 0 && t >= coupureVueA && retourVuA < coupureVueA) retourVuA = t; }
  try {
    if (typeof document !== 'undefined' && document.addEventListener) {
      document.addEventListener('flintWatch', function (e) {
        try {
          var t = e && e.detail && e.detail.type, d = (e && e.detail && e.detail.data) || {};
          if (t === 'hr' || t === 'rr' || t === 'hrhistory' || t === 'sommeil' || t === 'synchro'
              || (t === 'status' && (d.status === 'connected' || d.status === 'streaming'))) signeBraceletA = Date.now();
          if (t === 'status' && (d.status === 'disconnected' || d.status === 'reconnecting')) coupureVueA = Date.now();
          /* le lien est revenu : lui seul le dit, ou un battement en direct — pas la mémoire (`hrhistory`), que le pont rend du disque lien coupé */
          /* un battement MESURÉ avant la coupure et livré après elle n'est pas un retour (avocat du diable, 17 déc. : la nuit se fermait à 07:01) */
          if ((t === 'hr' && !(+d.ts > 0 && +d.ts * 1000 < coupureVueA)) || (t === 'status' && (d.status === 'connected' || d.status === 'streaming'))) noterRetour(Date.now());
          if (t === 'sommeil') noterFichierDeNuit(Date.now());   /* 16 déc. 2026 — voir `fermetureAutoRetenue`, filtres d et c */
          /* un fichier de nuit vient d'être rangé : le geste garé sur lui repart tout de suite (une passe
             pour toute la rafale — le bracelet rend une quinzaine de nuits par lecture) */
          if (t === 'sommeil' && !fichierRafaleT) {
            var r0 = lire(tk(0));
            if (r0 && r0.attendFichier) fichierRafaleT = setTimeout(function () {
              fichierRafaleT = null;
              try { window.flNuitPasse('REPRISE'); } catch (e2) {}
            }, 300);
          }
          /* le téléphone vient d'être déverrouillé un matin : on va chercher la nuit avant l'ouverture de l'app
             (le natif d'après la v3115 le fait de lui-même, page vivante ou non ; celui d'avant, ici) */
          if (t === 'verrou' && Array.isArray(d.evenements) && d.evenements.length) {
            var ev = d.evenements[d.evenements.length - 1];
            var maintD = Date.now();
            if (ev && ev[1] === 1 && maintD - ev[0] * 1000 < 20000
                && !(deverrouillageDemandeA && maintD - deverrouillageDemandeA < DEVERROUILLAGE_ECART_MS)
                && demanderLaNuitSiBesoin(maintD, 'téléphone déverrouillé')) deverrouillageDemandeA = maintD;
          }
        } catch (e1) {}
      });
      document.addEventListener('visibilitychange', function () {
        try {
          visibleDepuis = (document.visibilityState === 'visible') ? Date.now() : 0;
          if (visibleDepuis) demanderLaNuitSiBesoin(visibleDepuis, 'app ouverte');
        } catch (e3) {}
      });
    }
  } catch (e0) {}
  function pageVisible() {
    try { return typeof document !== 'undefined' && document.visibilityState === 'visible'; } catch (e) { return false; }
  }
  function demanderLaNuitAuBracelet(now, pourquoi) {
    try {
      if (fichierDemandeA && now - fichierDemandeA >= 0 && now - fichierDemandeA < FICHIER_REDEMANDE_MS) return false;
      fichierDemandeA = now;
      window.webkit.messageHandlers.flint.postMessage({ cmd: 'relireMemoire', pourquoi: pourquoi, nuit: true });
      faDemandeA = now;   /* 16 déc. 2026 — la demande horodatée : seule une lecture d'APRÈS elle compte (`noterFichierDeNuit`) */
      return true;
    } catch (e) { return false; }
  }
  /* Le matin, nuit du jour pas encore scellée, fichier qui ne couvre pas : on le demande SANS attendre
     que quelqu'un attende — à l'ouverture de l'app, au déverrouillage, au geste. Bornée par
     `FICHIER_REDEMANDE_MS` ici, et par le natif (2 min entre deux coupures du lien). */
  function demanderLaNuitSiBesoin(now, pourquoi) {
    try {
      var K = tk(0);
      if (!jourFitcare(K) || new Date(now).getHours() < 5 || new Date(now).getHours() >= 12) return false;
      var r = lire(K);
      if (r && r.etat === 'FINALIZED') return false;
      if (typeof window.flNuitFichierCouvre !== 'function') return false;
      var cv = window.flNuitFichierCouvre(K);
      if (!cv || cv.couvre) return false;
      return demanderLaNuitAuBracelet(now, pourquoi + ', le fichier de nuit ne couvre pas la nuit');
    } catch (e) { return false; }
  }
  window.flNuitDemanderFichier = function (maintenant, pourquoi) { return demanderLaNuitSiBesoin(maintenant || Date.now(), pourquoi || 'moteur'); };
  /* `depuis` : l'instant d'où se compte l'attente (le geste, ou la page devenue visible). Rend null
     s'il n'y a rien à attendre ; `{ echu, raison }` quand le plafond lâche ; `{ raison }` sinon. */
  function fichierNuitAttendu(K, now, depuis) {
    try {
      if (K !== tk(0) || !jourFitcare(K) || new Date(now).getHours() < 5) return null;
      if (typeof window.flNuitFichierCouvre !== 'function') return null;
      var wM = (typeof window.watchOf === 'function') ? window.watchOf(K) : DB.get('watch_' + K, null);
      if (wM && wM.night && wM.night.source === 'manuel') return null;   /* la personne a écrit sa nuit : rien à attendre */
      var cv = window.flNuitFichierCouvre(K);
      if (!cv || cv.couvre) return null;
      var ecoule = Math.max(0, now - (+depuis || now));
      var coupe = coupureVueA > 0 && coupureVueA >= (+depuis || now) - COUPURE_AVANT_MS;
      if (!coupe && ecoule >= ATTENTE_COUPURE_MS)
        return { echu: true, raison: 'le lien du bracelet n\'a pas été rouvert en ' + Math.round(ecoule / 1000) + ' s — sa mémoire reste figée, son fichier de nuit ne viendra pas maintenant : on scelle ce qu\'on a' };
      if (ecoule >= ATTENTE_FICHIER_NUIT_MS)
        return { echu: true, raison: 'le fichier de nuit entier du bracelet n\'est pas venu en ' + Math.round(ecoule / 1000) + ' s — on scelle ce qu\'on a, il rescellera la nuit d\'un bloc s\'il arrive' };
      var signe = Math.max(+signeBraceletA || 0, memoireEnCours(now) || 0, +window.flMemoireDebutA || 0);
      var vivant = signe > 0 && now - signe < SIGNE_FRAIS_MS;
      if (ecoule >= ATTENTE_FICHIER_SILENCE_MS && !vivant)
        return { echu: true, muet: true, raison: 'aucun signe du bracelet depuis ' + Math.round(ecoule / 1000) + ' s — on n\'attend pas son fichier de nuit, on scelle ce qu\'on a' };
      demanderLaNuitAuBracelet(now, 'le fichier de nuit entier est attendu');
      return { raison: 'le bracelet écrit sa nuit — on l\'attend entière pour ne l\'afficher qu\'une fois ('
               + Math.max(1, Math.ceil((ATTENTE_FICHIER_NUIT_MS - ecoule) / 1000)) + ' s au plus)'
               + (cv.fin ? '' : ' ; aucun hypnogramme reçu') };
    } catch (e) { return null; }
  }
  /* La décision automatique. App ouverte : la fenêtre du geste, comptée depuis que la page est
     visible. En fond : on demande, on rend la main ; trois essais par nuit, huit minutes entre deux. */
  function fichierNuitAvantDeDecider(K, now) {
    try {
      if (pageVisible()) {
        if (!visibleDepuis) visibleDepuis = now;
        var f = fichierNuitAttendu(K, now, visibleDepuis);
        return (f && !f.echu) ? f : null;
      }
      if (K !== tk(0) || !jourFitcare(K) || new Date(now).getHours() < 5) return null;
      if (typeof window.flNuitFichierCouvre !== 'function') return null;
      var cv = window.flNuitFichierCouvre(K);
      if (!cv || cv.couvre) return null;
      var m = fondVolatil[K] || DB.get('flFichierNuitFond_' + K, null) || { n: 0, t0: 0, t: 0 };
      if (m.n >= FICHIER_FOND.essais && now - m.t >= FICHIER_FOND.ecart) return null;
      if (!m.t || now - m.t >= FICHIER_FOND.ecart) {
        if (m.n >= FICHIER_FOND.essais) return null;
        m = { n: m.n + 1, t0: m.t0 || now, t: now };
        fondVolatil[K] = m;   /* le compte tient même si le disque refuse l'écriture : le fond n'est jamais retenu sans fin */
        try { DB.set('flFichierNuitFond_' + K, m); } catch (e2) {}
        fichierDemandeA = 0;
        demanderLaNuitAuBracelet(now, 'le fichier de nuit entier est attendu avant de sceller (essai ' + m.n + '/' + FICHIER_FOND.essais + ')');
      }
      return { raison: 'le fichier de nuit entier du bracelet est demandé avant de sceller (essai ' + m.n + '/' + FICHIER_FOND.essais + ')' };
    } catch (e) { return null; }
  }
  window.flNuitFichierAttendu = function (K, maintenant, depuis) { return fichierNuitAttendu(K || tk(0), maintenant || Date.now(), depuis); };
  /* ═══ 16 déc. 2026 — LA FERMETURE AUTOMATIQUE, AU BON MOMENT : QUATRE FILTRES, UNE SEULE QUESTION ═══
     LE MATIN DU 16, lu dans deux relevés. L'app dort depuis 05:30 ; à 09:40 elle se réveille, le pouls
     arrive d'abord, la nuit est lue avec deux morceaux du bracelet sur quatre (fin 05:25) et le fond la
     scelle à 09:40:29 — « levé depuis 4 h », compté sur une nuit périmée ; les deux morceaux suivants
     arrivent quelques secondes après. Le même matin, une nuit lue en fond avec deux morceaux sur trois
     (fin 06:52) : une heure plus tard le fond la tenait pour finie, la personne dormait jusqu'à 07:56.
     Toutes les portes d'avant laissaient passer : le fichier « couvrait » la nuit (elle était lue DANS
     ce fichier), et « levé depuis une heure » ne regardait que l'âge du réveil lu.

     LA RÈGLE (Dino, 16 déc.) : on ne touche ni à l'endormissement, ni aux stades, ni au calcul du
     réveil — seulement au MOMENT où FLINT ferme la nuit tout seul. Le geste « Ta nuit est là », le
     stylo, la réponse au rendormissement et la nuit du bracelet arrivée après le sceau ne passent pas
     ici. Un jour Fitcare, la décision automatique (`flNuitAutoDecision`), sa finalisation et sa reprise
     (`flNuitFinaliser`, cause BACKGROUND_AUTO) lisent cette seule fonction ; elle rend null (permis) ou
     la raison d'attendre. Dans le doute, on NE ferme PAS : la nuit reste ouverte et le geste reste
     proposé (`glisser`, `flNuitEtat`). Le plafond est le filet du jour (`filetDuJour`), inchangé — il
     demande seulement sa nuit au bracelet pendant qu'il patiente.
       d · L'APP SORT D'UN SILENCE (dix minutes sans passe, ou la page vient de naître) : le pouls
           arrive avant les fichiers de nuit. Rien ne se ferme pendant `arrivee` (75 s, la fenêtre du
           19 nov.), ou jusqu'à ce qu'une rafale de fichiers de nuit soit rangée depuis ce réveil.
       b · LEVÉ DEPUIS UNE HEURE, SUR DES FAITS D'APRÈS LE RÉVEIL. Le pouls d'après le réveil lu ne
           doit plus être un pouls de nuit (l'idiome du 12 oct., `POULS_RENDORMI` : vingt minutes,
           dix mesures, médiane à 5 bpm ou moins de celle de la fin de nuit, sans un pas) : l'heure
           se compte depuis la fin du DERNIER pouls de nuit. Et il faut une preuve qu'on est debout :
           des pas, le téléphone déverrouillé, ou un pouls éveillé qui dure. Bracelet ôté ou déchargé
           à 3 h sans pas ni téléphone : aucun fait, on ne ferme pas.
       c · LE BRACELET A LIVRÉ JUSQU'AU RÉVEIL : son dernier morceau est fermé, finit à `proche`
           minutes au plus du réveil lu, et le pouls n'a pas redormi derrière. Sinon on lui DEMANDE sa
           nuit (`relireMemoire`, `nuit: true` : il l'écrit et le lien se rouvre, 15 à 20 s) et on
           attend `arrivee` au plus — trois demandes par nuit, quinze minutes entre deux ; un
           bracelet qui ne répond pas ne retient donc rien au-delà.
       a · LA NUIT EST RELUE DE FORCE avec tout ce qui est arrivé juste avant de dire oui ; si elle
           change, b et c sont rejugés sur la nuit relue.
     Bancs : tests/test-fermeture-auto-filtres.js. */
  var FERMETURE_AUTO = { leve: AUTO_APRES_REVEIL_MIN, silence: 10, arrivee: ATTENTE_FICHIER_NUIT_MS, rafale: 3000,
                         proche: 30, suite: 120, milieu: 240, retour: 300000, demandes: 3, demandeVie: DEVERROUILLAGE_ECART_MS, eveilMesures: 20, nuitAvance: 90, nuitDefaut: 300, marcheSur: 60, marcheMin: 40,
                         frais: 10000, ote: 20 };
  var CLE_FERMETURE_DEMANDE = 'nuitFermetureDemande_';
  var faPasse = null, faReveil = null, faFichierA = 0, faT = null, faVu = null;
  var faDemandeA = 0, faFraisA = 0, faFraisDe = 0, faErreur = null, faRetenueDite = null, faSig = null, faNeufA = 0, faConnuA = 0, faConnuDe = 0, COUPURE_NEUF_MS = 120000;
  window.flNuitFermetureAutoReglages = FERMETURE_AUTO;
  /* P2 (contrôle du 16 déc.) — UNE RELECTURE PÉRIMÉE NE PROUVE RIEN. Sur un lien déjà ouvert la mémoire du bracelet est
     figée : le natif peut rendre le même fichier de nuit avec « reçu = maintenant ». Seule compte une lecture
     POSTÉRIEURE À UNE DEMANDE que ce moteur a faite et horodatée (`demanderLaNuitAuBracelet`) : le lien a été vu
     rouvert depuis la demande, ou dix secondes au moins ont passé (le fichier neuf met 15 à 20 s). */
  /* … ou un fichier au CONTENU NEUF (un morceau né, allongé ou devenu « valide ») reçu juste après une coupure du lien :
     le bracelet n'écrit que sur demande, et le natif ne rouvre le lien que pour une demande (déverrouillage, app
     ouverte) — une relecture figée, elle, rend le même contenu. */
  function signatureMorceaux(K) {
    var l = [];
    try {
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null, wv = null;
      try { if (m0 != null && !isNaN(m0) && typeof flCleLocaleDe === 'function') wv = jourLu(flCleLocaleDe(m0 - 43200000, null)); } catch (e) {}
      [jourLu(K), wv].forEach(function (j) {
        if (!j) return;
        [j.nuitFitcare].concat(Array.isArray(j.siestesFitcare) ? j.siestesFitcare : []).forEach(function (x) {
          if (x && +x.debut > 0) l.push(Math.round(+x.debut / 60) + ':' + Math.round((+x.fin || 0) / 60) + ':' + (Array.isArray(x.hypno) ? x.hypno.length : 0) + ':' + (x.valide === false ? 'o' : 'v'));
        });
      });
    } catch (e) {}
    return l.sort().filter(function (x, i) { return !i || x !== l[i - 1]; }).join('|');   /* 17 déc. — le même morceau rangé dans deux cases n'est pas un contenu neuf */
  }
  function noterFichierDeNuit(t) {
    faFichierA = t;
    var neuf = false;
    try {
      var sg = signatureMorceaux(tk(0));
      neuf = faSig != null && sg !== faSig;
      if (faSig != null && sg !== faSig && coupureVueA > 0 && coupureVueA <= t && t - coupureVueA <= COUPURE_NEUF_MS) faNeufA = t;
      faSig = sg;
    } catch (e) {}
    /* 17 déc. 2026 — les dix secondes ne suffisent plus seules : sans coupure du lien, la mémoire est figée, et un morceau
       DÉJÀ CONNU rendu 45 s après la demande passait pour la réponse (nuit fermée à 07:00 sur 04:30 → 06:52, elle
       dormait). Sans coupure vue, il faut un contenu neuf — OU soixante-quinze secondes sans rien de neuf après lui : en
       fond, le natif ne dit jamais à la page que le lien s'est coupé, et un bracelet qui n'a rien à ajouter y redonne les
       mêmes morceaux (sans cela la nuit attendait 11 h). Banc : tests/test-nuit-messages-desordre.js. */
    if (faDemandeA > 0 && t >= faDemandeA
        && ((neuf && t - faDemandeA >= FERMETURE_AUTO.frais) || (coupureVueA >= faDemandeA && coupureVueA <= t && retourVuA >= coupureVueA))) { faFraisA = t; faFraisDe = faDemandeA; }
    else if (faDemandeA > 0 && t - faDemandeA >= FERMETURE_AUTO.frais && faConnuDe !== faDemandeA) { faConnuA = t; faConnuDe = faDemandeA; }
  }
  /* Le bracelet a-t-il été relu après une demande faite à `depuis` ou plus tard ? Rend l'heure de cette demande, ou 0.
     Relu, c'est un fichier de nuit reçu après elle — ou RIEN DE NEUF : un bracelet dont tous les morceaux sont déjà
     « valides » ne renvoie rien. On le sait quand le lien a été vu coupé après la demande (le natif l'a rouvert pour
     elle), qu'il est REVENU (`retourVuA`), et que soixante-quinze secondes ont passé DEPUIS CE RETOUR sans fichier
     (`FERMETURE_AUTO.arrivee` ; le fichier neuf en met 15 à 20). Un lien coupé qui ne revient pas ne dit rien.
     17 déc. 2026 — on comptait trente secondes depuis la COUPURE : un lien long à revenir passait pour « relu, rien de
     neuf » à la seconde de son retour, et le fond fermait à 07:01 la nuit d'une personne qui dormait jusqu'à 07:56
     (banc des messages dans le désordre, tests/test-nuit-messages-desordre.js). */
  function reluApresDemande(depuis, now) {
    if (faFraisA > 0 && faFraisDe >= depuis) return faFraisDe;
    if (faNeufA > 0 && faNeufA >= depuis) return faNeufA;
    if (faConnuA > 0 && faConnuDe >= depuis && now - faConnuA >= FERMETURE_AUTO.arrivee
        && !(coupureVueA >= faConnuDe && (retourVuA < coupureVueA || now - retourVuA < FERMETURE_AUTO.arrivee))) return faConnuDe;   /* lien vu coupé : on compte depuis son retour */
    if (faDemandeA > 0 && faDemandeA >= depuis && coupureVueA >= faDemandeA && retourVuA >= coupureVueA
        && now - retourVuA >= FERMETURE_AUTO.arrivee) return faDemandeA;
    return 0;
  }
  /* Des morceaux déjà connus viennent d'être rendus pour la demande en cours : le temps qui reste avant qu'ils ne vaillent réponse. */
  function attenteConnu(depuis, now) {
    var reste = (faConnuA > 0 && faConnuDe >= depuis) ? FERMETURE_AUTO.arrivee - (now - faConnuA) : 0;
    return reste > 0 ? reste : 0;
  }
  window.flNuitFichierRecu = function (t) { noterFichierDeNuit(+t || Date.now()); };
  /* Chaque passe du pont dit qu'on est là. Dix minutes sans elle, ou aucune encore : l'app sort d'un silence. */
  function noterLaPasse(K, now) {
    var prec = faPasse;
    faPasse = { K: K, t: now };
    if (faSig == null) faSig = signatureMorceaux(K);   /* ce que le bracelet avait rendu avant ce lancement : la mesure d'un contenu neuf */
    if (!prec || prec.K !== K || now < prec.t || now - prec.t >= FERMETURE_AUTO.silence * 60000) faReveil = { K: K, t: now };
  }
  function jourFitcareOuVeille(K) {
    try {
      if (jourFitcare(K)) return true;
      var w = DB.get('watch_' + K, null) || {}, mq = String(w.marque || '');
      if (mq && mq !== 'standard') return false;
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0) || typeof flCleLocaleDe !== 'function') return false;
      var wv = DB.get('watch_' + flCleLocaleDe(m0 - 43200000, null), null);
      return /fitcare/.test(String((wv && wv.marque) || ''));
    } catch (e) { return false; }
  }
  function jourLu(K) {
    var w = null;
    try { w = (typeof window.watchOf === 'function') ? window.watchOf(K) : null; } catch (e) {}
    return w || DB.get('watch_' + K, null) || {};
  }
  /* Les faits d'après le réveil lu : jusqu'où le pouls est resté un pouls de nuit, et la preuve qu'on est debout. */
  function faitsApresReveil(K, n, now) {
    var R = +n.sleepEnd, out = { depuis: R, redormi: null, preuve: null, preuveR: null, ote: null, plancher: null };
    var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
    if (m0 == null || isNaN(m0)) return out;
    var W = Math.round((R - m0) / 60000), N = Math.min(1439, Math.floor((now - m0) / 60000));
    var fc = {}, pas = {}, tel = {}, x, i;
    function verser(k, decal) {
      var w = jourLu(k);
      try { if (w && typeof window.flJourVu === 'function') w = window.flJourVu(k, w) || w; } catch (e) {}
      var hr = Array.isArray(w.hr) ? w.hr : [];
      for (var j = 0; j < hr.length; j++) if (hr[j] && hr[j][0] != null && +hr[j][1] > 0) fc[+hr[j][0] + decal] = +hr[j][1];
    }
    verser(K, 0);
    try { if (W < POULS_RENDORMI.horizon && typeof flCleLocaleDe === 'function') verser(flCleLocaleDe(m0 - 43200000, null), -1440); } catch (e) {}
    try {
      var sa = DB.get('sante_' + K, null) || {}, pb = Array.isArray(sa.pas) ? sa.pas : [];
      for (i = 0; i < pb.length; i++) if (pb[i] && pb[i][0] != null && +pb[i][1] > 0) for (x = 0; x < 5; x++) pas[+pb[i][0] + x] = 1;
    } catch (e) {}
    /* P1 — le téléphone déverrouillé vaut les pas : une personne qui s'en sert ne dort pas, la fenêtre « pouls de nuit » casse */
    try {
      var evT = jourLu(K).verrou;
      (Array.isArray(evT) ? evT : []).forEach(function (e) { if (e && e[1] === 1 && e[0] * 1000 > R && e[0] * 1000 <= now) tel[Math.floor((e[0] * 1000 - m0) / 60000)] = 1; });
    } catch (e) {}
    function mediane(a) { a = a.slice().sort(function (p, q) { return p - q; }); var k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; }
    var debut = Math.max(Math.round((+n.sleepStart - m0) / 60000), W - POULS_RENDORMI.horizon), nuit = [];
    for (i = debut; i < W; i++) if (fc[i] != null) nuit.push(fc[i]);
    var S = W;
    if (nuit.length >= 20) {
      out.plancher = mediane(nuit);
      var seuil = out.plancher + POULS_RENDORMI.margeSommeil, F = POULS_RENDORMI.dureeMin;
      for (var t = W + F; t <= N; t++) {
        var f = [], marche = false;
        for (i = t - F + 1; i <= t; i++) { if (fc[i] != null) f.push(fc[i]); if (pas[i] || tel[i]) marche = true; }
        if (!marche && f.length >= POULS_RENDORMI.mesuresMin && mediane(f) <= seuil) {
          if (!out.redormi) out.redormi = [t - F + 1, t];
          if (S !== t - 1 || out.calmeDepuis == null) out.calmeDepuis = m0 + (t - (F >> 1)) * 60000;   /* début de la plage calme en cours (la fenêtre bascule à mi-chemin) */
          S = t; out.redormi[1] = t;
        }
      }
    }
    out.depuis = m0 + S * 60000;
    out.marche = 0;                      /* minutes de marche dans la dernière heure (les pas de l'iPhone, par tranches de 5 min) */
    for (i = Math.max(S + 1, N - FERMETURE_AUTO.marcheSur + 1); i <= N; i++) if (pas[i]) out.marche++;
    for (i = S + 1; i <= N && !out.preuve; i++) if (pas[i]) out.preuve = 'des pas';
    for (i = S + 1; i <= N && !out.preuve; i++) if (tel[i]) out.preuve = 'le téléphone déverrouillé';
    /* la même preuve comptée depuis le réveil lu : elle sert quand le bracelet, relu, dément le pouls calme (P1) */
    for (i = W + 1; i <= N && !out.preuveR; i++) if (pas[i]) out.preuveR = 'des pas';
    for (i = W; i <= N && !out.preuveR; i++) if (tel[i]) out.preuveR = 'le téléphone déverrouillé';
    /* P3 — le bracelet ÔTÉ AU RÉVEIL : il mesurait encore au réveil lu, et plus rien depuis vingt minutes */
    var der = null;
    for (i = N; i >= W - 5 && der == null; i--) if (fc[i] != null) der = i;
    if (der != null && nuit.length >= 20 && N - der >= FERMETURE_AUTO.ote) out.ote = m0 + der * 60000;
    out.porte = (der != null && N - der < FERMETURE_AUTO.ote);   /* le bracelet mesure encore : il est au poignet */
    if (!out.preuve && out.plancher != null) {
      var e60 = [];
      for (i = Math.max(S + 1, N - FERMETURE_AUTO.leve + 1); i <= N; i++) if (fc[i] != null) e60.push(fc[i]);
      if (e60.length >= FERMETURE_AUTO.eveilMesures && mediane(e60) > out.plancher + POULS_RENDORMI.margeSommeil) out.preuve = 'un pouls éveillé qui dure';
    }
    return out;
  }
  /* Le dernier morceau que le bracelet a rendu pour cette nuit (ceux qui la touchent, ou nés dans les 2 h qui la suivent). */
  function dernierMorceau(K, n) {
    var d = null, ap = null, lu = 0, tard = false, tardFin = 0;
    try {
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null, wv = null;
      try { if (m0 != null && !isNaN(m0) && +n.sleepStart < m0 && typeof flCleLocaleDe === 'function') wv = jourLu(flCleLocaleDe(m0 - 43200000, null)); } catch (e) {}
      [jourLu(K), wv].forEach(function (j) {
        if (!j) return;
        [j.nuitFitcare].concat(Array.isArray(j.siestesFitcare) ? j.siestesFitcare : []).forEach(function (x) {
          if (!x || !(+x.debut > 0)) return;
          var a = +x.debut * 1000, b = Math.max(a + ((Array.isArray(x.hypno) ? x.hypno.length : 0) * 60000), (+x.fin > +x.debut) ? +x.fin * 1000 : 0);
          if (!(b > a) || b <= +n.sleepStart) return;
          /* un morceau qui COMMENCE après le réveil lu : le bracelet dit qu'elle s'est rendormie (c'est lui qui décide des endormissements) */
          /* P4 — né plus de 2 h après le réveil lu : une sieste de jour, pas la suite de cette nuit (ni rendormissement, ni morceau) */
          if (a > +n.sleepEnd + FERMETURE_AUTO.suite * 60000) { if (x.valide === false) tard = true; else if (b > tardFin && a <= +n.sleepEnd + FERMETURE_AUTO.milieu * 60000) tardFin = b; return; }   /* … mais s'il est EN COURS, elle dort en ce moment (`dortPlusTard`) */
          if (a >= +n.sleepEnd) { if (!ap || b > ap.fin) ap = { debut: a, fin: b, ouvert: x.valide === false }; }
          if (+x.recu > 0 && +x.recu * 1000 > lu) lu = +x.recu * 1000;
          if (!d || b > d.fin) d = { fin: b, ouvert: x.valide === false };
        });
      });
    } catch (e) {}
    if (d) { d.apres = ap; d.lu = lu; d.dortPlusTard = tard; d.tardFin = tardFin; }
    return d;
  }
  function armerFermeture(dans) {
    if (faT || !(dans > 0)) return;
    try {
      faT = setTimeout(function () {
        faT = null;
        try { window.flNuitPasse('REPRISE'); } catch (e) {}
      }, Math.max(2000, Math.min(dans + 500, 20 * 60000)));
    } catch (e) { faT = null; }
  }
  /* Demande sa nuit au bracelet si son dernier morceau ne va pas jusqu'au réveil. Rend l'état de la demande. */
  function demandeDeFermeture(K, now, pourquoi, lecture, R) {
    var dm = null;
    try { dm = DB.get(CLE_FERMETURE_DEMANDE + K, null); } catch (e) {}
    /* le compte des trois demandes repart quand la nuit lue a AVANCÉ depuis la dernière (le bracelet a répondu : elle
       dormait encore) — trois demandes restées sans effet, pas trois demandes par nuit de dix heures */
    if (dm && +R > 0 && +dm.r > 0 && +R - +dm.r >= FERMETURE_AUTO.proche * 60000) dm = { t: dm.t, n: 0, r: dm.r, ecran: dm.ecran };
    var fraiche = !!(dm && +dm.t > 0 && now - dm.t >= 0 && now - dm.t < FERMETURE_AUTO.demandeVie);
    if (fraiche) return { t: +dm.t, ecoule: now - dm.t };
    /* 17 déc. 2026 — LES TROIS DEMANDES PARTIES EN FOND : le natif n'y dit pas à la page que le lien s'est rouvert, un bracelet
       qui redonne les mêmes morceaux y passe pour muet, et la nuit attendait 11 h. L'app ouverte depuis en redonne UNE, une
       seule par jour : à l'écran, le lien se voit (avocat du diable, 17 déc.). */
    if (dm && (+dm.n || 0) >= FERMETURE_AUTO.demandes && !dm.ecran && visibleDepuis > +dm.t) dm = { t: dm.t, n: FERMETURE_AUTO.demandes - 1, r: dm.r, ecran: true };
    if (dm && (+dm.n || 0) >= FERMETURE_AUTO.demandes) return { epuisee: true };
    if (lecture) return null;
    dm = { t: now, n: ((dm && +dm.n) || 0) + 1, r: (+R > 0) ? +R : ((dm && dm.r) || null), ecran: !!(dm && dm.ecran) };
    try { DB.set(CLE_FERMETURE_DEMANDE + K, dm); } catch (e) {}
    fichierDemandeA = 0;
    demanderLaNuitAuBracelet(now, pourquoi + ' (demande ' + dm.n + '/' + FERMETURE_AUTO.demandes + ')');
    return { t: now, ecoule: 0 };
  }
  function hmDe(t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  /* `lecture` : l'écran demande (aucune relecture, aucune demande au bracelet, aucune minuterie). */
  function fermetureAutoRetenue(K, now, lecture) {
    try {
      if (K !== tk(0) || !jourFitcareOuVeille(K)) return null;
      var n = jourLu(K).night;
      if (!n || n.source === 'manuel') return null;
      if (!lecture && faVu && faVu.K === K && faVu.t === now) return faVu.r;
      if (!lecture && (!faPasse || faPasse.K !== K)) noterLaPasse(K, now);   /* appelée hors d'une passe : c'est elle, le premier signe */
      var r = jugerLaFermeture(K, now, n, lecture, false);
      if (!lecture) {
        faVu = { K: K, t: now, r: r };
        if (r && r.dans) armerFermeture(r.dans);
      }
      return r;
    } catch (e) {
      /* P5 — une exception ici ne retient rien (le fond ferme comme avant les filtres), mais elle se DIT : une fois par message */
      try {
        var msgE = String((e && e.message) || e);
        if (!lecture && faErreur !== K + '|' + msgE) { faErreur = K + '|' + msgE; var recE = lire(K); tracer(recE ? recE.id : null, 'auto close filter error', AUTO, recE ? recE.etat : null, msgE); }
      } catch (e2) {}
      return null;
    }
  }
  window.flNuitFermetureAutoErreur = function () { return faErreur; };
  /* I4 (contrôle du 16 déc.) — LE BRACELET A FINI DE LIVRER, ON LE SAIT : relu après une demande faite une heure au moins
     après le réveil lu, il a rendu son dernier morceau FERMÉ (« valide », il ne le dit qu'après le réveil), qui finit au
     réveil lu, sans rien d'autre en cours, et la rafale de fichiers est passée. La fenêtre d'observation de deux
     minutes n'a plus rien à établir : la personne qui ouvre l'app n'attend pas trois minutes sa nuit. Rend l'heure de
     la relecture, 0 sinon. */
  function braceletARenduSaNuit(K, now) {
    try {
      if (K !== tk(0) || !jourFitcareOuVeille(K)) return 0;
      var n = jourLu(K).night, F = FERMETURE_AUTO;
      if (!n || n.source === 'manuel' || !(+n.sleepEnd > 0) || now - +n.sleepEnd < F.leve * 60000) return 0;
      var d = dernierMorceau(K, n);
      if (!d || d.ouvert || d.apres || d.dortPlusTard || Math.abs(d.fin - +n.sleepEnd) > F.proche * 60000) return 0;
      var lu = reluApresDemande(+n.sleepEnd + F.leve * 60000, now);
      if (!(lu > 0) || now - faFichierA < F.rafale) return 0;
      return lu;
    } catch (e) { return 0; }
  }
  /* La pleine nuit du jour K : de la veille au soir jusqu'à l'heure de réveil du profil moins 90 min (05:00 sans profil). */
  function pleineNuit(K, now) {
    try {
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0)) return null;
      var rp = reveilProfilMin();
      var fin = m0 + ((rp != null) ? Math.max(0, rp - FERMETURE_AUTO.nuitAvance) : FERMETURE_AUTO.nuitDefaut) * 60000;
      return (now < fin) ? { fin: fin } : null;
    } catch (e) { return null; }
  }
  function jugerLaFermeture(K, now, n, lecture, relue) {
    var F = FERMETURE_AUTO, H = F.leve * 60000;
    /* d · l'app sort d'un silence : les fichiers de nuit du bracelet arrivent après le pouls */
    if (!faReveil || faReveil.K !== K)
      return { filtre: 'silence', raison: 'l\'app sort d\'un silence — on laisse arriver les fichiers de nuit du bracelet avant de juger' };
    var depuisReveilApp = now - faReveil.t;
    if (depuisReveilApp < F.arrivee && !(reluApresDemande(faReveil.t, now) && now - faFichierA >= F.rafale)) {   /* P2 : une rafale d'APRÈS une demande */
      /* … et cette demande, on la fait tout de suite quand le réveil lu a déjà une heure : la personne qui ouvre l'app
         levée depuis longtemps n'attend pas deux tours (75 s de silence, puis 75 s de bracelet) */
      if (!lecture && +n.sleepEnd > 0 && now - +n.sleepEnd >= H)
        demandeDeFermeture(K, now, 'fermeture automatique : l\'app sort d\'un silence, réveil lu à ' + hmDe(+n.sleepEnd), false, +n.sleepEnd);
      return { filtre: 'silence', dans: F.arrivee - depuisReveilApp,
               raison: 'l\'app sort d\'un silence (' + hmDe(faReveil.t) + ') — on laisse arriver les fichiers de nuit du bracelet avant de juger' };
    }
    /* b · levé depuis une heure, sur la nuit lue ET sur des faits d'après le réveil */
    var R = +n.sleepEnd;
    if (!(R > 0)) return { filtre: 'leve', raison: 'fin de nuit inconnue — on ne ferme pas seul' };
    if (now - R < H)
      return { filtre: 'leve', dans: H - (now - R), raison: 'réveil lu à ' + hmDe(R) + ' — le fond attend une heure levé, le geste reste proposé' };
    var f = faitsApresReveil(K, n, now);
    /* le bracelet d'abord : un morceau né après le réveil lu est un rendormissement (le pouls endormi n'est qu'un appui) */
    var d = dernierMorceau(K, n);
    if (d && d.apres && d.apres.fin <= now + 60000) {
      if (d.apres.ouvert)
        return { filtre: 'leve', dans: 10 * 60000, raison: 'le bracelet écrit un nouveau sommeil depuis ' + hmDe(d.apres.debut) + ', après le réveil lu (' + hmDe(R) + ') — on ne ferme pas seul' };
      if (now - d.apres.fin < H)
        return { filtre: 'leve', dans: H - (now - d.apres.fin),
                 raison: 'le bracelet a écrit un nouveau sommeil de ' + hmDe(d.apres.debut) + ' à ' + hmDe(d.apres.fin) + ', après le réveil lu (' + hmDe(R) + ') — le fond attend une heure levé' };
      if (d.apres.fin > f.depuis) f.depuis = d.apres.fin;
    }
    /* 17 déc. 2026 — un sommeil du bracelet né plus de 2 h après le réveil lu n'est pas la suite de cette nuit (P4), mais s'il
       a fini il y a moins d'une heure, la personne n'est pas levée depuis une heure — et le morceau du MILIEU est peut-être
       encore en route : lue avec ses morceaux 1 et 3, la nuit se fermait sur 04:30 (tests/test-nuit-messages-desordre.js).
       Né plus de quatre heures après (`milieu`) : c'est un autre sommeil (l'avion, 23:00 → 04:00 puis 10:00 → 15:00), il ne retient rien.
       Et une sieste du matin ne fait pas attendre une heure : le bracelet relu après elle, plus aucun fichier depuis 75 s, il
       ne manque rien — on juge. Sauf lien coupé depuis ce fichier et pas revenu depuis 75 s : une lecture est en route. */
    if (d && d.tardFin && d.tardFin <= now + 60000 && now - d.tardFin < H
        && !(reluApresDemande(d.tardFin, now) && now - faFichierA >= F.arrivee
             && !(coupureVueA > faFichierA && (retourVuA < coupureVueA || now - retourVuA < F.arrivee)))) {
      if (!lecture) demandeDeFermeture(K, now, 'fermeture automatique : un sommeil fini à ' + hmDe(d.tardFin) + ', manque-t-il un morceau ?', false, R);
      return { filtre: 'leve', dans: Math.min(H - (now - d.tardFin), F.arrivee), raison: 'le bracelet a écrit un sommeil fini à ' + hmDe(d.tardFin) + ' — sa nuit lui est redemandée, le fond attend qu\'elle soit entière' };
    }
    var pn = pleineNuit(K, now);
    /* P1 (contrôle du 16 déc.) — LE POULS CALME SEUL NE RETIENT PLUS SANS FIN. Une personne calme au réveil (au lit,
       immobile) garde un pouls de nuit : le fond attendait deux à quatre heures. C'est le bracelet qui décide des
       endormissements, le pouls n'est qu'un appui : dès qu'une heure a passé depuis le réveil lu et qu'on n'est
       plus en pleine nuit, on DEMANDE sa nuit au bracelet. Relu après cette demande, s'il n'a écrit aucun sommeil
       né après le réveil lu et que son dernier morceau, FERMÉ (« valide oui » : il ne le dit qu'après le réveil),
       finit à ce réveil, le pouls calme ne compte plus (quinze
       minutes, la vie d'une demande) ; et ce bracelet PORTÉ (il mesure encore) qui n'écrit aucun sommeil depuis
       une heure est lui-même le fait qui dit qu'elle ne dort pas, faute de pas ou de téléphone. S'il ne répond
       pas, ou les trois demandes de la nuit épuisées : comme avant, le pouls retient et le filet du jour reste
       le plafond. */
    if (now - f.depuis < H && f.depuis > R) {
      /* … mais le bracelet met jusqu'à une demi-heure à écrire un sommeil qui commence : il ne dément qu'un calme qui dure
         depuis `proche` minutes quand on l'interroge (éveillée 40 min puis rendormie depuis 12 : il ne le sait pas encore).
         Et un morceau EN COURS né plus de 2 h après le réveil (un second sommeil, hors de cette nuit) ne dément rien : elle
         dort en ce moment, on ne ferme pas pendant ce sommeil-là non plus. */
      var mur = Math.max(R + H, (f.calmeDepuis || R) + F.proche * 60000);
      var dementi = function () { return !!(d && !d.ouvert && !d.apres && !d.dortPlusTard && Math.abs(d.fin - R) <= F.proche * 60000 && now - reluApresDemande(mur, now) < F.demandeVie); };
      var calme = { filtre: 'leve', dans: H - (now - f.depuis),
                    raison: 'le pouls était encore un pouls de nuit à ' + hmDe(f.depuis) + ', après le réveil lu (' + hmDe(R)
                            + ') — la personne dort peut-être encore, le fond attend une heure levé' };
      if (!dementi()) {
        if ((!f.preuveR && !f.porte) || (pn && !(f.marche >= F.marcheMin))) return calme;
        if (now < mur) { calme.dans = Math.min(calme.dans, mur - now); return calme; }
        var dmP = demandeDeFermeture(K, now, 'fermeture automatique : pouls calme depuis le réveil lu (' + hmDe(R) + '), le bracelet a-t-il écrit un nouveau sommeil ?', lecture, R);
        if (dmP && !dmP.epuisee && dmP.ecoule < F.arrivee) {
          calme.dans = F.arrivee - dmP.ecoule; calme.raison += ' ; sa nuit est demandée au bracelet, lui seul dit un rendormissement';
          return calme;
        }
        if (dmP && !dmP.epuisee) calme.dans = Math.min(calme.dans, Math.max(2000, F.demandeVie - dmP.ecoule));
        if (attenteConnu(mur, now)) calme.dans = Math.min(calme.dans, attenteConnu(mur, now));
        return calme;
      }
      f.depuis = R; f.redormi = null;
      f.preuve = f.preuveR || (f.porte ? 'le bracelet, porté et relu après ' + hmDe(reluApresDemande(mur, now)) + ', n\'a écrit aucun sommeil depuis le réveil' : null);
    }
    if (now - f.depuis < H)
      return { filtre: 'leve', dans: H - (now - f.depuis),
               raison: 'le pouls était encore un pouls de nuit à ' + hmDe(f.depuis) + ', après le réveil lu (' + hmDe(R)
                       + ') — la personne dort peut-être encore, le fond attend une heure levé' };
    /* P3 — LE BRACELET ÔTÉ AU RÉVEIL (douche, charge) EST UN FAIT DE LEVER : il mesurait encore au réveil lu, plus rien
       depuis vingt minutes, et il s'est tu hors de la pleine nuit (ôté ou déchargé à 3 h : aucun fait, comme avant).
       Encore faut-il que ce silence soit le sien et non un relevé pas encore arrivé : le bracelet est relu après une
       demande faite passé ces vingt minutes. */
    if (!f.preuve && f.ote && !pleineNuit(K, f.ote)) {
      var oteA = f.ote + F.ote * 60000;
      if (!reluApresDemande(oteA, now)) {
        var dmO = demandeDeFermeture(K, now, 'fermeture automatique : plus de pouls depuis ' + hmDe(f.ote) + ', le bracelet est-il ôté ?', lecture, R);
        if (!dmO || (!dmO.epuisee && dmO.ecoule < F.arrivee) || attenteConnu(oteA, now))
          return { filtre: 'leve', dans: attenteConnu(oteA, now) || (dmO ? F.arrivee - dmO.ecoule : undefined),
                   raison: 'plus de pouls depuis ' + hmDe(f.ote) + ' — sa nuit est demandée au bracelet pour savoir s\'il a été ôté au réveil' };
      }
      if (reluApresDemande(oteA, now)) f.preuve = 'le bracelet ôté au réveil (plus de pouls depuis ' + hmDe(f.ote) + ')';
    }
    if (!f.preuve)
      return { filtre: 'leve', raison: 'aucun fait depuis ' + hmDe(f.depuis) + ' ne dit que la personne est levée (ni pas, ni téléphone, ni pouls éveillé) — on ne ferme pas seul' };
    /* b bis · EN PLEINE NUIT (Dino, 16 déc. : « un éveil de 2 h suivi d'un rendormissement reste UNE nuit, avec son
       trait jaune »). Deux heures d'insomnie au lit, téléphone en main : « levé depuis une heure » y est vrai. Avant
       l'heure de réveil du profil moins 90 min (avant 05:00 faute de profil), le fond ne ferme que sur un lever
       franc : de la marche sur l'essentiel de la dernière heure (40 min sur 60). Le téléphone et le pouls éveillé
       n'y suffisent pas. Le geste, lui, ferme à toute heure (un avion à 4 h). */
    if (pn && !(f.marche >= F.marcheMin))
      return { filtre: 'nuit', dans: pn.fin - now,
               raison: 'en pleine nuit (avant ' + hmDe(pn.fin) + ') le fond ne ferme que sur une vraie heure de marche (' + (f.marche || 0)
                       + ' min sur 60) — un éveil suivi d\'un rendormissement reste une seule nuit, le geste reste proposé' };
    /* c · le bracelet a livré jusqu'au réveil — sinon on lui demande sa nuit, attente bornée */
    /* … et un nouveau morceau n'est visible qu'après une DEMANDE (objet 96 + nouvelle connexion) : la dernière lecture
       du bracelet doit être postérieure au lever + une heure, sinon on ne sait pas s'il a écrit un rendormissement. */
    var vuApres = !!(d && reluApresDemande(f.depuis + H, now));   /* P2 : relu après une DEMANDE horodatée — le « reçu » d'un morceau ne prouve rien (relecture figée) */
    var livre = !!(d && !d.ouvert && Math.abs(d.fin - R) <= F.proche * 60000 && !f.redormi && vuApres);
    if (!livre) {
      var quoi = !d ? 'le bracelet n\'a rendu aucun morceau de cette nuit'
               : ((!d.ouvert && Math.abs(d.fin - R) <= F.proche * 60000 && !f.redormi) ? 'le bracelet n\'a pas été relu après une demande depuis une heure levé — un rendormissement n\'y serait pas encore visible'
               : (d.ouvert ? 'le dernier morceau du bracelet est encore ouvert (' + hmDe(d.fin) + ')'
               : (f.redormi ? 'le pouls a redormi après le dernier morceau du bracelet (' + hmDe(d.fin) + ')'
               : 'le dernier morceau du bracelet finit à ' + hmDe(d.fin) + ', loin du réveil lu (' + hmDe(R) + ')')));
      var dm = demandeDeFermeture(K, now, 'fermeture automatique : ' + quoi, lecture, R);
      if (!dm) return { filtre: 'bracelet', raison: quoi + ' — sa nuit lui sera demandée avant de fermer' };
      /* 17 déc. 2026 — le lien coupé pour cette demande n'est pas revenu, ou depuis moins de 75 s : la réponse est en route
         (revenu après 108 s, la nuit se fermait sur 05:00). Cinq minutes au plus par demande. */
      if (!dm.epuisee && dm.ecoule >= F.arrivee && dm.ecoule < F.retour && coupureVueA >= dm.t && !vuApres
          && (retourVuA < coupureVueA || now - retourVuA < F.arrivee))
        return { filtre: 'bracelet', dans: 15000, raison: quoi + ' — le lien du bracelet se rouvre, sa nuit est en route (5 min au plus)' };
      if (attenteConnu(f.depuis + H, now))
        return { filtre: 'bracelet', dans: attenteConnu(f.depuis + H, now), raison: quoi + ' — il redonne des morceaux déjà connus, on laisse arriver la suite (' + Math.round(F.arrivee / 1000) + ' s)' };
      if (!dm.epuisee && dm.ecoule < F.arrivee)
        return { filtre: 'bracelet', dans: F.arrivee - dm.ecoule,
                 raison: quoi + ' — sa nuit lui est demandée, on l\'attend avant de fermer (' + Math.round(F.arrivee / 1000) + ' s au plus)' };
    }
    /* a · la nuit relue avec tout ce qui est arrivé, juste avant de dire oui */
    if (!lecture && !relue) {
      var sig = function (z) { return z ? [z.sleepStart, z.sleepEnd, z.sleepMin, z.entrees].join('|') : ''; }, av = sig(n);
      try {
        if (typeof window.flNuitRecouper === 'function')
          window.flNuitRecouper(K, (typeof window.flNuitBorneFin === 'function') ? window.flNuitBorneFin(K, now) : now, true);
      } catch (e) {}
      var n2 = jourLu(K).night;
      if (!n2) return { filtre: 'relue', raison: 'relue avec tout ce qui est arrivé, la nuit n\'est plus lisible — on ne ferme pas seul' };
      if (n2.source === 'manuel') return null;
      if (sig(n2) !== av) return jugerLaFermeture(K, now, n2, lecture, true);
    }
    return null;
  }
  /* Le filet du jour (`filetDuJour`) : même question que le filtre c, sans rien retenir. */
  function plafondDemande(K, now) {
    try {
      if (!jourFitcareOuVeille(K)) return;
      var n = jourLu(K).night;
      if (!n || n.source === 'manuel' || !(+n.sleepEnd > 0)) return;
      var d = dernierMorceau(K, n);
      if (d && !d.ouvert && Math.abs(d.fin - +n.sleepEnd) <= FERMETURE_AUTO.proche * 60000) return;
      demandeDeFermeture(K, now, 'filet du jour : le bracelet n\'a pas livré jusqu\'au réveil', false);
    } catch (e) {}
  }
  window.flNuitFermetureAuto = function (K, maintenant) { return fermetureAutoRetenue(K || tk(0), maintenant || Date.now(), true); };

  function armerRepriseFichier() {
    if (fichierRepriseT) return;
    try {
      fichierRepriseT = setTimeout(function () {
        fichierRepriseT = null;
        try { window.flNuitPasse('REPRISE'); } catch (e) {}
      }, 2000);
    } catch (e) { fichierRepriseT = null; }
  }
  var REPRISE_MS = [4000, 8000, 15000, 30000];
  var repriseRang = 0;
  function armerReprise() {
    if (repriseT) return;                       /* déjà armée : on ne repousse pas */
    var d = REPRISE_MS[Math.min(repriseRang, REPRISE_MS.length - 1)];
    repriseRang++;
    try {
      repriseT = setTimeout(function () {
        repriseT = null;
        try { window.flNuitPasse('REPRISE'); } catch (e) {}
      }, d);
    } catch (e) { repriseT = null; }
  }

  /* LE VERROU DE RÉENTRANCE, ET IL EST INDISPENSABLE. La publication finale
     pousse vers les écrans ; les écrans redemandent leur charge ; la charge
     repasse par ici. Sans ce drapeau, la finalisation s'appellerait elle-même
     au milieu de sa propre écriture. Il est en MÉMOIRE (pas sur le disque) :
     il ne protège qu'un appel dans un autre, jamais deux sessions — c'est
     `rec.etat` sur le disque qui tient l'unicité, et lui seul survit à une
     relance de l'app. */
  var enCours = false;

  window.flNuitFinaliser = function (K, cause, maintenant) {
    K = K || tk(0);
    cause = cause || AUTO;
    var now = maintenant || Date.now();
    var res = { ok: false, id: null, etat: null, attente: false, raison: null, publie: false };
    if (enCours) { res.raison = 'finalisation déjà en cours dans cet appel'; return res; }
    enCours = true;
    try {
      var rec = lire(K) || window.flNuitDetecter(K, now);
      if (!rec) { res.raison = 'aucune nuit du bracelet à finaliser'; return res; }
      res.id = rec.id;

      /* ── 1 · LE VERROU. Rejouer une finalisation ne recrée rien. ────────── */
      if (rec.etat === 'FINALIZED') {
        res.ok = true; res.etat = 'FINALIZED'; res.deja = true;
        res.raison = 'nuit déjà finalisée';
        return res;
      }
      /* 31 oct. 2026 — LE FOND REND LA MAIN tant que la mémoire du bracelet arrive ou que la nuit
         touche le bord de ce qu'elle a lu (voir `attenteDesDonnees`) : une finalisation automatique
         garée qui reprend ne scelle pas une demi-nuit. La session redevient « détectée » ; la
         décision repartira après la livraison. */
      if (cause === AUTO) {
        var attF = attenteDesDonnees(K, now) || fichierNuitAvantDeDecider(K, now);   /* 19 nov. 2026 — et le fichier de nuit entier */
        if (attF) {
          if (rec.etat === 'AUTO_FINALIZING') {
            rec.etat = 'DETECTED'; rec.cause = null; rec.tFinal0 = null; rec.raison = attF.raison;
            ecrire(K, rec);
            tracer(rec.id, 'finalization postponed', cause, rec.etat, attF.raison);
          }
          res.etat = rec.etat; res.attente = true; res.raison = attF.raison;
          return res;
        }
      }
      var courait = (rec.etat === 'FINALIZING' || rec.etat === 'AUTO_FINALIZING');
      /* P5 — une fermeture automatique que les filtres retiennent ne démarre pas pour être aussitôt reportée : ni
         session réécrite, ni « started » puis « postponed » au journal à chaque passe (même réponse que la décision,
         `fermetureAutoRetenue` ne juge qu'une fois par instant). */
      /* … sauf un jour Fitcare dont le moteur n'a pas encore ÉCRIT la nuit : la porte du 22 nov. (« le bracelet n'a pas
         encore confirmé cette nuit ») garde la parole et sa raison, comme avant (tests/test-nuit-sceau-hors-nuit.js). */
      var ecriteP5 = true;
      try {
        if (jourFitcare(K) && cause === AUTO) {
          var wP5 = (typeof window.watchOf === 'function') ? window.watchOf(K) : null;
          ecriteP5 = !!(wP5 && wP5.night && !wP5.night._est && wP5.night.sleepStart > 0 && wP5.night.sleepMin != null);
        }
      } catch (eP5) {}
      if (!courait && cause === AUTO && ecriteP5) {
        var faD = fermetureAutoRetenue(K, now);
        if (faD) { res.etat = rec.etat; res.attente = true; res.raison = faD.raison; return res; }
      }
      if (!courait) {
        rec.etat = (cause === USER) ? 'FINALIZING' : 'AUTO_FINALIZING';
        rec.cause = cause;
        rec.tFinal0 = now;
        rec.essais = 0;
        repriseRang = 0;      /* v2190 — une finalisation neuve regarde souvent d'abord */
        ecrire(K, rec);
        tracer(rec.id, 'sleep finalization started', cause, rec.etat, null);
      }
      rec.essais = (rec.essais || 0) + 1;
      res.etat = rec.etat;

      /* ── 1 ter · 17 nov. 2026 — LE GESTE DU MATIN ATTEND LA FIN DU DÉVERSEMENT ──
         Rejoué sur la nuit du 16 au 17 : « Traiter » à 09:40:36, journal fini 1,5 s après, 847
         mesures encore dans la file du pont — le sceau de la personne tombait sur 02:30 → 07:26 (la
         correction de 10:25 le réparait, 45 min d'écran faux). La finalisation par le geste reste
         garée (FINALIZING : l'écran de traitement) tant que `fileDuPont` dit que des mesures
         arrivent, DEUX MINUTES AU PLUS depuis le geste ; passé, on scelle ce qu'on a, comme avant.
         Le geste EN PLEINE NUIT (aperçu, `flNuitTraiterDeNuit`) ne change pas : il scelle ce qui est
         dormi. Bancs : tests/test-nuit-geste-fitcare.js § 4. */
      if (cause === USER && !provisoireOuverte(rec, now)) {
        var fpG = fileDuPont(now);
        if (fpG && rec.tFinal0 && (now - rec.tFinal0) < ATTENTE_FILE_GESTE_MS) {
          if (rec.raison !== fpG.raison) tracer(rec.id, 'finalization waits for the bridge', cause, rec.etat, fpG.raison);
          rec.raison = fpG.raison;
          ecrire(K, rec);
          res.attente = true; res.raison = fpG.raison;
          armerReprise();
          return res;
        }
        if (fpG) tracer(rec.id, 'parking timed out', cause, rec.etat,
                        'des mesures arrivent encore depuis ' + Math.round((now - rec.tFinal0) / 1000)
                        + ' s — on scelle ce qu\'on a plutôt que de faire attendre le geste');
      }

      /* ── 1 quater · 19 nov. 2026 — LE GESTE DU MATIN ATTEND LE FICHIER DE NUIT ENTIER DU BRACELET ──
         Voir le pavé de `fichierNuitAttendu`. La finalisation reste garée (FINALIZING : l'écran
         « Ta nuit arrive ») ; une passe revient toutes les deux secondes et à chaque fichier de
         nuit rangé. Le geste de nuit (aperçu) ne passe pas ici. */
      if (cause === USER && !provisoireOuverte(rec, now) && rec.tFinal0) {
        var fnA = fichierNuitAttendu(K, now, rec.tFinal0);
        if (fnA && !fnA.echu) {
          if (!rec.attendFichier) tracer(rec.id, 'finalization waits for the night file', cause, rec.etat, fnA.raison);
          rec.attendFichier = now;
          rec.raison = fnA.raison;
          ecrire(K, rec);
          res.attente = true; res.raison = fnA.raison;
          armerRepriseFichier();
          return res;
        }
        if (fnA && fnA.echu) tracer(rec.id, 'parking timed out', cause, rec.etat, fnA.raison);
        else if (rec.attendFichier) tracer(rec.id, 'night file complete', cause, rec.etat,
                                           'le fichier de nuit du bracelet couvre la nuit, ' + Math.round((now - rec.tFinal0) / 1000) + ' s après le geste');
        if (rec.attendFichier) { delete rec.attendFichier; ecrire(K, rec); }
      }

      /* ── 1 bis · LA MONTRE GARDE-T-ELLE ENCORE LA NUIT ? (12 oct. 2026) ──
         Voir le pavé de `livraisonDiffereeEnCours`. Le fond REND la main : la
         session redevient « détectée », la personne garde son « Traiter » au
         réveil, et la décision automatique repartira après la livraison. Une
         réouverture ou une promotion en cours se gare sans rien perdre ; son
         plafond de trois minutes se compte depuis la livraison. Le geste de la
         personne, lui, garde le plafond compté depuis son doigt. */
      var plafond = plafondAttente(K, cause);
      var garde = livraisonDiffereeEnCours(K, now);
      if (garde && cause !== FILET && !scelleeParLeFilet(rec) && !(cause === USER && rec.tFinal0 && (now - rec.tFinal0) >= plafond)) {
        if (garde.gardee && cause === AUTO && rec.etat === 'AUTO_FINALIZING') {
          rec.etat = 'DETECTED'; rec.cause = null; rec.tFinal0 = null;
          rec.raison = garde.raison;
          ecrire(K, rec);
          tracer(rec.id, 'finalization postponed', cause, rec.etat, garde.raison);
          res.etat = rec.etat; res.attente = true; res.raison = garde.raison;
          return res;
        }
        if (cause !== USER) rec.tFinal0 = now;
        if (rec.raison !== garde.raison)
          tracer(rec.id, 'finalization waits for the watch', cause, rec.etat, garde.raison);
        rec.raison = garde.raison;
        ecrire(K, rec);
        res.attente = true; res.raison = garde.raison;
        armerReprise();
        return res;
      }

      /* ── 2 · LA NUIT EST-ELLE JUGEABLE ? ──────────────────────────────── */
      var cyc = cycleDe(K);
      /* `RENDORMISSEMENT` vaut déclaration au même titre qu'un geste : la nuit
         a DÉJÀ changé, on ne va pas attendre quatre heures pour le dire. */
      /* `MESURE_ARRIVEE` vaut déclaration au même titre : la nuit du bracelet
         arrive COMPLÈTE, d'un bloc, avec son hypnogramme et ses intervalles —
         il n'y a rien à observer et rien à attendre. */
      /* 12 oct. 2026 — et la nuit GARDÉE que la montre vient de rendre : elle
         arrive entière, la personne est debout. Sans ça, le fond attendait sa
         fenêtre de grâce et l'écran restait sur « traitement » (8 oct. :
         09:23 → 09:30) pour une nuit qui ne pouvait plus bouger. */
      var livreDiff = (cause === AUTO && livreeApresReport(K, now) && journeeReprise(K, now, cyc).ok);
      /* 18 oct. 2026 — et la personne levée depuis une heure (la règle de Dino) :
         la nuit ne bouge plus, un rendormissement garderait sa réouverture.
         Sans ça, le fond attendait encore trois minutes de « traitement ». */
      var leveDepuisUneHeure = !!(cause === AUTO && cyc && cyc.depuisReveil != null
                                  && cyc.depuisReveil >= AUTO_APRES_REVEIL_MIN && journeeReprise(K, now, cyc).ok);
      var declare = (cause === USER || cause === RENDORMI || cause === MESURE || livreDiff);
      var dit = null;
      try { dit = window.flNuitReveilDit(K); } catch (e) {}
      /* La levée d'une heure ne vaut qu'en `grace` (la nuit est posée) : en
         `collecte`, l'automatique garde sa fenêtre d'observation (v2190). */
      /* ═══ 18 oct. 2026 — LEVÉ DEPUIS UNE HEURE, PAS DE FENÊTRE NON PLUS ══════
         Dino : « je ne veux plus jamais voir l'attente de trois minutes sur
         l'écran Traitement ; le but, c'est que ça charge instantanément ». La
         fenêtre d'observation (deux minutes de signature stable) établit « la
         montre a fini de livrer » faute de preuve ; levé depuis une heure, on
         l'accepte sur une PREUVE POSITIVE — battements complets jusqu'au réveil,
         ou la nuit gardée que la montre vient de rendre — exactement le
         raccourci que le geste a depuis la v2190. Sans preuve, la fenêtre reste. */
      var preuveLivree = !!(leveDepuisUneHeure && cyc && cyc.depuisReveil != null
                            && (nuitLivreeEntiere(K) || livreeApresReport(K, now)));
      var cycleOk = !!(cyc && (cyc.etat === 'finale'
                    || (cyc.etat === 'grace' && (declare || leveDepuisUneHeure))
                    || (cyc.etat === 'collecte' && declare && !cyc.attendBracelet
                        && cyc.depuisReveil != null && nuitLivreeEntiere(K))
                    || (cyc.etat === 'collecte' && preuveLivree && !cyc.attendBracelet)));   /* v2994 — la nuit du bracelet attendue : on se gare (3 min au plus) */
      if (cycleOk && cyc.etat === 'collecte')
        tracer(rec.id, 'observation window skipped', cause, rec.etat,
               'battements complets jusqu\'au réveil — la fenêtre d\'observation n\'a plus rien à établir');
      else if (cycleOk && (livreDiff || leveDepuisUneHeure) && cyc.etat === 'grace')
        tracer(rec.id, 'observation window skipped', cause, rec.etat,
               livreDiff ? 'le bracelet vient de rendre toute la nuit gardée — la personne est debout'
                         : 'levée depuis ' + cyc.depuisReveil + ' min — la nuit ne bouge plus');
      /* ═══ v2210 — UN RÉVEIL DÉCLARÉ FERME LA FENÊTRE D'OBSERVATION ═════════

         La fenêtre de deux minutes établit UNE chose : « la montre a fini de
         livrer », mesurée indirectement par « les bornes de la nuit ne bougent
         plus ». Quand l'utilisateur a déclaré son réveil, ces bornes ne PEUVENT
         plus bouger — `flNuitBorneFin` les tient. La fenêtre n'a donc plus rien
         à établir, et l'attendre revient à réclamer un délai pour prouver ce
         qui est déjà vrai.

         Ce qui reste à savoir, « la matière est-elle là », n'est pas sa
         question : c'est celle de `flNuitMatiere`, juste en dessous, et elle a
         ses propres bornes. Le filet du rendormissement reste tendu derrière.

         Mesuré sur le matin du 4 septembre : le geste est à 07:49:39, la
         publication à 07:55:31 — cinq minutes et demie pendant lesquelles il ne
         se calculait rien, parce que la nuit estimée changeait de signature à
         chaque minute et remettait la fenêtre à zéro. */
      if (!cycleOk && declare && dit != null && cyc && !cyc.attendBracelet
          && (cyc.etat === 'collecte' || cyc.etat === 'sommeil')) {
        cycleOk = true;
        tracer(rec.id, 'observation window skipped', cause, rec.etat,
               'réveil déclaré — les bornes de la nuit ne peuvent plus bouger');
      }
      /* 11 nov. 2026 — LE GESTE DE NUIT N'ATTEND PAS LE FICHIER DU BRACELET :
         avant 5 h, le Fitcare ne l'a pas encore écrit, et `flNuitAttendBracelet`
         ferait attendre 30 min après chaque réveil. L'aperçu se scelle sur la
         nuit lue au cœur ; le fichier, quand il arrive, passe par la promotion,
         comme pour toute nuit scellée avant lui. */
      if (!cycleOk && declare && dit != null && provisoireOuverte(rec, now)
          && new Date(now).getHours() < 5) {
        cycleOk = true;
        tracer(rec.id, 'observation window skipped', cause, rec.etat,
               'aperçu de nuit — le bracelet n\'écrit pas son fichier avant 5 h');
      }
      /* ═══ v2210 — LE FILET : UNE FINALISATION NE SE GARE PAS INDÉFINIMENT ══

         Le 4 septembre, la session est restée en FINALIZING avec `essais: 111`
         et la raison « la nuit n'est pas encore posée (sommeil) » — vingt
         minutes d'écran de traitement, sans issue, parce que la condition
         attendue ne pouvait plus devenir vraie. Toutes les portes de ce fichier
         sont bornées SAUF celle-ci ; c'était le trou.

         Trois minutes : au-delà, la fenêtre d'observation (120 s) est de toute
         façon écoulée, donc attendre encore ne peut plus rien apprendre. On
         publie ce qu'on a, on le TRACE, et le rendormissement garde sa
         réouverture si la nuit bouge vraiment ensuite. */
      if (!cycleOk && rec.tFinal0 && (now - rec.tFinal0) >= plafond) {
        cycleOk = true;
        tracer(rec.id, 'parking timed out', cause, rec.etat,
               'garée depuis ' + Math.round((now - rec.tFinal0) / 1000)
               + ' s sur « ' + (cyc ? cyc.etat : 'cycle absent')
               + ' » — on publie ce qu\'on a plutôt que de ne jamais publier');
      }
      /* 15 déc. 2026 — le filet du jour n'attend plus le cycle : voir `filetDuJour`. */
      if (!cycleOk && cause === FILET) {
        cycleOk = true;
        tracer(rec.id, 'observation window skipped', cause, rec.etat,
               'filet du jour — le cycle (' + (cyc ? cyc.etat : 'absent') + ') ne retient plus la nuit');
      }
      if (!cycleOk && cause === AUTO && cyc && (cyc.etat === 'collecte' || cyc.etat === 'grace')) {
        var luI4 = braceletARenduSaNuit(K, now);
        if (luI4) {
          cycleOk = true;
          tracer(rec.id, 'observation window skipped', cause, rec.etat,
                 'le bracelet, relu après la demande de ' + hmDe(luI4) + ', a rendu sa nuit fermée — la fenêtre d\'observation n\'a plus rien à établir');
        }
      }
      if (!cycleOk) {
        rec.raison = 'la nuit n\'est pas encore posée (' + (cyc ? cyc.etat : 'cycle absent') + ')';
        ecrire(K, rec);
        res.attente = true; res.raison = rec.raison;
        armerReprise();
        return res;
      }
      /* ═══ 5 nov. 2026 — SUR UN FITCARE, ON N'ATTEND PLUS DE BATTEMENTS QUI NE VIENDRONT PAS ═══════
         `flMesureNuitComplete` veut un battement à moins de 15 min du réveil et 9 minutes de battements
         par heure : la cadence de l'ANCIEN bracelet. Le Fitcare envoie ses R-R par rafales, en direct,
         et n'en garde aucun en mémoire : la porte restait fermée jusqu'au plafond de 3 min (2, 4 et 5 nov.,
         `parking timed out`). Ce qui a été envoyé est passé par la file, vidée avant cet appel (natif,
         `attendreLaMatiereDeLaNuit`). Une nuit déclarée ne les attend donc plus ; le fond garde sa porte. */
      var mat = (declare && jourFitcare(K))
              ? { pret: true, raison: 'Fitcare : ses battements arrivent en direct, il n\'y a rien de plus à attendre' }
              : window.flNuitMatiere(K, now);
      /* La deuxième porte, et le même filet : elle a ses bornes (livraison
         silencieuse, deux heures après le réveil), mais elles se comptent en
         heures. Trois minutes d'écran de traitement suffisent. */
      if (!mat.pret && rec.tFinal0 && (now - rec.tFinal0) >= plafond) {
        tracer(rec.id, 'parking timed out', cause, rec.etat,
               'garée depuis ' + Math.round((now - rec.tFinal0) / 1000)
               + ' s sur la matière — ' + mat.raison);
        mat = { pret: true, raison: 'plafond d\'attente atteint — ' + mat.raison };
      }
      if (!mat.pret && cause === FILET) mat = { pret: true, raison: 'filet du jour — ' + mat.raison };
      if (!mat.pret) {
        rec.raison = mat.raison;
        ecrire(K, rec);
        res.attente = true; res.raison = mat.raison;
        armerReprise();
        return res;
      }

      /* ═══ 22 nov. 2026 — EN FOND, SUR UN FITCARE, ON NE SCELLE PAS UNE NUIT QUE LE BRACELET N'A PAS CONFIRMÉE ═══
         Le 22 nov. à 04:46 le fond a scellé une soirée immobile (23:40 → 02:20) que le moteur venait de
         REFUSER (« lue au cœur seul, le bracelet ne la confirme pas ») : `sleepNight` en rendait quand
         même une estimation. Personne ne regardait — rien ne pressait — et la bannière « ta nuit » est
         partie à 07:30 sur 2 h 40 pendant que Dino dormait. En fond (`BACKGROUND_AUTO`), un jour Fitcare
         attend donc que le moteur ait ÉCRIT la nuit (`watch_.night` : sur un Fitcare, c'est la
         confirmation du bracelet). Un geste de la personne, lui, garde son aperçu : rien n'y change.
         Pas de reprise armée : le fond repasse de lui-même à chaque arrivée de données. */
      /* 22 nov. 2026 (suite) — ÉCRAN ALLUMÉ AUSSI. Rejoué le jour même avec la version du téléphone : app
         OUVERTE à 04:01, la même soirée était encore scellée (« écran visible : les portes d'avant
         décident » — elles laissaient passer l'estimation au bout de 3 min). Dino : « si l'app est ouverte
         en pleine nuit, elle peut encore inventer une nuit toute seule » — non. Avec ce bracelet, SANS
         GESTE de la personne, l'app ne publie jamais son calcul de secours, écran allumé ou éteint : elle
         attend la nuit du bracelet (quelques secondes le matin, lien ouvert). Le geste (« Traiter »,
         réveil déclaré) garde son aperçu, et la nuit du bracelet le remplace à son arrivée. */
      if (cause === AUTO && jourFitcare(K)) {
        var _wN = null; try { _wN = (typeof window.watchOf === 'function') ? window.watchOf(K) : null; } catch (eN) {}
        /* `_est` : la nuit ESTIMÉE au pouls que le web range sous le même nom — ce n'est pas celle du moteur */
        if (!(_wN && _wN.night && !_wN.night._est && _wN.night.sleepStart > 0 && _wN.night.sleepMin != null)) {
          rec.raison = pageVisible() ? 'le bracelet n\'a pas encore confirmé cette nuit — on attend sa mémoire, on ne publie pas une estimation'
                                     : 'le bracelet n\'a pas encore confirmé cette nuit — en fond, on attend sa mémoire';
          ecrire(K, rec);
          res.attente = true; res.raison = rec.raison;
          return res;
        }
      }

      /* ═══ 16 déc. 2026 — LA DERNIÈRE PORTE DU FOND : LES FILTRES DE LA FERMETURE AUTOMATIQUE ═══
         Voir le pavé de `fermetureAutoRetenue`. Toutes les portes d'avant ont dit oui (ou leur plafond a
         lâché) : le fond ne scelle quand même pas tant que l'app sort d'un silence, que rien ne prouve que
         la personne est levée depuis une heure, ou que le bracelet n'a pas eu le temps de livrer la fin de
         sa nuit. Il REND LA MAIN, comme pour la mémoire qui arrive (31 oct.) : la session redevient
         « détectée », le geste reste proposé, la décision repartira à la passe suivante. Le geste, le
         rendormissement, la nuit du bracelet arrivée après coup et le filet du jour ne passent pas ici. */
      if (cause === AUTO) {
        var faF = fermetureAutoRetenue(K, now);
        if (faF) {
          rec.etat = 'DETECTED'; rec.cause = null; rec.tFinal0 = null; rec.raison = faF.raison;
          ecrire(K, rec);
          if (faRetenueDite !== rec.id + '|' + faF.filtre) {   /* P5 — dit une fois par filtre, pas à chaque passe */
            faRetenueDite = rec.id + '|' + faF.filtre;
            tracer(rec.id, 'finalization postponed', cause, rec.etat, faF.raison);
          }
          res.etat = rec.etat; res.attente = true; res.raison = faF.raison;
          return res;
        }
      }

      /* ── 3 · LA NUIT, FIGÉE. ───────────────────────────────────────────
         On ne recalcule pas la nuit : on prend l'instantané que le moteur rend
         et on l'ÉCRIT. À partir d'ici, ce qui s'affiche vient de cette case et
         d'aucune autre — une relivraison tardive ne peut plus la déplacer. */
      var n = null;
      try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
      if (!n || n.asleep == null) {
        /* 15 déc. 2026 — UNE NUIT QUI N'EST PLUS LISIBLE NE GARDE PAS L'ÉCRAN EN TRAITEMENT. Le geste au
           plafond du geste, le filet du jour à sa borne : la session se ferme SANS sceau (pas de nuit à
           montrer, la porte se rouvre) ; si la nuit revient, `flNuitRattraperSceau` la scelle. */
        if (cause === FILET || (cause === USER && rec.tFinal0 && (now - rec.tFinal0) >= plafond)) {
          rec.etat = 'FINALIZED';
          rec.tFinal = now;
          if (cause === FILET) rec.filet = now;   /* v3149 — voir `scelleeParLeFilet` */
          rec.raison = 'finalisée par ' + cause + ' — le moteur de sommeil ne rend plus cette nuit : fermée sans sceau';
          ecrire(K, rec);
          tracer(rec.id, 'sleep finalized without night', cause, rec.etat, rec.raison);
          try {
            if (typeof window.flRafraichirDonnees === 'function')
              setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
          } catch (e) {}
          res.ok = true; res.etat = 'FINALIZED'; res.publie = false; res.raison = rec.raison;
          return res;
        }
        rec.raison = 'le moteur de sommeil ne rend pas cette nuit';
        ecrire(K, rec);
        res.attente = true; res.raison = rec.raison;
        armerReprise();
        return res;
      }
      var fige = { asleep: n.asleep, awake: (n.awake != null ? n.awake : null),
                   bedMin: (n.bedMin != null ? n.bedMin : null),
                   wakeMin: (n.wakeMin != null ? n.wakeMin : null),
                   efficiency: (n.efficiency != null ? n.efficiency : null),
                   deep: (n.deep != null ? n.deep : null), rem: (n.rem != null ? n.rem : null), light: (n.light != null ? n.light : null),
                   /* v2210 — D'OÙ VIENT CE QU'ON SCELLE. Sans ce champ, on ne
                      peut pas distinguer une nuit MESURÉE par le bracelet d'une
                      nuit DÉDUITE de la fréquence cardiaque — donc pas savoir
                      si l'arrivée tardive de la mesure doit resceller. Voir
                      `flNuitMesureArrivee`. */
                   src: (mesureBracelet(K) ? 'ble' : 'estimation'),
                   ts: new Date(now).toISOString(), gen: SESSION_GEN, id: rec.id };
      try { var _ds1 = window.flNuitDessin(n); if (_ds1) fige.stages = _ds1; } catch (eD) {}   /* 22 nov. 2026 — le dessin de la nuit scellée */
      try { DB.set(CLE_NUIT + K, fige); } catch (e) {}

      /* ── 4 · LE SCORE DE SOMMEIL, sur la nuit qu'on vient de figer. ───── */
      var sc = null;
      try {
        if (typeof window.flScoreSommeil === 'function')
          sc = window.flScoreSommeil(K, fige.asleep, fige.awake);
      } catch (e) {}
      if (sc && sc.score != null) {
        try { DB.set(CLE_SCORE + K, { s: sc.score, ts: fige.ts, gen: SESSION_GEN, id: rec.id }); }
        catch (e) {}
      }

      /* ── 5 · LA RÉCUPÉRATION, ET SEULEMENT MAINTENANT. ─────────────────
         Le troisième argument lève la porte de publication : c'est le SEUL
         appelant qui a le droit de la lever, et c'est ce qui garantit qu'aucun
         score intermédiaire ne peut sortir par ailleurs. Le `true` force aussi
         le sceau en `grace` quand l'utilisateur a déclaré sa nuit finie — même
         doctrine que TRAITER sur une séance (v1236). */
      tracer(rec.id, 'recovery calculation started', cause, rec.etat,
             'nuit ' + fige.asleep + ' min' + (sc && sc.score != null ? ', score sommeil ' + sc.score : ''));
      var r = null;
      try {
        if (typeof window.flRecupPublier === 'function')
          r = window.flRecupPublier(K, 'finalisation', true);
      } catch (e) { r = null; }

      /* Une récupération qui ne rend rien n'est PAS un échec de la nuit : la
         base peut être en calibration (moins de quatre nuits portées), et la
         nuit, elle, est finalisée pour de bon. On scelle la session ; l'anneau
         de récup dira ce qu'il a à dire par son propre canal. */

      /* ── 6 · LE SCEAU DE LA SESSION. ──────────────────────────────────── */
      rec.etat = 'FINALIZED';
      rec.tFinal = now;
      if (cause === FILET) rec.filet = now;   /* v3149 — voir `scelleeParLeFilet` */
      rec.raison = 'finalisée par ' + cause
                 + (r && r.s != null ? ' — récupération ' + r.s : ' — sans score de récupération');
      ecrire(K, rec);
      tracer(rec.id, 'sleep finalized', cause, rec.etat,
             'coucher ' + fige.bedMin + ' → réveil ' + fige.wakeMin + ', ' + fige.asleep + ' min'
             + (sc && sc.score != null ? ', score ' + sc.score : ''));

      /* ── 7 · UNE SEULE POUSSÉE VERS L'ÉCRAN. ──────────────────────────
         `flRafraichirDonnees` envoie accueil + sommeil + récup dans la MÊME
         milliseconde : c'est la publication atomique demandée. On ne passe pas
         par `flRafraichirDouce` (1,2 s de frein) — la finalisation est un
         événement, pas une rafale de trames. */
      try {
        if (typeof window.flRafraichirDonnees === 'function')
          setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
      } catch (e) {}
      tracer(rec.id, 'morning state published', cause, rec.etat,
             (r && r.s != null) ? ('récupération ' + r.s + ' [' + (r.etat || '?') + ']')
                                : ('pas de récupération : ' + ((r && r.raison) || 'calcul indisponible')));

      res.ok = true; res.etat = 'FINALIZED'; res.publie = true;
      res.recup = (r && r.s != null) ? r.s : null;
      res.scoreSommeil = (sc && sc.score != null) ? sc.score : null;
      res.raison = rec.raison;
      return res;
    } catch (e) {
      res.panne = e.message; res.raison = 'finalisation : ' + e.message;
      return res;
    } finally { enCours = false; }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ⑦ LA PASSE — l'occasion unique, appelée de partout, sans effet de rafale

     Le pont l'appelle au retour au premier plan, à la fin d'une synchro, au
     réveil de la minuterie de fin de livraison et au montage du moteur. Elle
     doit donc être BON MARCHÉ quand il n'y a rien à faire, et surtout ne
     jamais lancer deux traitements pour la même nuit. Les deux propriétés
     viennent du même endroit : l'état est sur le disque, pas en mémoire, donc
     une relance de l'app ne peut pas le perdre ni le doubler. */
  /* ═══ 14 oct. 2026 (v2856) — UNE NUIT PASSÉE DONT LA MATIÈRE ARRIVE EN
         RETARD SE RATTRAPE ═══════════════════════════════════════════════════

     LE CAS, vécu et mesuré le 14 octobre. La montre tenait depuis deux jours
     une page de sommeil commençant à 01:22 — le DÉBUT de la nuit du 12 au 13 —
     et le pont la refusait (v2855 : 72 débuts refusés, 36 jamais livrés). La
     v2855 posée, la page est entrée et le moteur a rendu la vraie nuit :

         scellé le 13 au matin   03:32 → 08:35   3h41
         moteur après la page    01:32 → 08:33   6h23
         WHOOP                   01:37 → 09:02   6h42

     MAIS L'ÉCRAN MONTRAIT TOUJOURS 3h41, et rien n'allait le chercher : la
     passe du matin ne travaille que sur `tk(0)`. Trois heures de sommeil
     retrouvées restaient invisibles.

     ON N'INVENTE AUCUN MÉCANISME : on applique aux jours passés les DEUX
     fonctions du chemin du jour, `flNuitRouvrir` puis `flNuitFinaliser`. Et
     leurs gardes jouent inchangés — `flNuitRouvrir` exige FINALIZED, exige un
     écart au-delà de `SEUIL_NUIT_MIN` (5 min, donc jamais pour du bruit) et
     refuse la SECONDE réouverture par `nuitReouv_<K>`. Une nuit passée ne peut
     donc bouger qu'UNE fois, et seulement si sa matière a vraiment changé.

     TROIS JOURS, PAS HUIT. Le moteur balaie huit jours, mais une page qui
     arrive avec plus de trois jours de retard ne décrit plus une nuit que
     quiconque regarde — et rouvrir huit nuits d'un coup ferait bouger huit
     scores de récupération dans la même seconde. Le cas mesuré est à deux
     jours ; trois laisse une marge sans ouvrir la porte en grand.

     APRÈS LE JOUR COURANT, JAMAIS AVANT : le matin de Dino passe en premier,
     c'est l'interdit n° 1 (« une nuit provisoire affichée puis remplacée »).
     Ce rattrapage ne touche que des nuits dont plus personne n'attend rien. */
  /* ═══ 31 oct. 2026 — UNE NUIT PASSÉE SANS SESSION SE SCELLE ═══════════════════════════════
     Téléphone loin deux nuits : au retour, les nuits d'hier et d'avant-hier arrivent avec la
     mémoire du bracelet et se rangent au bon jour — mais aucune session ne les a frappées (la passe
     ne travaille que sur `tk(0)`) et le rattrapage ci-dessous exige une nuit FINALIZED : elles
     restaient « vivantes », sans sceau. On leur applique le chemin du jour, sans rien inventer :
     `flNuitDetecter` (une nuit déjà publiée avant cette version naît FINALIZED, comme toute
     migration), puis `flNuitFinaliser` en automatique — une heure au moins après le réveil, jamais
     pendant que la mémoire arrive ni au bord de ce que la nuit a lu. Une nuit sans pouls n'a pas de
     session (`nuitDuBracelet`) : rien n'est frappé, aucune attente n'est posée sur un jour passé.
     SEULEMENT CE QUE LA MÉMOIRE A RAPPORTÉ APRÈS COUP : le fichier de nuit du bracelet de ce jour
     (`nuitFitcare.recu`) est arrivé après la fin du jour — le téléphone était loin. Un historique
     sans session (semé par les bancs, une nuit qu'un matin a laissée vivante) n'est pas touché.
     La session porte `passee` : garée (cycle en collecte, matière) ou rendue au fond, elle est
     reprise à la passe suivante — la reprise garée de la passe ne connaît que `tk(0)`. */
  function scellerPassee(K, rec, now) {
    var neuve = !rec;
    if (!rec) {
      var s = nuitDuBracelet(K);
      if (!s) return null;
      var fin = null, apresCoup = false;
      try {
        var w = (typeof watchOf === 'function') ? watchOf(K) : null, q = String(K).split('-');
        fin = w && w.night ? +w.night.sleepEnd : null;
        apresCoup = !!(w && w.nuitFitcare && +w.nuitFitcare.recu * 1000 >= new Date(+q[0], +q[1] - 1, +q[2] + 1).getTime());
      } catch (e) {}
      if (!apresCoup) return null;
      if (!(fin > 0)) {
        var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : NaN;
        if (s.wakeMin != null && !isNaN(m0)) fin = m0 + s.wakeMin * 60000;
      }
      if (!(fin > 0) || now - fin < AUTO_APRES_REVEIL_MIN * 60000) return null;
      if (attenteDesDonnees(K, now)) return null;
      rec = window.flNuitDetecter(K, now);
      if (!rec) return null;
      if (rec.etat !== 'DETECTED') return { K: K, raison: 'nuit passée sans session — frappée ' + rec.etat, etat: rec.etat };
      rec.passee = 1;
      ecrire(K, rec);
    } else if (attenteDesDonnees(K, now)) return null;
    var rf = window.flNuitFinaliser(K, AUTO, now);
    if (rf.etat !== 'FINALIZED' && !neuve) return null;   /* encore garée : on le dira quand elle sera scellée */
    return { K: K, raison: 'nuit passée sans session — ' + (rf.etat === 'FINALIZED' ? 'détectée et finalisée' : 'détectée, finalisation garée'), etat: rf.etat || null };
  }

  window.flNuitRattraperPassees = function (maintenant) {
    var now = maintenant || Date.now();
    var faits = [];
    for (var recul = 1; recul <= 3; recul++) {
      var K = tk(-recul);
      try {
        var rec = lire(K);
        if (!rec || (rec.passee && (rec.etat === 'DETECTED' || rec.etat === 'AUTO_FINALIZING'))) {
          var sp = scellerPassee(K, rec, now);
          if (sp) faits.push(sp);
          continue;
        }
        if (rec.etat !== 'FINALIZED') continue;
        if ((+DB.get('nuitReouv_' + K, 0) || 0) >= 1) continue;
        /* 31 oct. 2026 — pas pendant que la mémoire arrive : la réouverture est unique. */
        if (!scelleeParLeFilet(rec) && attenteDesDonnees(K, now)) continue;
        var ro = window.flNuitRouvrir(K, now);
        if (!ro.ok) continue;
        var rf = window.flNuitFinaliser(K, ro.cause || RENDORMI, now);
        faits.push({ K: K, raison: ro.raison, etat: rf.etat || null });
      } catch (e) {}
    }
    return faits;
  };

  /* ═══ 14 oct. 2026 (v2857) — LE RATTRAPAGE PART PAR TOUS LES CHEMINS ════
     La v2856 l'avait branché sur DEUX des huit sorties de la passe. Or la nuit
     du jour, quand elle est déjà FINALIZED et qu'elle n'a pas bougé, sort sur
     `if (!ro.ok) return out;` — exactement le cas de Dino le 14 octobre : la
     nuit du 12 au 13 avait sa vraie matière dans le moteur (6h23 contre 3h41
     scellées) et le rattrapage n'était jamais appelé. Vérifié sur le téléphone,
     deux relances de suite : le sceau ne bougeait pas.
     On enveloppe donc la passe au lieu de chercher ses sorties une par une. */
  window.flNuitPasse = function (cause, maintenant) {
    var now = maintenant || Date.now();
    var out = passeDuJour(cause, now);
    /* v3071 — les sommes du bracelet se rejugent contre la nuit que la passe vient de lire (ou son absence). */
    try { if (out && out.K && typeof window.flSiestesRejuger === 'function') window.flSiestesRejuger(out.K, now, out.etat); } catch (e) {}
    /* APRÈS la passe : dedans, le cycle lit encore « sans nuit » et le calcul ne rend rien (rejoué le 5 nov.). */
    if (out && out.etat === 'FINALIZED' && !out.attente) recupSuitLeSceau(out.K, out.id, now);
    try {
      var rattr = window.flNuitRattraperPassees(now);
      if (rattr && rattr.length) out.rattrapees = rattr;
    } catch (e) {}
    return out;
  };

  /* ═══ 5 nov. 2026 — LA RÉCUP SUIT LA NUIT SCELLÉE ═════════════════════════════════════════════════
     `rescellerSiBesoin` réécrit le sceau de la nuit et son score, pas la récupération. Le 5 nov. : nuit
     corrigée de 00:44 à 23:32 (6 h 05 → 7 h 17, score 65 → 74), récup restée à 49, calculée sur l'ancienne
     nuit. Le fichier du bracelet peut arriver après le sceau : l'écran se contredirait chaque fois.
     Trois fois par nuit au plus (19 nov. : une fois ne suffisait pas, voir plus bas), dans les 4 h après
     le réveil (un score ne change pas l'après-midi), et jamais pour un coup de stylo. */
  var recupSuitEssais = 0;
  function recupSuitLeSceau(K, id, now) {
    try {
      var f = DB.get(CLE_NUIT + K, null), r = DB.get('recovFige_' + K, null);
      if (!f || !r || !r.e || f.bedMin == null || f.wakeMin == null || r.e.bedMin == null) return null;
      if (f.src === 'manuel' || f.rescelle === 'manuel') return null;
      var d = Math.abs(f.bedMin - r.e.bedMin) % 1440; d = Math.min(d, 1440 - d);
      if (d <= SEUIL_RENDORMI_MIN && Math.abs((+f.asleep || 0) - (+r.e.sleepMin || 0)) <= SEUIL_RENDORMI_MIN) return null;
      if (typeof flMinuitMsDe !== 'function') return null;
      /* v3149 — une nuit du filet est publiée 2 h au moins après le réveil, et passé 11 h 30 : le fichier
         du bracelet qui la rescelle arrive presque toujours au-delà des 4 h. Sa récup suit quand même. */
      if (now - (flMinuitMsDe(K) + f.wakeMin * 60000) > 240 * 60000 && !scelleeParLeFilet(lire(K))) return null;
      /* 19 nov. 2026 — TROIS FOIS AU PLUS, et plus « une fois » : le fichier du bracelet arrive en deux
         lectures (le 19 : 09:28:15 l'endormissement, 09:28:35 l'intérieur), le sceau est réécrit deux
         fois en vingt secondes et la récup restait calculée sur le premier (439 min pour 465). Le
         garde du dessus ne laisse passer qu'une nuit VRAIMENT différente de celle du score. */
      var dejaS = DB.get('recupSuit_' + K, null), nS = dejaS ? (+dejaS.n || 1) : 0;
      if (nS >= 3) return null;
      if (recupSuitEssais >= 3) return null;
      recupSuitEssais++;
      var rp = (typeof window.flRecupPublier === 'function') ? window.flRecupPublier(K, 'rattrapage', true, { nuitRescellee: true }) : null;
      if (!rp || rp.s == null || !rp.publie) return rp;   /* rien de publié : la passe suivante réessaie, trois fois au plus */
      DB.set('recupSuit_' + K, { t: now, n: nS + 1 });
      tracer(id, 'recovery follows the seal', 'CORRECTION', 'FINALIZED',
             'récupération ' + r.s + ' → ' + rp.s + ' : le sceau de la nuit a changé (' + r.e.sleepMin + ' → ' + f.asleep + ' min)');
      try {
        if (typeof window.flRafraichirDonnees === 'function')
          setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
      } catch (e) {}
      return rp;
    } catch (e) { return null; }
  }

  /* ═══ 11 nov. 2026 — LE JUGE DE L'APERÇU DE NUIT ════════════════════════════
     Voir le pavé de `PROVISOIRE`. Il répond à une seule question, tant que la
     marque est ouverte : depuis le geste, le sommeil a-t-il repris ?
     Il relit la nuit au cœur SANS la borne du réveil déclaré — c'est le geste
     qui l'a posée, et c'est précisément elle qu'on remet en cause.
     La reprise se juge D'ABORD, la clôture ENSUITE : au premier passage du
     matin, le cycle dit « finale » (4 h depuis le réveil déclaré) alors que la
     nuit a continué — clore là garderait 4 h 32 pour une nuit de 8 h. */
  var provVu = { K: null, t: 0, sig: null };
  function signaturePouls(K) {
    try {
      var w = (typeof window.watchOf === 'function') ? window.watchOf(K) : null;
      var hr = (w && Array.isArray(w.hr)) ? w.hr : [];
      var d = hr.length ? hr[hr.length - 1] : null;
      return hr.length + ':' + (d ? d[0] : '');
    } catch (e) { return ''; }
  }
  /* v3070 — la marque est close, mais le bracelet a écrit depuis un sommeil de
     `rejuge` minutes derrière le geste : la question se repose, une fois par
     état de ses fichiers (un fichier encore ouvert avance à chaque lecture).
     Un fichier qui commence plus de 4 h après le geste est une SIESTE : il ne
     rouvre rien. La mémoire du bracelet rend ses fichiers et son pouls en deux
     temps : pour un même état des fichiers on rejuge encore si le pouls a
     changé, toutes les `pas` minutes au plus, pendant `donnees` minutes. */
  var provRejuge = { K: null, sig: null, t: 0, vu: 0, pouls: null };
  function provisoireARejuger(K, rec, now) {
    try {
      var p = rec && rec.provisoire;
      if (!p || !p.clos || !p.t || (now - p.t) >= PROVISOIRE.vie * 60000) return false;
      var f = DB.get(CLE_NUIT + K, null);
      var w = ((typeof window.watchOf === 'function') ? window.watchOf(K) : DB.get('watch_' + K, null)) || {};
      if (!f || f.src === 'manuel' || f.rescelle === 'manuel' || (w.night && w.night.source === 'manuel'))
        return false;
      var cyc = cycleDe(K), coupe = ((cyc && cyc.grace) || 240) * 60000;
      /* v3070 — derrière un geste DU MATIN, seul compte le fichier que le bracelet
         avait DÉJÀ ouvert avant le geste : il ne l'a pas fermé, c'est le même sommeil
         qui continue. Un fichier né APRÈS le geste est un nouveau sommeil — une
         sieste, l'affaire du classeur (`siesteFitcare`), jamais une nuit rouverte
         (le cœur lu sans borne recollerait la sieste de 11 h à la nuit). */
      var repere = Math.max(+p.t, +p.fin0 || 0), sig = '', dort = false;
      [w.nuitFitcare].concat(Array.isArray(w.siestesFitcare) ? w.siestesFitcare : []).forEach(function (x) {
        if (!x || !(+x.debut > 0) || !(+x.fin > +x.debut)) return;
        sig += x.debut + '-' + x.fin + ';';
        /* 25 nov. 2026 — SAUF SI LA NUIT CONTINUE. Un fichier né après le geste du matin, mais moins de
           deux heures après la fin de la nuit et sans marche entre les deux, n'est PAS une sieste : le
           classeur le dit lui-même (`flSommeilNuitContinue`, même test des deux côtés). Sans ça, le
           rendormi de 08:18 → 10:14 du 25 nov. n'était ni la nuit, ni une sieste. */
        if (p.matin && +x.debut * 1000 > +p.t
            && !(+p.fin0 > 0 && typeof window.flSommeilNuitContinue === 'function'
                 && window.flSommeilNuitContinue(K, +x.debut * 1000, +p.fin0))) return;
        if (+x.debut * 1000 - repere > coupe) return;
        /* 18 déc. 2026 — UN FICHIER OUVERT AVANT LE GESTE NE PROUVE PAS, PAR SA SEULE LONGUEUR, QUE LE SOMMEIL A REPRIS.
           Un bracelet qui ne clôt pas sa nuit en rallonge la fin jusqu'à l'heure de la demande, toute la journée :
           geste à 07:41, marche, téléphone, sieste de 15:00 — à 15:30 « le sommeil a repris », la nuit rouverte,
           puis scellée 00:00 → 14:00 en avalant la matinée et la sieste (avocat du diable, 18 déc., e1/e2).
           Quand le fichier porte son hypnogramme, on lit CE QU'IL DIT après le repère : un vrai bloc de sommeil,
           commencé dans la règle des deux heures sans marche (`flSommeilNuitContinue`) ; puis la longueur décide,
           comme avant. Sans hypnogramme, comme avant. Banc : tests/test-reveil-rendormi-hasard.js § 4. */
        var hyR = Array.isArray(x.hypno) ? x.hypno : [];
        if (+x.debut * 1000 <= +p.t && hyR.length) {
          /* le premier BLOC de sommeil après le repère : une minute qui ouvre au moins 10 minutes dormies sur 15
             (les micro-éveils d'un vrai rendormi ne le cassent pas ; un code isolé dans une matinée debout, si).
             Il doit commencer moins de deux heures après le repère, sans marche franche avant lui. Une minute par
             case, comme le lecteur des siestes (index.html). Ensuite, la règle d'avant décide (60 min de fichier). */
          var dR = +x.debut * 1000, i0 = Math.max(0, Math.ceil((repere - dR) / 60000)), iS = -1;
          for (var iR = i0; iR < hyR.length && dR + iR * 60000 < now && iS < 0; iR++) {
            if (+hyR[iR] === 0) continue;
            var nD = 0, nT = 0;
            for (var jR = iR; jR < Math.min(hyR.length, iR + 15); jR++) { nT++; if (+hyR[jR] !== 0) nD++; }
            if (nD >= 10 || (nT < 15 && nD >= Math.ceil(nT * 0.67) && nT >= 5)) iS = iR;
          }
          if (iS < 0) return;
          var msS = dR + iS * 60000;
          if (msS - repere >= 120 * 60000) return;
          if (+p.fin0 > 0 && typeof window.flSommeilNuitContinue === 'function' && msS > +p.fin0
              && !window.flSommeilNuitContinue(K, msS, +p.fin0)) return;
        }
        if (Math.min(+x.fin * 1000, now) - Math.max(+x.debut * 1000, repere) >= PROVISOIRE.rejuge * 60000) dort = true;
      });
      if (!dort) return false;
      var pouls = signaturePouls(K);
      if (provRejuge.K === K && provRejuge.sig === sig) {
        if (pouls === provRejuge.pouls || (now - provRejuge.t) >= PROVISOIRE.donnees * 60000
            || (now - provRejuge.vu) < PROVISOIRE.pas * 60000) return false;
        provRejuge.vu = now; provRejuge.pouls = pouls;
        return true;
      }
      provRejuge = { K: K, sig: sig, t: now, vu: now, pouls: pouls };
      return true;
    } catch (e) { return false; }
  }
  function veillerProvisoire(K, rec, now, rejuge) {
    var out = { retire: false, clos: false };
    try {
      var p = rec.provisoire;
      /* v3070 — LA MAIN A LE DERNIER MOT, ici comme partout : une nuit
         corrigée au stylo ne se retire plus toute seule. La marque se clôt. */
      if (!rejuge) {
        var fm = DB.get(CLE_NUIT + K, null);
        if (fm && (fm.src === 'manuel' || fm.rescelle === 'manuel')) {
          rec.provisoire.clos = now;
          ecrire(K, rec);
          tracer(rec.id, 'night preview kept', USER, rec.etat,
                 'nuit corrigée à la main — elle ne se retire plus toute seule');
          out.clos = true;
          return out;
        }
      }
      if (!rejuge) {
        if ((now - p.t) < PROVISOIRE.silence * 60000) return out;
        /* on rejuge quand le pouls a changé, sinon toutes les 5 min au plus */
        var sig = signaturePouls(K);
        var age = (provVu.K === K) ? (now - provVu.t) : Infinity;
        if (age >= 0 && age < PROVISOIRE.pas * 60000 && sig === provVu.sig) return out;
        provVu = { K: K, t: now, sig: sig };
      }
      var n = (typeof window.flNuitDuCoeur === 'function') ? window.flNuitDuCoeur(K, now) : null;
      var repere = Math.max(+p.t, +p.fin0 || 0);
      if (n && n.sleepEnd != null && n.sleepMin != null
          && n.sleepEnd >= repere + PROVISOIRE.rendormiFin * 60000
          && (p.dormi0 == null || n.sleepMin >= p.dormi0 + PROVISOIRE.rendormiGain))
        return retirerApercu(K, rec, now, n, rejuge);
      if (rejuge) return out;   /* déjà close : rien d'autre à décider */
      /* Pas de sommeil repris. On ne clôt que si on a VU la suite : un pouls
         lu jusqu'à 30 min d'ici, ou jusqu'à 4 h après le geste (bracelet posé
         au lever). Sans pouls du tout, on clôt 12 h après. */
      var cyc = cycleDe(K);
      var lu = (n && n.donneesJusqua != null) ? +n.donneesJusqua : null;
      var coupe = ((cyc && cyc.grace) || 240) * 60000;
      var couvre = (lu != null) && (lu >= now - PROVISOIRE.donnees * 60000 || lu >= repere + coupe);
      var tard = (now - p.t) >= PROVISOIRE.abandon * 60000;
      if (cyc && cyc.etat === 'finale' && (couvre || tard)) {
        rec.provisoire.clos = now;
        ecrire(K, rec);
        tracer(rec.id, 'night preview kept', USER, rec.etat,
               'pas de sommeil repris depuis le geste — la nuit scellée reste');
        out.clos = true;
      }
      return out;
    } catch (e) { return out; }
  }
  /* L'APERÇU SE RETIRE EN ENTIER. Pas de « nuit rallongée » : une nuit scellée
     à 3 h 24 puis étirée garderait sa récup de 3 h 24, son réveil déclaré et sa
     réouverture consommée. On efface ce que le geste a écrit et on rend une
     nuit qui court, que le matin traite par le chemin ordinaire (curseur,
     journal). Ce qui a été montré la nuit reste lisible dans `nuitApercu_<K>`.
     LA RÉCUP D'ABORD : avec un `recov_<K>` encore en base, `flNuitDetecter`
     refrapperait la session en MIGRATION, c'est-à-dire déjà finalisée. */
  function retirerApercu(K, rec, now, n, rejuge) {
    var out = { retire: true, clos: false, id: null, etat: null, raison: null };
    var f = null, sc = null, rc = null;
    try { f = DB.get(CLE_NUIT + K, null); } catch (e) {}
    try { sc = DB.get(CLE_SCORE + K, null); } catch (e) {}
    try { rc = DB.get('recov_' + K, null); } catch (e) {}
    var gain = (rec.provisoire && rec.provisoire.dormi0 != null)
             ? Math.round(n.sleepMin - rec.provisoire.dormi0) : null;
    out.raison = 'le sommeil a repris après le geste ' + ((rec.provisoire && rec.provisoire.matin) ? 'du matin' : 'de nuit')
               + (gain != null ? ' (+' + gain + ' min)' : '')
               + (rejuge ? ' — vu au fichier du bracelet, après la clôture' : '');
    tracer(rec.id, 'night preview withdrawn', RENDORMI, rec.etat,
           out.raison + ' — la nuit redevient une nuit qui court');
    try {
      DB.set('nuitApercu_' + K, { t: rec.provisoire.t, retire: now, id: rec.id,
        bedMin: f ? f.bedMin : null, wakeMin: f ? f.wakeMin : null, asleep: f ? f.asleep : null,
        score: sc ? sc.s : null, recup: (rc != null && !isNaN(+rc)) ? Math.round(+rc) : null });
    } catch (e) {}
    try { if (typeof window.flRecupOublier === 'function') window.flRecupOublier(K); } catch (e) {}
    try { DB.set(CLE + K, null); } catch (e) {}
    try { DB.set(CLE_NUIT + K, null); } catch (e) {}
    try { DB.set(CLE_SCORE + K, null); } catch (e) {}
    try { DB.set(CLE_REVEIL + K, null); } catch (e) {}
    try { DB.set(CLE_LIVRE + K, null); } catch (e) {}
    try { DB.set('nuitReouv_' + K, 0); } catch (e) {}
    try { DB.set(CLE_PROMU + K, 0); } catch (e) {}
    recupSuitEssais = 0;
    /* la nuit stockée s'arrêtait au réveil déclaré : on la relit jusqu'ici */
    try { if (typeof window.flNuitRecouper === 'function') window.flNuitRecouper(K, now, true); }
    catch (e) {}
    var neuf = null;
    try { neuf = window.flNuitDetecter(K, now); } catch (e) {}
    if (neuf) { out.id = neuf.id; out.etat = neuf.etat; }
    try {
      if (typeof window.flRafraichirDonnees === 'function')
        setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
    } catch (e) {}
    return out;
  }

  /* ═══ 15 déc. 2026 — AUCUNE NUIT NE RETIENT L'ÉCRAN TOUTE LA JOURNÉE ═══════════════════════════════
     Jules (1.6.1, v3146, Fitcare), 13:59 : l'accueil dit encore « ta nuit arrive » et « sommeil
     détecté ». Rejoué sur le Mac de 13:59 à 16:59, quatre chemins ne sortaient JAMAIS — la porte de
     publication reste fermée tant que la session n'est pas FINALIZED, donc rien d'autre ne paraît :
       · AUTO_FINALIZING, jour Fitcare, nuit lue au cœur jamais confirmée (sans stades, `_est` reste) :
         la porte du 22 nov. (« on ne publie pas une estimation ») n'a pas de plafond ;
       · JOURNAL_IN_PROGRESS : l'app tuée pendant les 90 s natives d'après le geste ; plus personne
         n'appelle `flNuitJournalTermine` ;
       · DETECTED : une file du pont redite non vide (`fileDuPont`), ou la mémoire qui court
         (`attenteDesDonnees`) — la décision automatique refuse sans borne, et levé depuis une heure il
         n'y a plus de geste à l'écran (`glisser`) ;
       · FINALIZING : la nuit n'est plus lisible (« le moteur de sommeil ne rend pas cette nuit »).
     LE SEUL ÉCHEC INACCEPTABLE EST CELUI QUI RETIENT L'ÉCRAN POUR TOUJOURS (v2308). Deux filets :
       ① LE JOURNAL ORPHELIN, à toute heure : ouvert depuis `JOURNAL_ORPHELIN_MS`, le natif ne le
         fermera plus (il attend 90 s au plus). On le ferme par le chemin du geste — c'est la personne
         qui a demandé, et ce chemin a ses propres bornes.
       ② LE FILET DU JOUR : passé `plancher` (11 h 30, la borne de la nouvelle du matin, `NUIT_SURE`),
         une nuit du jour finie depuis `apresReveil` minutes au moins (lu par le cycle ; une nuit qui
         court encore, ou un cycle qui ne sait rien du réveil en `sommeil`, ne joue pas) et qui attend
         depuis `garee` minutes au moins (le fichier du bracelet arrive en 30 à 75 s à l'ouverture)
         se publie avec ce qu'on a. Le fichier du bracelet la rescelle à son arrivée (promotion,
         `rescellerSiBesoin`) ; sans nuit lisible, la session se ferme sans sceau et
         `flNuitRattraperSceau` scellera la nuit qui reviendrait.
     CE QUI NE BOUGE PAS : la nuit (à 4 h, rien sans le bracelet — règle du 22 nov.), le matin avant
     11 h 30, l'aperçu de nuit (il a son juge), la nuit DUE (EXPECTED, bornée par ses deux heures).
     Banc : tests/test-nuit-filet-du-jour.js. */
  /* `ici` : CE LANCEMENT doit avoir vu le filet dû depuis 90 s (en mémoire, pas au disque). La
     première passe d'un lancement court avant que la nuit soit relue — sans ça, le filet fermait
     sans sceau une nuit qu'on n'avait pas encore lue — et le bracelet livre son fichier 30 à 75 s
     après la connexion (`ATTENTE_FICHIER_NUIT_MS`) : on lui laisse sa chance à chaque ouverture.
     Une minuterie (`filetT`) repasse à l'échéance : la porte ne compte pas sur une passe du pont. */
  var FILET_JOUR = { plancher: 11 * 60 + 30, apresReveil: 120, garee: 20, ici: 90 };
  /* ═══ v3149 — UNE NUIT SCELLÉE PAR LE FILET NE SE LAISSE PLUS RETENIR PAR CE QUI L'A BLOQUÉE ═══
     Le filet passe outre trois attentes sans borne — `flSommeilDiffere` jamais remis à 0 (la montre
     « garde la nuit »), la mémoire du bracelet qui court (`attenteDesDonnees`), la file du pont — mais
     elles revenaient APRÈS le sceau : la porte relisait le drapeau (scellée à 12:20, l'accueil restait
     « en traitement » 18 h), et la promotion, la réouverture et la récup refusaient tant que la mémoire
     courait, donc le fichier du bracelet arrivé ensuite ne la rescellait jamais (Jules). La marque
     `rec.filet` (l'heure du sceau) est posée par `flNuitFinaliser` quand la cause est FILET_DU_JOUR ;
     `rec.cause`, lui, reste BACKGROUND_AUTO quand la session était déjà en finalisation — on ne s'y
     fie pas. Pour une session marquée : la porte ignore le drapeau, la branche FINALIZED de la passe et
     le rattrapage du lendemain ignorent `attenteDesDonnees`, la finalisation ne se regare pas sur le
     drapeau, et la récup suit le rescellement au-delà des 4 h après le réveil.
     Banc : tests/test-nuit-filet-du-jour.js § 6 et § 7. */
  function scelleeParLeFilet(rec) { return !!(rec && +rec.filet > 0); }
  var JOURNAL_ORPHELIN_MS = 5 * 60000;
  var filetIci = { K: null, t: 0 }, filetT = null;
  window.flNuitFiletReglages = FILET_JOUR;
  function armerFilet(dans) {
    if (filetT) return;
    try {
      filetT = setTimeout(function () {
        filetT = null;
        try { window.flNuitPasse('FILET'); } catch (e) {}
      }, Math.max(5000, Math.min(dans + 1000, 20 * 60000)));
    } catch (e) { filetT = null; }
  }
  function journalOrphelin(rec, now) {
    return !!(rec && rec.etat === 'JOURNAL_IN_PROGRESS' && rec.tJournalOuvert > 0
              && now - rec.tJournalOuvert >= JOURNAL_ORPHELIN_MS);
  }
  function filetDuJour(K, rec, now) {
    try {
      if (K !== tk(0) || !rec) return null;
      if (!(rec.etat === 'DETECTED' || rec.etat === 'WAITING_FOR_USER' || rec.etat === 'JOURNAL_IN_PROGRESS'
            || rec.etat === 'FINALIZING' || rec.etat === 'AUTO_FINALIZING')) return null;
      if (provisoireOuverte(rec, now)) return null;
      /* Relecture du 15 déc. : un geste (cause USER) a ses propres bornes — orphelin à 5 min, plafond du
         geste, fermeture sans nuit. Le filet ne lui passe pas devant (glissé à 11:59:30, scellé à 12:00:01). */
      if (rec.cause === USER) return null;
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0) || now < m0 + FILET_JOUR.plancher * 60000) return null;
      /* La nuit relue jusqu'ici AVANT de juger : à la première passe d'un lancement, le cycle ne
         sait encore rien du réveil — on publierait une nuit qui court. */
      try { if (typeof window.flNuitRecouper === 'function') window.flNuitRecouper(K, now, true); } catch (e) {}
      var cyc = cycleDe(K);
      if (cyc && cyc.depuisReveil != null && cyc.depuisReveil < FILET_JOUR.apresReveil) return null;
      if (cyc && cyc.depuisReveil == null && cyc.etat === 'sommeil') return null;
      /* DEPUIS QUAND ÇA ATTEND. Pas seulement l'heure de la session : au lancement, une détection
         que le bracelet ne confirme pas est retirée puis refrappée (`flNuitDetecter`, 3 nov.) — son
         `tDetect` repartirait à zéro à chaque ouverture, et le filet ne jouerait jamais pour qui
         ouvre l'app une minute. On retient donc AU DISQUE la première passe où le filet était dû. */
      var t0 = [rec.tDetect, rec.tUser, rec.tFinal0, rec.tAttendue].filter(function (x) { return +x > 0; })
                 .reduce(function (a, b) { return Math.min(a, +b); }, Infinity);
      var vu = null;
      try { vu = DB.get(CLE_FILET + K, null); } catch (e) {}
      if (!(+vu > 0) || +vu > now) { vu = now; try { DB.set(CLE_FILET + K, now); } catch (e) {} }
      var depuis = Math.min(t0, +vu);
      if (filetIci.K !== K || !(filetIci.t > 0) || filetIci.t > now) filetIci = { K: K, t: now };
      var resteJour = FILET_JOUR.garee * 60000 - (now - depuis);
      var resteIci = FILET_JOUR.ici * 1000 - (now - filetIci.t);
      /* 16 déc. 2026 — le plafond ne se discute pas, mais il laisse sa chance au bracelet : pendant qu'il
         patiente, il lui demande sa nuit si son dernier morceau ne va pas jusqu'au réveil (`plafondDemande`). */
      plafondDemande(K, now);
      if (resteJour > 0 || resteIci > 0) return { pret: false, dans: Math.max(resteJour, resteIci) };
      return { pret: true, raison: 'passé ' + hhmmDe(FILET_JOUR.plancher) + ', la nuit attend depuis '
               + Math.round((now - depuis) / 60000) + ' min ('
               + rec.etat + (rec.raison ? ' — ' + rec.raison : '') + ') : on publie ce qu\'on a' };
    } catch (e) { return null; }
  }

  function passeDuJour(cause, maintenant) {
    var now = maintenant || Date.now();
    var K = tk(0);
    var out = { K: K, etat: null, agi: null };
    noterLaPasse(K, now);   /* 16 déc. 2026 — voir `fermetureAutoRetenue`, filtre d */
    try {
      /* ═══ v2210 — ON RECOUPE AVANT DE LIRE, JAMAIS APRÈS ═══════════════════
         Une nuit ESTIMÉE qui finit dans le futur met le cycle en `sommeil` et
         gare tout ce qui suit — c'est le matin du 4 septembre. La borne existe
         désormais, mais elle ne s'applique qu'au moment où la nuit est écrite :
         une nuit déjà stockée trop longue le resterait jusqu'à la prochaine
         livraison du bracelet. Or c'est précisément quand le bracelet ne livre
         PAS que ce chemin sert. On recoupe donc ici, en tête de la passe, avant
         que quiconque ne lise l'état. Le pré-contrôle de `flNuitRecouper` rend
         l'appel gratuit quand il n'y a rien à recouper — le cas normal. */
      try { if (typeof window.flNuitRecouper === 'function') window.flNuitRecouper(K); }
      catch (e) {}
      window.flNuitDetecter(K, now);
      var e = window.flNuitEtat(K, now);
      out.id = e.id; out.etat = e.etat;
      if (e.etat === 'SANS_NUIT') return out;
      /* Une nuit DUE n'a rien à finaliser : il n'y a pas encore de nuit. La
         passe s'arrête ici, et elle repassera — le pont la rappelle à chaque
         charge d'accueil, à chaque fin de synchro et au retour au premier
         plan, c'est-à-dire exactement quand la mesure peut être arrivée. */
      if (e.etat === 'EXPECTED') return out;
      /* 15 déc. 2026 — le journal orphelin, puis le filet du jour : voir leurs pavés, juste au-dessus. */
      var recF = lire(K);
      if (journalOrphelin(recF, now)) {
        tracer(recF.id, 'orphan journal closed', USER, recF.etat,
               'journal ouvert depuis ' + Math.round((now - recF.tJournalOuvert) / 60000)
               + ' min, le natif ne l\'a pas fermé (app tuée pendant l\'attente ?) — on le ferme comme le geste');
        var rjo = window.flNuitJournalTermine(K, now);
        out.agi = 'journal-orphelin'; out.resultat = rjo; out.etat = rjo.etat || out.etat;
        return out;
      }
      var fil = filetDuJour(K, recF, now);
      if (fil && !fil.pret) armerFilet(fil.dans);
      if (fil && fil.pret) {
        tracer(recF.id, 'day safety net', FILET, recF.etat, fil.raison);
        var rfi = window.flNuitFinaliser(K, FILET, now);
        out.agi = 'filet'; out.raison = fil.raison; out.resultat = rfi; out.etat = rfi.etat || out.etat;
        return out;
      }
      /* UNE NUIT FINALISÉE N'EST PAS UNE NUIT OUBLIÉE. On regarde une seule
         chose sur elle — s'est-elle recollée depuis le sceau — et une seule
         fois. Voir le pavé de `flNuitRendormissement`. */
      if (e.etat === 'FINALIZED') {
        /* 12 oct. 2026 — PAS PENDANT LA LIVRAISON. Le 9 octobre, la réouverture
           unique est partie sur la PREMIÈRE page rendue (3h20, récup 17) et a
           refusé les suivantes. On juge la nuit quand elle est là en entier.
           Voir `livraisonDiffereeEnCours`. */
        var filF = scelleeParLeFilet(lire(K));   /* v3149 — voir `scelleeParLeFilet` */
        var gardeF = filF ? null : livraisonDiffereeEnCours(K, now);
        if (gardeF) { out.attente = gardeF.raison; return out; }
        /* 31 oct. 2026 — ni pendant que la mémoire du bracelet arrive : la réouverture est unique. */
        var attS = filF ? null : attenteDesDonnees(K, now);
        if (attS) { out.attente = attS.raison; return out; }
        /* 11 nov. 2026 — un aperçu de nuit a SON juge, et il passe en premier :
           s'il retire l'aperçu, il n'y a plus de nuit scellée à promouvoir. */
        var recP = lire(K), ouvP = provisoireOuverte(recP, now);
        var rejP = !ouvP && provisoireARejuger(K, recP, now);   /* v3070 — close, mais le bracelet a écrit un sommeil depuis */
        if (ouvP || rejP) {
          var vp = veillerProvisoire(K, recP, now, rejP);
          if (vp.retire) {
            out.agi = 'apercu-retire'; out.id = vp.id; out.etat = vp.etat; out.raison = vp.raison;
            return out;
          }
          ouvP = ouvP && !vp.clos;
        }
        /* ═══ v2210 — LA PROMOTION SE DEMANDE AVANT LE RENDORMISSEMENT ═══════

           Les deux événements produisent le même symptôme — la nuit ne vaut
           plus ce qui est scellé — et le rendormissement, plus ancien, les
           attrapait tous les deux. C'est une erreur de diagnostic, et elle
           coûte : la nuit du bracelet arrivée après coup n'est PAS un
           recollement, elle est la même nuit enfin mesurée. La traiter comme un
           rendormissement consommerait l'unique réouverture — celle qu'il faut
           garder pour un VRAI retour au lit à 09 h.

           On pose donc la question la plus précise d'abord. Le rendormissement
           ne reste saisi que de ce qu'il est seul à savoir voir : une nuit qui
           s'allonge alors que sa source n'a pas changé. */
        /* v2367 — LE SCEAU D'ABORD : une session finalisée sans sceau laisse
           tous les écrans suivre le calcul vivant, et la promotion elle-même
           ne peut rien sans lui (elle compare AU sceau). Voir
           `flNuitRattraperSceau`. */
        var rs = window.flNuitRattraperSceau(K, now);
        if (rs.ok) out.sceauRattrape = true;
        var pr = window.flNuitPromouvoir(K, now);
        if (pr.ok) {
          out.agi = 'promotion'; out.raison = pr.raison;
          var rp = window.flNuitFinaliser(K, MESURE, now);
          out.resultat = rp; out.etat = rp.etat || 'FINALIZING';
          return out;
        }
        /* 11 nov. 2026 — tant que l'aperçu est ouvert, son juge est le seul à
           dire « rendormi » : ni prolongation, ni réouverture, ni question. */
        if (ouvP) return out;
        /* 21 oct. 2026 — la montre s'est tue, le pouls dormait encore, aucun
           pas : la nuit se prolonge SANS QUESTION (voir `flNuitRendormiQuestion`).
           Même extension que le « oui » : le stylo jusqu'au lever lu au cœur. */
        try {
          var ca = rendormiCandidat(K);
          if (ca && ca.p.source === 'pouls') {
            var ra = window.flNuitRendormiRepondre(K, true, now, true);
            if (ra && ra.ok) { out.agi = 'prolongee'; out.raison = ra.raison; return out; }
          }
        } catch (e) {}
        var ro = window.flNuitRouvrir(K, now);
        if (!ro.ok) return out;
        out.agi = 'reouverture'; out.raison = ro.raison;
        var rr = window.flNuitFinaliser(K, ro.cause || RENDORMI, now);
        out.resultat = rr; out.etat = rr.etat || 'FINALIZING';
        return out;
      }

      /* Une finalisation garée (la matière manquait au dernier passage) se
         reprend, quelle que soit la cause qui repasse : elle a déjà son
         verrou, elle ne peut pas se dédoubler. */
      if (e.etat === 'FINALIZING' || e.etat === 'AUTO_FINALIZING') {
        var r = window.flNuitFinaliser(K, e.cause || cause || AUTO, now);
        out.agi = 'reprise'; out.resultat = r; out.etat = r.etat || out.etat;
        return out;
      }
      if (e.etat === 'JOURNAL_IN_PROGRESS') return out;

      var d = window.flNuitAutoDecision(K, now);
      out.decision = d;
      if (!d.auto) return out;
      var ra = window.flNuitFinaliser(K, AUTO, now);
      out.agi = 'auto'; out.resultat = ra; out.etat = ra.etat || out.etat;
      return out;
    } catch (e2) { out.panne = e2.message; return out; }
  }

  /* ─────────────────────────────────────────────────────────────────────────
     ⑧ LA PORTE DE PUBLICATION — ce que les écrans ont le droit de montrer

     UNE SEULE FONCTION RÉPOND À « peut-on afficher un chiffre de ce matin ».
     `flAccueilData`, `flSommeilData` et `flRecupPublier` l'appellent tous les
     trois ; c'est ce qui interdit qu'un écran se replie sur la veille pendant
     qu'un autre attend. */
  window.flNuitPublicationOuverte = function (K) {
    K = K || tk(0);
    try {
      /* Un jour passé n'a pas de matin en cours : il se relit, il ne se
         retraite pas (doctrine v1463). */
      if (K !== tk(0)) return true;
      var rec = lire(K);
      /* ═══ PAS DE SESSION NE VEUT PLUS DIRE « RIEN NE CHANGE » — v2308 ═════
         La v2184 s'arrêtait ici, et c'est la ligne qui a montré à Dino la
         récupération de la veille à 07:49 le 10 septembre : à cette seconde-là
         le bracelet n'avait rien livré, aucune session n'existait, la porte
         restait donc ouverte et le repli sur la veille jouait — comme il est
         écrit qu'il doit jouer. Une nuit DUE ferme la porte aussi, et elle la
         ferme AVANT la mesure. Voir le pavé de `flNuitAttendue`. */
      if (!rec) {
        if (window.flNuitAttendue(K).due) return false;
        /* ═══ 12 sept. 2026, au soir — LA PORTE DOIT DIRE CE QUE SON LECTEUR SAIT

           L'ATTENTE QUI LAPSE EFFACE LA SESSION (`expectation lapsed`), et la
           nuit, elle, arrive quelques secondes ou une heure plus tard. Entre les
           deux, `lire(K)` rend `null` — donc cette porte rendait OUVERT — alors
           que le moteur A DÉJÀ une nuit pour ce jour et que personne ne l'a
           finalisée. `flNuitEtat`, dans le MÊME état, répond « DETECTED — nuit
           détectée, session pas encore frappée ». Deux lecteurs pour une question :
           la faute que ce fichier existe pour fermer.

           CE QUE ÇA A COÛTÉ, le 12 septembre à 10:03:11.356 — trois secondes
           après le lapse, avant qu'aucune passe n'ait refrappé la session : le
           cycle a publié ET SCELLÉ la récupération (23) sur la nuit ESTIMÉE que
           le moteur rendait à cette seconde — 185 min, 01:30 → 04:40, une
           fenêtre qui n'a jamais existé. Le sceau du jour était pris, et le
           remettre d'aplomb a consommé l'unique réouverture du cycle.

           LA RÈGLE, ET ELLE NE VAUT QUE LÀ : une nuit était DUE aujourd'hui,
           l'attente a lapsé (`nuitAttenteLapsee_`), et le moteur a une nuit —
           alors elle est à TRAITER, pas à publier. Sans marqueur (le cas de
           tous les jours, et de tous les bancs d'avant) rien ne change ; sans
           nuit non plus — une vraie nuit blanche rouvre la porte et rend les
           chiffres de la veille, c'est l'arbitrage de Dino du 10 septembre. */
        try {
          if (DB.get(CLE_LAPSE + K, null) && nuitDuBracelet(K)) return false;
        } catch (e) {}
        return true;
      }
      if (rec.etat !== 'FINALIZED') return false;
      /* ═══ 4 oct. 2026 — PAS D'AFFICHAGE SUR UNE LECTURE PARTIELLE DU MATIN ══
         Depuis la v2802, la nuit n'est plus lue pendant le sommeil (le 0120 la
         hacherait) : elle se lit EN ENTIER au réveil, page par page sur ~1 min.
         La nuit peut donc se finaliser sur les premières pages (réveil précoce)
         puis se rouvrir/resceller quand les dernières arrivent. Dino, 4 oct :
         « au réveil, un faux réveil affiché 5-10 s avant le vrai ». Tant que le
         pont natif signale une livraison différée EN COURS (`flSommeilDiffere`,
         posé la nuit, remis à 0 au "tout donné"), la porte reste fermée : un
         chargement plus long, jamais un chiffre faux — ce que Dino demande.
         Hors flux différé le drapeau est absent (tous les bancs, l'ancien
         monde, une migration), et rien ne change. Péremption 18 h comme
         `flNuitAutoDecision`, pour qu'un pont muet ne fige jamais la porte. */
      try {
        var _diff = +DB.get('flSommeilDiffere', 0) || 0;
        if (_diff > 0 && (Date.now() - _diff) < 18 * 3600000 && !scelleeParLeFilet(rec)) {
          var _liv = DB.get(CLE_LIVRE + K, null);
          if (!(_liv && _liv.ts)) return false;
        }
      } catch (e) {}
      return true;
    } catch (e) { return true; }
  };

  /* ─────────────────────────────────────────────────────────────────────────
     ⑨ LA FRONTIÈRE DU JOUR — « cette journée est-elle constituée ? »

     La porte ⑧ répond « a-t-on le droit d'afficher un chiffre de CE MATIN ».
     Celle-ci répond à l'autre moitié, et elle a coûté le 16 septembre :
     « la journée d'aujourd'hui a-t-elle une frontière ». Elle vit ICI parce
     que c'est le même métier — ce que les écrans ont le droit de montrer au
     réveil — et parce que `index.html` a un cliquet de lignes. */
  /* ═══ 16 sept. 2026 — LA JOURNEE D AUJOURD HUI A-T-ELLE UNE FRONTIERE ? ══════

     LA QUESTION EXISTE PARCE QUE TROIS MAGASINS DECRIVENT LA MEME NUIT et ne se
     remplissent pas a la meme seconde :
       · `nuitSess_<jour>`       — la SESSION, que lit la porte de publication ;
       · `sensor_<jour>`         — le CAPTEUR, que lit `sleepNight`, donc la tuile ;
       · `watch_<jour>.sommeils` — le REGISTRE, que lit `flJourLogique`.
     Une journee FLINT va d un sommeil au suivant : c est le REGISTRE qui pose sa
     frontiere. Tant qu il n a pas la nuit, la journee est celle ouverte la
     veille — DEUX cles civiles — et tout ce qui se somme sur ces cles (effort,
     calories, minutes par zone) porte deux jours. Pendant ce temps la session
     peut deja etre FINALIZED : la porte s ouvre, le score sort, les sommes
     mentent.

     CE QUE CA A DONNE, le 16 septembre au matin, en une seule image :
     Recuperation 85 et Sommeil 7h48 — ceux du matin — a cote d un effort de
     12,9/20 et de 3 364 kcal, qui etaient ceux d hier ajoutes a ceux du matin
     (2 800 + 563). Dino : « il ne doit pas exister de troisieme etat ».

     ELLE NE MORD QUE SUR UN DESACCORD, JAMAIS SUR UNE ABSENCE. Quand aucune nuit
     n existe pour aujourd hui — la nuit blanche du 14 aout, 00 h 21, « AOUT 13 A
     AUJOURD HUI » — l ancre reste hier A BON DROIT et cette porte repond « non ».

     UNE SEULE PORTE, ET C EST LE SUJET. `flAccueilData` et `flEffortData`
     affichent LE MEME effort, et `flEffortData` le dit depuis toujours : « deux
     ecrans qui liraient deux fenetres differentes finiraient par afficher deux
     nombres, et c est exactement ce que la source unique existe pour empecher ».
     Deux tests ecrits chacun de son cote finiraient par diverger ; il y en a un.
     Epinglee par `tests/test-accueil-coherent.js` et `tests/garde-journee-coherente.js`. */
  /* ═══ 6 oct. 2026 — LA CLÉ DE LA JOURNÉE QUI COURT, POUR CE QUI NE LIT QU'UN JOUR ══

     Dino, 27 sept. à 00 h 30 : « moniteur de santé et moniteur de stress, après
     minuit, ils disparaissent. Tant que ça n'a pas détecté de sommeil, c'est les
     mêmes données que la journée en cours. »

     La v2690 avait retenu la RANGÉE (garde native sur `journeeLogique.cles`).
     Restaient les CHIFFRES : six lectures du moteur prenaient `tk(0)` — la date
     du calendrier — et lisaient donc, dès 00 h 01, une journée civile neuve et
     vide. Mesuré sur la base de l'iPhone de Dino, tronquée à 00 h 30 le 6 oct.
     (journée logique encore ancrée au 5) : stress, SpO₂, FC, température, VFC,
     FC de repos et respiration rendaient TOUS « vide », pendant que la récup et
     le sommeil — qui passent déjà par la journée logique — tenaient.

     UNE SEULE RÈGLE pour les six, ici, chez la journée logique dont elle
     dérive (« une seconde règle de changement de jour finirait par tomber un
     jour à côté de l'autre ») : pour l'écart 0, la clé d'ANCRE de la journée
     qui court ; pour un jour passé, la date civile, comme avant.

     CE QUI NE CHANGE PAS, ET C'EST VOULU : avant minuit, et après un vrai
     sommeil, l'ancre EST la date du jour — ces six lectures rendent alors
     exactement ce qu'elles rendaient. Seule la fenêtre « minuit passé, pas
     encore dormi » bouge. Et une nuit sans bracelet ne fige pas l'ancre :
     `flJourLogique` coupe sur « aucune mesure » et sur la nuit muette.

     Index.html est au plafond de son cliquet : la règle vit ici, et ses six
     lecteurs l'appellent derrière une garde `typeof`. */
  window.flCleJourCourant=function(off){
   var o=Math.min(0,(off|0));
   if(o!==0)return tk(o);
   try{if(typeof window.flJourLogique==='function'){var j=window.flJourLogique();if(j&&j.cleAncre)return j.cleAncre;}}catch(e){}
   return tk(0);
  };

  window.flJourneeEnTraitement=function(K){try{
   K=K||tk(0);
   if(K!==tk(0))return false;            /* un jour passe n a pas de matin en cours */
   var ouverte=true;
   try{if(typeof flNuitPublicationOuverte==='function')ouverte=flNuitPublicationOuverte(K);}catch(e){}
   if(!ouverte)return true;              /* la nuit est due, detectee ou en cours : rien n est constitue */
   var n=null; try{if(typeof sleepNight==='function')n=sleepNight(K);}catch(e){}
   if(!n)return false;                   /* aucune nuit aujourd hui : la journee d hier continue */
   var J=null; try{if(typeof flJourLogique==='function')J=flJourLogique();}catch(e){}
   if(!(J&&J.cleAncre&&J.cleAncre!==K))return false;
   /* LE DESACCORD S ECRIT AU JOURNAL, UNE FOIS PAR JOUR. Il doit etre BREF — la
      charge qui finalise range aussi la nuit au registre, et la suivante retombe
      d aplomb. S il durait, l ecran resterait sur son carton « traitement en
      cours » sans que personne sache pourquoi, et une panne muette est ce que
      cette maison refuse. Une seule ligne : ce chemin part a chaque poussee
      douce, et le journal du telephone est deja le premier poste de depense. */
   try{ if(DB.get('flFrontiereDite',null)!==K){ DB.set('flFrontiereDite',K);
    var _fm='accueil ⚠ la nuit du '+K+' est servie mais la journee est encore '
           +'ancree au '+J.cleAncre+' — effort et calories retenus';
    try{console.log('[flint] '+_fm);}catch(e){}
    var _fn=window.webkit&&window.webkit.messageHandlers&&window.webkit.messageHandlers.flint;
    if(_fn)_fn.postMessage({cmd:'journal',texte:_fm});
   } }catch(e){}
   return true;
  }catch(e){return false;}};

  /* ═══════════════════════════════════════════════════════════════════════════
     UNE ESTIMATION NE TIENT PAS DEVANT UNE MESURE — v2210

     LE CAS, CELUI DU 4 SEPTEMBRE, ET IL EST ARRIVÉ APRÈS COUP. La nuit a été
     scellée à 08 h 11 sur l'ESTIMATION déduite de la fréquence cardiaque —
     00:05 → 08:10, 440 min — parce que le bracelet, bâillonné par
     l'interrupteur « bracelet nu », n'avait rien livré. À 08 h 43, l'interrupteur
     éteint, il a rendu SA nuit, gardée dans sa mémoire : 00:58 → 07:51,
     361 min, avec son hypnogramme, ses intervalles et sa SpO2.

     Quatre-vingts minutes d'écart, et l'app continuait d'afficher l'estimation.
     Pour toujours : la session était FINALIZED et son unique réouverture avait
     déjà été consommée par le faux rendormissement du matin.

     CE N'EST PAS LE MÊME ÉVÉNEMENT QU'UN RENDORMISSEMENT, et c'est pour ça que
     le mécanisme d'à côté ne pouvait pas s'en charger. Là-bas, la nuit a
     CHANGÉ ; ici, elle n'a jamais bougé — c'est notre CONNAISSANCE d'elle qui
     est passée du calcul d'appoint à la mesure. Le sceau existe pour empêcher
     un nombre de changer tout seul, jamais pour préférer une déduction à un
     fait.

     LA RÈGLE, ET ELLE EST ÉTROITE : le bracelet a livré SON sommeil principal
     (`mainSleep`, source `ble` — pas une saisie, pas une graine), et la nuit
     scellée s'en écarte de plus des cinq minutes de bruit de la maison. Alors
     on rescelle sur la mesure.

     ⚠️ UNE FOIS PAR JOUR, et sous son PROPRE compteur (`nuitPromu_`). Il ne
     partage pas celui du rendormissement : les deux événements sont
     indépendants, et faire payer l'un pour l'autre laisserait exactement le
     trou du 4 septembre. */
  var CLE_PROMU = 'nuitPromu_';

  /* Le sommeil principal MESURÉ PAR LE BRACELET, s'il est arrivé. `source` est
     le champ que pose le pont V8 ; une nuit saisie à la main ou semée par
     l'atelier ne le porte pas, et elle n'a rien à promouvoir. */
  function mesureBracelet(K) {
    try {
      var w = (typeof window.watchOf === 'function') ? window.watchOf(K) : null;
      var L = (w && Array.isArray(w.sommeils)) ? w.sommeils : [];
      for (var i = 0; i < L.length; i++) {
        var s = L[i];
        if (!s || s.type !== 'mainSleep') continue;
        if (s.source !== 'ble') continue;
        return s;
      }
    } catch (e) {}
    return null;
  }

  /* ═══ 1er oct. 2026 — LE SCORE AUSSI PEUT ÊTRE NÉ SUR UNE ESTIMATION ═══════
     Cette nuit-là, le SCORE a été scellé à 02:32 sur l'estimation par le pouls
     (240 min, VFC de la puce gonflée par l'éveil : 70). À 08:20, « Tu t'es
     rendormi ? — Oui » a rescellé la NUIT sur la mesure (139 min) ; le score,
     lui, est resté : sa réouverture unique avait été brûlée à 02:32 par
     l'estimation qui grandissait. Cette porte-ci ne regardait que le sceau de
     la nuit — devenu une mesure par l'autre chemin, elle ne voyait plus rien à
     promouvoir, et 70 restait affiché pour une nuit de 2h19.
     LA RÈGLE NE S'ÉLARGIT PAS : seul un score calculé sur une ESTIMATION cède,
     une fois (`nuitPromu_`). Un score scellé sur une mesure garde le verrou de
     la journée (« il doit être verrouillé toute la journée », 25 sept.).
     Le sceau dit désormais sa nuit (`nuit`, flint-recup-cycle.js) ; un sceau
     d'avant ce correctif se reconnaît à quatre indices, tous requis. */
  function scoreSurEstimation(K, rf, m) {
    try {
      if (!rf || !rf.e || rf.e.sleepMin == null) return false;
      if (rf.nuit) return rf.nuit === 'estimation';
      var e = rf.e;
      /* VFC de la puce faute de RMSSD (une nuit estimée n'a pas de découpe),
         aucune couverture de tranches, et un coucher à plus de cinq minutes de
         celui que le bracelet a mesuré. */
      if (!(e.hrvSrc === 'puce' && e.couv == null && e.bord == null && e.vfcMinutes == null)) return false;
      if (!m || m.debut == null || e.bedMin == null || e.wakeMin == null) return false;
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0)) return false;
      var deb = m0 + e.bedMin * 60000, fin = m0 + e.wakeMin * 60000;
      if (deb >= fin) deb -= 86400000;
      return Math.abs(deb - m.debut) > SEUIL_RENDORMI_MIN * 60000;
    } catch (er) { return false; }
  }

  /* ═══ 13 oct. 2026 — LE MOTEUR N'A PAS DÉCOUPÉ, LE BRACELET A MESURÉ ══════

     LA NUIT DU 12 AU 13 OCTOBRE. La nuit est scellée à 01:43 sur une
     ESTIMATION (21:50 → 01:39, 200 min, score 31) pendant que Dino dort — son
     cœur est à 45, le plus bas de la nuit. À 09:09 la montre rend enfin ce
     qu'elle gardait : `watch_<K>.sommeils` porte un `mainSleep/ble` de
     221 min (03:32 → 08:35), et `watch_<K>.night` le confirme. La promotion
     aurait dû partir là. Elle n'est jamais partie : `sleepNight(K)` rendait
     `null` — « les intervalles R-R de la nuit arrivent encore, pas de nuit
     découpée pour ce jour » — et la porte abandonnait sur cette seule ligne.
     La réouverture, elle, était déjà brûlée depuis 01:39. Résultat : cent
     quarante refus en silence entre 09:10 et 09:23, et 3h20 affichées pour une
     nuit que WHOOP voit à 6h42.

     LA MESURE DU BRACELET EST DÉJÀ DANS LA MAIN — `m`, deux lignes plus haut.
     Le découpage du moteur est un CONFORT (il rend les stades, les bornes) ;
     il n'est pas la condition d'existence de la nuit. Quand il manque, la
     durée mesurée par le bracelet suffit à dire « l'estimation ne tient pas ».
     La règle de promotion ne s'élargit pas d'un pouce : c'est toujours une
     estimation qui cède devant une mesure, une seule fois (`nuitPromu_`). */
  function dureeMesuree(n, m) {
    if (n && n.asleep != null) return { min: +n.asleep, via: 'moteur' };
    if (m && m.sleepMin != null) return { min: +m.sleepMin, via: 'bracelet' };
    return null;
  }

  /* ═══ 22 nov. 2026 — LE SCEAU PORTAIT SUR UNE AUTRE NUIT QUE CELLE QUE LE FITCARE CONFIRME ═══════
     LA NUIT DU 21 AU 22 NOV. Dino reste immobile de 23:40 à 02:20 (pouls 55-60, aucun pas), se lève,
     se couche vers 03:40. À 04:01 l'app est relancée (une pose) : l'automate du matin voit la soirée
     comme une nuit finie et la scelle en fond à 04:46 — 2 h 40, « estimation », score 36, récup 13.
     À 09:28 le bracelet rend sa nuit (03:46 → 09:38), le moteur l'écrit — et rien ne bouge : le haut
     de la page garde 23:40 → 02:20 pendant que le dessin montre 03:46 → 09:38. La promotion répondait
     « le bracelet n'a toujours pas livré sa nuit » : `mesureBracelet` ne connaît que le sommeil
     `mainSleep/ble` de l'ancien bracelet, et le Fitcare a rendu la sienne en QUATRE morceaux (trois
     rangés en siestes, le dernier non valide). Sur un Fitcare cette porte ne s'ouvrait donc jamais.
     LA RÈGLE, ÉTROITE : jour Fitcare, sceau né d'une ESTIMATION, et la nuit que le moteur a écrite
     (`watch_.night`, qu'il n'écrit sur un Fitcare qu'avec la confirmation du bracelet) NE RECOUVRE
     PAS l'intervalle scellé — à dix minutes près. Ce n'était pas la même nuit : l'estimation cède, une
     fois (`nuitPromu_`, inchangé). Une nuit scellée qui recouvre celle du bracelet (un rendormissement,
     une nuit qui s'allonge) reste aux portes qui la traitent déjà. Banc : test-nuit-sceau-hors-nuit.js. */
  window.flNuitSceauHorsNuit = function (f, nuit, minuitMs) {
    try {
      if (!f || f.bedMin == null || f.wakeMin == null || !nuit || !(nuit.sleepStart > 0) || !(nuit.sleepEnd > nuit.sleepStart)) return false;
      if (minuitMs == null || isNaN(minuitMs)) return false;
      var deb = minuitMs + (+f.bedMin) * 60000, fin = minuitMs + (+f.wakeMin) * 60000;
      if (deb >= fin) deb -= 86400000;
      var commun = Math.min(fin, +nuit.sleepEnd) - Math.max(deb, +nuit.sleepStart);
      return commun <= 10 * 60000;
    } catch (e) { return false; }
  };
  function nuitFitcareHorsDuSceau(K, f) {
    try {
      if (!f || f.src !== 'estimation' || !jourFitcare(K)) return null;
      var w = (typeof window.watchOf === 'function') ? window.watchOf(K) : null, n = w && w.night;
      if (!n || n._est || n.sleepMin == null) return null;   /* `_est` : une estimation au pouls n'est pas une mesure */
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (!window.flNuitSceauHorsNuit(f, n, m0)) return null;
      return { type: 'mainSleep', source: 'ble', debut: +n.sleepStart, fin: +n.sleepEnd, sleepMin: +n.sleepMin, via: 'nuitFitcare' };
    } catch (e) { return null; }
  }
  window.flNuitMesureArrivee = function (K) {
    K = K || tk(0);
    var out = { promouvoir: false, raison: null };
    try {
      var f = DB.get(CLE_NUIT + K, null);
      if (!f || f.asleep == null) { out.raison = 'aucune nuit scellée'; return out; }
      var rf = null;
      try { rf = DB.get('recovFige_' + K, null); } catch (e) {}
      var m1 = rf ? mesureBracelet(K) : null;
      if (m1 && scoreSurEstimation(K, rf, m1)) {
        var n1 = null;
        try { n1 = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
        var q1 = dureeMesuree(n1, m1);
        var d1 = q1 ? Math.abs((+rf.e.sleepMin || 0) - q1.min) : 0;
        if (d1 > SEUIL_RENDORMI_MIN) {
          out.promouvoir = true;
          out.ecart = d1;
          out.via = q1.via;
          out.raison = 'le score portait encore sur l\'estimation : ' + rf.e.sleepMin + ' → ' + q1.min
                     + ' min (' + d1 + ' min d\'écart, ' + q1.via + ') — une estimation ne tient pas devant une mesure';
          return out;
        }
      }
      if (f.src === 'ble') { out.raison = 'la nuit scellée vient déjà de la mesure'; return out; }
      var m = mesureBracelet(K);
      if (!m) m = nuitFitcareHorsDuSceau(K, f);   /* 22 nov. 2026 — voir plus bas */
      if (!m) { out.raison = 'le bracelet n\'a toujours pas livré sa nuit'; return out; }
      var n = null;
      try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
      var q = dureeMesuree(n, m);
      if (!q) { out.raison = 'le bracelet a livré sa nuit sans durée exploitable'; return out; }
      n = { asleep: q.min };
      /* On compare au SCEAU, pas à la dernière lecture : c'est l'écart que
         l'utilisateur a sous les yeux. Le même seuil que partout ici. */
      var d = Math.abs((+f.asleep || 0) - (+n.asleep || 0));
      if (d <= SEUIL_RENDORMI_MIN) {
        out.raison = 'la mesure confirme l\'affichage (' + d + ' min d\'écart)';
        return out;
      }
      out.promouvoir = true;
      out.ecart = d;
      out.raison = 'le bracelet a livré sa nuit : ' + f.asleep + ' → ' + n.asleep
                 + ' min (' + d + ' min d\'écart) — une estimation ne tient pas '
                 + 'devant une mesure';
      return out;
    } catch (e) { out.raison = 'promotion : ' + e.message; return out; }
  };

  window.flNuitPromouvoir = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var res = { ok: false, raison: null };
    try {
      var rec = lire(K);
      if (!rec || rec.etat !== 'FINALIZED') { res.raison = 'rien à promouvoir'; return res; }
      var p = window.flNuitMesureArrivee(K);
      if (!p.promouvoir) { res.raison = p.raison; return res; }
      var deja = +DB.get(CLE_PROMU + K, 0) || 0;
      if (deja >= 1) {
        res.raison = 'la nuit a déjà été rescellée sur la mesure';
        return res;
      }
      try { DB.set(CLE_PROMU + K, deja + 1); } catch (e) {}
      /* Le score de récupération se recalcule AVEC la nuit : il portait sur une
         nuit qui n'a pas eu lieu. On lève donc aussi son sceau — c'est le seul
         endroit de la maison qui en ait le droit, et il ne l'a que parce que la
         nuit dessous a changé de nature. */
      try { DB.set('recovFige_' + K, null); } catch (e) {}
      try { DB.set('recovReouv_' + K, 0); } catch (e) {}
      /* ═══ 1er oct. 2026 — ET LA RÉOUVERTURE DU RENDORMISSEMENT EST RENDUE ═══
         Cette nuit-là, l'estimation par le pouls a suivi l'horloge pendant
         que Dino était couché éveillé (02:00 → 02:30) : `flNuitRouvrir` y a vu
         « la nuit s'est recollée » et a dépensé l'UNIQUE réouverture sur une
         nuit qui n'existait pas. La mesure promue, un vrai rendormissement à
         03:00 aurait été refusé — 1h14 et 5 % affichés toute la journée pour
         une nuit de 5h40 (rejoué : outils/rejeu-insomnie-1oct.js).
         Une réouverture consommée sur une ESTIMATION n'a rien mesuré ; la
         promotion change la nature de la nuit, son compteur repart avec elle.
         Le principe « une seule réouverture » est intact : il vaut pour la
         nuit mesurée, celle que l'on scelle ici. */
      try { DB.set('nuitReouv_' + K, 0); } catch (e) {}
      rec.etat = 'FINALIZING';
      rec.cause = MESURE;
      rec.tFinal0 = now;
      rec.tFinal = null;
      rec.raison = p.raison;
      ecrire(K, rec);
      tracer(rec.id, 'measured night promoted', MESURE, rec.etat, p.raison);
      res.ok = true; res.raison = p.raison;
      return res;
    } catch (e) { res.raison = 'promotion : ' + e.message; return res; }
  };

  /* ═══ ET SI JE ME RENDORS APRÈS AVOIR TRAITÉ ? ════════════════════════════

     Dino, le 3 septembre : « si je clique sur Traiter et qu'en fait je me
     rendors après, il faut bien que ça reprenne le sommeil. »

     IL MET LE DOIGT SUR LE TROU DE CETTE REFONTE, et c'est le point où deux
     règles justes se contredisent :

       · un clic sur « Traiter » vaut déclaration — c'est ce qui autorise à
         sceller en `grace` (doctrine de TRAITER, v1236) ;
       · et la fenêtre de grâce existe PRÉCISÉMENT parce qu'un rendormissement
         peut encore recoller la nuit, jusqu'à `reveilCoupeNuit` (4 h).

     Traiter à 07 h puis se rendormir de 07 h 30 à 09 h, c'est perdre une heure
     et demie de sommeil derrière un sceau. Inacceptable : le sceau est là pour
     empêcher un nombre de CHANGER TOUT SEUL, pas pour empêcher une nuit
     d'exister.

     LA DISTINCTION EST CELLE QUE LA MAISON FAIT DÉJÀ (`motifReouverture`,
     v2037) : on refuse le BRUIT — une VFC qui gagne une minute, un re-staging
     de ±3 min, un journal rempli après coup — et on accepte le FAIT : la nuit
     elle-même a changé. Un rendormissement recollé n'est pas une dérive de
     capteur, c'est une autre nuit.

     ON COMPARE À L'INSTANTANÉ SCELLÉ, pas à la dernière lecture : `nuitFige_`
     porte exactement ce qui a été publié, donc l'écart mesuré est celui que
     l'utilisateur a sous les yeux. Le seuil est celui de la maison
     (`SEUIL_NUIT_MIN`, 5 min) — cinq minutes de sommeil déplacent le score de
     moins d'un point, et rouvrir pour ça consommerait l'unique réouverture
     pour du bruit.

     ⚠️ UNE SEULE FOIS. `nuitReouv_<K>` compte. Une nuit qui se rouvre deux fois
     n'est plus une nuit qui se recolle, c'est une oscillation — et l'écran
     retomberait dans « plusieurs versions successives », l'interdit n° 1. */
  var SEUIL_RENDORMI_MIN = 5;
  var SEUIL_RECOLLE_MIN = 30;   /* 4 nov. 2026 — voir plus bas */

  /* 4 nov. 2026 — le premier instant (« HH:MM ») où le téléphone était déverrouillé entre deux
     minutes du jour K (réveil scellé → réveil recalculé), ou null. Les périodes viennent de
     `flVerrouPeriodes` : le téléphone en main en ce moment compte (voir flint-sommeil.js). */
  function telephoneEntre(K, deMin, aMin) {
    try {
      if (typeof window.flVerrouPeriodes !== 'function' || typeof flMinuitMsDe !== 'function') return null;
      var m0 = flMinuitMsDe(K), a = m0 + (+deMin) * 60000, b = m0 + (+aMin) * 60000;
      if (b < a) b += 86400000;
      var w = DB.get('watch_' + K, null) || {};
      var ev = (Array.isArray(w.verrou) ? w.verrou : []).filter(function (x) { return x && +x[0] > 0; })
        .map(function (x) { return [+x[0], +x[1] ? 1 : 0]; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; });
      var per = window.flVerrouPeriodes(ev, 60);
      for (var i = 0; i < per.length; i++) {
        var u = per[i][0] * 1000, v = per[i][1] * 1000;
        if (v > a && u < b) { var t = new Date(Math.max(u, a)); return hhmmDe(t.getHours() * 60 + t.getMinutes()); }
      }
    } catch (e) {}
    return null;
  }

  window.flNuitRendormissement = function (K, confirme) {   /* confirme : « oui, je me suis rendormi » — le téléphone ne compte plus */
    K = K || tk(0);
    var out = { rendormi: false, raison: null };
    try {
      var f = DB.get(CLE_NUIT + K, null);
      if (!f || f.asleep == null) { out.raison = 'aucune nuit scellée'; return out; }
      var n = null;
      try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
      if (!n || n.asleep == null) { out.raison = 'le moteur ne rend plus cette nuit'; return out; }
      function ecart(a, b) { return Math.abs((+a || 0) - (+b || 0)); }
      function ecartMinute(a, b) {
        if (a == null || b == null) return ecart(a, b);
        var d0 = Math.abs((+a || 0) - (+b || 0));
        return Math.min(d0, 1440 - d0);
      }
      var d = Math.max(ecart(f.asleep, n.asleep),
                       ecartMinute(f.bedMin, n.bedMin),
                       ecartMinute(f.wakeMin, n.wakeMin));
      if (d <= SEUIL_RENDORMI_MIN) {
        out.raison = 'la nuit n\'a pas bougé (' + d + ' min d\'écart, on en tolère '
                   + SEUIL_RENDORMI_MIN + ')';
        return out;
      }
      out.avant = { asleep: f.asleep, bedMin: f.bedMin, wakeMin: f.wakeMin };
      out.apres = { asleep: n.asleep, bedMin: n.bedMin, wakeMin: n.wakeMin };
      /* ═══ 4 nov. 2026 — SE RENDORMIR, C'EST UN RÉVEIL QUI RECULE ═══════════════════════════════
         Ce matin-là, la nuit scellée à 07:50 (23:58 → 07:35, 442 min) oscillait ensuite entre 442 et
         434 minutes dormies, pendant que les mesures en retard finissaient d'arriver — le RÉVEIL,
         lui, restait à 07:35. Huit minutes d'écart sur le compte : « Tu t'es rendormi », tout l'écran
         repassé en traitement, alors que Dino parlait sur son téléphone depuis 07:39.
         Un rendormissement ne se lit qu'à un réveil qui RECULE de plus de 5 min, et sans téléphone
         déverrouillé entre l'ancien réveil et le nouveau. Une nuit qui bouge autrement est la même
         nuit mieux mesurée (`change`) : de moins de 30 min, l'appelant la rescelle en silence quand
         elle est stable (`corrigerSiStable`) — sans rien rouvrir, sans bandeau ; de 30 min et plus
         (la page de la nuit arrivée en retard : 221 → 383 min, section 18 du banc), elle se rouvre
         comme une MESURE arrivée (`recolle`), jamais comme un rendormissement. */
      var recul = (((+n.wakeMin || 0) - (+f.wakeMin || 0)) % 1440 + 1440 + 720) % 1440 - 720;
      if (!(recul > SEUIL_RENDORMI_MIN)) {
        out.change = true;
        out.recolle = d >= SEUIL_RECOLLE_MIN;
        out.raison = 'la nuit a bougé sans que le réveil recule (' + f.asleep + ' → ' + n.asleep + ' min, réveil '
                   + hhmmDe(f.wakeMin) + ' → ' + hhmmDe(n.wakeMin) + ') : la même nuit, mieux mesurée';
        return out;
      }
      /* 18 déc. 2026 — LE BRACELET A VU LE RENDORMISSEMENT : SEUL LE TÉLÉPHONE PENDANT CE SOMMEIL-LÀ COMPTE. Réveillée à
         08:49, une heure sur son téléphone au lit, rendormie de 09:49 à 11:19 : le bracelet écrit ce sommeil, le moteur
         lit 11:15 — et le téléphone de 08:49-09:49, AVANT le rendormissement, gardait le sceau à 08:45 : 1 h 30 de
         sommeil montrée nulle part. Quand un morceau du bracelet né après l'ancien réveil couvre le nouveau, on ne
         regarde le téléphone qu'à l'intérieur de ce morceau (5 min après son début). Sans lui, comme avant.
         Banc : tests/test-reveil-rendormi-hasard.js. */
      var deTel = f.wakeMin;
      try {
        var wR = DB.get('watch_' + K, null) || {}, m0R = flMinuitMsDe(K);
        var finVieux = m0R + (+f.wakeMin) * 60000, finNeuf = m0R + (+n.wakeMin) * 60000;
        if (finNeuf < finVieux) finNeuf += 86400000;
        [wR.nuitFitcare].concat(Array.isArray(wR.siestesFitcare) ? wR.siestesFitcare : []).forEach(function (x) {
          if (!x || !(+x.debut > 0) || !(+x.fin > +x.debut)) return;
          var d = +x.debut * 1000, e = +x.fin * 1000;
          if (d >= finVieux - 5 * 60000 && d < finNeuf && e >= finNeuf - 10 * 60000) {
            var md = Math.round((d - m0R) / 60000) + 5;
            if (((md - (+deTel)) % 1440 + 1440) % 1440 < 720) deTel = md;
          }
        });
      } catch (eR) {}
      var tel = confirme === true ? null : telephoneEntre(K, deTel, n.wakeMin);
      if (tel) {
        out.change = true;
        out.raison = 'le réveil reculerait de ' + hhmmDe(f.wakeMin) + ' à ' + hhmmDe(n.wakeMin)
                   + ', mais le téléphone était déverrouillé à ' + tel + ' : pas rendormi';
        return out;
      }
      out.rendormi = true;
      out.raison = 'la nuit s\'est recollée : ' + f.asleep + ' → ' + n.asleep + ' min ('
                 + f.bedMin + '→' + n.bedMin + ' / ' + f.wakeMin + '→' + n.wakeMin + ')';
      return out;
    } catch (e) { out.raison = 'rendormissement : ' + e.message; return out; }
  };

  /* La réouverture elle-même : elle remet la session en traitement, ce qui
     referme la porte de publication — l'écran repasse donc par l'état de
     traitement, une fois, et rien ne clignote entre les deux. */
  /* ═══ 12 sept. 2026 — UNE SESSION FINALISÉE SANS SCEAU N'EST PAS FINIE ═══

     LE SCEAU EST TOUT CE QUI TIENT LE NOMBRE. `flNuitServir` le ressert à
     chaque lecture ; sans lui, la tuile Sommeil, l'écran Ma nuit et la fiche
     suivent `sleepNight()`, c'est-à-dire le calcul VIVANT, qui se refait à
     chaque tranche que la montre livre. Le 12 septembre à 10 h 28, Dino a vu
     4h05 puis 3h13 dans la même minute, sur le même écran, pour la même nuit.

     OR UNE SESSION PEUT NAÎTRE FINALIZED SANS Être PASSÉE PAR LA FINALISATION :
     c'est la migration, juste au-dessus. Et une fois FINALIZED, plus rien ne
     scelle — `flNuitFinaliser` rend « nuit déjà finalisée » à son verrou, et
     `flNuitMesureArrivee` refuse de promouvoir faute de sceau à comparer. L'état
     est un cul-de-sac : il dure toute la journée, et le nombre bouge tout du
     long.

     ON NE ROUVRE PAS LA SESSION — la migration a peut-être raison, et rouvrir
     ferait disparaître des chiffres qu'on affiche déjà (l'interdit de Dino :
     « une nuit provisoire affichée puis remplacée »). ON SCELLE, ce qui est le
     seul geste qui manquait, ET SEULEMENT QUAND LA NUIT NE BOUGE PLUS : le
     cycle sait le dire (`finale`, `grace`), et sceller en pleine collecte
     figerait un chiffre intermédiaire — exactement le défaut qu'on ferme.

     Le sceau porte `rattrape: true` : une nuit scellée ici ne l'a pas été par
     une finalisation, et le journal doit pouvoir le dire des mois après. `src`
     se calcule comme partout ailleurs, donc une nuit déduite de la fréquence
     cardiaque garde sa promotion quand le bracelet livre enfin. */
  window.flNuitRattraperSceau = function (K, maintenant) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var res = { ok: false, raison: null };
    try {
      var rec = lire(K);
      if (!rec || rec.etat !== 'FINALIZED') { res.raison = 'la session n\'est pas finalisée'; return res; }
      var f = DB.get(CLE_NUIT + K, null);
      if (f && f.asleep != null) { res.raison = 'la nuit est déjà scellée'; return res; }
      /* DEUX FAÇONS DE SAVOIR QUE LE CHIFFRE PEUT ÊTRE FIGÉ, et il en faut
         deux. La première est celle du cycle : la nuit ne bouge plus. La
         seconde existe parce que la première peut ne JAMAIS arriver — le
         12 septembre, la nuit de Dino oscillait encore entre deux fenêtres
         à midi (05:30→10:05, 245 min / 05:51→10:04, 193 min), donc
         signature changée, donc `collecte` à chaque passage. Une session qui
         se dit FINALIZED depuis plus de vingt minutes sans avoir rien scellé
         ne scellera jamais toute seule : entre un chiffre figé et un chiffre
         qui saute sous les yeux, Dino a tranché — et le stylo reste là pour
         corriger (`flNuitResceller`). */
      var cyc = cycleDe(K);
      var pose = !!(cyc && (cyc.etat === 'finale' || cyc.etat === 'grace'));
      var vieille = !!(rec.tFinal && (now - rec.tFinal) >= MIGRATION_VIEILLE_MS);
      if (!pose && !vieille) {
        res.raison = 'la nuit bouge encore (' + (cyc ? cyc.etat : 'cycle absent') + ')';
        return res;
      }
      var n = null;
      try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
      if (!n || n.asleep == null) { res.raison = 'le moteur de sommeil ne rend pas cette nuit'; return res; }
      var fige = { asleep: n.asleep, awake: (n.awake != null ? n.awake : null),
                   bedMin: (n.bedMin != null ? n.bedMin : null),
                   wakeMin: (n.wakeMin != null ? n.wakeMin : null),
                   efficiency: (n.efficiency != null ? n.efficiency : null),
                   deep: (n.deep != null ? n.deep : null), rem: (n.rem != null ? n.rem : null), light: (n.light != null ? n.light : null),
                   src: (mesureBracelet(K) ? 'ble' : 'estimation'),
                   ts: new Date(now).toISOString(), gen: SESSION_GEN, id: rec.id,
                   rattrape: true };
      try { var _ds2 = window.flNuitDessin(n); if (_ds2) fige.stages = _ds2; } catch (eD) {}   /* 22 nov. 2026 — le dessin de la nuit scellée */
      if (!DB.set(CLE_NUIT + K, fige)) { res.raison = 'écriture du sceau refusée'; return res; }
      /* Le score de sommeil suit le même sort : sans lui, l'autre nombre de la
         nuit se recalcule aussi à chaque lecture. Même fonction, même case et
         même forme que dans la finalisation — jamais un second calcul. */
      try {
        if (DB.get(CLE_SCORE + K, null) == null && typeof window.flScoreSommeil === 'function') {
          var sc = window.flScoreSommeil(K, fige.asleep, fige.awake);
          if (sc && sc.score != null)
            DB.set(CLE_SCORE + K, { s: sc.score, ts: fige.ts, gen: SESSION_GEN, id: rec.id });
        }
      } catch (e) {}
      tracer(rec.id, 'seal caught up', rec.cause || null, rec.etat,
             'coucher ' + fige.bedMin + ' → réveil ' + fige.wakeMin + ', ' + fige.asleep
             + ' min — finalisée sans sceau, chaque écran suivait le calcul vivant'
             + (pose ? '' : ' (nuit encore mouvante, session finalisée depuis '
                            + Math.round((now - rec.tFinal) / 60000) + ' min)'));
      /* 12 septembre 2026 — LE SCORE SUIT LE SCEAU RATTRAPÉ, comme il suit la
         finalisation (étape 5 de `flNuitFinaliser`). Sur le téléphone de Dino,
         `recovFige_2026-9-12` porte 23, calculé à 10:03:11 sur une nuit de
         185 min (01:30 → 04:40) qui n'est ni la mesurée ni l'estimée ; le sceau
         rattrapé dit 193 min, 05:51 → 10:04. Sans cet appel, `flRecupPublier`
         relit un score verrouillé (« nuit finalisée — le score se relit ») et
         ne compare jamais l'instantané scellé à la nuit scellée. Le troisième
         argument lève ce verrou ; derrière, c'est l'unique réouverture
         contrôlée du cycle qui décide (motif « la nuit a changé »), et elle
         refuse la seconde. Rien d'autre n'est ajouté : un chemin existant, un
         appelant de plus. */
      var r = null;
      try {
        if (typeof window.flRecupPublier === 'function')
          r = window.flRecupPublier(K, 'rattrapage', true);
      } catch (e) { r = null; }
      if (r && r.publie) {
        tracer(rec.id, 'recovery re-judged after seal', rec.cause || null, rec.etat,
               (r.raison || '') + (r.s != null ? ' → ' + r.s : ''));
      }
      res.ok = true; res.fige = fige; res.recup = r;
      return res;
    } catch (e) { res.raison = 'rattrapage du sceau : ' + e.message; return res; }
  };

  window.flNuitRouvrir = function (K, maintenant, confirme) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var res = { ok: false, raison: null };
    try {
      var rec = lire(K);
      if (!rec || rec.etat !== 'FINALIZED') { res.raison = 'rien à rouvrir'; return res; }
      /* 15 déc. 2026 (relecture v3149) — LE STYLO A LE DERNIER MOT. Une nuit corrigée à la main n'est
         rouverte ni par la mesure ni par le fichier du bracelet arrivé ensuite (avant : un stylo posé
         sur une nuit estimée était écrasé par la réouverture MESURE). Seule la personne elle-même,
         en confirmant « Tu t'es rendormi ? », peut la rouvrir. Même règle que `corrigerSiStable`. */
      if (!confirme) {
        var fM = DB.get(CLE_NUIT + K, null), wM = DB.get('watch_' + K, null);
        if ((fM && (fM.src === 'manuel' || fM.rescelle === 'manuel'))
            || (wM && wM.night && wM.night.source === 'manuel')) {
          res.raison = 'nuit corrigée à la main : on ne la rouvre pas';
          return res;
        }
      }
      var r = window.flNuitRendormissement(K, confirme);
      if (!r.rendormi && !r.recolle) {
        res.raison = r.raison;
        /* 4 nov. 2026 — la même nuit mieux mesurée : rescellée en silence quand elle tient. */
        if (r.change) {
          var cs0 = corrigerSiStable(K, rec, r, now);
          if (cs0.corrige) res.corrige = cs0;
          if (cs0.raison) res.raison = r.raison + ' · ' + cs0.raison;
        }
        return res;
      }
      var deja = +DB.get('nuitReouv_' + K, 0) || 0;
      if (deja >= 1) {
        var cs = corrigerSiStable(K, rec, r, now);
        if (cs.corrige) { res.raison = cs.raison; res.corrige = cs; return res; }
        res.raison = 'une réouverture a déjà eu lieu — la seconde est refusée'
                   + (cs.raison ? ' · ' + cs.raison : '');
        tracer(rec.id, 'reopen refused', RENDORMI, rec.etat, res.raison);
        return res;
      }
      try { DB.set('nuitReouv_' + K, deja + 1); } catch (e) {}
      rec.etat = 'FINALIZING';
      rec.cause = r.rendormi ? RENDORMI : MESURE;   /* 4 nov. 2026 — « Tu t'es rendormi » pour un vrai rendormissement seulement */
      rec.tFinal0 = now;
      rec.tFinal = null;
      rec.raison = r.raison;
      ecrire(K, rec);
      tracer(rec.id, 'sleep reopened', rec.cause, rec.etat, r.raison);
      res.ok = true; res.raison = r.raison; res.cause = rec.cause;
      return res;
    } catch (e) { res.raison = 'réouverture : ' + e.message; return res; }
  };

  /* ═══ 2 nov. 2026 — UNE NUIT JUSTE NE RESTE PLUS DERRIÈRE UN SCEAU FAUX ═══

     LA NUIT DU 1er AU 2 NOVEMBRE. Rendormi après la détection de 08:00, Dino
     consomme l'unique réouverture ; la nuit se rescelle à 08:34 sur
     00:36 → 08:27 — un pouls DOUBLÉ par le bracelet de 00:00 à 00:35 passait
     pour un éveil. À midi, la v3018 sait diviser ce pouls par deux : le moteur
     rend 23:38 → 08:37 (WHOOP : 23:37 → 08:44). L'écran, lui, garde 00:36,
     et « reopen refused » tombe 81 fois. La veille, même chose : les v3011 et
     v3012 avaient corrigé la nuit APRÈS son sceau. Deux nuits réparées à la main.

     L'UNIQUE RÉOUVERTURE COMBAT L'OSCILLATION, PAS LA CORRECTION. Une nuit qui
     oscille CHANGE d'une lecture à l'autre ; une nuit corrigée — matière
     arrivée tard, moteur réparé — rend la MÊME nuit à chaque lecture. On
     distingue donc à la stabilité : après l'unique réouverture, une nuit que
     le moteur rend identique (± 5 min, le seuil de la maison) pendant
     `CORR_STABLE_MIN` d'affilée est rescellée SANS réouverture — pas de
     « Tu t'es rendormi ? » à midi pour un endormissement corrigé —, et la
     récupération est rejugée avec elle. Toute nuit différente entre-temps
     remet l'horloge à zéro.

     CE QUI NE BOUGE PAS : une nuit corrigée au stylo (le dormeur sait), et
     plus de `CORR_MAX` corrections par nuit — au-delà, ce n'est plus une
     correction. Le détail du refus ne compte pas de minutes : il nomme des
     heures, pour que la redite se replie dans le journal (`tracer`). */
  var CORR_STABLE_MIN = 30;
  var CORR_MAX = 3;
  function corrigerSiStable(K, rec, r, now) {
    var out = { corrige: false, raison: null };
    try {
      /* LA NUIT DU JOUR ET CELLE DE LA VEILLE, PAS PLUS. Rejouées le 2 nov. contre WHOOP, les
         nuits de quatre jours et plus ressortent du moteur avec un réveil faux de deux heures
         (28 oct. : 06:57 scellé, juste contre WHOOP 07:01 — 08:58 recalculé ; 29 oct. : 07:42
         contre 09:23). Une vieille nuit vaut ce que son sceau a pris à temps : elle ne se corrige pas. */
      if (typeof flMinuitMsDe === 'function'
          && Math.round((flMinuitMsDe(tk(0)) - flMinuitMsDe(K)) / 86400000) > 1) {
        out.raison = 'nuit de plus d\'un jour : son sceau tient'; return out;
      }
      var f = DB.get(CLE_NUIT + K, null);
      var w = DB.get('watch_' + K, null);
      if (!f || f.src === 'manuel' || f.rescelle === 'manuel' || (w && w.night && w.night.source === 'manuel')) {
        out.raison = 'nuit corrigée à la main : on n\'y touche pas'; return out;
      }
      var n = r && r.apres;
      if (!n || n.asleep == null) return out;
      /* 17 nov. 2026 — une nuit qui arrive encore ne corrige rien (le candidat appliqué à 09:40:36
         datait de deux heures, et 847 trames attendaient). File vide, la règle d'avant reprend sur
         la nuit entière : la même nuit qu'avant se corrige, une autre remet l'horloge à zéro.
         Voir `fileDuPont`. */
      var _fp = fileDuPont(now);
      if (_fp) { out.raison = _fp.raison; return out; }
      var nb = +rec.corrN || 0;
      if (nb >= CORR_MAX) { out.raison = 'déjà corrigée ' + nb + ' fois : on n\'y touche plus'; return out; }
      var s = rec.corrStable;
      function pres(a, b, circ) {
        if (a == null || b == null) return a == b;
        var d = Math.abs(a - b);
        if (circ) d = Math.min(d % 1440, 1440 - d % 1440);
        return d <= SEUIL_RENDORMI_MIN;
      }
      if (!s || !pres(s.asleep, n.asleep) || !pres(s.bedMin, n.bedMin, true) || !pres(s.wakeMin, n.wakeMin, true)) {
        s = rec.corrStable = { asleep: n.asleep, bedMin: n.bedMin, wakeMin: n.wakeMin, t0: now };
        ecrire(K, rec);
      }
      var hm = function (t) { var d = new Date(t); return hhmmDe(d.getHours() * 60 + d.getMinutes()); };
      if (now - s.t0 < CORR_STABLE_MIN * 60000) {
        out.raison = 'nuit recalculée stable depuis ' + hm(s.t0) + ' — corrigée à '
                   + hm(s.t0 + CORR_STABLE_MIN * 60000) + ' si elle tient';
        return out;
      }
      if (typeof window.flNuitResceller !== 'function') { out.raison = 'rescellement indisponible'; return out; }
      var rs = window.flNuitResceller(K, 'CORRECTION');
      if (!rs || !rs.ok) { out.raison = 'rescellement refusé — ' + (rs && rs.raison); return out; }
      rec.corrN = nb + 1;
      rec.corrStable = null;
      ecrire(K, rec);
      var rp = null;
      try { if (typeof window.flRecupPublier === 'function') rp = window.flRecupPublier(K, 'rattrapage', true, { nuitRescellee: true }); }
      catch (e) {}
      out.corrige = true; out.avant = rs.avant; out.apres = rs.apres;
      out.recup = (rp && rp.s != null) ? rp.s : null;
      out.raison = 'nuit corrigée (stable ' + CORR_STABLE_MIN + ' min) : '
                 + hhmmDe(rs.avant.bedMin) + '→' + hhmmDe(rs.avant.wakeMin) + ' (' + rs.avant.asleep + ' min) devient '
                 + hhmmDe(rs.apres.bedMin) + '→' + hhmmDe(rs.apres.wakeMin) + ' (' + rs.apres.asleep + ' min)';
      tracer(rec.id, 'sleep corrected', 'CORRECTION', rec.etat, out.raison);
      try {
        if (typeof window.flRafraichirDonnees === 'function')
          setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
      } catch (e) {}
      return out;
    } catch (e) { out.raison = 'correction : ' + e.message; return out; }
  }

  /* ═══ 29 sept. 2026 — « TU T'ES RENDORMI ? » : LE FILET AVAIT UN ANGLE MORT ═══

     Le filet ci-dessus ne voit un rendormissement que si le moteur de sommeil
     le RETIENT. Or la porte du matin (`fermerLaPorte`, flint-sommeil.js) ferme
     la nuit au premier éveil de 27 min+ du dernier tiers, et jette ce qui
     suit. Dino, le 29 : éveillé de 07:00 à ~07:50, rendormi jusqu'à 09:09 —
     la puce l'a livré, la porte l'a coupé, et le filet a répondu « la nuit
     n'a pas bougé (0 min d'écart) ». Porte levée, le même filet dit
     « recollée : 315 → 353 min » et rouvre la session.

     LA PORTE NE PEUT PAS DEVINER, ET C'EST MESURÉ (pavé de `fermerLaPorte`) :
     sur 6 coupes, 4 justes (couché éveillé, la puce comptait du sommeil) et 2
     fausses (vrais rendormissements), séparées par un battement de FC. Celui
     qui sait, c'est le dormeur. On lui pose donc la question, une fois, sur
     la nuit du jour, quand la nuit est publiée ; sa réponse lève la porte
     (« oui ») ou la confirme (« non »), et ne se repose plus.

     « OUI » EMPRUNTE LES CHEMINS QUI EXISTENT, DANS L'ORDRE DE LA PASSE : la
     nuit se recalcule (la porte lit la réponse), le filet la voit changer,
     rouvre UNE fois et refinalise (sceau, score de sommeil, récupération —
     la carte dit « TU T'ES RENDORMI » pendant ce temps). Si l'unique
     réouverture du jour est déjà prise, on rescelle directement, comme le
     stylo : c'est une réponse de l'utilisateur, pas une dérive de capteur. */
  function hhmmDe(m) {
    m = ((Math.round(m) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function rendormiPropose(K) {
    try {
      var w = DB.get('watch_' + K, null);
      var n = w && w.night;
      if (!n || n.source === 'manuel') return null;
      var p = n.rendormiPropose;
      if (!p || !(p.dormi > 0) || p.debutMin == null || p.finMin == null) return null;
      return p;
    } catch (e) { return null; }
  }

  /* ═══ 12 oct. 2026 — LA PUCE S'ARRÊTE, LE CŒUR DORT ENCORE ════════════════

     LA NUIT DU 8 AU 9 OCTOBRE. La puce clôt sa dernière page à 08:28 sur un
     micro-éveil (FC 71 pendant une minute) et n'écrit plus rien. Dino dort
     pourtant jusqu'à ~09:20 : FC 45-57 jusqu'à 08:48, puis 51-48 de 09:19 à
     09:24, et pas un seul pas de 03:54 à 09:23. Le lever se lit à 09:25 (FC 68,
     puis 62). La question du rendormissement ci-dessus ne pouvait rien : elle
     ne recolle que le sommeil que la puce a ÉCRIT.

     LA RÈGLE, et elle ne tranche rien seule — elle DEMANDE, comme la porte du
     matin. Après le réveil de la puce : aucun pas, et un cœur resté au niveau
     de la nuit (médiane à 5 bpm ou moins de celle de la dernière partie du
     sommeil, au moins dix mesures), jusqu'à un lever net — le premier pas, ou
     deux mesures de suite à 12 bpm ou plus au-dessus. Au moins vingt minutes.

     MESURÉE AVANT D'ÊTRE ÉCRITE, sur les huit nuits du téléphone qui portent
     encore leur courbe (2 → 9 oct.). Elle demande deux fois : le 9 (08:28 →
     09:25, +57 min, cœur à +2 de la nuit) et le 3 (07:46 → 08:18) — mais ce
     matin-là Dino avait touché « Traiter » à 07:48 : un réveil DÉCLARÉ avant
     le lever ferme la question. Les six autres matins sont réveillés pour de
     bon (cœur à +6 à +9, ou lever en moins de vingt minutes).

     « OUI » PREND LE CHEMIN DU STYLO (`flSommeilManuel`) : la fenêtre va du
     coucher au lever, les minutes que la puce n'a pas écrites comptent en
     sommeil léger, le sceau et la récupération suivent dans la même seconde. */
  var POULS_RENDORMI = { margeLever: 12, margeSommeil: 5, mesuresMin: 10, dureeMin: 20, horizon: 240 };
  function rendormiParLePouls(K) {
    try {
      var w = DB.get('watch_' + K, null);
      var n = w && w.night;
      if (!n || n.source !== 'ble' || n.wakeMin == null || !Array.isArray(n.hrTs)) return null;
      var W = Math.round(+n.wakeMin);
      if (!(W > 0 && W < 14 * 60)) return null;
      var m0 = (typeof flMinuitMsDe === 'function') ? flMinuitMsDe(K) : null;
      if (m0 == null || isNaN(m0)) return null;
      /* ═══ 15 oct. 2026 (v2859) — CETTE FONCTION N'A JAMAIS RENDU UN SEUL
             RÉSULTAT, ET C'EST UNE FORME QUI LA TUAIT ═══════════════════════

         `flPasParMinute` rend `flPas.journee(…).minutes`, c'est-à-dire
         `{ m: [...], vu: [...] }` — deux tableaux dans un objet. Tous ses
         autres lecteurs font `pm.m[minute]` et `pm.vu[minute]`
         (index.html 19293, 22355, 32476 ; flint-vraisemblance.js 104).
         Ici seulement, on testait `pas.length` — `undefined` sur un objet,
         donc faux, donc `return null` À CHAQUE APPEL. Le garde juste en
         dessous (« sans les pas, "sans un pas" ne se dit pas ») était donc
         impossible à satisfaire, et la question « tu t'es rendormi ? » fondée
         sur le pouls n'a jamais été posée une seule fois.

         CE QUE ÇA A COÛTÉ, nuit du 14 au 15 octobre 2026 : la montre arrête de
         découper à 07:14 ; le pouls reste à 49-51 bpm jusqu'à 08:10 puis saute
         à 57 avec un pic à 111. WHOOP place le réveil à 08:10. Cinquante-six
         minutes de sommeil que cette fonction était écrite pour retrouver.

         `vu` dit quelles minutes sont DÉCRITES : une minute non décrite ne
         vaut pas « zéro pas », elle vaut « on ne sait pas ». On la saute,
         comme les autres lecteurs. */
      var pas = (typeof window.flPasParMinute === 'function') ? window.flPasParMinute(K) : null;
      if (!pas || !pas.m || !pas.m.length) return null;   /* sans les pas, « sans un pas » ne se dit pas */
      var fc = {};
      for (var i = 0; i < n.hrTs.length; i++) {
        var x = n.hrTs[i];
        if (!x || !(+x[0] > 0)) continue;
        var mi = Math.floor((+x[1] * 1000 - m0) / 60000);
        if (mi >= 0 && mi < 1440) fc[mi] = +x[0];
      }
      function mediane(a) { a = a.slice().sort(function (p, q) { return p - q; });
        var k = a.length >> 1; return a.length % 2 ? a[k] : (a[k - 1] + a[k]) / 2; }
      var bed = (n.bedMin != null && +n.bedMin < W) ? Math.max(0, +n.bedMin) : 0;
      var nuitFc = [];
      for (var m = Math.max(bed, W - POULS_RENDORMI.horizon); m < W; m++) if (fc[m] != null) nuitFc.push(fc[m]);
      if (nuitFc.length < 20) return null;
      var plancher = mediane(nuitFc), seuil = plancher + POULS_RENDORMI.margeLever;
      var apres = [];
      for (var a = W + 1; a <= W + POULS_RENDORMI.horizon && a < 1440; a++) if (fc[a] != null) apres.push(a);
      var lever = null;
      for (var b = W + 1; b <= W + POULS_RENDORMI.horizon && b < 1440; b++) {
        if (pas.vu && pas.vu[b] && +pas.m[b] > 0) { lever = b; break; }
        /* ═══ 15 oct. 2026 (v2859) — UN PIC DE DEUX MINUTES N'EST PAS UN LEVER
           L'ancien test demandait que la mesure SUIVANTE soit aussi au-dessus
           du seuil. Deux échantillons, parfois consécutifs à la minute : un
           simple retournement dans le lit les produit. Nuit du 14 au 15
           octobre, plancher 52 donc seuil 64 : le pouls fait 65 à 07:20 et
           07:21, puis retombe à 60, 62, 52, 57, 48… et reste entre 45 et 55
           jusqu'à 08:30. Le lever était donc placé à 07:20, six minutes après
           la fin de nuit — sous le minimum de vingt — et la fonction rendait
           `null` SANS JAMAIS ATTEINDRE les pas de 08:33, qui eux sont une
           preuve de lever autrement plus solide.

           ON DEMANDE UNE MONTÉE SOUTENUE : la MÉDIANE des cinq minutes qui
           suivent doit tenir le seuil. C'est l'idiome de `hrSm` du moteur de
           sommeil (lissage sur cinq minutes), pas un réglage neuf.

           MESURÉ sur les sept nuits que l'export WHOOP étiquette, écart moyen
           au réveil : 36,3 min aujourd'hui, 24,1 avec deux échantillons,
           20,6 avec la montée soutenue. AUCUNE nuit n'empire dans les deux
           cas, et les trois nuits déjà justes ne reçoivent aucune proposition. */
        if (fc[b] != null && fc[b] >= seuil) {
          /* LES CINQ MESURES SUIVANTES, PAS LES CINQ MINUTES. Le canal se tait
             par bouffées : un trou de mesures au lever (vécu le 9 oct.,
             09:00 → 09:26) viderait une fenêtre en minutes et ferait rater le
             lever. On prend donc les cinq valeurs DISPONIBLES à partir d'ici. */
          var f5 = [];
          for (var k5 = b; k5 <= b + 60 && f5.length < 5; k5++) if (fc[k5] != null) f5.push(fc[k5]);
          if (f5.length >= 3 && mediane(f5) >= seuil) { lever = b; break; }
        }
      }
      if (lever == null || lever - W < POULS_RENDORMI.dureeMin) return null;
      var entre = [];
      for (var e = W + 1; e < lever; e++) if (fc[e] != null) entre.push(fc[e]);
      if (entre.length < POULS_RENDORMI.mesuresMin) return null;
      if (mediane(entre) > plancher + POULS_RENDORMI.margeSommeil) return null;
      /* Un réveil déclaré (« Traiter », le réveil dit) AVANT le lever : la
         personne était là, éveillée — on ne lui demande pas si elle dormait. */
      var dit = null;
      try { dit = window.flNuitReveilDit(K); } catch (er) {}
      if (dit != null && dit < m0 + lever * 60000) return null;
      return { source: 'pouls', debutMin: W, finMin: lever, dormi: lever - W,
               debut: m0 + W * 60000, fin: m0 + lever * 60000,
               bedMin: (n.bedMin != null ? +n.bedMin : null), plancher: plancher };
    } catch (e) { return null; }
  }
  window.flNuitRendormiParLePouls = rendormiParLePouls;

  /* Le candidat au rendormissement, quelle que soit sa source. Du moins cher
     au plus cher : `flNuitEtat` passe ici à chaque lecture d'une nuit
     publiée, et le cas courant — rien de proposé — ne doit coûter qu'une
     lecture de la base. */
  function rendormiCandidat(K) {
    if (K !== tk(0)) return null;                          /* la nuit du jour seulement */
    if (DB.get(CLE_RENDORMI + K, null)) return null;       /* on ne redemande jamais */
    var p = rendormiPropose(K) || rendormiParLePouls(K);
    if (!p) return null;
    if (typeof flNuitSansMesure === 'function' && flNuitSansMesure(K)) return null;
    return { p: p, q: { debut: hhmmDe(p.debutMin), fin: hhmmDe(p.finMin), dormiMin: p.dormi } };
  }
  /* ═══ 21 oct. 2026 — ON NE DEMANDE PAS « RENDORMI ? » À QUI NE S'EST PAS
         RÉVEILLÉ ═══════════════════════════════════════════════════════════
     Dino, ce matin-là : « il me demande si je me suis rendormi entre 5 h 30 et
     7 h 09 — mais je ne me suis pas réveillé ». Il avait raison : la montre
     avait arrêté d'écrire à 05:30 (trois blocs de deux heures, 23:30 → 05:30,
     puis rien), et le pouls dormait encore jusqu'à 07:09, sans un pas. La
     source « pouls » ne propose QUE ce cas-là — aucune montée soutenue, aucun
     pas entre la fin de la puce et le lever (`rendormiParLePouls`) — donc il
     n'y a eu aucun réveil à confirmer : c'est la montre qui s'est tue. La nuit
     se prolonge seule (`flNuitPasse`, branche FINALIZED) ; la question ne
     reste posée que quand la MONTRE montre un vrai réveil suivi d'un nouveau
     sommeil (`rendormiPropose`). */
  window.flNuitRendormiQuestion = function (K) {
    K = K || tk(0);
    try {
      var c = rendormiCandidat(K);
      if (!c || c.p.source === 'pouls') return null;
      return c.q;
    } catch (e) { return null; }
  };
  window.flNuitRendormiRepondre = function (K, oui, maintenant, auto) {
    K = K || tk(0);
    var now = maintenant || Date.now();
    var res = { ok: false, rep: oui ? 'oui' : 'non', raison: null };
    function rafraichir() {
      try {
        if (typeof window.flRafraichirDonnees === 'function')
          setTimeout(function () { try { window.flRafraichirDonnees(); } catch (e) {} }, 0);
      } catch (e) {}
    }
    try {
      var c = rendormiCandidat(K), q = c && c.q, p = c && c.p;
      if (!q || !p) { res.raison = 'aucune question en cours pour ' + K; return res; }
      DB.set(CLE_RENDORMI + K, { rep: res.rep, ts: now, debut: p.debut, fin: p.fin, dormi: p.dormi,
                                 source: p.source || 'porte', auto: auto === true });
      var rec = lire(K);
      tracer(rec && rec.id, auto === true ? 'night extended' : (oui ? 'resleep confirmed' : 'resleep denied'),
             auto === true ? AUTO : USER, rec && rec.etat,
             q.debut + ' → ' + q.fin + ', ' + q.dormiMin + ' min de sommeil '
             + (p.source === 'pouls' ? 'après l\'arrêt de la puce (pouls de nuit, aucun pas)' : 'après la porte'));
      res.ok = true;
      if (!oui) { rafraichir(); return res; }
      /* 12 oct. 2026 — la puce n'a rien écrit après son réveil : il n'y a pas
         de sommeil à recoller, il y a une fenêtre à étendre. C'est le geste du
         stylo, au lever lu sur le cœur et les pas. */
      if (p.source === 'pouls') {
        var rm = null;
        try {
          if (typeof window.flSommeilManuel === 'function' && p.bedMin != null)
            rm = window.flSommeilManuel(K, p.bedMin, p.finMin);
        } catch (e) { rm = { ok: false, raison: e.message }; }
        res.etendue = !!(rm && rm.ok);
        res.raison = res.etendue ? ('nuit étendue jusqu\'à ' + q.fin) : ('extension refusée — ' + ((rm && rm.raison) || 'stylo absent'));
        tracer(rec && rec.id, res.etendue ? 'resleep resealed' : 'resleep refused', USER, rec && rec.etat,
               res.raison);
        rafraichir();
        return res;
      }

      try { if (typeof window.flintSommeilRecalculer === 'function') window.flintSommeilRecalculer(); }
      catch (e) { res.recalcul = e.message; }
      var ro = window.flNuitRouvrir(K, now, true);   /* 4 nov. 2026 — il l'a dit : oui */
      res.reouverture = ro.ok ? true : ro.raison;
      if (ro.ok) {
        var rf = window.flNuitFinaliser(K, RENDORMI, now);
        res.etat = rf.etat || 'FINALIZING'; res.recup = rf.recup;
        /* Publiée, la finalisation a poussé l'écran elle-même (étape 7). Garée
           (la matière manque encore), c'est à nous de le faire : la carte doit
           dire « TU T'ES RENDORMI » pendant l'attente, pas rester muette. */
        if (!rf.publie) rafraichir();
        return res;
      }
      var rs = window.flNuitResceller(K, RENDORMI);
      res.rescelle = rs.ok ? rs.apres : rs.raison;
      if (rs.ok) {
        var r = null;
        try { if (typeof window.flRecupPublier === 'function') r = window.flRecupPublier(K, 'rendormi', true); }
        catch (e) {}
        res.recup = (r && r.s != null) ? r.s : null;
        tracer(rec && rec.id, 'resleep resealed', RENDORMI, rec && rec.etat,
               (ro.raison || '') + ' — ' + rs.avant.asleep + ' → ' + rs.apres.asleep + ' min');
      }
      rafraichir();
      return res;
    } catch (e) { res.raison = 'réponse au rendormissement : ' + e.message; return res; }
  };

  /* LA NUIT EST-ELLE VERROUILLÉE ? — c'est-à-dire : finalisée, donc close.
     `flNuitPublicationOuverte` dit « a-t-on le droit d'AFFICHER » ; celle-ci
     dit « a-t-on encore le droit de RECALCULER ». Les deux sont vraies après
     la finalisation, et c'est voulu : ce qui s'affiche se relit, il ne se
     rejuge plus.

     C'EST CE QUI FERME LA DERNIÈRE PORTE. `flRecupPublier` gardait une
     réouverture unique après le sceau (« le journal de bord a été renseigné »),
     et elle était juste tant que le journal arrivait APRÈS le score. Dans le
     nouvel ordre il arrive AVANT — la réouverture ne servirait donc plus qu'à
     faire changer un nombre déjà lu, ce que Dino refuse explicitement. Un
     journal rempli après coup est gardé, il pèse sur la nuit SUIVANTE. */
  window.flNuitVerrouillee = function (K) {
    K = K || tk(0);
    try {
      if (K !== tk(0)) return false;      /* les jours passés ont leur propre doctrine (v1463) */
      var rec = lire(K);
      return !!(rec && rec.etat === 'FINALIZED');
    } catch (e) { return false; }
  };

  /* Pour l'atelier et les bancs : désarmer la minuterie de reprise sans
     toucher à rien d'autre. Elle ne se réarme que sur un garage suivant —
     c'est tout l'objet de la règle « une minuterie de reprise ne se repousse
     pas », et un banc qui enchaîne plusieurs matinées doit pouvoir repartir. */
  window.flNuitOublierReprise = function () {
    try { if (repriseT) clearTimeout(repriseT); } catch (e) {}
    repriseT = null;
    try { if (filetT) clearTimeout(filetT); } catch (e) {}
    filetT = null; filetIci = { K: null, t: 0 };
    provRejuge = { K: null, sig: null, t: 0, vu: 0, pouls: null };
    provVu = { K: null, t: 0, sig: null };
    return true;
  };

  /* Pour l'atelier et les bancs : oublier UNE session sans toucher aux
     mesures. Elle se refrappera à la prochaine détection. */
  window.flNuitOublier = function (K) {
    K = K || tk(0);
    try { DB.set(CLE + K, null); } catch (e) {}
    try { DB.set(CLE_NUIT + K, null); } catch (e) {}
    try { DB.set(CLE_SCORE + K, null); } catch (e) {}
    try { DB.set(CLE_REVEIL + K, null); } catch (e) {}
    try { DB.set(CLE_LIVRE + K, null); } catch (e) {}
    try { DB.set('nuitReouv_' + K, 0); } catch (e) {}
    return true;
  };

  /* ═══ 8 oct. 2026 — LE CORRECTIF DATÉ DU 8 SEPTEMBRE EST RETIRÉ ══════════
     `retirerLeSceauDu8Septembre` (v2268) oubliait, par `flNuitOublier`, la
     nuit du 2026-9-8 de Félix, scellée trop tôt (288 min contre 409). Il
     tournait en tête de CHAQUE `flNuitPasse`, sur toutes les bases : une
     date écrite en clair dans le moteur de tout le monde, et un
     `flNuitOublier` qui, son drapeau perdu, se rejouait sur la base d'un
     autre dont la nuit du 8 septembre aurait la même forme. Un correctif
     pour une nuit d'une personne n'a pas sa place dans le moteur de tous :
     il part, appel compris. */

  /* La nuit figée, pour les écrans qui veulent la nuit TELLE QU'ELLE A ÉTÉ
     PUBLIÉE plutôt que telle que le moteur la recalcule. Rend `null` tant que
     rien n'est scellé — jamais un à-peu-près. */
  /* ═══ 22 nov. 2026 — LE DESSIN ENTRE DANS LE SCEAU ═══════════════════════════════════════════
     Le sceau ne gardait que les titres ; le dessin restait celui de la nuit vive, et les deux pouvaient
     montrer deux nuits (22 nov.). `flNuitDessin` copie les stades de la nuit qu'on scelle ; les trois
     endroits qui écrivent `nuitFige_` l'appellent. `flNuitServir` les ressert, coupés à l'axe des titres. */
  window.flNuitDessin = function (n) {
    try { return (n && Array.isArray(n.stages) && n.stages.length) ? JSON.parse(JSON.stringify(n.stages)) : null; } catch (e) { return null; }
  };
  /* ═══ 22 nov. 2026 — L'AXE DU DESSIN EST L'ÉCART ENTRE LES TITRES, POUR TOUTE NUIT ═════════════════
     Dino : « L'heure du dessus et l'heure de la nuit en dessous ne doivent JAMAIS être différentes. Quoi
     qu'il se passe. » `flNuitServir` le tient pour la nuit scellée du jour. Restaient les nuits SANS sceau
     (les jours passés, un autre bracelet, une nuit importée) : la page tirait ses titres de `bedMin` /
     `wakeMin` et la longueur de son axe de `inBed` — deux champs que rien n'oblige à s'accorder (sans
     `timeInBed`, `inBed` vaut le temps DORMI : 03:46 → 09:38 en haut, 03:46 → 09:11 sous le dessin).
     Zéro cas sur les 30 nuits du téléphone de Dino ; la règle ferme la porte pour les autres.
     AFFICHAGE SEUL : rien de ce qui note la nuit ne lit cette fonction ; `inBed` et l'efficacité restent
     ce qu'ils étaient. Les stades qui dépasseraient l'axe sont coupés, jamais étirés ; s'ils finissent
     avant, la fin de l'axe reste vide — on ne dessine pas ce qu'on n'a pas mesuré. */
  window.flNuitAxe = function (n) {
    var out = { lit: (n && n.inBed != null) ? n.inBed : null, stages: (n && n.stages && n.stages.length) ? n.stages : null };
    try {
      if (!n || n.bedMin == null || n.wakeMin == null) return out;
      var L = (((Math.round(n.wakeMin) - Math.round(n.bedMin)) % 1440) + 1440) % 1440;
      if (!(L > 0)) return out;
      out.lit = L;
      if (out.stages && out.stages.some(function (g) { return (+g.startMin || 0) + (+g.durMin || 0) > L; })) {
        var coupes = [];
        out.stages.forEach(function (g) {
          var d = +g.startMin || 0, f = Math.min(L, d + (+g.durMin || 0));
          if (d < L && f > d) { var c = {}; for (var k in g) c[k] = g[k]; c.startMin = d; c.durMin = f - d; coupes.push(c); }
        });
        out.stages = coupes.length ? coupes : null;
      }
    } catch (e) {}
    return out;
  };
  /* ═══ 22 nov. 2026 — IL Y A UNE NUIT : CE QUE L'APP ANNONCE DE LA NUIT DU JOUR SE LIT ICI ═══════════
     Dino : « Ce que je veux pas, c'est savoir que l'app arrive quand même à annoncer deux heures
     différentes d'endormissement et deux heures différentes de réveil à deux endroits de l'app. Ça doit
     être interdit. Il y a une nuit. »
     LE DÉFAUT DE FOND. La nuit du jour existe en deux versions : la PUBLIÉE (`nuitFige_`, figée au réveil
     pour ne pas bouger sous les yeux) et la RECALCULÉE (`sensorOf`, que chaque synchro retouche d'une à
     trois minutes). L'accueil, « Ma nuit » et le coach lisaient la publiée (`flNuitServir`) ; la page
     Récupération (« sommeil 5h23 »), la question du réveil (« coucher 03h46, réveil 09h36 »), le Profil,
     les Tendances et l'export lisaient la recalculée. Une minute d'écart les jours ordinaires ; le
     22 nov. à 09:45 : 2h40 d'un côté, 5h25 de l'autre. Trouvé par un traceur (deux nuits différentes en
     mémoire, toutes les sorties d'écran interrogées), pas par une capture.
     LA RÈGLE. Tout écran qui lit le capteur pour AFFICHER la nuit du jour le lit par cette fonction :
     quand un sceau existe, la durée, le coucher, le réveil, l'éveil et les stades sont ceux du sceau.
     Les jours passés n'ont qu'une version lue (la recalculée) : on n'y touche pas. Les calculs (score,
     récupération scellée, machine du matin) ne passent PAS par ici : ils gardent leur lecture.
     CE QUI L'INTERDIT POUR LA SUITE : `test-une-seule-nuit.js` monte deux nuits différentes et interroge
     toutes les sorties `fl…Data` trouvées dans le moteur — un écran neuf qui raconte l'autre nuit le
     fait rougir sans qu'on ait pensé à lui. */
  window.flCapteurNuit = function (k, so) {
    try {
      if (so === undefined) so = (typeof window.sensorOf === 'function') ? window.sensorOf(k) : null;
      if (!so || k !== tk(0)) return so;
      var f = DB.get(CLE_NUIT + k, null);
      if (!f || f.asleep == null) return so;
      var c = {}; for (var x in so) c[x] = so[x];
      c.sleepMin = f.asleep;
      if (f.awake != null) c.awake = f.awake;
      if (f.bedMin != null) c.bedMin = f.bedMin;
      if (f.wakeMin != null) c.wakeMin = f.wakeMin;
      if (f.deep != null) c.deep = f.deep;
      if (f.rem != null) c.rem = f.rem;
      if (f.light != null) c.light = f.light;
      if (f.bedMin != null && f.wakeMin != null) { var L = (((Math.round(f.wakeMin) - Math.round(f.bedMin)) % 1440) + 1440) % 1440; if (L > 0) c.timeInBed = L; }
      c._scelle = true;
      return c;
    } catch (e) { return so; }
  };
  window.flNuitFigee = function (K) {
    K = K || tk(0);
    try { return DB.get(CLE_NUIT + K, null); } catch (e) { return null; }
  };
  /* ═══ LA NUIT SERVIE EST LA NUIT SCELLÉE — v2184b ═════════════════════════

     LE DÉFAUT, ET IL EST DE FOND. `flNuitFinaliser` scelle la nuit dans
     `nuitFige_` … et PERSONNE ne la lisait. Les écrans continuaient d'appeler
     `sleepNight(K)`, c'est-à-dire le calcul VIVANT.

     Conséquence, et elle est certaine, pas hypothétique : la montre relivre ses
     tranches à chaque synchro et le re-staging déplace les bornes de deux à
     trois minutes (mesuré le 30 août). Après la finalisation, la tuile et
     l'écran Sommeil auraient donc affiché 7 h 34 pendant que le score de
     récupération restait scellé sur 7 h 32. Deux lecteurs pour une même
     question — la faute que cette maison connaît par cœur, et que tout ce
     chantier prétend fermer. Il m'a suffi de sceller sans servir.

     ON N'ÉCRASE QUE LES CINQ CHAMPS SCELLÉS, et c'est délibéré : les stades, la
     courbe, les réveils viennent de la même nuit et n'entrent pas dans le
     sceau. Un rendormissement VRAI, lui, ne se règle pas ici — il rouvre la
     session (`flNuitRendormissement`), qui re-scelle. Ce qui reste ici est
     donc, par construction, le bruit sous le seuil des cinq minutes.

     ⚠️ SANS SCEAU, ON NE TOUCHE À RIEN. La fonction rend l'objet tel quel :
     un jour passé, une nuit saisie, un web ancien gardent exactement le
     comportement d'avant. */
  window.flNuitServir = function (K, n) {
    try {
      if (!n) return n;
      var f = DB.get(CLE_NUIT + (K || tk(0)), null);
      if (!f || f.asleep == null) return n;
      /* 17 nov. 2026 — LE GRAPHIQUE GARDE L'HEURE DE CE QU'IL DESSINE. Le sceau ne remplace que les
         titres ; les stades, la courbe et « au lit » restent ceux de la nuit VIVE (pavé ci-dessus : en
         principe à moins de cinq minutes du sceau). Le 17 nov. à 09:40 le sceau disait 01:01 → 07:26
         et la nuit vive 02:30 → 09:22 (une correction attendait ses trente minutes) : l'écran a
         dessiné la nuit vive À PARTIR de 01:01 — tous les stades 1 h 29 trop tôt, l'axe « 01:01 →
         07:53 ». Quand le coucher vif s'écarte du sceau de plus que le seuil de la maison, on le
         garde à côté (`bedVive`) : `flSommeilData` cale l'axe dessus. Les titres ne changent pas. */
      /* ═══ 22 nov. 2026 — UNE SEULE NUIT SUR LA PAGE, QUOI QU'IL ARRIVE ═══════════════════════════
         Dino, 22 nov. : « L'heure du dessus et l'heure de la nuit en dessous ne doivent JAMAIS être
         différentes. Quoi qu'il se passe. » Ce matin-là le sceau disait 23:40 → 02:20 et le dessin
         03:46 → 09:38. La règle du 17 nov. ci-dessus (les titres au sceau, le dessin à la nuit vive,
         l'axe calé à côté par `bedVive`) permettait justement deux nuits sur un écran : elle part.
         LA RÈGLE : quand un sceau existe, il porte la page ENTIÈRE.
           · les titres : comme avant, ses champs ;
           · le dessin : ses propres stades (`stages`, gardés au scellement depuis ce jour — voir
             `flNuitDessin`). Un sceau plus ancien n'en a pas : on prend ceux de la nuit vive SI elle
             est la même nuit (coucher et réveil à moins du seuil de la maison), recalés sur le coucher
             scellé ; sinon AUCUN stade — un dessin d'une autre nuit sous ces titres, jamais ;
           · l'axe : du coucher scellé au réveil scellé (`inBed` = leur écart), et aucun stade ne
             déborde. L'heure écrite en haut et celle du dessin sortent du même nombre.
         Resceller reste l'affaire des portes qui le font (promotion, rendormissement, saisie) : elles
         réécrivent titres et dessin ensemble. */
      var _seuil = (typeof SEUIL_RENDORMI_MIN === 'number' ? SEUIL_RENDORMI_MIN : 5);
      /* (tout est écrit EN LIGNE : un banc exécute cette fonction découpée seule, sans ses voisines) */
      var _eb = (n.bedMin != null && f.bedMin != null) ? Math.abs(n.bedMin - f.bedMin) % 1440 : 0, _ew = (n.wakeMin != null && f.wakeMin != null) ? Math.abs(n.wakeMin - f.wakeMin) % 1440 : 0;
      var _meme = !(Math.min(_eb, 1440 - _eb) > _seuil || Math.min(_ew, 1440 - _ew) > _seuil);
      var _dessin = null, _decal = 0;
      if (Array.isArray(f.stages)) { _dessin = f.stages; n._dessinScelle = true; }
      else if (_meme) {
        _dessin = Array.isArray(n.stages) ? n.stages : [];
        if (n.bedMin != null && f.bedMin != null) { _decal = (n.bedMin - f.bedMin) % 1440; if (_decal > 720) _decal -= 1440; if (_decal < -720) _decal += 1440; }
      } else { _dessin = []; n._dessinRetire = true; }
      if (f.asleep != null) n.asleep = f.asleep;
      if (f.awake != null) n.awake = f.awake;
      if (f.bedMin != null) n.bedMin = f.bedMin;
      if (f.wakeMin != null) n.wakeMin = f.wakeMin;
      if (f.efficiency != null) n.efficiency = f.efficiency;
      /* 5 nov. 2026 — les lignes de stades viennent du même instantané que le titre, sinon une
         mesure tardive les fait diverger (7h11 au titre, 7h18 de stades). Un sceau plus ancien
         n'a pas ces champs : la nuit rangée sert, comme avant. */
      if (f.deep != null) n.deep = f.deep;
      if (f.rem != null) n.rem = f.rem;
      if (f.light != null) n.light = f.light;
      if (n.bedMin != null && n.wakeMin != null) {
        var _long = ((n.wakeMin - n.bedMin) % 1440 + 1440) % 1440;
        n.inBed = _long;
        var _borne = [];
        for (var _i = 0; _i < _dessin.length; _i++) {
          var _g = _dessin[_i]; if (!_g || !(_g.durMin > 0)) continue;
          var _a = Math.max(0, (+_g.startMin || 0) + _decal), _b = Math.min(_long, (+_g.startMin || 0) + _decal + (+_g.durMin));
          if (!(_b > _a)) continue;
          var _c = JSON.parse(JSON.stringify(_g)); _c.startMin = _a; _c.durMin = _b - _a; _borne.push(_c);
        }
        n.stages = _borne;
      }
      n._scelle = true;
      return n;
    } catch (e) { return n; }
  };

  /* ═══ 7 septembre 2026 — RESCELLER APRÈS UNE SAISIE À LA MAIN ═══════════
     Dino corrige coucher et réveil au stylo ; `flSommeilManuel` écrit la
     fenêtre et relance le re-stadage, mais l'écran relit le SCEAU
     (`flNuitServir` ressert `nuitFige_<K>` à chaque lecture) : sans cette
     porte, la correction était invisible par construction, dès que la nuit
     était FINALIZED. On ne rouvre pas la session, on ne change ni son id ni
     sa génération : on réécrit le sceau depuis ce que le moteur rend
     MAINTENANT, et le score avec lui, en signant la cause. Sans sceau, rien
     à faire — la nuit se lit directement au moteur. */
  window.flNuitResceller = function (K, cause) {
    K = K || tk(0);
    var res = { ok: false, raison: null };
    try {
      var f = DB.get(CLE_NUIT + K, null);
      if (!f || f.asleep == null) { res.raison = 'rien de scellé pour ' + K; return res; }
      var n = null;
      try { n = (typeof sleepNight === 'function') ? sleepNight(K) : null; } catch (e) {}
      if (!n || n.asleep == null) { res.raison = 'le moteur de sommeil ne rend pas cette nuit'; return res; }
      var fige = { asleep: n.asleep, awake: (n.awake != null ? n.awake : null),
                   bedMin: (n.bedMin != null ? n.bedMin : null),
                   wakeMin: (n.wakeMin != null ? n.wakeMin : null),
                   efficiency: (n.efficiency != null ? n.efficiency : null),
                   deep: (n.deep != null ? n.deep : null), rem: (n.rem != null ? n.rem : null), light: (n.light != null ? n.light : null),
                   src: cause || 'manuel', rescelle: cause || 'manuel',
                   ts: new Date().toISOString(), gen: f.gen, id: f.id };
      try { var _ds3 = window.flNuitDessin(n); if (_ds3) fige.stages = _ds3; } catch (eD) {}   /* 22 nov. 2026 — le dessin de la nuit rescellée */
      try { DB.set(CLE_NUIT + K, fige); } catch (e) { res.raison = 'écriture du sceau : ' + e.message; return res; }
      var sc = null;
      try {
        if (typeof window.flScoreSommeil === 'function')
          sc = window.flScoreSommeil(K, fige.asleep, fige.awake);
      } catch (e) {}
      if (sc && sc.score != null) {
        try { DB.set(CLE_SCORE + K, { s: sc.score, ts: fige.ts, gen: f.gen, id: f.id }); } catch (e) {}
      }
      res.ok = true;
      res.avant = { asleep: f.asleep, bedMin: f.bedMin, wakeMin: f.wakeMin };
      res.apres = { asleep: fige.asleep, bedMin: fige.bedMin, wakeMin: fige.wakeMin, score: sc && sc.score };
      return res;
    } catch (e) { res.raison = 'resceller : ' + e.message; return res; }
  };

  window.flNuitScoreFige = function (K) {
    K = K || tk(0);
    try { var s = DB.get(CLE_SCORE + K, null); return (s && s.s != null) ? s.s : null; }
    catch (e) { return null; }
  };

  /* ═══════════════════════════════════════════════════════════════════════
     LE DIAGNOSTIC DE LA NUIT — 7 septembre 2026

     Dino, ce matin-là : « je veux savoir exactement quelle condition déclenche
     "pas de variabilité" ». La condition, elle, tient en une ligne
     (`sleepMin != null && hrv == null`) et elle est JUSTE ; ce qui manquait
     est tout le reste — combien de battements, combien d'intervalles, sur
     quelle fenêtre, et pourquoi la récupération n'a rien rendu.

     Cette fonction ne calcule RIEN et ne corrige RIEN : elle relit ce qui est
     en base et le met en forme. C'est un témoin, et un témoin qui juge est un
     témoin qu'on ne croit plus. Le natif l'appelle au moment du sceau et
     l'écrit au journal (voir `PontJournalMatin.ecrireDiagnosticNuit`).

     ⚠️ ELLE LIT LES MÊMES SOURCES QUE LES ÉCRANS, jamais des sources à elle :
     `sensorOf` pour ce que le moteur a retenu de la nuit, `watch_<K>` pour ce
     que le bracelet a livré. Deux lecteurs pour une question, c'est la faute
     que cette maison connaît par cœur. */
  window.flNuitDiagnostic = function (K) {
    K = K || tk(0);
    var out = { K: K };
    function n(x) { return (x == null || isNaN(x)) ? null : x; }
    try {
      var f = DB.get(CLE_NUIT + K, null);
      var s = (typeof sensorOf === 'function') ? sensorOf(K) : null;
      var w = null;
      try { w = DB.get('watch_' + K, null); } catch (e) {}

      /* La fenêtre RETENUE, celle qui a servi — pas une date civile. C'est le
         piège que Dino nomme : « le traitement du 7 qui cherche les données du
         7 alors que la majorité du sommeil est le 6 ». Ici, bedMin/wakeMin sont
         des minutes depuis minuit du jour de RÉVEIL, et le sommeil du bracelet
         porte ses epochs : on rend les deux, elles doivent concorder. */
      out.debut     = (f && f.bedMin  != null) ? f.bedMin  : (s ? n(s.bedMin)  : null);
      out.fin       = (f && f.wakeMin != null) ? f.wakeMin : (s ? n(s.wakeMin) : null);
      out.dormiMin  = (f && f.asleep  != null) ? f.asleep  : (s ? n(s.sleepMin) : null);
      out.src       = (f && f.src) || (s && s.src) || null;
      var som = (w && w.sommeils && w.sommeils.length) ? w.sommeils[0] : null;
      out.fenetreBracelet = som ? (som.debut + '→' + som.fin + ' (' + som.source + ')') : null;

      /* Ce que le moteur a VU. `hr` est la série minute du jour, `rrH` les
         rafales d'intervalles, `hrvMontre` les fenêtres de la puce. */
      out.hr  = (w && w.hr)  ? w.hr.length  : 0;
      var rr = (w && w.rrH) ? w.rrH : [];
      out.hrvFenetres = (w && w.hrvMontre) ? w.hrvMontre.length : 0;
      var totalRR = 0, valides = 0;
      for (var i = 0; i < rr.length; i++) {
        var lot = rr[i] && rr[i][1];
        if (!lot || !lot.length) continue;
        for (var j = 0; j < lot.length; j++) {
          totalRR++;
          /* Le même crible que le calcul : un intervalle nul ou hors bornes
             physiologiques ne compte pas. On ne l'invente pas ici — on le
             recompte, pour que le nombre affiché soit celui qui a servi. */
          if (lot[j] >= 300 && lot[j] <= 2000) valides++;
        }
      }
      out.rr = totalRR;
      out.rrValides = valides;
      out.rmssd = s ? n(s.hrv) : null;
      out.rhr   = s ? n(s.rhr) : null;
      out.resp  = s ? n(s.resp) : null;
      out.spo2  = s ? n(s.spo2Bas) : null;
      out.temp  = s ? n(s.temp) : null;

      /* L'éligibilité, dite en toutes lettres. Trois VALID/INVALID, et la
         raison quand la récupération n'a rien rendu. */
      out.hrvOk   = (out.rmssd != null) ? 'VALID' : 'INVALID';
      out.rhrOk   = (out.rhr   != null) ? 'VALID' : 'INVALID';
      out.sleepOk = (out.dormiMin != null && out.dormiMin > 0) ? 'VALID' : 'INVALID';

      var rec = null;
      try { rec = DB.get('recov_' + K, null); } catch (e) {}
      out.recup = (rec == null || isNaN(+rec)) ? null : +rec;
      out.recupRaison = out.recup != null ? 'publiée'
        : (out.hrvOk === 'INVALID' ? 'aucune variabilité en base pour cette nuit'
        : (out.sleepOk === 'INVALID' ? 'aucune nuit mesurée' : 'non publiée — cause à chercher'));

      var sess = lire(K);
      out.etat = sess ? sess.etat : null;
      out.cause = sess ? sess.cause : null;
      out.raisonSession = sess ? sess.raison : null;
    } catch (e) { out.err = e && e.message; }
    return out;
  };

  /* ═══ 4 oct. 2026 — LE DÉ-SPIKE NOCTURNE, ARBITRÉ PAR LE R-R ═══════════════
     Le capteur optique écrit la nuit des pics isolés faux : 90 bpm entre deux
     44, le plus souvent un DOUBLE-COMPTAGE du PPG (44×2≈88) quand le contact se
     desserre. Mesuré chez Dino, nuit du 3→4 : 17 pics à 77-92 pour un pouls de
     sommeil à 44, et le R-R (battement-à-battement, indépendant) ne montrait
     AUCUNE accélération (médiane max 61, 0 min ≥70). WHOOP les nettoie ; nous
     les gardions — d'où une courbe « bruitée » face à la leur.
     SÉCURITÉ, on n'écrase JAMAIS un vrai souci cardiaque :
     · le R-R arbitre : de vrais battements rapides (R-R ≥ pouls local +12) → GARDE ;
     · une élévation qui DURE (> 3 min) → GARDE (un vrai épisode dure ou revient) ;
     · on ne retire qu'un pic ISOLÉ, > pouls LOCAL +18, que le R-R ne confirme pas.
     N'affecte QUE la courbe affichée : récup/VFC/FCR lisent le R-R, intactes.
     Vit ici (OTA-servi) et non dans index.html (au plafond du cliquet) ni dans
     flint-sommeil.js (lu du paquet jusqu'à v2810). Branché par `typeof`. */
  window.flHrDespikeNuit = function (out, t0, K) { try {
    if (!out || out.length < 7 || t0 == null || !K) return out;
    var fast = {};
    try {
      var w = (typeof DB !== 'undefined' && DB.get) ? DB.get('watch_' + K, null) : null;
      var minuit = (typeof flMinuitDe === 'function') ? flMinuitDe(K) : null;
      var rr = (w && w.rrH) || [];
      if (minuit != null) for (var a = 0; a < rr.length; a++) {
        var e = rr[a]; if (!(e && e.length > 1 && e[1] && e[1].length)) continue;
        var bons = e[1].filter(function (x) { return x >= 300 && x <= 2000; }); if (!bons.length) continue;
        bons.sort(function (x, y) { return x - y; });
        fast[Math.round((minuit + e[0] * 60 - t0) / 60)] = Math.round(60000 / bons[bons.length >> 1]);
      }
    } catch (e) {}
    var SEUIL = 18;
    function locMed(i) { var v = []; for (var j = Math.max(0, i - 6); j <= Math.min(out.length - 1, i + 6); j++) if (j !== i && out[j] != null) v.push(out[j]); if (!v.length) return null; v.sort(function (x, y) { return x - y; }); return v[v.length >> 1]; }
    var i = 0, retires = 0;
    while (i < out.length) {
      var lm = locMed(i);
      if (lm == null || out[i] == null || out[i] <= lm + SEUIL) { i++; continue; }
      var j = i; while (j < out.length && out[j] != null && out[j] > lm + SEUIL) j++;   /* la salve i..j-1 */
      var duree = j - i, confirme = false, aDuRR = false;
      /* le R-R est l'arbitre, sur toute la salve (±1 min) : s'il montre un vrai
         cœur rapide → on GARDE ; s'il est présent et montre un pouls de SOMMEIL
         → artéfact prouvé, même si la salve dure (mauvais contact prolongé :
         courbe à 112 pendant que le R-R est à 50, nuit du 4→5). */
      for (var k2 = Math.max(0, i - 1); k2 <= j; k2++) { var f = fast[k2]; if (f == null) continue; aDuRR = true; if (f >= lm + 12) { confirme = true; break; } }
      /* on lisse : une salve courte sans confirmation (artéfact optique isolé),
         OU une salve que le R-R dément positivement (pouls de sommeil). Une
         salve longue SANS aucun R-R reste gardée — on ne tranche pas sans preuve. */
      if (!confirme && (duree <= 3 || aDuRR)) {
        var g = (i > 0 && out[i - 1] != null) ? out[i - 1] : lm, d = (j < out.length && out[j] != null) ? out[j] : lm;
        for (var k3 = i; k3 < j; k3++) { out[k3] = Math.round(g + (d - g) * ((k3 - i + 1) / (duree + 1))); retires++; }
      }
      i = j;
    }
    if (retires) try { console.log('[flint] courbe nuit : ' + retires + ' pic(s) optique(s) lisse(s) (sans appui R-R)'); } catch (e) {}
    return out;
  } catch (e) { return out; } };


  /* ═══ 5 oct. 2026 — LE DÉ-SPIKE SUR LE CHEMIN DE L'ÉCRAN NATIF ═════════════
     L'écran « Ma nuit » natif ne lit PAS `nuit.hrSamples` (la courbe nettoyée en
     v2812/v2816) : il lit `fc` de `flSommeilData`, tiré de `w.hr` BRUT, borné au
     lit puis décimé par `flIdxDense`. Dino, 5 oct., en v2816 servie : « toujours
     pas la nouvelle courbe » — la charge Sommeil portait encore un max à 112.
     Cet adaptateur prend les paires [minute du jour, bpm] déjà bornées et dans
     l'ordre du sommeil, en fait une courbe minute par minute (médiane), la passe
     à `flHrDespikeNuit` — la MÊME règle, le même arbitrage R-R — et ne remplace
     que les minutes que la règle a lissées. Le reste garde sa densité brute. */
  window.flHrDespikeBrutNuit = function (brut, n, K) { try {
    if (!brut || brut.length < 7 || !n || n.bedMin == null || !K
        || typeof window.flHrDespikeNuit !== 'function' || typeof flMinuitDe !== 'function') return brut;
    var b = n.bedMin, wrap = (n.wakeMin != null && b > n.wakeMin);
    var off = function (m) { return (wrap && m < b) ? m + 1440 - b : m - b; };
    var N = 0, acc = {};
    for (var i = 0; i < brut.length; i++) {
      var o = off(brut[i][0]); if (o < 0) continue;
      (acc[o] = acc[o] || []).push(brut[i][1]); if (o + 1 > N) N = o + 1;
    }
    if (N < 7) return brut;
    var pm = new Array(N);
    for (var q = 0; q < N; q++) { var a = acc[q]; if (a && a.length) { a.sort(function (x, y) { return x - y; }); pm[q] = a[a.length >> 1]; } else pm[q] = null; }
    var t0 = flMinuitDe(K) + (wrap ? b - 1440 : b) * 60;
    var cl = window.flHrDespikeNuit(pm.slice(), t0, K);
    return brut.map(function (x) { var o = off(x[0]); return (o >= 0 && cl[o] != null && pm[o] != null && cl[o] !== pm[o]) ? [x[0], cl[o]] : x; });
  } catch (e) { return brut; } };

})();
