/* Vue Rapport. */
import { rendreAlertes, rendreKpis, rendreRecommandations, rendreTendances } from "../blocks.js?v=24";
import { syntheseBatiments } from "../calculs.js?v=24";
import { telechargerPDF } from "../components/pdf.js?v=24";
import { RESSOURCES } from "../state.js?v=24";
import { $, couleurRes, esc, fmtDate, fmtDateCourte, initiales, jauge, libRes, nomBat, pct } from "../utils.js?v=24";

/* Page Rapport : période couverte et tableau de synthèse par bâtiment. */
export function rendreRapport(liste) {
  const dates = liste.map((m) => m.date).sort();
  $("#rapport-meta").textContent = liste.length
    ? `${liste.length} mesures du ${fmtDate(dates[0])} au ${fmtDate(dates[dates.length - 1])} · édité le ${new Date().toLocaleDateString("fr-FR")}`
    : "Aucune mesure chargée";
  // Une ligne par bâtiment ET ressource ; bâtiments par ordre alphabétique, ressources dans l'ordre fixe
  const lignes = syntheseBatiments(liste);
  const batiments = [...new Set(lignes.map((x) => x.b))].sort((a, b) => nomBat(a).localeCompare(nomBat(b), "fr"));
  $("#rapport-bat").innerHTML = lignes.length ? batiments.map((b) => {
    const duBat = RESSOURCES.map((r) => lignes.find((x) => x.b === b && x.ressource === r)).filter(Boolean);
    return duBat.map((x, i) => `<tr class="${i === 0 ? "groupe-debut" : ""}">
        ${i === 0 ? `<th scope="rowgroup" rowspan="${duBat.length}" class="groupe-bat"><span class="cell-bat"><span class="avatar" aria-hidden="true">${esc(initiales(b))}</span>${esc(nomBat(b))}</span></th>` : ""}
        <td><span class="res-badge"><span class="res-dot" style="background:${couleurRes(x.ressource)}"></span>${esc(libRes(x.ressource))}</span></td>
        <td class="num">${x.n}</td>
        <td><span class="ratio-cell"><b>${pct(x.moy)}</b>${jauge(x.moy, "meter-sm")}</span></td>
        <td>${x.n > 1 ? `<b>${pct(x.pire.ratio)}</b> <small>· ${fmtDateCourte(x.pire.date)}</small>` : '<span class="cell-vide" title="Une seule mesure : pic = charge">—</span>'}</td>
        <td>${x.alertes
          ? `<span class="status status-alert">⚠ ${x.alertes} dépassement${x.alertes > 1 ? "s" : ""}</span>`
          : '<span class="cell-ok">✓ Aucun</span>'}</td>
      </tr>`).join("");
  }).join("")
    : '<tr><td colspan="6" class="info-empty">Aucune mesure.</td></tr>';
}

/* ---------- Vue : rapport ---------- */
export function render(liste) {
  rendreKpis(liste);
  rendreRapport(liste);
  rendreAlertes(liste);
  rendreRecommandations(liste);
  rendreTendances();
}

/* Écouteurs propres à la page. */
export function init() {
  $("#btn-print").addEventListener("click", telechargerPDF);
}
