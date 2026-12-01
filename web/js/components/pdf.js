/* Rapport PDF dessiné à partir des données (jsPDF + autoTable, chargés à la demande). */
import { calculerRecommandations, dernierPointTendances } from "../blocks.js?v=24";
import { syntheseBatiments } from "../calculs.js?v=24";
import { RESSOURCES, SEUIL_VIGILANCE, etat } from "../state.js?v=24";
import { notifier } from "../ui.js?v=24";
import { $, fmtDate, libRes, moyenne, nf1, nomBat, pct, pctSigne, severite, unite } from "../utils.js?v=24";

/* ---------- Rapport PDF ----------
   Le PDF est dessiné directement à partir des données (jsPDF + autoTable) : texte net, tableaux propres,
   et la page affichée n'est pas touchée (pas de capture d'écran, pas de changement de thème). */
export function chargerScript(src) {
  return new Promise((ok, ko) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = ok;
    s.onerror = () => ko(new Error(`${src} indisponible`));
    document.head.appendChild(s);
  });
}

/* Chargées au premier clic seulement : fonctionne aussi après la navigation sans rechargement. */
export async function chargerBibliothequePDF() {
  if (!window.jspdf) await chargerScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js");
  if (!window.jspdf.jsPDF.API.autoTable) await chargerScript("https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.5.31/jspdf.plugin.autotable.min.js");
}

/* La police standard du PDF ne contient ni espaces insécables fines, ni signe moins, ni flèches : on les remplace. */
export const pdfTexte = (s) => String(s)
  .replace(/[  ]/g, " ").replace(/[−–]/g, "-")
  .replace(/→/g, ">").replace(/↑/g, "+").replace(/↓/g, "-").replace(/[⚠✓✗]/g, "").trim();

/* Construit le document : bandeau, indicateurs, alertes, recommandations, synthèse par bâtiment, tendances. */
export function construirePDF() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const T = pdfTexte;
  const VERT = [22, 48, 31], MOUSSE = [60, 122, 74], FEUILLE = [181, 217, 154], GRIS = [110, 120, 112], ROUGE = [207, 63, 58], TEXTE = [23, 38, 29];
  const BON = [43, 110, 56], AMBRE = [122, 82, 0]; // mêmes teintes que le site (--good-text, --warning-text)
  const L = 210, MARGE = 14, LARGEUR = L - 2 * MARGE;

  const mesures = etat.mesures;
  const n = mesures.length;
  const dates = mesures.map((m) => m.date).sort();

  // Bandeau de titre
  doc.setFillColor(...VERT);
  doc.rect(0, 0, L, 32, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(22);
  doc.text("EcoCampus", MARGE, 15);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(11);
  doc.text("Rapport de situation · suivi de la consommation du campus", MARGE, 22);
  doc.setFontSize(9);
  doc.setTextColor(...FEUILLE);
  doc.text(T(n ? `${n} mesures du ${fmtDate(dates[0])} au ${fmtDate(dates[n - 1])} · édité le ${new Date().toLocaleDateString("fr-FR")}` : "Aucune mesure chargée"), MARGE, 28);

  // Indicateurs clés : une carte par ressource, jamais de total mélangeant eau, électricité et chauffage
  const kpis = RESSOURCES.map((r) => {
    const ms = mesures.filter((m) => m.ressource === r);
    if (!ms.length) return [libRes(r), "-", "Aucune mesure", TEXTE];
    const alertes = ms.filter((m) => m.alerte);
    const moy = moyenne(ms.map((m) => m.ratio));
    const couleur = moy > 1 ? ROUGE : moy >= SEUIL_VIGILANCE ? AMBRE : BON;
    return [libRes(r), pct(moy), `du seuil en moyenne\n${alertes.length} dépassement(s) sur ${ms.length} mesures`, couleur];
  });
  const w = (LARGEUR - 2 * 4) / 3;
  kpis.forEach(([titre, valeur, sous, couleur], i) => {
    const x = MARGE + i * (w + 4);
    doc.setFillColor(244, 242, 235);
    doc.roundedRect(x, 38, w, 26, 3, 3, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...GRIS);
    doc.text(T(titre), x + 4, 44);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(17);
    doc.setTextColor(...couleur);
    doc.text(T(valeur), x + 4, 54);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(...GRIS);
    doc.text(doc.splitTextToSize(T(sous), w - 8).slice(0, 2), x + 4, 59.5);
  });

  let y = 76;
  const section = (titre, sousTitre) => {
    if (y > 250) { doc.addPage(); y = 20; }
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.setTextColor(...VERT);
    doc.text(T(titre), MARGE, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8.5);
    doc.setTextColor(...GRIS);
    if (sousTitre) doc.text(T(sousTitre), MARGE, y + 5);
    y += sousTitre ? 8 : 4;
  };
  const tableau = (tete, corps, options = {}) => {
    doc.autoTable({
      startY: y, head: [tete], body: corps, margin: { left: MARGE, right: MARGE, bottom: 18 },
      theme: "striped",
      styles: { font: "helvetica", fontSize: 8.5, cellPadding: 2.2, textColor: TEXTE, lineColor: [232, 228, 216] },
      headStyles: { fillColor: MOUSSE, textColor: 255, fontStyle: "bold" },
      alternateRowStyles: { fillColor: [247, 245, 239] },
      ...options,
    });
    y = doc.lastAutoTable.finalY + 10;
  };

  // Alertes
  const alertes = mesures.filter((m) => m.alerte);
  section("Alertes", alertes.length ? `${alertes.length} mesure(s) au-dessus de leur seuil, les plus récentes d'abord` : "");
  if (alertes.length) {
    const triees = [...alertes].sort((a, b) => b.date.localeCompare(a.date) || b.ratio - a.ratio);
    tableau(["Date", "Bâtiment", "Ressource", "Valeur / seuil", "Dépassement", "Gravité"],
      triees.map((m) => [fmtDate(m.date), nomBat(m.batiment), libRes(m.ressource),
        `${nf1.format(m.valeur)} / ${nf1.format(m.seuil)} ${unite(m.ressource)}`, pctSigne(m.ratio - 1), severite(m) === "critical" ? "Critique" : "Élevée"].map(T)),
      { didParseCell: (d) => { if (d.section === "body" && d.column.index >= 4 && d.row.raw[5] === "Critique") { d.cell.styles.textColor = ROUGE; d.cell.styles.fontStyle = "bold"; } } });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(...MOUSSE);
    doc.text("Aucune alerte : toutes les consommations sont sous leurs seuils.", MARGE, y);
    y += 12;
  }

  // Recommandations
  const recos = calculerRecommandations(mesures);
  section("Recommandations", "Actions prioritaires déduites des mesures et des tendances");
  if (recos.length) {
    tableau(["#", "Action", "Détail", "Indicateur"], recos.slice(0, 10).map((r, i) => [String(i + 1), r.titre, r.meta, r.tag].map(T)),
      { columnStyles: { 0: { cellWidth: 8 }, 3: { cellWidth: 24, halign: "right" } } });
  } else {
    doc.setFontSize(10);
    doc.setTextColor(...MOUSSE);
    doc.text("Aucune action prioritaire.", MARGE, y);
    y += 12;
  }

  // Synthèse par bâtiment et par ressource
  // Même présentation que la page : bâtiments par ordre alphabétique, ressources dans l'ordre fixe, nom affiché une fois
  const synthese = syntheseBatiments(mesures);
  const batiments = [...new Set(synthese.map((x) => x.b))].sort((a, b) => nomBat(a).localeCompare(nomBat(b), "fr"));
  const lignesSynthese = batiments.flatMap((b) => RESSOURCES
    .map((r) => synthese.find((x) => x.b === b && x.ressource === r)).filter(Boolean)
    .map((x, i) => [i === 0 ? nomBat(b) : "", libRes(x.ressource), String(x.n), pct(x.moy),
      x.n > 1 ? `${pct(x.pire.ratio)} · ${fmtDate(x.pire.date)}` : "-",
      x.alertes ? `${x.alertes} dépassement${x.alertes > 1 ? "s" : ""}` : "Aucun"].map(T)));
  section("Synthèse par bâtiment et par ressource", "Charge = valeur / seuil · pic = mesure la plus haute de la série");
  tableau(["Bâtiment", "Ressource", "Mesures", "Charge moyenne", "Pic", "Statut"], lignesSynthese, {
    columnStyles: { 0: { fontStyle: "bold" }, 2: { halign: "right" }, 3: { halign: "right" } },
    didParseCell: (d) => {
      if (d.section !== "body") return;
      if (d.column.index === 5) d.cell.styles.textColor = d.cell.raw === "Aucun" ? BON : ROUGE;
      // Trait de séparation au début de chaque bâtiment
      if (d.row.raw[0] && d.row.index > 0) { d.cell.styles.lineWidth = { top: 0.4 }; d.cell.styles.lineColor = [200, 196, 184]; }
    },
  });

  // Tendances
  const ordre = { hausse: 0, baisse: 1, stable: 2 };
  const points = dernierPointTendances().sort((a, b) => (ordre[a.tendance] ?? 3) - (ordre[b.tendance] ?? 3) || a.batiment.localeCompare(b.batiment, "fr"));
  section("Tendances", "Dernier point de chaque série (moyenne mobile sur 3 mesures)");
  tableau(["Bâtiment", "Ressource", "Date", "Valeur", "Moy. mobile", "Tendance"],
    points.map((p) => [nomBat(p.batiment), libRes(p.ressource), fmtDate(p.date), nf1.format(p.valeur), nf1.format(p.moyenne_mobile), p.tendance].map(T)),
    { columnStyles: { 3: { halign: "right" }, 4: { halign: "right" } } });

  // Pied de page
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.setTextColor(...GRIS);
    doc.text("EcoCampus · Module Web", MARGE, 290);
    doc.text(`Page ${i} / ${pages}`, L - MARGE, 290, { align: "right" });
  }
  return doc;
}

/* Génère le rapport et l'enregistre directement : aucune boîte d'impression, la page ne bouge pas. */
export async function telechargerPDF() {
  const bouton = $("#btn-print");
  const libelle = bouton.textContent;
  bouton.disabled = true;
  bouton.textContent = "Génération du PDF…";
  try {
    await chargerBibliothequePDF();
    construirePDF().save(`rapport-ecocampus-${new Date().toISOString().slice(0, 10)}.pdf`);
    notifier("Rapport téléchargé (PDF)");
  } catch (err) {
    notifier(window.jspdf ? "Échec de la génération du PDF" : "PDF indisponible : connexion internet requise (CDN)");
  } finally {
    bouton.disabled = false;
    bouton.textContent = libelle;
  }
}
