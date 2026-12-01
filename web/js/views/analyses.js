/* Vue Analyses (comparaison de deux périodes, évolution d'une série et projection). */
import { pointsTendances } from "../blocks.js?v=24";
import { calculerComparaison, clePeriode, isoDepuisJour, jourNumero, regression } from "../calculs.js?v=24";
import { chartDisponible, detruire, optionsCommunes, themeGraphique } from "../charts.js?v=24";
import { correspond } from "../filters.js?v=24";
import { ICONES, RESSOURCES, etat } from "../state.js?v=24";
import { $, cleSerie, couleurRes, esc, fmtDate, fmtDateCourte, groupePar, libRes, moyenne, nf0, nf1, nomBat, unite } from "../utils.js?v=24";

/* ---------- Analyses : comparaison de deux périodes (mois ou années) ---------- */
const FORMAT_MOIS = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" });

/* "2026-09" -> "Septembre 2026" ; "2026" reste "2026". */
export function libPeriode(p) {
  if (p.length === 4) return p;
  const txt = FORMAT_MOIS.format(new Date(Date.UTC(Number(p.slice(0, 4)), Number(p.slice(5, 7)) - 1, 1)));
  return txt.charAt(0).toUpperCase() + txt.slice(1);
}

/* Remplit une liste de périodes en gardant le choix courant s'il existe encore. */
function remplirPeriodes(sel, periodes, defaut) {
  const choix = periodes.includes(sel.value) ? sel.value : defaut;
  sel.innerHTML = periodes.map((p) => `<option value="${esc(p)}">${esc(libPeriode(p))}</option>`).join("");
  sel.value = choix || "";
  sel.disabled = periodes.length < 2;
  sel._sync?.();
}

export function rendreComparaison() {
  const zone = $("#cmp-grid");
  const pas = etat.pasComparaison;
  document.querySelectorAll("#cmp-pas button").forEach((b) => b.classList.toggle("active", b.dataset.pas === pas));
  const mot = pas === "annee" ? "Année" : "Mois";
  $("#cmp-lib1").textContent = `${mot} 1`;
  $("#cmp-lib2").textContent = `${mot} 2`;

  // Périodes présentes dans les données. Par défaut : la dernière, comparée au même mois de l'année précédente
  // s'il existe (sans effet de saison, ex. chauffage), sinon à la période juste avant.
  const periodes = [...new Set(etat.mesures.map((m) => clePeriode(m.date, pas)))].sort();
  const derniere = periodes[periodes.length - 1] || "";
  const memeMoisAnPasse = pas === "mois" && derniere ? `${Number(derniere.slice(0, 4)) - 1}${derniere.slice(4)}` : "";
  const sel1 = $("#cmp-p1");
  const sel2 = $("#cmp-p2");
  remplirPeriodes(sel1, periodes, periodes.includes(memeMoisAnPasse) ? memeMoisAnPasse : periodes[periodes.length - 2]);
  remplirPeriodes(sel2, periodes, periodes[periodes.length - 1]);
  const p1 = sel1.value;
  const p2 = sel2.value;

  const vide = (message) => {
    $("#cmp-sub").textContent = "Moyenne des mesures de chaque bâtiment, ressource par ressource";
    zone.innerHTML = `<p class="info-empty">${esc(message)}</p>`;
  };
  if (periodes.length < 2) {
    vide(periodes.length
      ? `Les mesures ne couvrent qu'${pas === "annee" ? "une seule année" : "un seul mois"} (${libPeriode(periodes[0])}) : il en faut au moins deux pour comparer.`
      : "Aucune mesure chargée.");
    return;
  }
  if (p1 === p2) { vide(pas === "annee" ? "Choisissez deux années différentes." : "Choisissez deux mois différents."); return; }

  const lignes = calculerComparaison(etat.mesures, pas, p1, p2).filter((c) => correspond(c, { sansStatut: true }));
  $("#cmp-sub").textContent = `${libPeriode(p1)} → ${libPeriode(p2)} · moyenne des mesures par bâtiment, ressource par ressource`;
  if (!lignes.length) { vide("Aucune série (bâtiment + ressource) mesurée sur les deux périodes pour ces filtres."); return; }

  // Un panneau par ressource, dans sa couleur et à sa propre échelle : barre vers la gauche = baisse, vers la droite = hausse
  zone.innerHTML = RESSOURCES.map((r) => {
    const duRes = lignes.filter((c) => c.ressource === r).sort((a, b) => b.pourcentage - a.pourcentage);
    if (!duRes.length) return "";
    const echelle = Math.max(...duRes.map((c) => Math.abs(c.pourcentage)), 1);
    return `<article class="cmp-res" style="--res:${couleurRes(r)}">
        <header class="cmp-res-head">
          <span class="row-icon res-${r}" aria-hidden="true">${ICONES[r]}</span>
          <h3>${esc(libRes(r))}</h3>
          <span class="cmp-echelle">échelle ±${nf0.format(echelle)} %</span>
        </header>
        <ul class="cmp-rows">${duRes.map((c, i) => {
          const sens = c.ecart > 0 ? "up" : c.ecart < 0 ? "down" : "flat";
          const fleche = c.ecart > 0 ? "↑ +" : c.ecart < 0 ? "↓ " : "→ ";
          return `<li style="--i:${i}">
              <div class="cmp-row-top">
                <span class="cmp-bat">${esc(nomBat(c.batiment))}</span>
                <span class="cmp-delta ${sens}">${fleche}${nf1.format(c.pourcentage)} %</span>
              </div>
              <div class="cmp-track" role="img" aria-label="${esc(nomBat(c.batiment))} : ${c.pourcentage > 0 ? "+" : ""}${nf1.format(c.pourcentage)} %">
                <span class="cmp-bar ${sens}" style="width:${(Math.abs(c.pourcentage) / echelle) * 50}%"></span>
              </div>
              <div class="cmp-vals" title="${c.n1} mesure(s) puis ${c.n2} mesure(s)">${nf1.format(c.valeur1)} → ${nf1.format(c.valeur2)} ${esc(unite(r))}</div>
            </li>`;
        }).join("")}</ul>
      </article>`;
  }).join("");
}

/* ---------- Analyses : évolution d'une série + projection ---------- */
const FENETRE_PROJECTION_JOURS = 30;

export function rendreGraphiqueTendance() {
  const canvas = $("#chart-tendance");
  const sel = $("#trend-serie");
  detruire("tendance");
  const pts = pointsTendances().filter((p) => correspond(p, { sansStatut: true }));
  const series = [...groupePar(pts, cleSerie)];
  $("#tendance-empty").hidden = series.length > 0;
  canvas.hidden = series.length === 0;

  const precedent = sel.value;
  sel.innerHTML = series.map(([k, ps]) =>
    `<option value="${esc(k)}">${esc(nomBat(ps[0].batiment))} · ${esc(libRes(ps[0].ressource))}</option>`).join("");
  if (series.some(([k]) => k === precedent)) sel.value = precedent;
  sel._sync?.();
  if (!series.length) { $("#trend-note").textContent = ""; return; }
  if (!chartDisponible(canvas)) return;

  const [, serie] = series.find(([k]) => k === sel.value) || series[0];
  const tri = [...serie].sort((a, b) => a.date.localeCompare(b.date));
  const r = tri[0].ressource;
  const mesuresSerie = etat.mesures.filter((m) => cleSerie(m) === cleSerie(tri[0]));
  const seuil = mesuresSerie.length ? mesuresSerie.reduce((a, b) => (b.date >= a.date ? b : a)).seuil : null;

  // Projection : régression linéaire sur les mesures des 30 derniers jours (une droite sur une année entière
  // mélangerait été et hiver), prolongée de 3 jours au-delà de la dernière mesure
  const dernierJour = jourNumero(tri[tri.length - 1].date);
  const recents = tri.filter((p) => dernierJour - jourNumero(p.date) <= FENETRE_PROJECTION_JOURS);
  const reg = regression(recents.map((p) => ({ x: jourNumero(p.date), y: p.valeur })));
  const futurs = reg ? [1, 2, 3].map((k) => dernierJour + k) : [];
  const labelsISO = [...tri.map((p) => p.date), ...futurs.map(isoDepuisJour)];
  const vide = labelsISO.map(() => null);
  const projection = [...vide];
  if (reg) {
    projection[tri.length - 1] = tri[tri.length - 1].valeur; // la ligne pointillée part du dernier point réel
    futurs.forEach((x, i) => { projection[tri.length + i] = Math.max(0, reg.ordonnee + reg.pente * x); });
  }
  $("#trend-note").textContent = reg
    ? `${tri.length} mesures · projection indicative sur 3 jours, d'après les ${recents.length} mesures des ${FENETRE_PROJECTION_JOURS} derniers jours (régression linéaire, ${reg.pente >= 0 ? "+" : "−"}${nf1.format(Math.abs(reg.pente))} ${unite(r)}/jour)`
    : `${tri.length} mesure(s) · pour projeter, il faut au moins 3 mesures à des dates différentes sur les ${FENETRE_PROJECTION_JOURS} derniers jours`;

  const t = themeGraphique();
  const opts = optionsCommunes(t);
  opts.interaction = { mode: "index", intersect: false };
  opts.scales = {
    x: { ticks: { color: t.muet }, grid: { display: false }, border: { color: t.grille } },
    y: { beginAtZero: true, ticks: { color: t.muet }, grid: { color: t.grille }, border: { display: false } },
  };
  opts.plugins.tooltip.callbacks = {
    title: (items) => fmtDate(labelsISO[items[0].dataIndex]) + (items[0].dataIndex >= tri.length ? " (projection)" : ""),
    label: (item) => ` ${item.dataset.label} : ${nf1.format(item.raw)} ${unite(r)}`,
  };
  opts.plugins.tooltip.filter = (item) => item.raw !== null;
  const couleur = couleurRes(r);
  etat.graphiques.tendance = new Chart(canvas, {
    type: "line",
    data: {
      labels: labelsISO.map(fmtDateCourte),
      datasets: [
        { label: "Valeur mesurée", data: [...tri.map((p) => p.valeur), ...futurs.map(() => null)], borderColor: couleur, backgroundColor: couleur,
          borderWidth: 2.5, pointRadius: 4, pointHoverRadius: 6, tension: 0.3, spanGaps: true },
        { label: "Moyenne mobile", data: [...tri.map((p) => p.moyenne_mobile), ...futurs.map(() => null)], borderColor: t.texte, backgroundColor: t.texte,
          borderWidth: 1.8, pointRadius: 2.5, tension: 0.3, spanGaps: true },
        { label: "Projection", data: projection, borderColor: couleur, backgroundColor: couleur, borderWidth: 2.2,
          borderDash: [3, 5], pointRadius: 3, pointStyle: "rectRot", tension: 0, spanGaps: true },
        ...(seuil ? [{ label: `Seuil (${nf0.format(seuil)} ${unite(r)})`, data: labelsISO.map(() => seuil), borderColor: t.critique, borderWidth: 1.5,
          borderDash: [6, 5], pointRadius: 0, pointHoverRadius: 0, fill: false }] : []),
      ],
    },
    options: opts,
  });
}

/* ---------- Vue : analyses ---------- */
export function render() {
  rendreComparaison();
  rendreGraphiqueTendance();
}

/* Écouteurs propres à la page. */
export function init() {
  // Comparaison : mois ou années, puis les deux périodes ; série du graphique de tendance
  $("#cmp-pas").addEventListener("click", (e) => {
    const b = e.target.closest("button[data-pas]");
    if (!b || b.dataset.pas === etat.pasComparaison) return;
    etat.pasComparaison = b.dataset.pas;
    rendreComparaison();
  });
  for (const id of ["#cmp-p1", "#cmp-p2"]) $(id).addEventListener("change", rendreComparaison);
  $("#trend-serie").addEventListener("change", rendreGraphiqueTendance);
}
