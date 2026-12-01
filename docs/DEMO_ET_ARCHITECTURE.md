# EcoCampus - Architecture, scénario de démonstration et contrôles qualité

## 1. Architecture

```
  measures_in.csv                         (mesures brutes : batiment,ressource,valeur,seuil,date)
        |
        v
  +---------------------------+
  |  Module C  (ecocampus.exe) |   validation, alertes, tri, statistiques,
  |  main.c + gestion.c        |   moyennes mobiles
  +---------------------------+
        |  écrit 2 fichiers JSON
        v
  web/data/data.json   web/data/tendances.json
        |
        |  fetch()  (serveur HTTP local)
        v
  +-----------------------------------------------------------------------+
  |  Module Web  (HTML / CSS / JS, Chart.js, sans framework)               |
  |                                                                       |
  |  Tableau de bord - Consommation - Alertes - Bâtiments - Mesures        |
  |  Analyses - Rapport                                                    |
  |                                                                       |
  |  index.html + pages/*.html : un clic dans le menu remplace seulement   |
  |  <main> (fetch + history.pushState), les données restent en mémoire.   |
  |                                                                       |
  |  js/ : modules ES. main.js démarre ; page.js appelle la vue de la      |
  |  page (<main data-vue>) dans js/views/ : render() et init().           |
  |                                                                       |
  |  Les règles de calcul (alerte, moyenne mobile, tendance) sont les     |
  |  mêmes en C et en JavaScript (vérifié : recette, cas 29 et 31).       |
  +-----------------------------------------------------------------------+
```

Règles communes C / Web (mêmes résultats, vérifiés dans la recette, cas 29 et 31) :

| Règle | Valeur |
|---|---|
| Alerte | `valeur > seuil` |
| Alerte critique (Web) | `valeur > 120 % du seuil` |
| Moyenne mobile | moyenne des 3 dernières mesures d'une série (bâtiment + ressource) |
| Tendance | `hausse` / `baisse` si la moyenne mobile varie de plus de 2 % par rapport à la précédente, sinon `stable` |
| Comparaison (Web) | moyenne des mesures de chaque série sur chaque période (mois ou année) ; `% = (v2 - v1) / v1 × 100` |
| Validation | 5 champs, ressource connue, valeur ≥ 0 et finie, seuil > 0, date réelle (années bissextiles) |

## 2. Scénario de démonstration (4 à 5 minutes)

1. **Le C produit les données.** Dans `module_c/`, lancer `.\ecocampus.exe` et choisir les options 8 et 10. Montrer que les deux JSON sont écrits dans `web/data/`.
2. **Tableau de bord.** Ouvrir le site : une carte par ressource apparaît, son pourcentage compte jusqu'à sa valeur et sa jauge se remplit (vert sous 90 %, ambre de 90 à 100 %, rouge au-delà). Montrer le score éco par ressource et l'objectif de réduction, puis le thème sombre et le mode Live. Souligner la règle : aucune donnée n'additionne eau, électricité et chauffage.
3. **Navigation sans rechargement.** Cliquer sur Alertes (la pastille rouge du menu disparaît, alertes consultées), Bâtiments, Mesures (colonnes moyenne mobile et tendance) : le menu et le fond ne bougent pas, seule la zone centrale change.
4. **Bâtiments.** Montrer les cartes des bâtiments, puis la carte de chaleur (où et quand les seuils sont dépassés) en passant d'une ressource à l'autre.
5. **Analyses.**
   - Comparaison de deux périodes : par défaut septembre 2025 → septembre 2026 (2 hausses en rouge, dont Laboratoire eau +24,6 %, 13 baisses en vert) ; basculer sur **Année** (2025 → 2026), puis choisir août 2026 → septembre 2026 pour montrer la reprise du chauffage.
   - Graphique de série : choisir « Laboratoire · Eau » (fuite probable, au-dessus du seuil depuis un an) et lire la projection.
6. **Rapport.** Ouvrir la page Rapport, cliquer sur « Télécharger le rapport (PDF) » : le PDF est dessiné à partir des données (jsPDF, chargé au clic depuis un CDN, connexion internet requise) et enregistré directement, sans boîte d'impression et sans que la page affichée change.

Phrase de conclusion : « Le C fait le traitement et produit les fichiers ; le Web les présente et permet de les explorer, ressource par ressource. »

## 3. Contrôles qualité

Contrôles faits pendant le développement (navigateur Chrome sans interface, voir cas 28 à 38 du cahier de recette) :
- les sept pages se chargent sans erreur dans la console, ouvertes directement ou par le menu ;
- la navigation sans rechargement met à jour l'adresse, le titre et le lien actif, entre `web/` et `web/pages/`, y compris avec le bouton Précédent ;
- les 21 modules JavaScript passent un contrôle de syntaxe et de liaison des imports ;
- les filtres, listes déroulantes et calendriers personnalisés appliquent bien leurs valeurs ;
- aucune des sept pages ne déborde horizontalement à 320, 375, 430 et 768 px de large (contrôle du 11/11/2026).

Mesures d'accessibilité en place :
- lien d'évitement « Aller au contenu », `aria-current="page"` sur le lien actif ;
- listes déroulantes et calendriers : ce sont des boutons utilisables au clavier (Tab, Entrée, flèches haut et bas, Échap) avec un nom accessible `libellé : valeur` ;
- statuts toujours doublés d'une icône et d'un texte (jamais la couleur seule), tableaux avec `caption` et `scope` ;
- animations désactivées si le système demande « réduire les animations ».

**À contrôler à la main avant la soutenance** (non vérifié automatiquement) :
- lecture visuelle du PDF téléchargé (génération vérifiée : 4 pages A4, contenu relu dans le fichier) ;
- confort d'usage sur un vrai téléphone (le débordement est contrôlé automatiquement, pas le ressenti tactile), en particulier la carte de chaleur (défilement horizontal) et les calendriers ;
- lecteur d'écran (NVDA) sur les listes déroulantes personnalisées.
