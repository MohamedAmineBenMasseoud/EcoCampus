/* Configuration et état partagé de l'application. */

/* ---------- Configuration ---------- */
export const FICHIERS = {
  data: "data/data.json",
  tendances: "data/tendances.json",
};

/* Ressources suivies, avec leur libellé et leur unité. */
export const RESSOURCES = ["electricite", "eau", "chauffage"];

export const LIBELLES = { electricite: "Électricité", eau: "Eau", chauffage: "Chauffage" };

export const UNITES = { electricite: "kWh", eau: "m³", chauffage: "kWh" };

/* Icônes SVG Reicon (https://reicon.dev/icons) */
export const ICONES_REICON = {
  electricite: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="m9.667 21.667l2.666-9.334H5.955a.666.666 0 0 1-.626-.896l3.178-8.666a.67.67 0 0 1 .625-.438h5.56c.47 0 .79.471.621.908l-1.98 5.092h5c.55 0 .863.627.533 1.067z"/></svg>',
  eau: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M11.113 1.62a1.246 1.246 0 0 1 1.774 0c1.913 1.935 3.745 3.943 5.1 6.056c1.357 2.117 2.263 4.383 2.263 6.824c0 4.281-3.297 8.25-8.25 8.25s-8.25-3.969-8.25-8.25c0-2.441.906-4.707 2.263-6.824c1.354-2.113 3.187-4.121 5.1-6.055M12 2.858c-1.828 1.858-3.498 3.716-4.724 5.629C6.012 10.456 5.25 12.44 5.25 14.5c0 3.532 2.703 6.75 6.75 6.75s6.75-3.218 6.75-6.75c0-2.059-.762-4.043-2.026-6.014C15.498 6.573 13.827 4.715 12 2.857" clip-rule="evenodd"/></svg>',
  chauffage: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12.48 2.76c.752-.451 1.728-.473 2.562.13c2.66 1.924 5.708 5.355 5.708 10.221c0 3.807-1.635 6.254-3.718 7.724c-1.279.903-2.709 1.426-3.999 1.69a4.1 4.1 0 0 1-1.3.225q-.154 0-.327-.013a9 9 0 0 1-.473.013c-1.46 0-3.62-.484-5.429-1.944c-1.841-1.486-3.254-3.929-3.254-7.695c0-3.077 1.625-5.146 3.155-6.313a1.81 1.81 0 0 1 2.004-.164c.584.319.993.934 1.067 1.656l.086.837c.033.322.198.59.37.72a.37.37 0 0 0 .19.083c.036.003.094-.002.179-.057c.653-.425 1.149-1.188 1.482-2.086c.33-.89.467-1.82.467-2.454V5.01c0-.973.494-1.807 1.23-2.25m.151 18.317a10 10 0 0 1-1.204.157c-.484-.05-1.093-.214-1.603-.564c-.585-.4-1.074-1.064-1.074-2.226c0-1.402.868-2.467 1.79-3.149l.004.038v.011c0 .228 0 .573.043.931c.043.357.134.795.36 1.18c.158.269.4.496.729.593c.323.095.63.035.87-.078c.457-.215.783-.665.92-1.14c.412.336.784.86.784 1.615c0 1.203-.447 1.87-.938 2.254c-.214.168-.45.291-.68.378m2.887-1.055q.331-.189.65-.412c1.695-1.197 3.082-3.194 3.082-6.499c0-4.187-2.622-7.223-5.087-9.006c-.325-.234-.65-.215-.91-.059c-.276.166-.503.507-.503.964v.323c0 .809-.167 1.916-.56 2.976c-.391 1.052-1.04 2.151-2.072 2.822c-.734.477-1.526.34-2.091-.088c-.534-.403-.886-1.064-.957-1.763l-.086-.838c-.026-.252-.162-.42-.294-.491c-.112-.061-.234-.068-.375.04c-1.267.967-2.565 2.634-2.565 5.12c0 3.345 1.232 5.346 2.696 6.528c.397.32.817.584 1.241.8c-.273-.55-.437-1.21-.437-1.994c0-2.104 1.32-3.573 2.448-4.393a1.43 1.43 0 0 1 1.6-.076c.454.274.746.783.746 1.357c0 .235 0 .5.032.764q.008.064.018.124c.16-.369.454-.654.803-.806c.418-.18.95-.177 1.394.157c.7.526 1.459 1.47 1.459 2.873c0 .593-.084 1.118-.232 1.578\" clip-rule=\"evenodd\"/></svg>',
  alert: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="currentColor"><path d="M12 7.25a.75.75 0 0 1 .75.75v5a.75.75 0 0 1-1.5 0V8a.75.75 0 0 1 .75-.75M12 17a1 1 0 1 0 0-2a1 1 0 0 0 0 2"/><path fill-rule="evenodd" d="M8.294 4.476C9.366 3.115 10.502 2.25 12 2.25s2.634.865 3.706 2.226c1.054 1.34 2.17 3.32 3.6 5.855l.436.772c1.181 2.095 2.115 3.75 2.605 5.077c.5 1.358.62 2.59-.138 3.677c-.735 1.055-1.962 1.486-3.51 1.69c-1.541.203-3.615.203-6.274.203h-.85c-2.66 0-4.733 0-6.274-.203c-1.548-.204-2.775-.635-3.51-1.69c-.758-1.087-.639-2.32-.138-3.677c.49-1.328 1.424-2.982 2.605-5.077l.436-.772c1.429-2.535 2.546-4.516 3.6-5.855m1.179.928C8.499 6.641 7.437 8.52 5.965 11.13l-.364.645c-1.226 2.174-2.097 3.724-2.54 4.925c-.438 1.186-.378 1.814-.04 2.3c.361.516 1.038.87 2.476 1.06c1.432.188 3.406.19 6.14.19h.727c2.733 0 4.707-.002 6.14-.19c1.437-.19 2.114-.544 2.474-1.06c.339-.486.4-1.114-.038-2.3c-.444-1.201-1.315-2.751-2.541-4.925l-.364-.645c-1.472-2.61-2.534-4.489-3.508-5.726C13.562 4.18 12.813 3.75 12 3.75s-1.562.429-2.527 1.654" clip-rule="evenodd"/></g></svg>',
  trend: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="m16.5 9.5l-4.2 4.2l-1.6-2.4l-3.2 3.2"/><path d="M14.5 9.5h2v2"/><path d="M9 22h6c5 0 7-2 7-7V9c0-5-2-7-7-7H9C4 2 2 4 2 9v6c0 5 2 7 7 7"/></g></svg>',
  search: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M11 20a9 9 0 1 0 0-18a9 9 0 0 0 0 18m7.93.69c.53 1.6 1.74 1.76 2.67.36c.85-1.28.29-2.33-1.25-2.33c-1.14-.01-1.78.88-1.42 1.97"/></svg>',
};

/* Icône de chaque ressource. */
export const ICONES = {
  electricite: ICONES_REICON.electricite,
  eau: ICONES_REICON.eau,
  chauffage: ICONES_REICON.chauffage,
};

/* Icônes du bouton de thème (soleil en mode sombre, lune en mode clair). */
export const SVG_SUN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M12 1.25a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0V2a.75.75 0 0 1 .75-.75M4.399 4.399a.75.75 0 0 1 1.06 0l.393.392a.75.75 0 0 1-1.06 1.061l-.393-.393a.75.75 0 0 1 0-1.06m15.202 0a.75.75 0 0 1 0 1.06l-.393.393a.75.75 0 0 1-1.06-1.06l.393-.393a.75.75 0 0 1 1.06 0M12 6.75a5.25 5.25 0 1 0 0 10.5a5.25 5.25 0 0 0 0-10.5M5.25 12a6.75 6.75 0 1 1 13.5 0a6.75 6.75 0 0 1-13.5 0m-4 0a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5H2a.75.75 0 0 1-.75-.75m19 0a.75.75 0 0 1 .75-.75h1a.75.75 0 0 1 0 1.5h-1a.75.75 0 0 1-.75-.75m-2.102 6.148a.75.75 0 0 1 1.06 0l.393.393a.75.75 0 1 1-1.06 1.06l-.393-.393a.75.75 0 0 1 0-1.06m-12.296 0a.75.75 0 0 1 0 1.06l-.393.393a.75.75 0 1 1-1.06-1.06l.392-.393a.75.75 0 0 1 1.061 0M12 20.25a.75.75 0 0 1 .75.75v1a.75.75 0 0 1-1.5 0v-1a.75.75 0 0 1 .75-.75\" clip-rule=\"evenodd\"/></svg>';

export const SVG_MOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M11.017 2.802a9.25 9.25 0 1 0 10.181 10.181A7.25 7.25 0 1 1 11.017 2.802M1.25 12C1.25 6.063 6.063 1.25 12 1.25c.717 0 1.075.571 1.137 1.026c.059.438-.103.995-.606 1.299a5.75 5.75 0 1 0 7.894 7.894c.304-.503.861-.665 1.299-.606c.455.062 1.026.42 1.026 1.137c0 5.937-4.813 10.75-10.75 10.75S1.25 17.937 1.25 12\" clip-rule=\"evenodd\"/></svg>';

export const SEUIL_CRITIQUE = 1.2;  // valeur > 120 % du seuil => alerte critique

export const SEUIL_VIGILANCE = 0.9; // 90 % à 100 % du seuil => marge faible

/* ==========================================================================
   Calculs refaits côté navigateur, avec les mêmes règles que le module C
   (gestion.c : calculer_tendances)
   ========================================================================== */
export const FENETRE_TENDANCE = 3;   // taille de la moyenne mobile (FENETRE_TENDANCE du C)

export const SEUIL_TENDANCE = 0.02;  // ±2 % entre deux moyennes mobiles successives

/* ---------- État de l'application ---------- */
export const etat = {
  mesures: [],        // data.json validé
  tendances: null,    // tendances.json (null si absent)
  pasComparaison: "mois", // comparaison de deux périodes : "mois" ou "annee"
  filtres: { batiment: "", ressource: "", du: "", au: "", statut: "" },
  tri: { cle: "date", sens: "desc" },
  ressourceRepartition: "electricite",
  ressourceJour: "electricite",
  ressourceHeatmap: "electricite",
  graphiques: {},
};

/* Animations : désactivées si l utilisateur a choisi « réduire les animations » */
export const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
