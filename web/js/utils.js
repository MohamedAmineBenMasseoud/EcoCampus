/* Utilitaires : sélecteurs, formats, échappement HTML, couleurs, regroupements. */
import { LIBELLES, SEUIL_CRITIQUE, SEUIL_VIGILANCE, UNITES, etat } from "./state.js?v=24";

/* ---------- Utilitaires ---------- */
export const $ = (sel) => document.querySelector(sel);

/* Valeur d'un champ de formulaire, "" si le champ n'existe pas sur cette page. */
export const val = (sel) => { const el = $(sel); return el ? el.value : ""; };

/* Formats de nombres à la française (une décimale / entier). */
export const nf1 = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const nf0 = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });

/* Échappe le texte avant insertion HTML (les noms viennent d'un fichier externe). */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

/* Libellé et unité d'une ressource ; nom de bâtiment lisible ("Bloc_A" -> "Bloc A"). */
export const libRes = (r) => LIBELLES[r] || r;

export const unite = (r) => UNITES[r] || "";

export const nomBat = (b) => b.replace(/_/g, " ");

/* "2026-09-24" -> "24/09/2026" (sans passer par Date, pas de décalage de fuseau) */
export function fmtDate(iso) {
  const [a, m, j] = iso.split("-");
  return `${j}/${m}/${a}`;
}

/* Les mesures couvrent-elles plusieurs années ? (calculé une fois par jeu de données) */
let anneesCache = { source: null, plusieurs: false };
function plusieursAnnees() {
  if (anneesCache.source !== etat.mesures) {
    anneesCache = { source: etat.mesures, plusieurs: new Set(etat.mesures.map((m) => m.date.slice(0, 4))).size > 1 };
  }
  return anneesCache.plusieurs;
}

/* "2026-09-24" -> "24/09", ou "24/09/26" si les données couvrent plusieurs années (sinon 15/09/2025 et 15/09/2026 se confondent) */
export function fmtDateCourte(iso) {
  const [a, m, j] = iso.split("-");
  return plusieursAnnees() ? `${j}/${m}/${a.slice(2)}` : `${j}/${m}`;
}

/* Pourcentage : 0.42 -> "42 %" ; avec signe : 0.15 -> "+15 %". */
export const pct = (x) => `${nf0.format(x * 100)} %`;

export const pctSigne = (x) => `${x >= 0 ? "+" : "−"}${nf0.format(Math.abs(x * 100))} %`;

/* Valeur d'une variable CSS (couleurs du thème courant). */
export function cssVar(nom) {
  return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
}

/* Couleur d'une ressource, lue dans les variables CSS --res-…. */
export function couleurRes(r) {
  return cssVar(`--res-${r}`) || cssVar("--muted");
}

/* "#rrggbb" + opacité -> "rgba(...)" (dégradés des graphiques) */
export function rgba(hex, a) {
  const n = parseInt(hex.replace("#", ""), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

/* "Bloc_A" -> "BA", "Bibliotheque" -> "BI" (pastille avatar) */
export function initiales(b) {
  const mots = nomBat(b).split(/\s+/).filter(Boolean);
  return (mots.length > 1 ? mots[0][0] + mots[1][0] : mots[0].slice(0, 2)).toUpperCase();
}

/* Gravité d'une alerte : critique au-delà de 120 % du seuil. */
export function severite(m) {
  return m.ratio > SEUIL_CRITIQUE ? "critical" : "warning";
}

/* Regroupe une liste dans une Map selon une clé calculée pour chaque élément. */
export function groupePar(liste, cleFn) {
  const map = new Map();
  for (const x of liste) {
    const k = cleFn(x);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(x);
  }
  return map;
}

/* Moyenne d'une liste de nombres ; clé d'une série = bâtiment + ressource. */
export const moyenne = (xs) => xs.reduce((s, x) => s + x, 0) / xs.length;

export const cleSerie = (m) => `${m.batiment}|${m.ressource}`;

/* ---------- Cartes bâtiment ---------- */
export function jauge(ratio, classe = "") {
  const etatJauge = ratio > 1 ? "over" : ratio >= SEUIL_VIGILANCE ? "near" : "";
  return `<span class="meter ${etatJauge} ${classe}" role="img" aria-label="${pct(ratio)} du seuil">`
    + `<span style="width:${Math.min(ratio, 1) * 100}%"></span></span>`;
}
