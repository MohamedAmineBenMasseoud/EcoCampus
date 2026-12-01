/* Calculs côté navigateur : moyenne mobile et tendance (mêmes règles que calculer_tendances dans gestion.c), comparaison de périodes, régression. */
import { FENETRE_TENDANCE, SEUIL_TENDANCE } from "./state.js?v=24";
import { cleSerie, groupePar, moyenne } from "./utils.js?v=24";

/* Moyenne mobile des `fenetre` dernières mesures de chaque série, et tendance par rapport au point précédent (±2 %). */
export function calculerTendances(mesures, fenetre = FENETRE_TENDANCE) {
  const pts = [];
  for (const ms of groupePar(mesures, cleSerie).values()) {
    const tri = [...ms].sort((a, b) => a.date.localeCompare(b.date)); // tri stable, comme le tri par insertion du C
    tri.forEach((m, p) => {
      const mm = moyenne(tri.slice(Math.max(0, p + 1 - fenetre), p + 1).map((x) => x.valeur));
      let tendance = "stable";
      if (p > 0) {
        const prec = pts[pts.length - 1].moyenne_mobile;
        if (mm > prec * (1 + SEUIL_TENDANCE)) tendance = "hausse";
        else if (mm < prec * (1 - SEUIL_TENDANCE)) tendance = "baisse";
      }
      pts.push({ batiment: m.batiment, ressource: m.ressource, date: m.date, valeur: m.valeur, moyenne_mobile: mm, tendance });
    });
  }
  return pts;
}

/* Période d'une date AAAA-MM-JJ : "AAAA-MM" pour un mois, "AAAA" pour une année. */
export const clePeriode = (date, pas) => (pas === "annee" ? date.slice(0, 4) : date.slice(0, 7));

/* Moyenne de chaque série bâtiment / ressource sur deux périodes (mois ou années), puis écart et variation en %.
   On compare des moyennes (et non des totaux) pour qu'une période avec plus de relevés ne paraisse pas plus forte. */
export function calculerComparaison(mesures, pas, periode1, periode2) {
  const lignes = [];
  for (const ms of groupePar(mesures, cleSerie).values()) {
    const a = ms.filter((m) => clePeriode(m.date, pas) === periode1);
    const b = ms.filter((m) => clePeriode(m.date, pas) === periode2);
    if (!a.length || !b.length) continue; // seules les séries mesurées sur les deux périodes sont comparables
    const valeur1 = moyenne(a.map((m) => m.valeur));
    const valeur2 = moyenne(b.map((m) => m.valeur));
    const ecart = valeur2 - valeur1;
    lignes.push({ batiment: ms[0].batiment, ressource: ms[0].ressource, valeur1, valeur2, n1: a.length, n2: b.length, ecart,
      pourcentage: valeur1 > 0 ? (ecart / valeur1) * 100 : 0 });
  }
  return lignes;
}

/* Conversions date ISO <-> numéro de jour (en UTC, sans décalage horaire), utilisées par la régression. */
export const jourNumero = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86400000;

export const isoDepuisJour = (n) => new Date(n * 86400000).toISOString().slice(0, 10);

/* Régression linéaire (moindres carrés) : renvoie null s'il y a moins de 3 points ou si les dates sont toutes identiques. */
export function regression(points) {
  if (points.length < 3) return null;
  const mx = moyenne(points.map((p) => p.x));
  const my = moyenne(points.map((p) => p.y));
  const sxx = points.reduce((s, p) => s + (p.x - mx) ** 2, 0);
  if (sxx === 0) return null;
  const pente = points.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / sxx;
  return { pente, ordonnee: my - pente * mx };
}

/* ---------- Rapport ---------- */
/* Une ligne par bâtiment ET par ressource : jamais de charge/pire mélangeant eau, électricité et chauffage. */
export function syntheseBatiments(liste) {
  return [...groupePar(liste, (m) => `${m.batiment}|${m.ressource}`)].map(([, ms]) => ({
    b: ms[0].batiment, ressource: ms[0].ressource, n: ms.length,
    alertes: ms.filter((m) => m.alerte).length, moy: moyenne(ms.map((m) => m.ratio)),
    pire: ms.reduce((a, c) => (c.ratio > a.ratio ? c : a)),
  })).sort((a, b) => b.alertes - a.alertes || b.moy - a.moy);
}
