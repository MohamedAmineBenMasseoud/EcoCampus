/* Listes déroulantes et calendrier personnalisés (les champs natifs restent cachés dans la page). */
import { $, esc, fmtDate } from "../utils.js?v=24";

/* ---------- Listes déroulantes et calendrier personnalisés ----------
   Les <select> et <input type="date"> natifs restent dans la page (cachés) : ils portent la
   valeur et émettent « change ». Les composants ci-dessous ne font que les afficher et les piloter. */
export function fermerMenus() {
  document.querySelectorAll(".dd.open").forEach((d) => d._fermer());
}

/* Crée le bouton et le menu qui remplacent visuellement un champ natif ; renvoie { dd, btn, menu }. */
export function creerMenu(champ, classeMenu) {
  const dd = document.createElement("div");
  dd.className = "dd";
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "dd-btn";
  btn.setAttribute("aria-haspopup", "true");
  const etiquette = champ.closest(".field")?.querySelector("span");
  // Nom accessible = libellé du champ + valeur affichée (mis à jour par _sync)
  btn._nommer = (valeur) => { if (etiquette) btn.setAttribute("aria-label", `${etiquette.textContent} : ${valeur}`); };
  btn.setAttribute("aria-expanded", "false");
  const menu = document.createElement("div");
  menu.className = `dd-menu ${classeMenu}`;
  menu.hidden = true;
  dd.append(btn, menu);
  champ.after(dd);
  champ.classList.add("dd-native");
  champ.tabIndex = -1;
  champ.setAttribute("aria-hidden", "true");
  dd._fermer = () => {
    menu.hidden = true;
    dd.classList.remove("open");
    btn.setAttribute("aria-expanded", "false");
  };
  return { dd, btn, menu };
}

/* Liste déroulante personnalisée pour un <select> (souris et flèches du clavier). */
export function creerListe(sel) {
  if (sel._sync) return;
  const { dd, btn, menu } = creerMenu(sel, "dd-list");
  menu.setAttribute("role", "listbox");
  sel._sync = () => {
    btn.textContent = sel.selectedOptions[0] ? sel.selectedOptions[0].textContent : "";
    btn._nommer(btn.textContent);
    menu.innerHTML = [...sel.options].map((o) =>
      `<button type="button" role="option" data-v="${esc(o.value)}" aria-selected="${o.value === sel.value}"${o.value === sel.value ? ' class="sel"' : ""}>${esc(o.textContent)}</button>`).join("");
  };
  btn.addEventListener("click", () => {
    const ouvrir = menu.hidden;
    fermerMenus();
    if (!ouvrir) return;
    sel._sync();
    menu.hidden = false;
    dd.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
    (menu.querySelector(".sel") || menu.firstElementChild)?.focus();
  });
  menu.addEventListener("click", (e) => {
    const o = e.target.closest("[data-v]");
    if (!o) return;
    e.preventDefault();
    sel.value = o.dataset.v;
    sel.dispatchEvent(new Event("change", { bubbles: true }));
    sel._sync();
    fermerMenus();
    btn.focus();
  });
  menu.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const items = [...menu.querySelectorAll("[data-v]")];
    const i = items.indexOf(document.activeElement);
    items[(i + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
  });
  sel._sync();
}

/* Calendrier personnalisé pour un <input type="date"> : semaine commençant le lundi, bornes min / max respectées. */
export function creerCalendrier(inp) {
  if (inp._sync) return;
  const { dd, btn, menu } = creerMenu(inp, "dd-cal");
  const iso = (a, m, j) => `${a}-${String(m + 1).padStart(2, "0")}-${String(j).padStart(2, "0")}`;
  const auj = new Date();
  const aujourdhui = iso(auj.getFullYear(), auj.getMonth(), auj.getDate());
  let vue = null; // { a, m } : mois affiché

  inp._sync = () => {
    btn._nommer(inp.value ? fmtDate(inp.value) : "aucune date");
    btn.innerHTML = `<span class="${inp.value ? "" : "dd-placeholder"}">${inp.value ? fmtDate(inp.value) : "jj/mm/aaaa"}</span>`
      + '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M8 2v3m8-3v3M3.5 9h17M5 4h14a1.5 1.5 0 0 1 1.5 1.5v13A1.5 1.5 0 0 1 19 20H5a1.5 1.5 0 0 1-1.5-1.5v-13A1.5 1.5 0 0 1 5 4"/></svg>';
  };
  const dessiner = () => {
    const premier = new Date(vue.a, vue.m, 1);
    const decalage = (premier.getDay() + 6) % 7; // semaine commençant le lundi
    const nbJours = new Date(vue.a, vue.m + 1, 0).getDate();
    let h = `<div class="cal-head"><button type="button" data-nav="-1" aria-label="Mois précédent">‹</button>`
      + `<b>${premier.toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}</b>`
      + `<button type="button" data-nav="1" aria-label="Mois suivant">›</button></div><div class="cal-grid">`
      + ["L", "M", "M", "J", "V", "S", "D"].map((j) => `<span class="cal-dow">${j}</span>`).join("")
      + "<i></i>".repeat(decalage);
    for (let j = 1; j <= nbJours; j++) {
      const d = iso(vue.a, vue.m, j);
      const hors = (inp.min && d < inp.min) || (inp.max && d > inp.max);
      h += `<button type="button" data-d="${d}"${hors ? " disabled" : ""} class="${d === inp.value ? "sel" : ""} ${d === aujourdhui ? "today" : ""}">${j}</button>`;
    }
    menu.innerHTML = h + '</div><div class="cal-foot"><button type="button" data-clear>Effacer</button></div>';
  };
  btn.addEventListener("click", () => {
    const ouvrir = menu.hidden;
    fermerMenus();
    if (!ouvrir) return;
    const base = inp.value || inp.max || aujourdhui;
    vue = { a: Number(base.slice(0, 4)), m: Number(base.slice(5, 7)) - 1 };
    dessiner();
    menu.hidden = false;
    dd.classList.add("open");
    btn.setAttribute("aria-expanded", "true");
  });
  menu.addEventListener("click", (e) => {
    const nav = e.target.closest("[data-nav]");
    if (nav) {
      const d = new Date(vue.a, vue.m + Number(nav.dataset.nav), 1);
      vue = { a: d.getFullYear(), m: d.getMonth() };
      dessiner();
      return;
    }
    const jour = e.target.closest("[data-d]");
    const effacer = e.target.closest("[data-clear]");
    if (!jour && !effacer) return;
    inp.value = jour ? jour.dataset.d : "";
    inp.dispatchEvent(new Event("change", { bubbles: true }));
    inp._sync();
    fermerMenus();
    btn.focus();
  });
  inp._sync();
}

/* Remplace tous les champs des filtres de la page (appelé à chaque changement de page). */
export function ameliorerChamps() {
  document.querySelectorAll(".field select").forEach(creerListe);
  document.querySelectorAll(".field input[type=date]").forEach(creerCalendrier);
}

/* Remet les composants d'accord avec les champs natifs (options chargées, réinitialisation…) */
export function synchroniserChamps() {
  document.querySelectorAll(".field select, .field input[type=date]").forEach((c) => c._sync?.());
}
