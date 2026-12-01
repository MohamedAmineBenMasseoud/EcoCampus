/* Vue Consommation. */
import { chartDisponible, detruire, initRepartitionSeg, optionsCommunes, rendreEvolution, rendreRepartition, themeGraphique } from "../charts.js?v=24";
import { correspond } from "../filters.js?v=24";
import { ICONES, RESSOURCES, etat } from "../state.js?v=24";
import { compter } from "../ui.js?v=24";
import { $, couleurRes, esc, fmtDate, fmtDateCourte, groupePar, libRes, moyenne, nf0, nf1, nomBat, rgba, unite } from "../utils.js?v=24";

/* Consommation : une carte de synthèse par ressource */
export function rendreSyntheseRessources(liste) {
  $("#res-cards").innerHTML = RESSOURCES.map((r) => {
    const ms = liste.filter((m) => m.ressource === r);
    const titre = `<div class="kpi-top"><p class="kpi-label">${libRes(r)}</p><span class="row-icon res-${r}" aria-hidden="true">${ICONES[r]}</span></div>`;
    if (!ms.length) return `<article class="kpi card">${titre}<p class="kpi-value">–</p><p class="kpi-sub">Aucune mesure</p></article>`;
    const total = ms.reduce((s, m) => s + m.valeur, 0);
    const pic = ms.reduce((a, b) => (b.valeur > a.valeur ? b : a));
    const nbAlertes = ms.filter((m) => m.alerte).length;
    return `<article class="kpi card">${titre}
        <p class="kpi-value"><span data-count="${total}">${nf0.format(total)}</span> <small>${esc(unite(r))}</small></p>
        <p class="kpi-sub">moyenne ${nf1.format(total / ms.length)} ${esc(unite(r))} · pic ${nf1.format(pic.valeur)} (${esc(nomBat(pic.batiment))}, ${fmtDateCourte(pic.date)})</p>
        <p class="kpi-sub">${nbAlertes
          ? `<span class="chip chip-bad">${nbAlertes}</span>dépassement(s) sur ${ms.length} mesures`
          : `<span class="chip chip-good">0</span>dépassement sur ${ms.length} mesures`}</p>
      </article>`;
  }).join("");
  // Même compteur animé que le tableau de bord, chaque carte démarre un peu après la précédente
  document.querySelectorAll("#res-cards [data-count]").forEach((el, i) => {
    compter(el, Number(el.dataset.count), (v) => nf0.format(Math.round(v)), 300 + i * 150);
  });
}

/* Consommation journalière : total par jour pour UNE ressource */
export function rendreJour() {
  const canvas = $("#chart-jour");
  const r = etat.ressourceJour;
  const filtreRes = etat.filtres.ressource;
  document.querySelectorAll("#jour-seg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.res === r);
    b.disabled = Boolean(filtreRes) && b.dataset.res !== filtreRes;
  });
  const sauvegarde = etat.filtres.ressource;
  etat.filtres.ressource = "";
  const liste = etat.mesures.filter((m) => m.ressource === r && correspond(m));
  etat.filtres.ressource = sauvegarde;

  detruire("jour");
  $("#jour-empty").hidden = liste.length > 0;
  canvas.hidden = liste.length === 0;
  $("#jour-sub").textContent = `${libRes(r)} — total par jour (${unite(r)}), pic en évidence`;
  if (!liste.length || !chartDisponible(canvas)) return;

  const t = themeGraphique();
  const parJour = [...groupePar(liste, (m) => m.date)]
    .map(([d, ms]) => ({ date: d, total: ms.reduce((s, m) => s + m.valeur, 0), alertes: ms.filter((m) => m.alerte).length }))
    .sort((a, b) => a.date.localeCompare(b.date));
  const max = Math.max(...parJour.map((j) => j.total));
  const opts = optionsCommunes(t);
  opts.plugins.legend.display = false;
  opts.scales = {
    x: { ticks: { color: t.muet }, grid: { display: false }, border: { color: t.grille } },
    y: { beginAtZero: true, ticks: { color: t.muet }, grid: { color: t.grille }, border: { display: false } },
  };
  opts.plugins.tooltip.callbacks = {
    title: (items) => fmtDate(parJour[items[0].dataIndex].date),
    label: (item) => {
      const j = parJour[item.dataIndex];
      return [` ${nf1.format(j.total)} ${unite(r)}`, j.alertes ? ` ⚠ ${j.alertes} dépassement(s)` : " Aucun dépassement"];
    },
  };
  etat.graphiques.jour = new Chart(canvas, {
    type: "bar",
    data: {
      labels: parJour.map((j) => fmtDateCourte(j.date)),
      datasets: [{
        label: libRes(r),
        data: parJour.map((j) => j.total),
        backgroundColor: parJour.map((j) => (j.total === max ? couleurRes(r) : rgba(couleurRes(r), 0.55))),
        borderRadius: 8, borderSkipped: "start", maxBarThickness: 36,
      }],
    },
    options: opts,
  });
}

/* ---------- Vue : consommation ---------- */
export function render(liste) {
  rendreSyntheseRessources(liste);
  rendreEvolution(liste);
  rendreRepartition();
  rendreJour();
}

/* Écouteurs propres à la page. */
export function init() {
  initRepartitionSeg();
  $("#jour-seg").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-res]");
    if (!b || b.disabled) return;
    etat.ressourceJour = b.dataset.res;
    rendreJour();
  });
}
