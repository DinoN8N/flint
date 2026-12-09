#!/usr/bin/env node
/* ═══════════════════════════════════════════════════════════════════════════
   LE BANC DU RELEVÉ — ce qui part vers l'écran « IA » de FLINT Gestion.

   9 déc. 2026. `_releve.js` traduit chaque fin de requête du Coach et du scan
   en une ligne signée (Ed25519). Ce banc tient ses promesses : rien ne part
   sans FLINT_RELEVE_CLE, la signature se vérifie avec la clé publique, aucun
   contenu ne voyage, la clé qui a payé est bien celle du relais à deux clés,
   et une panne du site ne remonte jamais jusqu'au Coach.

   Aucun appel réseau : `fetch` est remplacé, Anthropic et le site compris.
   ═══════════════════════════════════════════════════════════════════════════ */
const crypto = require('crypto');
const path = require('path');

let ok = 0, ko = 0;
const verifie = (t, c, d) => { c ? (ok++, console.log(`  ✅ ${t}`))
                                : (ko++, console.log(`  ❌ ${t}${d !== undefined ? '  → ' + JSON.stringify(d) : ''}`)); };

const CHEMIN = path.join(__dirname, '../api/_releve.js');
const charger = () => { delete require.cache[require.resolve(CHEMIN)]; return require(CHEMIN); };
const envoyes = [];
globalThis.fetch = async (url, o) => { envoyes.push({ url, o }); return { status: 204 }; };
const attendre = () => new Promise((r) => setImmediate(r));
const requete = (dev) => ({ headers: dev ? { 'x-flint-device': dev } : {} });

(async () => {
  console.log('\n— sans clé de signature');
  delete process.env.FLINT_RELEVE_CLE;
  {
    const R = charger();
    R.releveCoach(requete('ABC-123'), 'reponse', { fournisseur: 'anthropic', jetonsEntree: 10 });
    R.releveScan(requete('ABC-123'), 'ok', { modele: 'gemini-3.6-flash', json: {} });
    await attendre();
    verifie('rien ne part', envoyes.length === 0, envoyes.length);
  }

  const paire = crypto.generateKeyPairSync('ed25519');
  process.env.FLINT_RELEVE_CLE = paire.privateKey.export({ type: 'pkcs8', format: 'der' }).toString('base64');
  process.env.GEMINI_API_KEY = 'AIza-essai-pas-une-vraie-x7Qe';
  const R = charger();
  const dernier = () => {
    const e = envoyes[envoyes.length - 1];
    return { url: e.url, corps: JSON.parse(e.o.body), brut: e.o.body, signature: e.o.headers['x-flint-signature'] };
  };

  console.log('\n— une réponse de Claude');
  {
    const req = requete('ABC-123');
    R.noter(req, { tour: 0, cle: 'JgAA', epuisees: [] });
    R.releveCoach(req, 'reponse', { fournisseur: 'anthropic', modele: 'claude-haiku-5-5', servi: 'claude-haiku-5-5',
      jetonsEntree: 1500, jetonsSortie: 300, cacheLu: 9000, cacheEcrit: 0, sortie: 812, lang: 'fr' });
    await attendre();
    const d = dernier();
    verifie('part vers flintband.com', d.url === 'https://flintband.com/api/ia/releve', d.url);
    verifie('signature vérifiée par la clé publique', crypto.verify(null, Buffer.from(d.brut), paire.publicKey, Buffer.from(d.signature, 'base64')));
    verifie('les chiffres du fournisseur', d.corps.issue === 'ok' && d.corps.fournisseur === 'anthropic' && d.corps.cle === 'JgAA'
      && d.corps.modele === 'claude-haiku-5-5' && d.corps.entree === 1500 && d.corps.sortie === 300 && d.corps.cacheLu === 9000, d.corps);
    verifie('l’appareil en entier, une nouvelle question', d.corps.appareil === 'ABC-123' && d.corps.suite === false, d.corps);
    const champs = Object.keys(d.corps).sort().join(',');
    verifie('aucun contenu : seulement les champs du relevé',
      champs === 'appareil,cacheEcrit,cacheLu,cle,entree,epuisees,fournisseur,issue,modele,service,sortie,suite,t,v', champs);
  }

  console.log('\n— les autres issues du Coach');
  {
    const avant = envoyes.length;
    R.releveCoach(requete('A'), 'secours', { modele: 'gemini-3.5-flash-lite' });
    R.releveCoach(requete('A'), 'trop-lourd', { octets: 9e6 });
    await attendre();
    verifie('une étape intermédiaire ne part pas', envoyes.length === avant);

    const suite = requete('B');
    R.noter(suite, { tour: 2, cle: 'JgAA' });
    R.releveCoach(suite, 'reponse', { fournisseur: 'anthropic', modele: 'claude-haiku-5-5', jetonsEntree: 2000, jetonsSortie: 100 });
    await attendre();
    verifie('un tour d’outils est une suite', dernier().corps.suite === true);

    R.releveCoach(requete('C'), 'plafond', { compte: 201, max: 200 });
    await attendre();
    verifie('le plafond du jour', dernier().corps.issue === 'plafond' && dernier().corps.appareil === 'C', dernier().corps);

    const sec = requete('D');
    R.noter(sec, { tour: 0, cle: 'JgAA', epuisees: ['JgAA'] });
    R.releveCoach(sec, 'claude-credit-epuise', { repli: 'gemini' });
    await attendre();
    verifie('crédit épuisé : la clé à sec', dernier().corps.issue === 'credit' && dernier().corps.epuisees.join() === 'JgAA', dernier().corps);

    // la même requête, servie ensuite par Gemini (coach.js efface `fournisseur` des champs)
    R.noter(sec, { gemini: { ok: true, modele: 'gemini-3.6-flash',
      json: { usageMetadata: { promptTokenCount: 1200, cachedContentTokenCount: 200, candidatesTokenCount: 400, thoughtsTokenCount: 100 } } } });
    R.releveCoach(sec, 'reponse', { repli: 'gemini', gemini: 1 });
    await attendre();
    const g = dernier().corps;
    verifie('le repli Gemini : sa clé, son modèle, ses jetons', g.fournisseur === 'gemini' && g.cle === 'x7Qe' && g.modele === 'gemini-3.6-flash'
      && g.entree === 1000 && g.cacheLu === 200 && g.sortie === 500, g);

    R.releveCoach(requete('E'), 'claude-indisponible', { fournisseur: 'anthropic', statut: 529 });
    await attendre();
    verifie('une panne', dernier().corps.issue === 'erreur' && dernier().corps.fournisseur === 'anthropic', dernier().corps);
  }

  console.log('\n— le scan');
  {
    R.releveScan(requete('F'), 'ok', { modele: 'gemini-3.6-flash', json: { usageMetadata: { promptTokenCount: 1300, candidatesTokenCount: 800 } } });
    await attendre();
    const s = dernier().corps;
    verifie('un repas scanné', s.service === 'scan' && s.issue === 'ok' && s.cle === 'x7Qe' && s.entree === 1300 && s.sortie === 800, s);
    R.releveScan(requete(''), 'erreur');
    await attendre();
    verifie('sans appareil : vide, pas inventé', dernier().corps.appareil === '' && dernier().corps.issue === 'erreur', dernier().corps);
  }

  console.log('\n— le relais à deux clés dit laquelle a payé');
  {
    const { appelerClaude, configClaude } = require('../api/_coach-claude');
    const appels = [];
    globalThis.fetch = async (url, o) => {
      appels.push(o.headers['x-api-key']);
      const sec = o.headers['x-api-key'].endsWith('AAAA');
      return { ok: !sec, status: sec ? 400 : 200,
               text: async () => sec ? '{"error":{"message":"Your credit balance is too low to access the Anthropic API."}}'
                                     : '{"content":[{"type":"text","text":"ok"}],"usage":{"input_tokens":5,"output_tokens":1}}' };
    };
    const config = configClaude({ COACH_FOURNISSEUR: 'anthropic', ANTHROPIC_API_KEY: 'sk-essai-une-AAAA', ANTHROPIC_API_KEY_2: 'sk-essai-deux-BBBB' });
    const r = await appelerClaude({ config, corps: {}, delaiMs: 5000, tentatives: 1 });
    verifie('la seconde clé répond', r.ok && appels.length === 2, appels.length);
    verifie('cleFin = la clé qui a payé, epuisees = celle trouvée à sec', r.cleFin === 'BBBB' && r.epuisees.join() === 'AAAA', { fin: r.cleFin, ep: r.epuisees });
    verifie('jamais la clé entière', !JSON.stringify({ a: r.cleFin, b: r.epuisees }).includes('sk-'));
  }

  console.log('\n— une panne du site ne remonte pas');
  {
    globalThis.fetch = async () => { throw new Error('réseau coupé'); };
    let leve = false;
    try { R.releveScan(requete('G'), 'ok', { json: {} }); await attendre(); } catch (e) { leve = true; }
    verifie('aucune exception', !leve);
  }

  console.log(`\n${ok} ✅  ${ko} ❌\n`);
  process.exit(ko ? 1 : 0);
})();
