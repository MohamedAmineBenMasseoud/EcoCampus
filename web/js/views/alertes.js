/* Vue Alertes. */
import { rendreAlertes, rendreRecommandations } from "../blocks.js?v=24";
import { compter } from "../ui.js?v=24";
import { $, pct, severite } from "../utils.js?v=24";

/* Alertes : répartition par gravité (page Alertes) */
export function rendreSeverites(liste) {
  const alertes = liste.filter((m) => m.alerte);
  const critiques = alertes.filter((m) => severite(m) === "critical").length;
  compter($("#sev-total"), alertes.length, (v) => String(Math.round(v)), 300);
  $("#sev-total").closest(".kpi").classList.toggle("has-alert", alertes.length > 0);
  $("#sev-total-sub").textContent = liste.length
    ? `${pct(alertes.length / liste.length)} des ${liste.length} mesure(s) filtrée(s)`
    : "Aucune mesure";
  compter($("#sev-critical"), critiques, (v) => String(Math.round(v)), 450);
  compter($("#sev-warning"), alertes.length - critiques, (v) => String(Math.round(v)), 600);
}

/* ---------- Vue : alertes ---------- */
export function render(liste) {
  rendreSeverites(liste);
  rendreAlertes(liste);
  rendreRecommandations(liste);
}

/* Pas d'écouteur propre à cette page. */
export function init() {}
