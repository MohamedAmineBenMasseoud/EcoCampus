/* Point d'entrée : initialisation globale de l'application. */
import { fermerMenus } from "./components/dropdown.js?v=24";
import { basculerLive, dessinerLive, live, majClasseNuit, preparerLive, relancerLive } from "./components/live.js?v=24";
import { charger } from "./data.js?v=24";
import { fixerBase, initNavigation } from "./nav.js?v=24";
import { initPage, rendre } from "./page.js?v=24";
import { etat, reduit } from "./state.js?v=24";
import { masquerChargement, replierMenu } from "./ui.js?v=24";
import { $ } from "./utils.js?v=24";

/* Démarrage : thème mémorisé, page courante, navigation, raccourcis, mode Live, puis chargement des données. */
function init() {
  fixerBase();
  try {
    const t = localStorage.getItem("ecocampus-theme");
    if (t === "dark" || t === "light") document.documentElement.dataset.theme = t;
  } catch (e) { /* stockage indisponible */ }
  initPage();
  initNavigation();
  // Ferme les menus déroulants au clic ailleurs ou avec Échap
  document.addEventListener("click", (e) => { if (!e.target.closest(".dd")) fermerMenus(); });
  addEventListener("keydown", (e) => { if (e.key === "Escape") fermerMenus(); });

  // Suivi du thème système quand l'utilisateur n'a rien forcé
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => {
    majClasseNuit();
    if (!document.documentElement.dataset.theme && etat.mesures.length) rendre();
  });

  // Menu repliable : bouton, raccourci « [ » et infobulles sur les icônes
  document.querySelectorAll(".nav-link").forEach((l) => { l.title = l.querySelector(".nav-label").textContent; });
  replierMenu(document.documentElement.classList.contains("sb-collapsed"));
  $("#btn-collapse").addEventListener("click", () => replierMenu(!document.documentElement.classList.contains("sb-collapsed")));
  addEventListener("keydown", (e) => {
    const saisie = /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement?.tagName || "");
    if (e.key === "[" && !saisie && !e.ctrlKey && !e.metaKey && !e.altKey) {
      replierMenu(!document.documentElement.classList.contains("sb-collapsed"));
    }
  });

  // Mode Live (fond animé), mémorisé d'une visite à l'autre
  majClasseNuit();
  let liveMemorise = false;
  try { liveMemorise = localStorage.getItem("ecocampus-live") === "1"; } catch (e) { /* stockage indisponible */ }
  // ?live=1 dans l'adresse force le mode Live (pratique pour une démo)
  if (liveMemorise || new URLSearchParams(location.search).get("live") === "1") basculerLive(true, false);
  let minuterieTaille;
  addEventListener("resize", () => {
    clearTimeout(minuterieTaille);
    minuterieTaille = setTimeout(() => { if (live.ctx) { preparerLive(); if (reduit) dessinerLive(0); } }, 200);
  });
  document.addEventListener("visibilitychange", relancerLive);

  // Graphiques dans la même police que la page (attente courte du chargement de la police)
  if (typeof Chart !== "undefined") {
    Chart.defaults.font.family = getComputedStyle(document.documentElement).fontFamily;
  }
  // Écran de chargement : animation chorégraphiée (3.0s), une seule fois par session
  // (les pages suivantes s'ouvrent directement)
  const dejaVu = document.documentElement.classList.contains("no-intro");
  try { sessionStorage.setItem("ecocampus-intro", "1"); } catch (e) { /* stockage indisponible */ }
  const policePrete = document.fonts ? document.fonts.ready : Promise.resolve();
  const minimum = new Promise((ok) => setTimeout(ok, dejaVu ? 0 : reduit ? 300 : 3000));
  const pret = Promise.all([minimum, Promise.race([policePrete, new Promise((ok) => setTimeout(ok, 3200))])]);
  charger(() => pret.then(masquerChargement));
}

document.addEventListener("DOMContentLoaded", init);
