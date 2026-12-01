/* Graphiques Chart.js partagés entre plusieurs pages. */
import { correspond } from "./filters.js?v=24";
import { RESSOURCES, etat, reduit } from "./state.js?v=24";
import { $, couleurRes, cssVar, fmtDate, fmtDateCourte, groupePar, libRes, nf0, nf1, nomBat, pct, rgba, unite } from "./utils.js?v=24";

/* ---------- Graphiques ---------- */
export function themeGraphique() {
  return {
    texte: cssVar("--text-2"),
    muet: cssVar("--muted"),
    grille: cssVar("--grid"),
    surface: cssVar("--surface"),
    critique: cssVar("--critical"),
  };
}

/* Supprime un graphique existant avant de le redessiner. */
export function detruire(nom) {
  if (etat.graphiques[nom]) {
    etat.graphiques[nom].destroy();
    delete etat.graphiques[nom];
  }
}

/* Vérifie que Chart.js est chargé (CDN) ; sinon affiche un message à la place du graphique. */
export function chartDisponible(canvas) {
  if (typeof Chart !== "undefined") return true;
  const parent = canvas.parentElement;
  if (!parent.querySelector(".chart-empty")) {
    parent.insertAdjacentHTML("beforeend",
      '<p class="chart-empty">Graphique indisponible : Chart.js n\'a pas pu être chargé (connexion internet requise pour le CDN).</p>');
  }
  canvas.hidden = true;
  return false;
}

/* Options Chart.js communes à tous les graphiques (légende, infobulle, animation). */
export function optionsCommunes(t) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: reduit ? false : { duration: 1200, easing: "easeOutQuart" },
    plugins: {
      legend: {
        position: "bottom",
        labels: { color: t.texte, boxWidth: 18, boxHeight: 3, padding: 14 },
      },
      tooltip: {
        backgroundColor: cssVar("--tooltip-bg") || "#16301f",
        titleFont: { weight: "700" },
        padding: 12, cornerRadius: 12, boxPadding: 4, usePointStyle: true,
      },
    },
  };
}

/* Évolution : moyenne journalière de valeur/seuil par ressource (échelle commune en %). */
export function rendreEvolution(liste) {
  const canvas = $("#chart-evolution");
  detruire("evolution");
  $("#evolution-empty").hidden = liste.length > 0;
  canvas.hidden = liste.length === 0;
  if (!liste.length || !chartDisponible(canvas)) return;

  const t = themeGraphique();
  const dates = [...new Set(liste.map((m) => m.date))].sort();
  const ressources = RESSOURCES.filter((r) => liste.some((m) => m.ressource === r));
  const parCle = groupePar(liste, (m) => `${m.ressource}|${m.date}`);
  // Ressource mesurée un seul jour : aucune ligne possible, on l'affiche en gros point
  const unSeulJour = new Set(ressources.filter((r) => dates.filter((d) => parCle.has(`${r}|${d}`)).length === 1));

  const datasets = ressources.map((r) => ({
    label: libRes(r),
    data: dates.map((d) => {
      const g = parCle.get(`${r}|${d}`);
      return g ? (g.reduce((s, m) => s + m.ratio, 0) / g.length) * 100 : null;
    }),
    _mesures: dates.map((d) => parCle.get(`${r}|${d}`) || []),
    borderColor: couleurRes(r),
    backgroundColor: couleurRes(r),
    fill: false,
    borderWidth: 2,
    pointBackgroundColor: couleurRes(r),
    pointRadius: unSeulJour.has(r) ? 6 : 4,
    pointHoverRadius: unSeulJour.has(r) ? 8 : 6,
    pointBorderColor: t.surface,
    pointBorderWidth: 2,
    pointHoverBorderWidth: 2,
    cubicInterpolationMode: "monotone", // courbe douce sans dépasser les vraies valeurs
    spanGaps: true,
  }));

  // Axe Y ajusté aux données (pas toujours depuis 0 %), en pas de 20 %, seuil 100 % toujours visible
  const valeurs = datasets.flatMap((d) => d.data).filter((v) => v !== null);
  const yMin = Math.max(0, Math.floor((Math.min(...valeurs, 100) - 10) / 20) * 20);
  const yMax = Math.max(120, Math.ceil((Math.max(...valeurs) + 10) / 20) * 20);

  const opts = optionsCommunes(t);
  opts.interaction = { mode: "index", intersect: false };
  opts.layout = { padding: { top: 4, right: 12 } };
  opts.plugins.legend.position = "top";
  opts.plugins.legend.align = "start";
  opts.plugins.legend.labels = { color: t.texte, usePointStyle: true, pointStyle: "circle", boxWidth: 8, boxHeight: 8, padding: 16 };
  opts.scales = {
    x: { ticks: { color: t.muet, padding: 6 }, grid: { display: false }, border: { display: false } },
    y: {
      min: yMin, max: yMax,
      ticks: {
        stepSize: 20, padding: 8,
        color: (c) => (c.tick?.value === 100 ? t.texte : t.muet),
        font: (c) => (c.tick?.value === 100 ? { weight: "700" } : {}),
        callback: (v) => (v === 100 ? "Seuil 100 %" : `${v} %`),
      },
      grid: { color: t.grille, drawTicks: false }, border: { display: false },
    },
  };
  if (!reduit) opts.animation = { duration: 900, easing: "easeOutQuart" };
  opts.plugins.tooltip.filter = (item) => item.raw !== null;
  opts.plugins.tooltip.callbacks = {
    title: (items) => fmtDate(dates[items[0].dataIndex]),
    label: (item) => {
      const ms = item.dataset._mesures[item.dataIndex];
      const alerte = item.raw > 100 ? "  ⚠ dépassement" : "";
      return ` ${item.dataset.label} : ${nf0.format(item.raw)} % du seuil (${ms.length} mesure${ms.length > 1 ? "s" : ""})${alerte}`;
    },
  };

  etat.graphiques.evolution = new Chart(canvas, {
    type: "line",
    data: { labels: dates.map(fmtDateCourte), datasets },
    options: opts,
    plugins: [pluginEspaceLegende, pluginSeuil(t), pluginRepere(t)],
  });
}

/* Un peu d'air entre la légende du haut et le graphique. */
const pluginEspaceLegende = {
  id: "espaceLegende",
  beforeInit(chart) {
    const fit = chart.legend.fit;
    chart.legend.fit = function () { fit.call(this); this.height += 12; };
  },
};

/* Zone de dépassement (au-dessus de 100 %) très légèrement teintée + ligne de seuil neutre étiquetée. */
function pluginSeuil(t) {
  return {
    id: "seuil",
    beforeDatasetsDraw(chart) {
      const { ctx, chartArea: a, scales: { y } } = chart;
      const y100 = y.getPixelForValue(100);
      ctx.save();
      ctx.fillStyle = rgba(t.critique, 0.06);
      ctx.fillRect(a.left, a.top, a.right - a.left, Math.max(0, y100 - a.top));
      ctx.strokeStyle = t.muet;
      ctx.lineWidth = 1.25;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(a.left, y100);
      ctx.lineTo(a.right, y100);
      ctx.stroke();
      ctx.restore();
    },
  };
}

/* Ligne verticale qui suit la souris (repère pour lire les 3 ressources au même jour). */
function pluginRepere(t) {
  return {
    id: "repere",
    beforeDatasetsDraw(chart) {
      const actifs = chart.tooltip?.getActiveElements?.() || [];
      if (!actifs.length) return;
      const { ctx, chartArea: a } = chart;
      const x = actifs[0].element.x;
      ctx.save();
      ctx.strokeStyle = t.muet;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x, a.top);
      ctx.lineTo(x, a.bottom);
      ctx.stroke();
      ctx.restore();
    },
  };
}

/* Répartition : total consommé par bâtiment pour UNE ressource (unités homogènes). */
export function rendreRepartition() {
  const canvas = $("#chart-repartition");
  const r = etat.ressourceRepartition;
  const filtreRes = etat.filtres.ressource;

  // Boutons : si un filtre ressource est actif, le graphique suit ce filtre
  document.querySelectorAll("#repartition-seg button").forEach((b) => {
    b.classList.toggle("active", b.dataset.res === r);
    b.disabled = Boolean(filtreRes) && b.dataset.res !== filtreRes;
  });

  // On ignore le filtre ressource ici (remplacé par le sélecteur du graphique)
  const sauvegarde = etat.filtres.ressource;
  etat.filtres.ressource = "";
  const liste = etat.mesures.filter((m) => m.ressource === r && correspond(m));
  etat.filtres.ressource = sauvegarde;

  detruire("repartition");
  $("#repartition-empty").hidden = liste.length > 0;
  canvas.hidden = liste.length === 0;
  $("#repartition-sub").textContent = `${libRes(r)} — total consommé (${unite(r)}) sur la période filtrée`;
  if (!liste.length || !chartDisponible(canvas)) return;

  const t = themeGraphique();
  const parBat = [...groupePar(liste, (m) => m.batiment)].map(([b, ms]) => ({
    batiment: b,
    total: ms.reduce((s, m) => s + m.valeur, 0),
    alertes: ms.filter((m) => m.alerte).length,
  })).sort((a, b) => b.total - a.total);
  const somme = parBat.reduce((s, x) => s + x.total, 0);

  const opts = optionsCommunes(t);
  opts.indexAxis = "y";
  if (!reduit) {
    opts.animation = {
      duration: 1200,
      easing: "easeOutQuart",
      delay: (ctx) => (ctx.type === "data" && ctx.mode === "default" ? ctx.dataIndex * 110 : 0),
    };
  }
  opts.plugins.legend.display = false;
  opts.scales = {
    x: { ticks: { color: t.muet }, grid: { color: t.grille }, border: { display: false } },
    y: { ticks: { color: t.texte, font: { size: 12 } }, grid: { display: false }, border: { color: t.grille } },
  };
  opts.plugins.tooltip.callbacks = {
    label: (item) => {
      const x = parBat[item.dataIndex];
      return [` ${nf1.format(x.total)} ${unite(r)} (${pct(x.total / somme)} du total)`,
        x.alertes ? ` ⚠ ${x.alertes} dépassement(s)` : " Aucun dépassement"];
    },
  };

  etat.graphiques.repartition = new Chart(canvas, {
    type: "bar",
    data: {
      // Libellé direct : nom + part en %, pas besoin de légende
      labels: parBat.map((x) => `${x.alertes ? "⚠ " : ""}${nomBat(x.batiment)} · ${pct(x.total / somme)}`),
      datasets: [{
        label: libRes(r),
        data: parBat.map((x) => x.total),
        backgroundColor: couleurRes(r),
        hoverBackgroundColor: rgba(couleurRes(r), 0.8),
        borderRadius: 8,
        borderSkipped: "start",
        maxBarThickness: 24,
      }],
    },
    options: opts,
  });
}

/* Boutons Élec. / Eau / Chauf. du graphique de répartition (tableau de bord et consommation) */
export function initRepartitionSeg() {
  $("#repartition-seg")?.addEventListener("click", (e) => {
    const b = e.target.closest("button[data-res]");
    if (!b || b.disabled) return;
    etat.ressourceRepartition = b.dataset.res;
    rendreRepartition();
  });
}
