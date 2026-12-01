/* Rendu global et initialisation d'une page ; délègue à la vue courante (views/). */
import * as dashboard from "./views/dashboard.js?v=24";
import * as consommation from "./views/consommation.js?v=24";
import * as alertes from "./views/alertes.js?v=24";
import * as batiments from "./views/batiments.js?v=24";
import * as mesures from "./views/mesures.js?v=24";
import * as analyses from "./views/analyses.js?v=24";
import * as rapport from "./views/rapport.js?v=24";
import { ameliorerChamps, synchroniserChamps } from "./components/dropdown.js?v=24";
import { appliquerTheme, basculerLive, live, majClasseNuit, themeActuel } from "./components/live.js?v=24";
import { charger } from "./data.js?v=24";
import { correspond, lireFiltres, resumeFiltres } from "./filters.js?v=24";
import { etat } from "./state.js?v=24";
import { echelonner, notifier } from "./ui.js?v=24";
import { $ } from "./utils.js?v=24";

/* Alertes déjà consultées (mémorisées dans le navigateur) : une clé par mesure en alerte. */
const CLE_VUES = "ecocampus-alertes-vues";
const cleAlerte = (m) => `${m.batiment}|${m.ressource}|${m.date}`;
function lireVues() {
  try { return new Set(JSON.parse(localStorage.getItem(CLE_VUES)) || []); } catch (e) { return new Set(); }
}

/* Notifications : alertes du fichier pas encore consultées ; ouvrir la page Alertes les marque comme vues. */
export function rendreBadges() {
  const alertes = etat.mesures.filter((m) => m.alerte).map(cleAlerte);
  if ($("#contenu")?.dataset.vue === "alertes") {
    try { localStorage.setItem(CLE_VUES, JSON.stringify(alertes)); } catch (e) { /* stockage indisponible */ }
  }
  const vues = lireVues();
  const n = alertes.filter((k) => !vues.has(k)).length;
  const el = $("#nav-alert-count");
  if (el.textContent !== String(n) && n > 0) {
    el.classList.remove("pop");
    void el.offsetWidth; // relance l animation
    el.classList.add("pop");
  }
  el.textContent = n;
  el.classList.toggle("zero", n === 0);
}

/* Chaque page déclare sa vue (<main data-vue="…">) : un module de views/ avec render() et init(). */
export const VUES = { dashboard, consommation, alertes, batiments, mesures, analyses, rapport };

export const vueCourante = () => VUES[$("#contenu")?.dataset.vue];

/* ---------- Rendu global ---------- */
export function rendre() {
  const filtrees = etat.mesures.filter((m) => correspond(m));
  resumeFiltres(filtrees.length);
  rendreBadges();
  vueCourante()?.render(filtrees); // chaque vue ne rend que les blocs de sa page
  synchroniserChamps();
  document.querySelectorAll(".stagger").forEach(echelonner);
}

/* Branche tout ce qui se trouve dans <main> : appelé au chargement puis à chaque changement de page. */
export function initPage() {
  etat.filtres = { batiment: "", ressource: "", du: "", au: "", statut: "" };
  $("#btn-live").addEventListener("click", () => basculerLive(!live.actif));
  $("#btn-live").setAttribute("aria-pressed", String(live.actif));
  majClasseNuit();
  if ($("#data-status") && etat.statut) $("#data-status").innerHTML = etat.statut;
  ameliorerChamps();

  $("#today").textContent = new Date().toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  // Filtres appliqués en direct
  for (const id of ["#f-batiment", "#f-ressource", "#f-du", "#f-au", "#f-statut"]) {
    $(id)?.addEventListener("change", () => { lireFiltres(); rendre(); });
  }
  const filtrable = Boolean($("#filter-summary"));

  $("#btn-reset")?.addEventListener("click", () => {
    for (const id of ["#f-batiment", "#f-ressource", "#f-du", "#f-au", "#f-statut"]) { if ($(id)) $(id).value = ""; }
    lireFiltres();
    rendre();
  });

  // Boutons de l'en-tête
  $("#btn-reload").addEventListener("click", (e) => {
    const b = e.currentTarget;
    b.classList.remove("spin");
    void b.offsetWidth; // relance l'animation
    b.classList.add("spin");
    charger().then(() => { if ($("#error-box").hidden) notifier("Données rechargées"); });
  });
  $("#btn-theme").addEventListener("click", () => appliquerTheme(themeActuel() === "dark" ? "light" : "dark"));

  vueCourante()?.init(); // écouteurs propres à la page

  // Filtres pré-remplis par l'adresse (?batiment=…, ?ressource=…, ?statut=…)
  const params = new URLSearchParams(location.search);
  for (const [cle, id] of [["ressource", "#f-ressource"], ["statut", "#f-statut"]]) {
    if (params.get(cle) && $(id)) $(id).value = params.get(cle);
  }
  if (filtrable) {
    lireFiltres();
    etat.filtres.batiment = params.get("batiment") || ""; // la liste des bâtiments n'est remplie qu'après le chargement
  }
}
