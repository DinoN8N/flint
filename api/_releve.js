// ═══ 9 DÉC. 2026 — LE RELEVÉ DES APPELS D'IA ═══════════════════════════════
//
// Pour l'écran « IA » de FLINT Gestion (flintband.com/admin/ia) : quelle clé
// paie, ce qu'il reste dessus, et qui consomme. Une ligne par appel servi
// (une question au Coach, un repas scanné) : le service, l'issue, la clé qui a
// payé (ses QUATRE DERNIERS caractères, ceux que la Console affiche déjà), le
// modèle et les jetons que le fournisseur a comptés.
//
// AUCUN CONTENU : ni la question, ni la réponse, ni la photo, ni un chiffre de
// santé. L'appareil part en ENTIER (contrairement au journal, qui le tronque) :
// c'est lui qui donne, côté site, le prénom du compte FLINT (table `clients`,
// colonne `appareil`), sans quoi on ne verrait pas qui abuse.
//
// Signée en Ed25519 avec FLINT_RELEVE_CLE (la clé PRIVÉE, PKCS8 DER en
// base64). Le site ne garde que la clé publique : aucun secret partagé, et une
// ligne non signée, modifiée ou vieille de plus de cinq minutes est refusée.
//
// SANS FLINT_RELEVE_CLE, RIEN NE PART ET RIEN NE CHANGE. L'envoi ne retarde
// jamais la réponse (waitUntil de Vercel, 3 s au plus), et une panne du site ne
// se voit ni de l'app ni du Coach : au pire, une ligne `[releve]` au journal.

const crypto = require('crypto');
const { deviceRequete } = require('./_lib');

const URL_RELEVE = process.env.FLINT_RELEVE_URL || 'https://flintband.com/api/ia/releve';
const DELAI_MS = 3000;

// Ce que la requête a appris en route (la clé qui a payé, le tour d'outils, le
// repli sur Gemini), lu au moment du journal. Une WeakMap : rien ne reste
// accroché à `req`, et rien ne survit à la requête.
const notes = new WeakMap();

/** Ajoute ce qu'on sait de la requête en cours (voir les appels dans coach.js et _coach-tour-claude.js). */
function noter(req, o) {
  if (!req || !o) return;
  notes.set(req, Object.assign(notes.get(req) || {}, o));
}

let clePrivee; // undefined : pas encore lue ; null : absente ou illisible
function cle() {
  if (clePrivee !== undefined) return clePrivee;
  const brut = process.env.FLINT_RELEVE_CLE;
  clePrivee = null;
  if (brut) {
    try {
      clePrivee = crypto.createPrivateKey({ key: Buffer.from(brut, 'base64'), format: 'der', type: 'pkcs8' });
    } catch (e) {
      console.log('[releve] FLINT_RELEVE_CLE illisible — aucun relevé ne part');
    }
  }
  return clePrivee;
}

/** Les quatre derniers caractères d'une clé : ce que la Console affiche, jamais la clé. */
function finDeCle(c) {
  return typeof c === 'string' && c.length > 8 ? c.slice(-4) : null;
}

const entier = (n) => (Number.isFinite(n) && n > 0 ? Math.round(n) : 0);

/** `waitUntil` de Vercel quand il existe : la fonction ne s'arrête pas avant la fin de l'envoi. */
function sansAttendre(p) {
  try {
    const ctx = globalThis[Symbol.for('@vercel/request-context')];
    const v = ctx && typeof ctx.get === 'function' ? ctx.get() : null;
    if (v && typeof v.waitUntil === 'function') v.waitUntil(p);
  } catch (e) { /* hors Vercel : l'envoi part quand même */ }
}

/** Signe et envoie une ligne. Ne lève jamais. */
function envoyer(ligne) {
  const k = cle();
  if (!k) return null;
  try {
    const corps = JSON.stringify(Object.assign({ v: 1, t: Date.now() }, ligne));
    const signature = crypto.sign(null, Buffer.from(corps), k).toString('base64');
    const p = fetch(URL_RELEVE, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-flint-signature': signature },
      body: corps,
      signal: AbortSignal.timeout(DELAI_MS),
    }).then((r) => {
      if (r.status !== 204) console.log('[releve] refusé ' + r.status);
    }).catch(() => { /* le site ne répond pas : personne n'en sait rien */ });
    sansAttendre(p);
    return p;
  } catch (e) {
    return null;
  }
}

/** Les jetons d'une réponse Gemini (`usageMetadata`) : la réflexion se paie au prix de la sortie. */
function jetonsGemini(json) {
  const u = (json && json.usageMetadata) || {};
  const lu = entier(u.cachedContentTokenCount);
  return {
    entree: Math.max(0, entier(u.promptTokenCount) - lu),
    sortie: entier(u.candidatesTokenCount) + entier(u.thoughtsTokenCount),
    cacheLu: lu,
    cacheEcrit: 0,
  };
}

// ─── LE COACH : une ligne par requête, lue sur le journal ──────────────────
//
// Les modes du journal qui FINISSENT une requête (voir coach.js et
// _coach-tour-claude.js). Les autres (secours, flux-secours, flux-vide-repli,
// trop-lourd, precharge) ne sont pas des appels servis, ou pas encore.
const SERVIS = new Set(['reponse', 'outils', 'refus', 'claude-vide',
  'flux-reponse', 'flux-outils', 'flux-refus', 'flux-vide']);
const PANNES = new Set(['claude-indisponible', 'flux-indisponible', 'flux-rompu', 'claude-sans-message',
  'gemini-indisponible', 'panne']);

/** Appelée par `journal()` (coach.js) : traduit la ligne du journal en relevé. */
function releveCoach(req, mode, extra) {
  if (!cle()) return;
  const e = extra || {};
  const n = notes.get(req) || {};
  const base = {
    appareil: deviceRequete(req),
    service: 'coach',
    // un tour d'outils d'une question déjà comptée : sa dépense compte, pas une question de plus
    suite: Number.isFinite(n.tour) && n.tour > 0,
  };
  if (mode === 'plafond') return envoyer(Object.assign(base, { issue: 'plafond' }));
  const claude = e.fournisseur === 'anthropic';
  if (mode === 'claude-credit-epuise') {
    return envoyer(Object.assign(base, { issue: 'credit', fournisseur: 'anthropic', epuisees: n.epuisees || [] }));
  }
  if (PANNES.has(mode)) {
    return envoyer(Object.assign(base, { issue: 'erreur', fournisseur: claude ? 'anthropic' : 'gemini', epuisees: claude ? n.epuisees || [] : [] }));
  }
  if (!SERVIS.has(mode)) return;
  if (claude) {
    return envoyer(Object.assign(base, {
      issue: 'ok', fournisseur: 'anthropic', cle: n.cle || null, modele: e.servi || e.modele || null,
      entree: entier(e.jetonsEntree), sortie: entier(e.jetonsSortie),
      cacheLu: entier(e.cacheLu), cacheEcrit: entier(e.cacheEcrit),
      epuisees: n.epuisees || [],
    }));
  }
  const g = n.gemini || {};
  return envoyer(Object.assign(base, {
    issue: 'ok', fournisseur: 'gemini', cle: finDeCle(process.env.GEMINI_API_KEY), modele: g.modele || null,
  }, jetonsGemini(g.json)));
}

// ─── LE SCAN : appelé directement par scan-meal.js ─────────────────────────

/** `g` : le rendu d'`appelerGemini` (ou rien pour un plafond). */
function releveScan(req, issue, g) {
  if (!cle()) return;
  const ligne = { appareil: deviceRequete(req), service: 'scan', issue, fournisseur: 'gemini' };
  if (issue === 'ok') {
    Object.assign(ligne, { cle: finDeCle(process.env.GEMINI_API_KEY), modele: (g && g.modele) || null }, jetonsGemini(g && g.json));
  }
  return envoyer(ligne);
}

module.exports = { noter, releveCoach, releveScan, finDeCle, jetonsGemini, _envoyer: envoyer };
