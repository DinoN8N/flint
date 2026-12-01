// ═══════════════════════════════════════════════════════════════════════════
//  LE BANC DE LA FORME VISUELLE — 1er DÉC. 2026
//
//  Le Coach sur Claude, pour l'app qui envoie `ecran` : un dessin et une ou
//  deux phrases (FORME_VISUELLE de Félix), la bibliothèque d'études, les cinq
//  blocs croisés, l'outil getSleepWeightLink. Et Gemini en secours quand le
//  crédit Claude est vide. Le VRAI `api/coach.js`, un faux `fetch`, aucun
//  réseau : ce banc prouve le montage et le contrat, pas la qualité du texte.
// ═══════════════════════════════════════════════════════════════════════════

const path = require('path');
let vert = 0, rouge = 0;
function v(titre, ok, detail) {
  if (ok) { vert++; console.log('  ✅ ' + titre); }
  else { rouge++; console.log('  ❌ ' + titre + (detail ? '   ' + detail : '')); }
}

process.env.FLINT_APP_SECRET = 'secret-de-banc';
for (const k of ['COACH_EXIGE_SIGNATURE', 'UPSTASH_REDIS_REST_URL', 'COACH_V2_APPAREILS',
                 'COACH_PRECHARGE', 'COACH_COMPACTION', 'COACH_EFFORT', 'COACH_CLAUDE_SECOURS', 'ANTHROPIC_API_KEY_2']) delete process.env[k];
process.env.COACH_V2 = '1';
process.env.COACH_FACTURATION = '1';   // la porte v2 ouverte à tous, comme en production
process.env.COACH_FOURNISSEUR = 'anthropic';
process.env.COACH_MODELE = 'claude-haiku-5-5';
process.env.ANTHROPIC_API_KEY = 'sk-ant-cle-de-banc-visuel';
process.env.GEMINI_API_KEY = 'cle-gemini-de-banc';

const API = path.join(__dirname, '..', 'api');
const handler = require(path.join(API, 'coach.js'));
const P = require(path.join(API, '_coach-prompt.js'));
const V3 = require(path.join(API, '_coach-v3.js'));
const VI = require(path.join(API, '_coach-visuel.js'));
const BIBLIO = require(path.join(API, '_coach-preuves.json'));
const INSTANTANE = require(path.join(__dirname, 'fixtures', 'instantane-synthetique.json'));
const NATIF = require(path.join(__dirname, 'fixtures', 'natif-synthetique.json'));

const message = (content, stop_reason) => ({ id: 'msg_banc', type: 'message', role: 'assistant', model: 'claude-haiku-5-5',
  content, stop_reason: stop_reason || 'end_turn', stop_details: null,
  usage: { input_tokens: 9000, cache_read_input_tokens: 8000, cache_creation_input_tokens: 0, output_tokens: 60 } });
const texte = (t) => ({ type: 'text', text: t });

/** `reponses` : une par appel à Claude — `{ msg }` ou `{ statut, erreur }`. Gemini répond `gemini` (texte). */
function faux(reponses, gemini) {
  const recus = [];
  let k = 0;
  global.fetch = async (url, init) => {
    const u = String(url);
    const corps = JSON.parse(init.body);
    recus.push({ url: u, corps });
    if (u.includes('generativelanguage')) {
      const t = gemini || 'Ta nuit est **courte**.\nSuites : Pourquoi ? | Et demain ?';
      return { ok: true, status: 200, text: async () => JSON.stringify({ candidates: [{ content: { role: 'model', parts: [{ text: t }] }, finishReason: 'STOP' }],
        usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 } }) };
    }
    const r = reponses[Math.min(k++, reponses.length - 1)];
    if (r.statut) return { ok: false, status: r.statut, body: null,
      text: async () => JSON.stringify({ type: 'error', error: { type: 'invalid_request_error', message: r.erreur } }) };
    return { ok: true, status: 200, text: async () => JSON.stringify(r.msg) };
  };
  return recus;
}
function fauxRes() {
  const r = { code: null, corps: null, entetes: {}, morceaux: [], headersSent: false };
  r.setHeader = (k, val) => { r.entetes[k] = val; };
  r.status = (c) => { r.code = c; return r; };
  r.json = (o) => { r.corps = o; r.headersSent = true; return r; };
  r.writeHead = (c) => { r.code = c; r.headersSent = true; return r; };
  r.write = (s) => { r.morceaux.push(s); return true; };
  r.end = () => r;
  return r;
}
let n = 0;
async function jouer(corps) {
  n++;
  const res = fauxRes(), lignes = [], orig = console.log;
  console.log = (...a) => lignes.push(a.join(' '));
  try {
    await handler({ method: 'POST', headers: { 'x-flint-key': 'secret-de-banc', 'x-flint-device': 'banc-visuel-' + n,
      'x-forwarded-for': '192.0.2.' + n }, body: corps }, res);
  } finally { console.log = orig; }
  return { res, lignes };
}
const CAP = { instantane: 1, outils: 1, natif: 1, memo: 1, etapes: 1 };
const corpsApp = (question, extra) => Object.assign({ deviceId: 'banc', langue: 'fr', ton: 'aucun', profilTexte: '', memoireTexte: '',
  capacites: CAP, instantane: INSTANTANE, natif: NATIF, contents: [{ role: 'user', parts: [{ text: question }] }] }, extra || {});

(async () => {

console.log('\n═══ ① LE PRÉFIXE VISUEL : LES TEXTES DE FÉLIX, FIXES ═══');
{
  const pv = P.prefixeStatique('v2', { v3: true, visuel: true }), p3 = P.prefixeStatique('v2', { v3: true });
  v('la forme visuelle remplace la forme longue', pv.includes(VI.FORME_VISUELLE) && !pv.includes('50 à 130 mots') && p3.includes('50 à 130 mots'));
  v('  … 35 mots, 45 sans bloc (les longueurs du banc)', VI.FORME_VISUELLE.includes('35 mots au plus') && VI.FORME_VISUELLE.includes('(45 sans bloc)'));
  v('la règle « texte complet sans les blocs » est inversée', !pv.includes('Ton texte reste complet sans eux') && pv.includes('Le bloc porte les chiffres'));
  v('PREUVES (courtes) et les cinq blocs croisés à la fin', pv.endsWith(VI.PREUVES_COURTES + '\n\n' + VI.BLOCS_CROISES));
  v('  … les 25 fiches et les 13 positions y sont', BIBLIO.fiches.every((f) => pv.includes('- ' + f.id + ' · ')) && BIBLIO.positions.every((p) => pv.includes('[' + p.id + ']'))
    && BIBLIO.fiches.length === 25 && BIBLIO.positions.length === 13);
  v('le préfixe visuel cite chaque type du catalogue', Object.keys(V3.CLES_PERMISES).every((t) => pv.includes('"type":"' + t + '"')));
  v('le préfixe Gemini et le préfixe v3 ne changent pas', P.prefixeStatique('v2') + '\n\n' + V3.PROMPT_V3 === p3);
  const q = P.promptSysteme({ mode: 'v2', v3: true, visuel: true, ton: 'aucun', langue: 'fr', blocs: { donnees: 'D', ecran: 'nutrition' } });
  v('une question : le préfixe visuel, puis la queue (cache)', q.startsWith(pv + '\n\n'));
  v('  … le rappel court remplace « ## Pourquoi … ## À faire »', q.trimEnd().endsWith(VI.RAPPEL_VISUEL) && !q.slice(pv.length).includes('RAPPEL AVANT D\'ÉCRIRE : ligne 1'));
  v('`visuel` sans `v3` ne fait rien', P.promptSysteme({ mode: 'v2', visuel: true, blocs: {} }).startsWith(P.prefixeStatique('v2') + '\n\n')
    && !P.promptSysteme({ mode: 'v2', visuel: true, blocs: {} }).includes('PREUVES'));
}

console.log('\n═══ ② L\'ÉCRAN ═══');
{
  v('« nutrition », « Sommeil et poids » : lus', VI.lireEcran('nutrition') === 'nutrition' && VI.lireEcran(' Sommeil  et poids ') === 'Sommeil et poids');
  v('vide, trop long, balises, accolades, guillemets, nombre : refusés', [ '', 'x'.repeat(41), '<script>', 'a{b}', 'a"b', 12, null, {} ]
    .every((e) => VI.lireEcran(e) === null));
  v('un retour à la ligne devient un espace (une seule ligne dans le prompt)', VI.lireEcran('a\nb') === 'a b');
  const q = P.promptSysteme({ mode: 'v2', v3: true, visuel: true, blocs: { ecran: 'sante' } });
  v('la queue dit l\'écran', q.includes('ÉCRAN — la personne regarde l\'écran « sante »'));
  v('sans écran : aucune ligne', !P.promptSysteme({ mode: 'v2', v3: true, blocs: {} }).includes('ÉCRAN —'));
}

console.log('\n═══ ③ LES CINQ BLOCS ═══');
{
  const ok = (b) => !!V3.validerBloc(b).bloc;
  v('parallele : deux métriques différentes, 30 ou 90 jours', ok({ type: 'parallele', a: 'dormi', b: 'poids', jours: 90 })
    && !ok({ type: 'parallele', a: 'dormi', b: 'dormi', jours: 30 }) && !ok({ type: 'parallele', a: 'dormi', b: 'poids', jours: 7 })
    && !ok({ type: 'parallele', a: 'reve', b: 'poids', jours: 30 }));
  v('lien : une cause de la table de l\'app, un effet du catalogue', ok({ type: 'lien', cause: 'dormi', effet: 'kcalMangees' })
    && !ok({ type: 'lien', cause: 'vfc', effet: 'recup' }) && !ok({ type: 'lien', cause: 'pas', effet: 'pas' }));
  v('semaine : rien d\'autre qu\'un titre', ok({ type: 'semaine' }) && ok({ type: 'semaine', titre: 'Ta semaine' }) && !ok({ type: 'semaine', jours: 7 }));
  v('assiette : jour facultatif, borné', ok({ type: 'assiette' }) && ok({ type: 'assiette', jour: -1 }) && !ok({ type: 'assiette', jour: 3 }));
  v('etude : seulement une fiche de la bibliothèque', ok({ type: 'etude', fiche: 'tasali2022' }) && !ok({ type: 'etude', fiche: 'inventee2024' })
    && !ok({ type: 'etude' }));
  v('un titre avec un chiffre reste refusé', !ok({ type: 'semaine', titre: 'Tes 7 jours' }));
  v('toujours deux blocs au plus', V3.validerBlocs([{ type: 'semaine' }, { type: 'assiette' }, { type: 'etude', fiche: 'tasali2022' }]).blocs.length === 2);
}

console.log('\n═══ ④ LES MARQUES [[étude]] NE PASSENT JAMAIS ═══');
{
  const m = VI.marquesEnEtudes('Dors plus [[tasali2022]]. Pas [[inventee2024]] ça.', [{ type: 'lien', cause: 'dormi', effet: 'kcalMangees' }], 2);
  v('une vraie fiche devient sa carte, une inventée part', m.texte === 'Dors plus. Pas ça.' && m.blocs.length === 2 && m.blocs[1].fiche === 'tasali2022'
    && m.inventees === 1 && m.converties === 1, JSON.stringify(m));
  const plein = VI.marquesEnEtudes('A [[tasali2022]].', [{ type: 'semaine' }, { type: 'assiette' }], 2);
  v('plus de place : la marque part sans carte', plein.texte === 'A.' && plein.blocs.length === 2);
  const deja = VI.marquesEnEtudes('A [[tasali2022]].', [{ type: 'etude', fiche: 'tasali2022' }], 2);
  v('carte déjà là : pas de doublon', deja.blocs.length === 1);
  const flux = ['Dors', 'Dors plus [', 'Dors plus [[tas', 'Dors plus [[tasali2022]]', 'Dors plus [[tasali2022]]. Va.'].map(VI.partieSureMarques);
  v('le flux ne montre jamais une marque, et ne recule jamais', flux.every((s, i) => !s.includes('[') && (i === 0 || s.startsWith(flux[i - 1]))), JSON.stringify(flux));
}

console.log('\n═══ ⑤ DE BOUT EN BOUT : L\'APP DU 30 NOV. (avec `ecran`) ═══');
{
  const brut = 'Tu dors **6h45**, et tu manges plus après une nuit courte [[tasali2022]].\nBlocs : [{"type":"lien","cause":"dormi","effet":"kcalMangees"}]\nSuites : Pourquoi ? | Que faire ?';
  const recus = faux([{ msg: message([texte(brut)]) }]);
  const { res, lignes } = await jouer(corpsApp('Je dors 6 h, ça gêne ma perte de poids ?', { ecran: 'nutrition' }));
  const c = recus[0] && recus[0].corps;
  v('un appel à Claude, modèle claude-haiku-5-5', recus.length === 1 && c.model === 'claude-haiku-5-5', recus.map((r) => r.url).join(','));
  v('  … le préfixe visuel en cache', c.system[0].text === P.prefixeStatique('v2', { v3: true, visuel: true }) && c.system[0].cache_control);
  v('  … la queue dit l\'écran', c.system[1].text.includes('« nutrition »'));
  v('  … getSleepWeightLink déclaré, sans argument', c.tools.some((t) => t.name === 'getSleepWeightLink' && JSON.stringify(t.input_schema.properties) === '{}'));
  const b = res.corps;
  v('réponse : le texte sans marque', res.code === 200 && !b.texte.includes('[[') && b.texte.startsWith('Tu dors **6h45**'), JSON.stringify(b.texte));
  v('  … le lien et la carte d\'étude', JSON.stringify(b.blocs) === JSON.stringify([{ type: 'lien', cause: 'dormi', effet: 'kcalMangees' }, { type: 'etude', fiche: 'tasali2022' }]), JSON.stringify(b.blocs));
  v('  … les Suites détachées', JSON.stringify(b.suites) === JSON.stringify(['Pourquoi ?', 'Que faire ?']));
  v('  … le journal compte la marque convertie', lignes.some((l) => /marques=1/.test(l) && /visuel=1/.test(l)), lignes.join(' | ').slice(0, 300));
}

console.log('\n═══ ⑥ UNE APP PLUS ANCIENNE (sans `ecran`) GARDE LE V3 D\'AVANT ═══');
{
  const recus = faux([{ msg: message([texte('**6h45 de sommeil.**\nSuites : Pourquoi ?')]) }]);
  await jouer(corpsApp('Comment j\'ai dormi ?'));
  const c = recus[0].corps;
  v('préfixe v3 d\'avant, rappel d\'avant, pas d\'outil du parallèle', c.system[0].text === P.prefixeStatique('v2', { v3: true })
    && c.system[1].text.includes('RAPPEL AVANT D\'ÉCRIRE : ligne 1') && !c.tools.some((t) => t.name === 'getSleepWeightLink'));
  const recus2 = faux([{ msg: message([texte('x\nSuites : a')]) }]);
  await jouer(corpsApp('Comment j\'ai dormi ?', { ecran: '<script>' }));
  v('un écran illisible = pas de forme visuelle', recus2[0].corps.system[0].text === P.prefixeStatique('v2', { v3: true }));
}

console.log('\n═══ ⑦ GEMINI EN SECOURS : CRÉDIT CLAUDE VIDE ═══');
{
  const VIDE = 'Your credit balance is too low to access the Anthropic API. Please go to Plans & Billing to upgrade or purchase credits.';
  const recus = faux([{ statut: 400, erreur: VIDE }]);
  const { res, lignes } = await jouer(corpsApp('Comment j\'ai dormi ?', { ecran: 'accueil' }));
  const g = recus.filter((r) => r.url.includes('generativelanguage'));
  v('Claude puis Gemini, et la réponse de Gemini servie', recus[0].url.includes('anthropic') && g.length === 1 && res.code === 200
    && res.corps.texte === 'Ta nuit est **courte**.', JSON.stringify(res.corps).slice(0, 200));
  v('  … Gemini reçoit le prompt d\'avant (ni PREUVES, ni forme visuelle, ni bloc v3)', (() => {
    const s = g[0].corps.systemInstruction.parts[0].text;
    return s.startsWith(P.prefixeStatique('v2') + '\n\n') && !s.includes('PREUVES') && !s.includes('COACH V3');
  })());
  v('  … et pas l\'outil du parallèle', !JSON.stringify(g[0].corps.tools).includes('getSleepWeightLink'));
  v('  … le journal le dit', lignes.some((l) => l.includes('claude-credit-epuise')) && lignes.some((l) => /repli=gemini/.test(l)), lignes.join(' | ').slice(0, 400));

  const r2 = faux([{ statut: 529, erreur: 'Overloaded' }]);
  const x = await jouer(corpsApp('Comment j\'ai dormi ?', { ecran: 'accueil' }));
  v('une autre panne (529) ne passe PAS sur Gemini : 502 comme avant', x.res.code === 502 && !r2.some((r) => r.url.includes('generativelanguage')));

  const cle = process.env.GEMINI_API_KEY; delete process.env.GEMINI_API_KEY;
  const r3 = faux([{ statut: 400, erreur: VIDE }]);
  const y = await jouer(corpsApp('Comment j\'ai dormi ?', { ecran: 'accueil' }));
  v('sans GEMINI_API_KEY : 502, aucun appel Gemini', y.res.code === 502 && !r3.some((r) => r.url.includes('generativelanguage')));
  process.env.GEMINI_API_KEY = cle;
}

console.log(`\n${vert} réussis, ${rouge} échoués`);
if (rouge) process.exit(1);
})().catch((e) => { console.error(e); process.exit(1); });
