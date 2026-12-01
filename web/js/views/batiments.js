/* Vue Bâtiments (cartes et carte de chaleur). */
import { RESSOURCES, SEUIL_CRITIQUE, SEUIL_VIGILANCE, etat } from "../state.js?v=24";
import { $, couleurRes, esc, fmtDate, fmtDateCourte, groupePar, initiales, jauge, libRes, nf0, nf1, nomBat, pct, unite } from "../utils.js?v=24";

/* Une carte par bâtiment : dernière mesure de chaque ressource avec sa jauge. */
export function rendreBatiments() {
  const liste = etat.mesures;
  const grille = $("#building-grid");
  if (!liste.length) {
    grille.innerHTML = '<p class="info-empty">Aucune mesure chargée.</p>';
    return;
  }
  const parBat = [...groupePar(liste, (m) => m.batiment)]
    .sort((a, b) => b[1].filter((m) => m.alerte).length - a[1].filter((m) => m.alerte).length
      || a[0].localeCompare(b[0], "fr"));

  grille.innerHTML = parBat.map(([b, ms]) => {
    const nbAlertes = ms.filter((m) => m.alerte).length;
    const lignes = RESSOURCES.map((r) => {
      const deRes = ms.filter((m) => m.ressource === r);
      const nom = `<span class="res-name"><span class="res-dot" style="background:${couleurRes(r)}"></span>${libRes(r)}</span>`;
      if (!deRes.length) return `<div class="res-row">${nom}<span class="res-none">—</span><span></span></div>`;
      const d = deRes.reduce((a, c) => (c.date > a.date ? c : a));
      return `<div class="res-row" title="Dernière mesure : ${fmtDate(d.date)}">${nom}${jauge(d.ratio)}`
        + `<span class="res-val ${d.alerte ? "over" : ""}">${d.alerte ? "⚠ " : ""}${nf1.format(d.valeur)} / ${nf0.format(d.seuil)} ${unite(r)}</span></div>`;
    }).join("");
    return `<article class="card building ${nbAlertes ? "has-alert" : ""}">
        <div class="building-head">
          <div class="building-id">
            <span class="avatar" aria-hidden="true">${esc(initiales(b))}</span>
            <div>
              <p class="building-name">${esc(nomBat(b))}</p>
              <p class="building-meta">${ms.length} mesure(s)</p>
            </div>
          </div>
          ${nbAlertes
            ? `<span class="status status-alert">⚠ ${nbAlertes} alerte${nbAlertes > 1 ? "s" : ""}</span>`
            : '<span class="status status-ok">✓ Normal</span>'}
        </div>
        ${lignes}
      </article>`;
  }).join("");
}

/* ---------- Bâtiments : carte de chaleur ---------- */
export function classeChaleur(ratio) {
  if (ratio === null) return "hm-none";
  return ratio > SEUIL_CRITIQUE ? "hm-crit" : ratio > 1 ? "hm-over" : ratio >= SEUIL_VIGILANCE ? "hm-near" : "hm-good";
}

/* Carte de chaleur : pour chaque bâtiment et chaque jour, la charge (valeur / seuil) d'UNE ressource à la fois. */
export function rendreHeatmap() {
  const r = etat.ressourceHeatmap;
  document.querySelectorAll("#heatmap-seg button").forEach((b) => b.classList.toggle("active", b.dataset.res === r));

  const liste = etat.mesures.filter((m) => m.ressource === r);
  const zone = $("#heatmap");
  if (!liste.length) { zone.innerHTML = '<p class="info-empty">Aucune mesure pour cette ressource.</p>'; return; }

  const dates = [...new Set(liste.map((m) => m.date))].sort();
  const parCase = groupePar(liste, (m) => `${m.batiment}|${m.date}`);
  const batiments = [...new Set(liste.map((m) => m.batiment))].sort((a, b) => a.localeCompare(b, "fr"));
  // --l / --c : ligne et colonne de chaque case, pour l'apparition en vague (de gauche à droite)
  zone.innerHTML = `<table class="heatmap hm-anim"><caption class="sr-only">Charge par bâtiment et par jour pour ${esc(libRes(r))}</caption>
    <thead><tr><th scope="col">Bâtiment</th>${dates.map((d) => `<th scope="col">${fmtDateCourte(d)}</th>`).join("")}</tr></thead>
    <tbody>${batiments.map((b, l) => `<tr style="--l:${l}"><th scope="row">${esc(nomBat(b))}</th>${dates.map((d, c) => {
      const ms = parCase.get(`${b}|${d}`);
      if (!ms) return `<td class="hm-cell hm-none" style="--c:${c}" title="Pas de mesure">·</td>`;
      const pire = ms.reduce((a, x) => (x.ratio > a.ratio ? x : a));
      return `<td class="hm-cell ${classeChaleur(pire.ratio)}" style="--c:${c}" title="${esc(nomBat(b))} · ${fmtDate(d)} · ${esc(libRes(r))} : ${pct(pire.ratio)}">${nf0.format(pire.ratio * 100)}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table>`;
}

/* ---------- Vue : bâtiments ---------- */
export function render(liste) {
  rendreBatiments();
  rendreHeatmap();
}

/* Écouteurs propres à la page. */
export function init() {
  $("#heatmap-seg")?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-res]");
    if (!b) return;
    etat.ressourceHeatmap = b.dataset.res;
    rendreHeatmap();
  });
}
