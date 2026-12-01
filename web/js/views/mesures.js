/* Vue Mesures (tableau et export CSV). */
import { pointsTendances } from "../blocks.js?v=24";
import { correspond } from "../filters.js?v=24";
import { etat } from "../state.js?v=24";
import { echelonner, notifier } from "../ui.js?v=24";
import { $, couleurRes, esc, fmtDate, initiales, jauge, libRes, nf1, nomBat, pct, severite, unite } from "../utils.js?v=24";

const FLECHES = { hausse: "↑", baisse: "↓", stable: "→" };

/* Ajoute à chaque mesure sa moyenne mobile et sa tendance (point de tendances.json de la même série et date). */
function avecTendances(liste) {
  const parCle = new Map(pointsTendances().map((p) => [`${p.batiment}|${p.ressource}|${p.date}`, p]));
  return liste.map((m) => {
    const p = parCle.get(`${m.batiment}|${m.ressource}|${m.date}`);
    return { ...m, moyenne_mobile: p ? p.moyenne_mobile : null, tendance: p ? p.tendance : "" };
  });
}

/* ---------- Tableau des mesures ---------- */
export function trier(liste) {
  const { cle, sens } = etat.tri;
  const s = sens === "asc" ? 1 : -1;
  return [...liste].sort((a, b) => {
    const va = a[cle], vb = b[cle];
    const c = typeof va === "string" ? va.localeCompare(vb, "fr") : Number(va) - Number(vb);
    return c * s || b.date.localeCompare(a.date);
  });
}

/* Tableau des mesures filtrées, trié selon la colonne choisie. */
export function rendreTableau(liste) {
  const lignes = trier(avecTendances(liste));
  $("#table-count").textContent = `${lignes.length} mesure(s)`;
  document.querySelectorAll("th button[data-sort]").forEach((b) => {
    b.classList.remove("asc", "desc");
    if (b.dataset.sort === etat.tri.cle) b.classList.add(etat.tri.sens);
  });
  $("#table-body").innerHTML = lignes.length
    ? lignes.map((m) => `<tr class="${m.alerte ? "row-alert" : ""}">
        <td>${fmtDate(m.date)}</td>
        <td><span class="cell-bat"><span class="avatar" aria-hidden="true">${esc(initiales(m.batiment))}</span>${esc(nomBat(m.batiment))}</span></td>
        <td><span class="res-badge"><span class="res-dot" style="background:${couleurRes(m.ressource)}"></span>${esc(libRes(m.ressource))}</span></td>
        <td class="num">${nf1.format(m.valeur)} <small>${esc(unite(m.ressource))}</small></td>
        <td class="num">${m.moyenne_mobile === null ? "–" : nf1.format(m.moyenne_mobile)}</td>
        <td class="num">${nf1.format(m.seuil)}</td>
        <td><span class="ratio-cell"><b>${pct(m.ratio)}</b>${jauge(m.ratio, "meter-sm")}</span></td>
        <td>${m.tendance ? `<span class="trend trend-${esc(m.tendance)}">${FLECHES[m.tendance] || ""} ${esc(m.tendance)}</span>` : "–"}</td>
        <td>${m.alerte
          ? `<span class="status status-alert">⚠ ${severite(m) === "critical" ? "Critique" : "Alerte"}</span>`
          : '<span class="status status-ok">✓ Normal</span>'}</td>
      </tr>`).join("")
    : '<tr><td colspan="9" class="info-empty">Aucune mesure ne correspond aux filtres.</td></tr>';
}

/* ---------- Export CSV (mesures filtrées, ordre du tableau) ---------- */
export function exporterCSV() {
  const lignes = trier(avecTendances(etat.mesures.filter((m) => correspond(m))));
  if (!lignes.length) { notifier("Rien à exporter avec ces filtres"); return; }
  const champ = (v) => (/[",;\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v));
  const csv = ["batiment,ressource,valeur,seuil,date,alerte"]
    .concat(lignes.map((m) => [m.batiment, m.ressource, m.valeur.toFixed(1), m.seuil.toFixed(1), m.date, m.alerte].map(champ).join(",")))
    .join("\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `ecocampus_export_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  notifier(`${lignes.length} mesure(s) exportée(s)`);
}

/* ---------- Vue : mesures ---------- */
export function render(liste) {
  rendreTableau(liste);
}

/* Écouteurs propres à la page. */
export function init() {
  $("#btn-export").addEventListener("click", exporterCSV);

  // Tri par clic sur les en-têtes
  $("#table-body").closest("table").querySelector("thead").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-sort]");
    if (!b) return;
    const cle = b.dataset.sort;
    etat.tri = etat.tri.cle === cle
      ? { cle, sens: etat.tri.sens === "asc" ? "desc" : "asc" }
      : { cle, sens: ["valeur", "moyenne_mobile", "seuil", "ratio", "alerte", "date"].includes(cle) ? "desc" : "asc" };
    rendreTableau(etat.mesures.filter((m) => correspond(m)));
    echelonner($("#table-body"));
  });
}
