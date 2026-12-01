/* Blocs d'affichage partagés entre plusieurs pages : indicateurs, alertes, recommandations, tendances. */
import { calculerTendances } from "./calculs.js?v=24";
import { correspond } from "./filters.js?v=24";
import { ICONES, ICONES_REICON, RESSOURCES, SEUIL_VIGILANCE, etat } from "./state.js?v=24";
import { compter } from "./ui.js?v=24";
import { $, couleurRes, esc, fmtDate, fmtDateCourte, groupePar, libRes, moyenne, nf0, nf1, nomBat, pct, pctSigne, severite, unite } from "./utils.js?v=24";

/* ---------- Indicateurs clés : une carte par ressource, jamais de total mélangeant eau, électricité et chauffage ---------- */
const ETATS_CHARGE = {
  over: { classe: "status-alert", texte: "⚠ Au-dessus du seuil" },
  near: { classe: "status-near", texte: "● Proche du seuil" },
  good: { classe: "status-ok", texte: "✓ Sous le seuil" },
};
const ECHELLE_JAUGE = 1.5; // la jauge va de 0 à 150 % du seuil

export function rendreKpis(liste) {
  const zone = $("#kpi-cards");
  zone.innerHTML = RESSOURCES.map((r) => {
    const ms = liste.filter((m) => m.ressource === r);
    const n = ms.length;
    const nom = `<div class="res-kpi-nom"><span class="row-icon res-${r}" aria-hidden="true">${ICONES[r]}</span><p class="kpi-label">${libRes(r)}</p></div>`;
    if (!n) return `<article class="kpi card res-kpi"><div class="kpi-top">${nom}</div><p class="kpi-value">–</p><p class="kpi-sub">Aucune mesure pour ces filtres</p></article>`;

    const alertes = ms.filter((m) => m.alerte).length;
    const moy = ms.reduce((s, m) => s + m.ratio, 0) / n;
    const proches = ms.filter((m) => !m.alerte && m.ratio >= SEUIL_VIGILANCE).length;
    const pire = ms.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    const niveau = moy > 1 ? "over" : moy >= SEUIL_VIGILANCE ? "near" : "good";
    const etatCharge = ETATS_CHARGE[niveau];
    const remplissage = Math.min(moy / ECHELLE_JAUGE, 1) * 100;
    const marque = (1 / ECHELLE_JAUGE) * 100;

    return `<article class="kpi card res-kpi">
        <div class="kpi-top">${nom}<span class="status ${etatCharge.classe}">${etatCharge.texte}</span></div>
        <p class="kpi-value charge-${niveau}"><span data-charge="${moy}">${pct(moy)}</span> <small>du seuil en moyenne</small></p>
        <div class="jauge-seuil" role="img" aria-label="Charge moyenne : ${pct(moy)} du seuil">
          <span class="jauge-fill ${niveau}" style="width:${remplissage}%"></span>
          <span class="jauge-marque" style="left:${marque}%"><span>Seuil</span></span>
        </div>
        <dl class="res-kpi-stats">
          <div>
            <dt>Dépassements</dt>
            <dd><b class="${alertes ? "txt-bad" : "txt-good"}">${alertes}</b> / ${n} mesures</dd>
            <dd class="res-kpi-note">${proches ? `${proches} proche(s) du seuil` : "aucune proche du seuil"}</dd>
          </div>
          <div>
            <dt>Pic</dt>
            <dd>${pire.alerte ? `<b class="txt-bad">${pctSigne(pire.ratio - 1)}</b> au-dessus` : `<b>${pct(pire.ratio)}</b> du seuil`}</dd>
            <dd class="res-kpi-note">${esc(nomBat(pire.batiment))} · ${fmtDateCourte(pire.date)}</dd>
          </div>
        </dl>
      </article>`;
  }).join("");
  zone.querySelectorAll("[data-charge]").forEach((el, i) => {
    compter(el, Number(el.dataset.charge), pct, 250 + i * 120, 1400);
  });
}

/* ---------- Alertes ---------- */
export function rendreAlertes(liste) {
  const toutes = liste.filter((m) => m.alerte)
    .sort((a, b) => b.date.localeCompare(a.date) || b.ratio - a.ratio);
  const limite = Number($("#alert-list").dataset.limit) || Infinity;
  const alertes = toutes.slice(0, limite);
  const pill = $("#alert-pill");
  pill.textContent = toutes.length;
  pill.classList.toggle("zero", toutes.length === 0);

  $("#alert-list").innerHTML = alertes.length
    ? alertes.map((m) => {
      const sev = severite(m);
      return `<li class="sev-${sev}">
          <span class="row-icon" aria-hidden="true">${ICONES_REICON.alert}</span>
          <div class="item-body">
            <p class="item-title">${esc(nomBat(m.batiment))} · ${esc(libRes(m.ressource))}</p>
            <p class="item-meta">${fmtDate(m.date)} · ${nf1.format(m.valeur)} pour un seuil de ${nf1.format(m.seuil)} ${esc(unite(m.ressource))}</p>
          </div>
          <span class="pill pill-sev-${sev}" title="${sev === "critical" ? "Critique : plus de 20 % au-dessus du seuil" : "Élevée"}">${sev === "critical" ? "Critique" : "Élevée"} ${pctSigne(m.ratio - 1)}</span>
        </li>`;
    }).join("")
    : '<li class="empty-item">✓ Aucune alerte pour ces filtres</li>';
  if (toutes.length > alertes.length) {
    $("#alert-list").insertAdjacentHTML("beforeend",
      `<li class="more-item"><a class="link" href="pages/alertes.html">+ ${toutes.length - alertes.length} autre(s) alerte(s) · tout voir</a></li>`);
  }
}

/* ---------- Recommandations (règles simples à partir des données) ---------- */
export function calculerRecommandations(liste) {
  const recos = [];

  // 1) Séries en dépassement : potentiel = réduction nécessaire pour revenir au seuil
  const parSerie = groupePar(liste, (m) => `${m.batiment}|${m.ressource}`);
  for (const ms of parSerie.values()) {
    const alertes = ms.filter((m) => m.alerte);
    if (!alertes.length) continue;
    const pire = alertes.reduce((a, b) => (b.ratio > a.ratio ? b : a));
    const potentiel = (pire.valeur - pire.seuil) / pire.valeur;
    const conseils = {
      electricite: "programmer l'extinction des équipements et de l'éclairage hors occupation",
      eau: "rechercher les fuites et installer des réducteurs de débit",
      chauffage: "abaisser la consigne de 1 °C et vérifier la régulation",
    };
    recos.push({
      priorite: 3 + potentiel,
      ressource: pire.ressource,
      icone: ICONES[pire.ressource] || "•",
      titre: `${nomBat(pire.batiment)} : ${conseils[pire.ressource] || "réduire la consommation"}`,
      meta: `${alertes.length} dépassement(s) en ${libRes(pire.ressource).toLowerCase()}, pic de ${nf1.format(pire.valeur)} pour un seuil de ${nf1.format(pire.seuil)} ${unite(pire.ressource)}`,
      tag: `−${nf0.format(potentiel * 100)} %`,
      tagTitre: "Réduction nécessaire pour revenir sous le seuil",
    });
  }

  // 2) Tendances à la hausse (tendances.json)
  for (const p of dernierPointTendances()) {
    if (p.tendance !== "hausse") continue;
    recos.push({
      priorite: 2,
      ressource: p.ressource,
      icone: ICONES_REICON.trend,
      titre: `Surveiller ${libRes(p.ressource).toLowerCase()} – ${nomBat(p.batiment)}`,
      meta: `Tendance à la hausse : moyenne mobile ${nf1.format(p.moyenne_mobile)} ${unite(p.ressource)} au ${fmtDate(p.date)}`,
      tag: "↑ hausse",
      tagTitre: "D'après tendances.json",
    });
  }

  // 3) Marge faible : dernière mesure de la série entre 90 % et 100 % du seuil
  for (const ms of parSerie.values()) {
    const derniere = ms.reduce((a, b) => (b.date > a.date ? b : a));
    if (derniere.alerte || derniere.ratio < SEUIL_VIGILANCE) continue;
    recos.push({
      priorite: 1 + derniere.ratio,
      ressource: derniere.ressource,
      icone: ICONES_REICON.search,
      titre: `Marge faible : ${nomBat(derniere.batiment)} – ${libRes(derniere.ressource).toLowerCase()}`,
      meta: `Dernière mesure à ${pct(derniere.ratio)} du seuil (${fmtDate(derniere.date)})`,
      tag: pct(derniere.ratio),
      tagTitre: "Part du seuil atteinte",
    });
  }

  return recos.sort((a, b) => b.priorite - a.priorite);
}

/* Affiche les recommandations ; la liste peut fixer un maximum avec data-limit. */
export function rendreRecommandations(liste) {
  const recos = calculerRecommandations(liste);
  $("#reco-list").innerHTML = recos.length
    ? recos.slice(0, Number($("#reco-list").dataset.limit) || 6).map((r) => `<li>
        <span class="row-icon ${r.ressource ? `res-${esc(r.ressource)}` : ""}" aria-hidden="true">${r.icone}</span>
        <div class="item-body">
          <p class="item-title">${esc(r.titre)}</p>
          <p class="item-meta">${esc(r.meta)}</p>
        </div>
        <span class="pill pill-leaf" title="${esc(r.tagTitre)}">${esc(r.tag)}</span>
      </li>`).join("")
    : '<li class="empty-item">✓ Aucune action prioritaire : toutes les consommations sont sous leurs seuils</li>';
}

/* ---------- Analyses : tendances.json ---------- */
/* Points de tendance : ceux du module C (tendances.json) s'il est là, sinon recalculés dans le navigateur. */
export function pointsTendances() {
  if (etat.tendances) return etat.tendances;
  if (etat._tendancesCalc?.source !== etat.mesures) {
    etat._tendancesCalc = { source: etat.mesures, points: calculerTendances(etat.mesures) };
  }
  return etat._tendancesCalc.points;
}

/* Dernier point (date la plus récente) de chaque série bâtiment / ressource, filtres appliqués. */
export function dernierPointTendances() {
  const series = groupePar(pointsTendances().filter((p) => correspond(p, { sansStatut: true })),
    (p) => `${p.batiment}|${p.ressource}`);
  return [...series.values()].map((pts) => pts.reduce((a, b) => (b.date >= a.date ? b : a)));
}

/* Tableau des tendances : séries en hausse d'abord, puis en baisse, puis stables. */
export function rendreTendances() {
  const corps = $("#trend-body");
  const ordre = { hausse: 0, baisse: 1, stable: 2 };
  const points = dernierPointTendances()
    .sort((a, b) => (ordre[a.tendance] ?? 3) - (ordre[b.tendance] ?? 3) || a.batiment.localeCompare(b.batiment, "fr"));
  const fleches = { hausse: "↑", baisse: "↓", stable: "→" };
  corps.innerHTML = points.length
    ? points.map((p) => `<tr>
        <td>${esc(nomBat(p.batiment))}</td>
        <td><span class="res-badge"><span class="res-dot" style="background:${couleurRes(p.ressource)}"></span>${esc(libRes(p.ressource))}</span></td>
        <td>${fmtDate(p.date)}</td>
        <td class="num">${nf1.format(p.valeur)}</td>
        <td class="num">${nf1.format(p.moyenne_mobile)}</td>
        <td><span class="trend trend-${esc(p.tendance)}">${fleches[p.tendance] || ""} ${esc(p.tendance)}</span></td>
      </tr>`).join("")
    : '<tr><td colspan="6" class="info-empty">Aucune tendance pour ces filtres.</td></tr>';
}
