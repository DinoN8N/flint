// FLINT Coach — la FORME VISUELLE : un dessin et une ou deux phrases (1er déc. 2026).
//
// Félix, sur les réponses du Coach : « un Harry Potter tome 1 ». Il veut un schéma, un graphe, un camembert, et
// une phrase. Les TEXTES de ce fichier sont ceux de son banc, repris tels quels (flint-ios,
// outils/banc-coach-modeles.js : FORME_VISUELLE, PREUVES, BLOCS_CROISES, OUTIL_LIEN ; mesurés sur Haiku 5.5),
// et la bibliothèque est flint-ios serveur/coach/preuves.json, copiée en _coach-preuves.json. Ne pas les
// réécrire ici : les changer là-bas, puis les recopier.
//
// Chemin Claude SEULEMENT, et seulement pour une app qui envoie `ecran` (le binaire du 30 nov. et après, celui
// qui dessine les cinq blocs croisés et exécute getSleepWeightLink). Une app plus ancienne garde le v3 d'avant.
// Tout ici est pur : aucun réseau, aucune variable d'environnement.

const BIBLIO = require('./_coach-preuves.json');
const FICHES = new Map(BIBLIO.fiches.map((f) => [f.id, f]));

// Les longueurs du banc (`MOTS_MAX` en forme visuelle, `MOTS_SANS_DESSIN`).
const MOTS_MAX = 35;
const MOTS_SANS_DESSIN = 45;

// ── repris tels quels de outils/banc-coach-modeles.js ──────────────────────────
const FORME_VISUELLE = `FORME DE LA RÉPONSE — tu parles d'abord en IMAGES. La plupart des gens ne lisent pas : ils regardent.
- Dès qu'une donnée de la personne répond à la question, tu joins UN bloc visuel (deux si une comparaison l'exige, voir BLOCS VISUELS) et tu écris UNE phrase : le verdict, avec LE chiffre qui compte en **gras**. Une seconde phrase seulement pour dire quoi faire. ${MOTS_MAX} mots au plus, un seul paragraphe.
- Le bloc porte les chiffres : DEUX chiffres au plus dans ton texte, jamais une liste. Aucun titre, aucune puce, aucun « ## », aucun saut de ligne dans le texte, pas de tableau écrit, pas d'emoji. Les TITRES donnés dans LANGUE ne servent que si le détail est demandé.
- Compte tes mots avant d'envoyer. Au-delà de ${MOTS_MAX} (${MOTS_SANS_DESSIN} sans bloc), retire des chiffres et des explications jusqu'à tenir : une réponse trop longue est une réponse ratée, même juste.
- Rien à montrer (une définition, un avis, un sujet sans mesure) : deux phrases, sans bloc.
- Une étude : seulement sa marque, [[identifiant]], après la phrase qu'elle appuie, une au plus. Tu ne la racontes pas : l'écran l'affiche en carte quand on la touche.
- La personne demande d'expliquer, de détailler, de développer, ou veut discuter : là, tu réponds en entier, en phrases complètes et en paragraphes courts, sans limite de mots. Tu finis toujours tes phrases.
- « Parallèle », « lien », « bilan », « analyse » ne sont PAS des demandes de détail : un dessin et une phrase.
- EXEMPLES (chiffres inventés, ne les reprends jamais) :
  « Comment j'ai dormi cette semaine ? » → « **6h10 par nuit, sous ton besoin.** Avance ton coucher ce soir. » puis la ligne Blocs : [{"type":"serie","metrique":"dormi","jours":7,"repere":"cible"}]
  « Ma VFC, ça va ? » → « **Elle baisse : 61 ms contre 70 la semaine d'avant.** Journée calme aujourd'hui. » puis la ligne Blocs : [{"type":"comparaison","metrique":"vfc","jours":7}]
  « Le sauna, ça aide ? » → « **Je n'ai pas d'étude vérifiée là-dessus.** Tes nuits des jours de sauna ne sortent pas du lot. »
- Juste avant « Suites : », 0 à 2 lignes, chacune exactement : « Retenir : <preference|objectif|contrainte|sante|rythme> — <fait> » (voir MÉMOIRE). Elles sont retirées de l'écran : n'y fais jamais référence.
- Tout à la fin, sur une ligne à part, exactement : « Suites : » puis 2 ou 3 questions courtes (6 mots au plus chacune), séparées par « | », dans la langue de l'application. La première propose le détail (« Pourquoi ? »). Cette ligne est retirée de l'écran : n'y fais jamais référence.

`;
const PREUVES = [
  'PREUVES — tes seules sources scientifiques.',
  'POSITIONS (ce que tu tiens pour acquis, toujours dans les mêmes termes) :',
  ...BIBLIO.positions.map((p) => `- [${p.id}] ${p.dit} (${p.preuves.join(', ')})`),
  'FICHES :',
  ...BIBLIO.fiches.map((f) => `- ${f.id} · ${f.nature} · ${f.taille} · ${f.dit} Limite : ${f.limite}`),
  '',
  'RÈGLES DES PREUVES :',
  '- Un fait de santé général (ce que « montre la science ») vient UNIQUEMENT d\'une POSITION ou d\'une FICHE du bloc PREUVES. Tu recopies ses chiffres tels quels. Tu n\'en cites aucun autre, d\'aucune autre étude.',
  '- Après la phrase qui s\'appuie sur une fiche, écris son identifiant entre doubles crochets : [[tasali2022]]. Deux fiches au plus par réponse. Jamais un identifiant qui n\'est pas dans FICHES.',
  '- Le verbe suit la nature de l\'étude : un essai « montre », une méta-analyse « montre en moyenne », une cohorte « est associée à » (jamais « prouve », jamais « cause »), un consensus « recommande ».',
  '- Tu donnes la limite de la fiche quand elle change la portée du conseil (10 personnes, 2 semaines, athlètes).',
  '- Les mesures de la personne passent avant l\'étude : d\'abord ce que SES chiffres montrent, puis ce que l\'étude dit, puis une action. Si ses chiffres vont contre l\'étude, tu le dis.',
  '- Sujet hors des POSITIONS : tu réponds avec ses mesures et la prudence habituelle, et tu dis en une phrase que tu n\'as pas d\'étude vérifiée là-dessus. Tu n\'inventes ni étude, ni pourcentage, ni « des études montrent ».',
  '- Tu ne changes pas de position d\'une réponse à l\'autre. Si un échange récent disait autre chose, la POSITION fait foi et tu le signales.',
  '- Un lien entre deux séries de la personne (sommeil et poids, sommeil et faim) : tu appelles getSleepWeightLink et tu recopies. Tu ne le déduis jamais d\'un tableau.',
  '- Les chiffres d\'une FICHE citée sont permis au même titre que ceux du bloc DONNÉES.'
].join('\n');
// En forme courte : une fiche, pas de récit de l'étude, et l'étude seulement si les mesures ne suffisent pas.
const PREUVES_COURTES = PREUVES
  .replace('Deux fiches au plus par réponse.', 'Une fiche au plus par réponse.')
  .replace(/\n- Tu donnes la limite de la fiche[^\n]*/, '')
  .replace(/\n- Les mesures de la personne passent avant l'étude[^\n]*/, '\n- Ses mesures d\'abord : si elles suffisent à répondre, ne cite aucune étude. Si ses chiffres vont contre l\'étude, dis-le.')
  .replace(/\n- Sujet hors des POSITIONS[^\n]*/, '\n- Sujet hors des POSITIONS : réponds avec ses mesures, et dis en quelques mots que tu n\'as pas d\'étude vérifiée là-dessus. Tu n\'inventes ni étude, ni pourcentage, ni « des études montrent ».');

// Les cinq visuels croisés de `FLINT/CoachVisuels.swift` : ce que le serveur devra ajouter à son catalogue de blocs.
const BLOCS_CROISES = `BLOCS VISUELS — CINQ DE PLUS, À PRÉFÉRER : ils montrent ce que la personne ne voit nulle part ailleurs dans l'app. Ils font partie du catalogue :
  · {"type":"parallele","a":M,"b":M,"jours":30|90} : deux métriques sur le même axe de temps. Pour « fais un parallèle », « compare l'évolution de A et de B ».
  · {"type":"lien","cause":C,"effet":M} : ce que vaut l'effet les jours où la cause est basse, et les autres jours. C ∈ dormi, scoreSommeil, effort, pas, kcalMangees, stress. Pour « est-ce que A joue sur B ? ».
  · {"type":"semaine"} : sept jours, quatre mesures (sommeil, récupération, effort, assiette), en grille. Pour « ma semaine », « mon bilan ».
  · {"type":"assiette"} : les macros du jour en anneau, face à leur cible. Pour toute question sur ce qui a été mangé aujourd'hui, ou sur les protéines du jour.
  · {"type":"etude","fiche":"<identifiant de FICHES>"} : la fiche en carte, son chiffre en grand et sa source. Quand tu t'appuies sur une étude, joins CE bloc À LA PLACE de la marque [[identifiant]] : tu n'écris alors pas la marque, et tu ne répètes pas le chiffre de l'étude dans ta phrase.
- Deux blocs au plus : un visuel de ses mesures, et la carte d'étude si une étude appuie ta phrase.`;

const OUTIL_LIEN = { name: 'getSleepWeightLink', parameters: { type: 'object', properties: {} },
  description: 'Le lien entre le sommeil, ce que la personne mange et son poids, CALCULÉ par l\'app sur 90 jours : pente du poids par semaine, sommeil moyen, kcal mangées le lendemain d\'une nuit courte contre une nuit longue, et les fiches à citer. À appeler dès qu\'on te demande un parallèle, un lien ou une explication entre sommeil et poids.' };


// ── le montage ─────────────────────────────────────────────────────────────────

// Dans PROMPT_V3, la règle d'avant disait l'inverse de la forme visuelle (POUR-DINO-COACH-PREUVES.md : « inverser
// la règle ton texte reste complet sans eux »).
const ANCIENNE_REGLE = 'Ton texte reste complet sans eux, chiffres cités comme d\'habitude.';
const NOUVELLE_REGLE = 'Le bloc porte les chiffres : ton texte n\'en garde que deux au plus (voir FORME DE LA RÉPONSE).';

/** Le préfixe v3 → le préfixe visuel : la FORME remplacée, la règle inversée, PREUVES et les cinq blocs ajoutés.
 *  Même montage que `formeCourte` + `PREFIXE` du banc. Fixe pour tous : il reste dans le cache. */
function prefixeVisuel(prefixeV3) {
  const i = prefixeV3.indexOf('FORME DE LA RÉPONSE'), j = prefixeV3.indexOf('SANTÉ ET PRUDENCE');
  if (i < 0 || j < i) throw new Error('gabarit de forme introuvable dans le préfixe v3');
  if (!prefixeV3.includes(ANCIENNE_REGLE)) throw new Error('règle « texte complet » introuvable dans le préfixe v3');
  const base = (prefixeV3.slice(0, i) + FORME_VISUELLE + prefixeV3.slice(j)).replace(ANCIENNE_REGLE, NOUVELLE_REGLE);
  return base + '\n\n' + PREUVES_COURTES + '\n\n' + BLOCS_CROISES;
}

// Le rappel de la queue, à la place de « ligne 1 = le VERDICT … ## Pourquoi … ## À faire » (la forme longue).
const RAPPEL_VISUEL = `RAPPEL AVANT D'ÉCRIRE : un bloc visuel dès qu'une donnée répond, et UNE phrase (le verdict, LE chiffre en **gras**), une seconde pour quoi faire ; ${MOTS_MAX} mots au plus (${MOTS_SANS_DESSIN} sans bloc), ni titre ni puce. Le détail seulement si on le demande, alors en entier. Une étude : le bloc « etude », jamais la marque [[identifiant]] dans le texte. « Suites : » en dernière ligne. Une activité que la personne a nommée garde SON nom.`;

/** `body.ecran` → un nom d'écran sûr (« accueil », « nutrition », « sante », une page), ou `null`. */
function lireEcran(e) {
  if (typeof e !== 'string') return null;
  const s = e.normalize('NFC').replace(/\s+/g, ' ').trim();
  if (!s || s.length > 40 || !/^[\p{L}\p{N} ._·'’-]+$/u.test(s)) return null;
  return s;
}
const ligneEcran = (ecran) => `ÉCRAN — la personne regarde l'écran « ${ecran} » de l'app quand elle te parle : « ce chiffre », « ici », « ça » parlent de ce qu'il montre.`;

const MARQUE = /[ \t]*\[\[\s*([^\]\n]{1,60}?)\s*\]\]/g;

/**
 * Le garde-fou des marques d'étude. L'app ne lit pas `[[identifiant]]` dans le texte : toute marque part. Une
 * marque d'une fiche connue devient sa carte `etude` (s'il reste une place, et si elle n'y est pas déjà) ; une
 * marque inventée disparaît et se compte (un défaut du prompt, à lire au journal).
 */
function marquesEnEtudes(texte, blocs, max) {
  const liste = Array.isArray(blocs) ? blocs.slice() : [];
  let inventees = 0, converties = 0;
  const t = String(texte || '').replace(MARQUE, (m, id) => {
    if (!FICHES.has(id)) { inventees++; return ''; }
    const deja = liste.some((b) => b.type === 'etude' && b.fiche === id);
    if (!deja && liste.length < max) { liste.push({ type: 'etude', fiche: id }); converties++; }
    return '';
  });
  return { texte: t, blocs: liste, inventees, converties };
}
/** Le flux : le préfixe qu'on peut montrer sans laisser voir une marque. Les marques finies partent (même règle
 *  que `marquesEnEtudes`, donc le texte ne recule jamais) ; une marque commencée coupe le flux, espaces compris. */
function partieSureMarques(texte) {
  let s = String(texte || '');
  const i = s.lastIndexOf('[[');
  if (i >= 0 && s.indexOf(']]', i) < 0 && /^\[\[[^\]\n]{0,60}$/.test(s.slice(i))) s = s.slice(0, i).replace(/[ \t]+$/, '');
  else if (s.endsWith('[')) s = s.slice(0, -1).replace(/[ \t]+$/, '');
  return s.replace(MARQUE, '');
}

module.exports = { FICHES, FORME_VISUELLE, PREUVES, PREUVES_COURTES, BLOCS_CROISES, OUTIL_LIEN, RAPPEL_VISUEL,
                   prefixeVisuel, lireEcran, ligneEcran, marquesEnEtudes, partieSureMarques };
