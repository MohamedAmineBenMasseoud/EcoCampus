/* Vue Tableau de bord. */
import { rendreAlertes, rendreKpis, rendreRecommandations } from "../blocks.js?v=24";
import { initRepartitionSeg, rendreEvolution, rendreRepartition } from "../charts.js?v=24";
import { correspond } from "../filters.js?v=24";
import { RESSOURCES, etat } from "../state.js?v=24";
import { $, couleurRes, libRes, moyenne, nf0, nf1, pct, val } from "../utils.js?v=24";

/* ---------- Tableau de bord : score éco par ressource et objectif de réduction ---------- */
/* Un score par ressource, jamais de score unique mélangeant eau, électricité et chauffage. */
export function rendreScore(liste) {
  $("#score-res").innerHTML = RESSOURCES.map((r) => {
    const nom = `<span class="res-name"><span class="res-dot" style="background:${couleurRes(r)}"></span>${libRes(r)}</span>`;
    const ms = liste.filter((m) => m.ressource === r);
    if (!ms.length) return `<li>${nom}<span class="res-none">Aucune mesure</span></li>`;
    const part = ms.filter((m) => !m.alerte).length / ms.length;
    const grade = part >= 0.9 ? "Excellent" : part >= 0.75 ? "Bon" : part >= 0.5 ? "À améliorer" : "Critique";
    return `<li>${nom}<span class="meter ${part < 0.5 ? "over" : part < 0.75 ? "near" : ""}"><span style="width:${part * 100}%"></span></span><b title="${grade}">${pct(part)}</b></li>`;
  }).join("");
}

/* Objectif : baisse de la consommation moyenne entre la première et la seconde moitié de la période. */
export function rendreObjectif(liste) {
  const cible = Number($("#objectif").value) / 100;
  const bilan = { atteints: 0, mesures: 0, hausses: [] };
  $("#obj-list").innerHTML = RESSOURCES.map((r) => {
    const ms = liste.filter((m) => m.ressource === r);
    const dates = [...new Set(ms.map((m) => m.date))].sort();
    const nom = `<span class="res-name"><span class="res-dot" style="background:${couleurRes(r)}"></span>${libRes(r)}</span>`;
    if (dates.length < 2) return `<li>${nom}<span class="res-none">Au moins 2 dates nécessaires</span></li>`;
    const milieu = Math.floor(dates.length / 2);
    const avant = moyenne(ms.filter((m) => dates.indexOf(m.date) < milieu).map((m) => m.valeur));
    const apres = moyenne(ms.filter((m) => dates.indexOf(m.date) >= milieu).map((m) => m.valeur));
    const baisse = avant > 0 ? (avant - apres) / avant : 0;
    const atteint = baisse >= cible;
    bilan.mesures++;
    if (atteint) bilan.atteints++;
    if (baisse < 0) bilan.hausses.push(libRes(r));
    // Baisse : avancement vers l'objectif. Hausse : barre rouge proportionnelle à l'écart (même échelle).
    const avancement = Math.min(Math.abs(baisse) / cible, 1);
    const libelle = baisse >= 0
      ? `${nf0.format(Math.min(baisse / cible, 1) * 100)} % de l'objectif`
      : `Hausse de ${nf1.format(-baisse * 100)} %, objectif non atteint`;
    return `<li title="${libelle}">${nom}<span class="meter ${atteint ? "" : baisse > 0 ? "near" : "over"}" role="img" aria-label="${libelle}">`
      + `<span style="width:${avancement * 100}%"></span></span>`
      + `<b class="${atteint ? "delta-good" : baisse > 0 ? "" : "delta-bad"}">${atteint ? "✓ " : ""}${baisse >= 0 ? "−" : "+"}${nf1.format(Math.abs(baisse) * 100)} %</b></li>`;
  }).join("");
  const note = $("#obj-note");
  if (note) {
    note.textContent = !bilan.mesures ? ""
      : `${bilan.atteints} / ${bilan.mesures} ressource${bilan.mesures > 1 ? "s" : ""} atteigne${bilan.atteints > 1 ? "nt" : ""} l'objectif de −${nf0.format(cible * 100)} %.`
        + (bilan.hausses.length ? ` En hausse : ${bilan.hausses.join(", ")}.` : "");
  }
}

/* ---------- Vue : tableau de bord ---------- */
export function render(liste) {
  rendreKpis(liste);
  rendreEvolution(liste);
  rendreRepartition();
  rendreScore(liste);
  rendreObjectif(liste);
  rendreAlertes(liste);
  rendreRecommandations(liste);
}

/* Écouteurs propres à la page. */
export function init() {
  initRepartitionSeg();
  // Objectif de réduction (mémorisé)
  const objectif = $("#objectif");
  try { const v = localStorage.getItem("ecocampus-objectif"); if (v && [...objectif.options].some((o) => o.value === v)) objectif.value = v; } catch (e) { /* stockage indisponible */ }
  objectif.addEventListener("change", () => {
    try { localStorage.setItem("ecocampus-objectif", objectif.value); } catch (e) { /* stockage indisponible */ }
    rendreObjectif(etat.mesures.filter((m) => correspond(m)));
  });
}
