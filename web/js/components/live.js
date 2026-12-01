/* Thème clair/sombre et mode Live (fond animé sur canvas). */
import { rendre } from "../page.js?v=24";
import { SVG_MOON, SVG_SUN, etat, reduit } from "../state.js?v=24";
import { $, rgba } from "../utils.js?v=24";

/* ---------- Mode « Live » : fond animé sur canvas ---------- */
export const live = { actif: false, ctx: null, w: 0, h: 0, dpr: 1, nuit: false, raf: 0,
  etoiles: [], lucioles: [], pollen: [], filantes: [], prochaineFilante: 0 };

/* Pose html.nuit selon le thème effectif (clair/sombre), utilisé par le CSS du mode Live. */
export function majClasseNuit() {
  live.nuit = themeActuel() === "dark";
  document.documentElement.classList.toggle("nuit", live.nuit);
  const btnTheme = $("#btn-theme");
  if (btnTheme) {
    btnTheme.innerHTML = live.nuit ? SVG_SUN : SVG_MOON;
    btnTheme.title = live.nuit ? "Passer au thème clair" : "Passer au thème sombre";
  }
}

/* Nombre aléatoire entre min et max. */
export function hasard(min, max) { return min + Math.random() * (max - min); }

/* Dimensionne le canvas et crée les particules (étoiles, lucioles, pollen) selon la taille de l'écran. */
export function preparerLive() {
  const canvas = $("#live-canvas");
  if (!canvas) return;
  live.ctx = canvas.getContext("2d");
  live.dpr = Math.min(window.devicePixelRatio || 1, 2);
  live.w = innerWidth;
  live.h = innerHeight;
  canvas.width = live.w * live.dpr;
  canvas.height = live.h * live.dpr;
  live.ctx.setTransform(live.dpr, 0, 0, live.dpr, 0, 0);

  const aire = live.w * live.h;
  live.etoiles = Array.from({ length: Math.min(Math.round(aire / 2200), 800) }, () => ({
    x: Math.random() * live.w, y: Math.random() * live.h * 0.85,
    r: Math.random() < 0.08 ? hasard(1.2, 1.9) : hasard(0.3, 1.1),
    a: hasard(0.4, 1), v: hasard(1, 3.6), p: Math.random() * Math.PI * 2,
  }));
  // Vitesse de dérive liée à la taille : les grosses étoiles (proches) vont plus vite (parallaxe)
  for (const e of live.etoiles) e.vx = 0.06 + e.r * hasard(0.12, 0.22);
  live.lucioles = Array.from({ length: 16 }, () => ({
    x: Math.random() * live.w, y: hasard(0.68, 0.96) * live.h,
    p: Math.random() * Math.PI * 2, v: hasard(0.25, 0.6), r: hasard(1.4, 2.6),
  }));
  live.pollen = Array.from({ length: Math.min(Math.round(aire / 30000), 60) }, () => ({
    x: Math.random() * live.w, y: Math.random() * live.h,
    r: hasard(1.2, 3.4), vy: hasard(0.12, 0.35), p: Math.random() * Math.PI * 2, a: hasard(0.25, 0.65),
  }));
  live.prochaineFilante = performance.now() + hasard(1500, 4000);
}

/* Dessine une image du fond : nuit étoilée avec étoiles filantes et lucioles, ou pollen en journée. */
export function dessinerLive(t) {
  const { ctx, w, h } = live;
  ctx.clearRect(0, 0, w, h);
  const s = t / 1000;

  if (live.nuit) {
    // Étoiles : scintillement + lente dérive
    for (const e of live.etoiles) {
      if (!reduit) {
        e.x -= e.vx; e.y += e.vx * 0.22;
        if (e.x < -4) e.x = w + 4;
        if (e.y > h * 0.9) e.y = -4;
      }
      const alpha = e.a * (0.15 + 0.85 * (0.5 + 0.5 * Math.sin(s * e.v + e.p)));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = "#eef6ea";
      ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2); ctx.fill();
      if (e.r > 1.2) { // halo des étoiles brillantes
        ctx.globalAlpha = alpha * 0.25;
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 3, 0, Math.PI * 2); ctx.fill();
        if (alpha > 0.75) { // éclat en croix au pic du scintillement
          const l = e.r * 6 * (alpha - 0.6) / 0.4;
          ctx.globalAlpha = (alpha - 0.75) * 2.4;
          ctx.strokeStyle = "#eef6ea"; ctx.lineWidth = 0.8;
          ctx.beginPath(); ctx.moveTo(e.x - l, e.y); ctx.lineTo(e.x + l, e.y); ctx.moveTo(e.x, e.y - l); ctx.lineTo(e.x, e.y + l); ctx.stroke();
        }
      }
    }
    // Étoiles filantes : fréquentes, parfois deux en même temps
    if (!reduit) {
      if (live.filantes.length < 2 && t > live.prochaineFilante) {
        const v = hasard(7, 12);
        live.filantes.push({ x: hasard(w * 0.25, w * 1.1), y: hasard(-30, h * 0.35), vx: -v, vy: v * hasard(0.3, 0.5), vie: 0, duree: hasard(50, 85) });
        live.prochaineFilante = t + hasard(1200, 3500);
      }
      for (const f of live.filantes) {
        f.x += f.vx; f.y += f.vy; f.vie++;
        const fondu = Math.max(0, Math.min(1, f.vie / 8) * (1 - f.vie / f.duree));
        const qx = f.x - f.vx * 18, qy = f.y - f.vy * 18;
        const g = ctx.createLinearGradient(f.x, f.y, qx, qy);
        g.addColorStop(0, `rgba(240, 250, 235, ${fondu})`);
        g.addColorStop(0.3, `rgba(181, 217, 154, ${fondu * 0.5})`);
        g.addColorStop(1, "rgba(181, 217, 154, 0)");
        ctx.globalAlpha = 1;
        ctx.strokeStyle = g; ctx.lineWidth = 2.2; ctx.lineCap = "round";
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(qx, qy); ctx.stroke();
        ctx.fillStyle = `rgba(255, 255, 255, ${fondu})`;
        ctx.beginPath(); ctx.arc(f.x, f.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      live.filantes = live.filantes.filter((f) => f.vie < f.duree && f.x > -300 && f.y < h + 50);
    }
    // Lucioles près des collines
    for (const l of live.lucioles) {
      const x = l.x + Math.sin(s * l.v + l.p) * 40;
      const y = l.y + Math.cos(s * l.v * 1.3 + l.p) * 18;
      const alpha = 0.35 + 0.65 * Math.max(0, Math.sin(s * 1.6 + l.p));
      const g = ctx.createRadialGradient(x, y, 0, x, y, l.r * 6);
      g.addColorStop(0, `rgba(232, 245, 155, ${alpha})`);
      g.addColorStop(1, "rgba(232, 245, 155, 0)");
      ctx.globalAlpha = 1; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, l.r * 6, 0, Math.PI * 2); ctx.fill();
    }
  } else {
    // Jour : pollen / graines qui flottent vers le haut
    for (const p of live.pollen) {
      if (!reduit) { p.y -= p.vy; if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; } }
      const x = p.x + Math.sin(s * 0.6 + p.p) * 24;
      const g = ctx.createRadialGradient(x, p.y, 0, x, p.y, p.r * 3);
      g.addColorStop(0, `rgba(255, 255, 255, ${p.a})`);
      g.addColorStop(1, "rgba(255, 255, 255, 0)");
      ctx.globalAlpha = 1; ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, p.y, p.r * 3, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

/* Boucle d'animation : s'arrête quand le mode Live est coupé ou que l'onglet est masqué. */
export function boucleLive(t) {
  if (!live.actif || document.hidden) { live.raf = 0; return; }
  dessinerLive(t);
  live.raf = reduit ? 0 : requestAnimationFrame(boucleLive);
}

/* Relance la boucle (retour sur l'onglet, activation du mode Live). */
export function relancerLive() {
  if (live.actif && !live.raf) live.raf = requestAnimationFrame(boucleLive);
}

/* Active ou coupe le mode Live (fond animé + effet verre) ; `memoriser` le garde pour la prochaine visite. */
export function basculerLive(actif, memoriser = true) {
  live.actif = actif;
  document.documentElement.classList.toggle("live", actif);
  const b = $("#btn-live");
  b.setAttribute("aria-pressed", String(actif));
  b.title = actif ? "Désactiver le fond animé" : "Fond animé et effet verre";
  if (memoriser) { try { localStorage.setItem("ecocampus-live", actif ? "1" : "0"); } catch (e) { /* stockage indisponible */ } }
  if (actif) {
    if (!live.ctx) preparerLive();
    relancerLive();
  }
  if (etat.mesures.length) rendre(); // les grilles des graphiques suivent le mode verre
}

/* Thème effectif : celui choisi par l'utilisateur, sinon celui du système. */
export function themeActuel() {
  const force = document.documentElement.dataset.theme;
  if (force) return force;
  return matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/* Change de thème, le mémorise et redessine les graphiques (ils lisent les couleurs CSS). */
export function appliquerTheme(theme) {
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("ecocampus-theme", theme); } catch (e) { /* stockage indisponible */ }
  majClasseNuit();
  if (etat.mesures.length) rendre(); // les graphiques relisent les couleurs CSS
}
