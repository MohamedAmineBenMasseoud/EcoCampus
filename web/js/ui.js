/* Interface : compteurs animés, notifications, apparition des blocs, menu replié, écran de chargement. */
import { reduit } from "./state.js?v=24";
import { $ } from "./utils.js?v=24";

/* Compteur animé : passe de l ancienne valeur à la nouvelle (sortie douce). */
export function compter(el, cible, format, retard = 0, duree = 2600) {
  const depart = el.dataset.val !== undefined ? Number(el.dataset.val) : 0;
  el.dataset.val = cible;
  cancelAnimationFrame(el._raf);
  clearTimeout(el._retard);
  if (reduit || depart === cible) { el.textContent = format(cible); return; }
  el.textContent = format(depart);
  // Premier affichage : on attend que la carte soit apparue avant de compter
  const premier = !el.dataset.vu;
  el.dataset.vu = "1";
  el._retard = setTimeout(() => {
    const t0 = performance.now();
    const pas = (t) => {
      const p = Math.min((t - t0) / duree, 1);
      const e = 1 - Math.pow(1 - p, 3); // sortie douce, montée bien visible
      el.textContent = format(depart + (cible - depart) * e);
      if (p < 1) el._raf = requestAnimationFrame(pas);
    };
    el._raf = requestAnimationFrame(pas);
  }, premier ? retard : 0);
}

/* Valeur fixe (texte) : on oublie la valeur précédente du compteur. */
export function texteFixe(el, txt) {
  cancelAnimationFrame(el._raf);
  clearTimeout(el._retard);
  delete el.dataset.val;
  el.textContent = txt;
}

/* Numérote les enfants d une liste pour l apparition en cascade (CSS --i). */
export function echelonner(conteneur) {
  [...conteneur.children].forEach((enfant, i) => enfant.style.setProperty("--i", Math.min(i, 14)));
}

/* ---------- Divers : thème, notification, navigation ---------- */
let minuterieToast;

/* Petit message temporaire en bas de l'écran. */
export function notifier(msg) {
  const t = $("#toast");
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => t.classList.remove("show"), 2600);
}

/* Fait apparaître chaque bloc .reveal quand il entre dans l écran. */
export function reveler() {
  const blocs = document.querySelectorAll(".reveal");
  if (reduit || !("IntersectionObserver" in window)) {
    blocs.forEach((b) => b.classList.add("in"));
    return;
  }
  const obs = new IntersectionObserver((entrees) => {
    for (const e of entrees) {
      if (!e.isIntersecting) continue;
      e.target.classList.add("in");
      obs.unobserve(e.target);
    }
  }, { threshold: 0.08, rootMargin: "0px 0px -40px 0px" });
  blocs.forEach((b) => obs.observe(b));
}

/* ---------- Barre latérale repliable ---------- */
export function replierMenu(replie) {
  const racine = document.documentElement;
  racine.classList.toggle("sb-collapsed", replie);
  const b = $("#btn-collapse");
  const libelle = replie ? "Déplier le menu" : "Réduire le menu";
  b.setAttribute("aria-expanded", String(!replie));
  b.setAttribute("aria-label", libelle);
  b.title = libelle + " ( [ )";
  try { localStorage.setItem("ecocampus-sidebar", replie ? "1" : "0"); } catch (e) { /* stockage indisponible */ }
}

/* ---------- Écran de chargement (Preloader) ---------- */
let chargementMasque = false;

/* Fait disparaître l'écran de chargement et lance les animations de la page (une seule fois). */
export function masquerChargement() {
  if (chargementMasque) return;
  chargementMasque = true;
  const pl = document.getElementById("preloader") || document.querySelector(".pl");
  if (pl) {
    pl.classList.add("done");
    pl.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      pl.remove();
    }, 800);
  }
  // La page commence ses propres animations pendant que l'écran s'efface
  document.documentElement.classList.remove("loading");
  document.documentElement.classList.add("loading-done", "ready");
  reveler();
}
