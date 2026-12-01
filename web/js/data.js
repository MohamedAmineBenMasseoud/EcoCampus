/* Chargement des fichiers JSON du module C et validation des mesures (mêmes règles que le C). */
import { remplirFiltres } from "./filters.js?v=24";
import { rendre } from "./page.js?v=24";
import { FICHIERS, RESSOURCES, etat } from "./state.js?v=24";
import { $, esc, fmtDate } from "./utils.js?v=24";

/* ---------- Chargement des données ---------- */
export async function chargerJSON(fichier) {
  const rep = await fetch(fichier, { cache: "no-store" });
  if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
  return rep.json();
}

/* Nombre de jours par mois (février passe à 29 les années bissextiles, voir estDateValide). */
export const JOURS_PAR_MOIS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

/* Valide qu'une date correspond au calendrier reel (y compris les annees bissextiles). */
export function estDateValide(str) {
  if (typeof str !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const [aStr, mStr, jStr] = str.split("-");
  const a = parseInt(aStr, 10);
  const mo = parseInt(mStr, 10);
  const j = parseInt(jStr, 10);
  if (mo < 1 || mo > 12 || j < 1) return false;
  let maxJours = JOURS_PAR_MOIS[mo - 1];
  if (mo === 2 && ((a % 4 === 0 && a % 100 !== 0) || a % 400 === 0)) {
    maxJours = 29;
  }
  return j <= maxJours;
}

/* Vérifie chaque objet de data.json selon les règles harmonisées avec le module C.
   Retourne { valides, ignores }. */
export function validerMesures(brut) {
  if (!Array.isArray(brut)) throw new Error("data.json doit contenir un tableau d'objets");
  const valides = [];
  let ignores = 0;
  for (const o of brut) {
    const ok = o && typeof o.batiment === "string" && o.batiment.trim() !== ""
      && !o.batiment.includes(",")
      && typeof o.ressource === "string" && RESSOURCES.includes(o.ressource)
      && typeof o.valeur === "number" && Number.isFinite(o.valeur) && o.valeur >= 0
      && typeof o.seuil === "number" && Number.isFinite(o.seuil) && o.seuil > 0
      && estDateValide(o.date);
    if (!ok) { ignores++; continue; }
    // On garde le champ du module C, et on le recalcule s'il manque
    const alerte = typeof o.alerte === "boolean" ? o.alerte : o.valeur > o.seuil;
    valides.push({
      batiment: o.batiment.trim(),
      ressource: o.ressource,
      valeur: o.valeur,
      seuil: o.seuil,
      date: o.date,
      alerte,
      alerteFichier: typeof o.alerte === "boolean" ? o.alerte : null, // champ du module C, pour la vérification
      ratio: o.valeur / o.seuil,
    });
  }
  return { valides, ignores };
}

/* `attente` (optionnel) : fonction appelée avant le premier rendu, pour laisser
   l écran de chargement se terminer avant que les animations de la page démarrent. */
export async function charger(attente) {
  const boite = $("#error-box");
  boite.hidden = true;
  $("#data-status").textContent = "Chargement des données…";

  try {
    const [data, tend] = await Promise.all([
      chargerJSON(FICHIERS.data),
      chargerJSON(FICHIERS.tendances).catch(() => null),   // fichier optionnel
    ]);
    const { valides, ignores } = validerMesures(data);
    etat.mesures = valides;
    etat.tendances = Array.isArray(tend) ? tend : null;

    const dates = valides.map((m) => m.date).sort();
    const heure = new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
    // Pastilles d'état (réaffichées après un changement de page)
    afficherStatut(valides.length
      ? [`${valides.length} mesures · ${esc(FICHIERS.data.split("/").pop())}`,
        `${fmtDate(dates[0])} → ${fmtDate(dates[dates.length - 1])}`,
        ...(ignores ? [`${ignores} ligne(s) ignorée(s)`] : []),
        `actualisé à ${heure}`]
      : [`${esc(FICHIERS.data)} ne contient aucune mesure valide`]);

    if (attente) await attente();
    remplirFiltres();
    rendre();
  } catch (err) {
    if (attente) await attente();
    afficherErreur(err);
  }
}

/* État des données dans l'en-tête : une pastille par information ; `puces` contient déjà du texte échappé. */
export function afficherStatut(puces) {
  const point = '<i class="st-dot" aria-hidden="true"></i>';
  etat.statut = puces.map((p, i) => `<span class="chip-info">${i === 0 ? point : ""}${p}</span>`).join("");
  const zone = $("#data-status");
  if (zone) zone.innerHTML = etat.statut;
}

/* Message affiché quand data.json ne se charge pas (cas fréquent : page ouverte en file:// sans serveur). */
export function afficherErreur(err) {
  const boite = $("#error-box");
  const enFichier = location.protocol === "file:";
  boite.innerHTML = `<strong>Impossible de charger ${FICHIERS.data}.</strong>`
    + (enFichier
      ? "La page est ouverte directement depuis le disque (file://) : le navigateur bloque fetch(). "
        + "Lancez un petit serveur dans le dossier web/, par exemple <code>python -m http.server 8000</code> "
        + "puis ouvrez <code>http://localhost:8000</code> (ou utilisez l'extension Live Server de VS Code)."
      : `Vérifiez que le fichier a bien été généré par le module C (option 8 du menu) et qu'il est bien dans le dossier web/data/. Détail : ${esc(err.message)}`);
  boite.hidden = false;
  $("#data-status").textContent = "Aucune donnée chargée.";
}
