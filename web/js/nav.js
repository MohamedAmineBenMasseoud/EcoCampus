/* Navigation sans rechargement : remplace le contenu de <main> et met à jour l'historique. */
import { detruire } from "./charts.js?v=24";
import { remplirFiltres } from "./filters.js?v=24";
import { initPage, rendre } from "./page.js?v=24";
import { etat } from "./state.js?v=24";
import { reveler } from "./ui.js?v=24";
import { $ } from "./utils.js?v=24";

/* ---------- Navigation sans rechargement ---------- */
export async function aller(adresse, historique = true) {
  const url = new URL(adresse, location.href);
  try {
    const rep = await fetch(url.pathname + url.search, { cache: "no-store" });
    if (!rep.ok) throw new Error(`HTTP ${rep.status}`);
    const doc = new DOMParser().parseFromString(await rep.text(), "text/html");
    const neuf = doc.querySelector("main");
    if (!neuf) throw new Error("page sans <main>");

    for (const nom of Object.keys(etat.graphiques)) detruire(nom);
    const main = $("#contenu");
    main.innerHTML = neuf.innerHTML;
    main.dataset.vue = neuf.dataset.vue;
    document.title = doc.title;
    document.querySelectorAll(".nav-link").forEach((l) => {
      const actif = new URL(l.href).pathname === url.pathname;
      l.classList.toggle("active", actif);
      if (actif) l.setAttribute("aria-current", "page"); else l.removeAttribute("aria-current");
    });
    if (historique) history.pushState(null, "", url.pathname + url.search + url.hash);
    window.scrollTo(0, 0);

    initPage();
    if (etat.mesures.length) { remplirFiltres(); rendre(); }
    reveler();
    if (url.hash && document.querySelector(url.hash)) document.querySelector(url.hash).scrollIntoView();
  } catch (err) {
    location.href = adresse; // repli : chargement classique
  }
}

/* Intercepte les clics sur les liens internes .html et les boutons Précédent / Suivant du navigateur. */
export function initNavigation() {
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    if (a.target && a.target !== "_self") return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || !/\.html$/.test(url.pathname)) return;
    e.preventDefault();
    aller(a.href);
  });
  addEventListener("popstate", () => aller(location.href, false));
}

/* Chaque page déclare <base href> vers la racine de web/ : tous les liens et fichiers s'écrivent depuis cette racine
   (css/, js/, data/, pages/…). On fige cette base en adresse complète pour qu'elle reste valable après
   history.pushState, quand l'adresse affichée change de dossier (index.html <-> pages/). */
export function fixerBase() {
  let base = document.querySelector("base");
  if (!base) { base = document.createElement("base"); document.head.prepend(base); }
  base.href = document.baseURI;
}
