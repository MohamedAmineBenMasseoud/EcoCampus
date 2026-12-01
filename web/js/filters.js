/* Filtres : lecture des champs, correspondance d'une mesure, résumé. */
import { etat } from "./state.js?v=24";
import { $, esc, fmtDate, libRes, nomBat, val } from "./utils.js?v=24";

/* ---------- Filtres ---------- */
export function remplirFiltres() {
  const sel = $("#f-batiment");
  if (!sel) return;
  const batiments = [...new Set(etat.mesures.map((m) => m.batiment))].sort((a, b) => a.localeCompare(b, "fr"));
  sel.innerHTML = '<option value="">Tous</option>'
    + batiments.map((b) => `<option value="${esc(b)}">${esc(nomBat(b))}</option>`).join("");
  if (!batiments.includes(etat.filtres.batiment)) etat.filtres.batiment = "";
  sel.value = etat.filtres.batiment;

  // Bornes des dates d'après les données
  const dates = etat.mesures.map((m) => m.date).sort();
  for (const id of ["#f-du", "#f-au"]) {
    $(id).min = dates[0] || "";
    $(id).max = dates[dates.length - 1] || "";
  }
}

/* Recopie les champs de filtre dans etat.filtres (un champ absent de la page vaut ""). */
export function lireFiltres() {
  const f = etat.filtres;
  f.batiment = val("#f-batiment");
  f.ressource = val("#f-ressource");
  f.du = val("#f-du");
  f.au = val("#f-au");
  f.statut = val("#f-statut");
  if ($("#f-au")) $("#f-au").min = f.du || $("#f-du").min;
  if (f.ressource) etat.ressourceRepartition = f.ressource;
}

/* Filtre générique ; `options.sansStatut` ignore le filtre alerte/normal. */
export function correspond(o, options = {}) {
  const f = etat.filtres;
  if (f.batiment && o.batiment !== f.batiment) return false;
  if (f.ressource && o.ressource !== f.ressource) return false;
  if (o.date) {
    if (f.du && o.date < f.du) return false;
    if (f.au && o.date > f.au) return false;
  }
  if (!options.sansStatut && f.statut && "alerte" in o) {
    if (f.statut === "alerte" && !o.alerte) return false;
    if (f.statut === "normal" && o.alerte) return false;
  }
  return true;
}

/* Phrase sous les filtres : nombre de mesures affichées et filtres actifs. */
export function resumeFiltres(n) {
  const f = etat.filtres;
  const actifs = [];
  if (f.batiment) actifs.push(`bâtiment : ${nomBat(f.batiment)}`);
  if (f.ressource) actifs.push(`ressource : ${libRes(f.ressource)}`);
  if (f.du) actifs.push(`depuis le ${fmtDate(f.du)}`);
  if (f.au) actifs.push(`jusqu'au ${fmtDate(f.au)}`);
  if (f.statut) actifs.push(f.statut === "alerte" ? "en alerte" : "normales");
  let txt = `${n} mesure(s) affichée(s) sur ${etat.mesures.length}`;
  if (actifs.length) txt += ` · ${actifs.join(" · ")}`;
  if (f.du && f.au && f.du > f.au) txt += " · ⚠ la date de début est après la date de fin";
  if ($("#filter-summary")) $("#filter-summary").textContent = txt;
}
