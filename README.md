# EcoCampus

Équipe DSI21 Folk Valley - Atelier Mini-Projet.
Suivi de la consommation (électricité, eau, chauffage) des bâtiments du campus :
un **module C** traite les mesures et génère des fichiers JSON, un **module Web** les affiche dans un site de sept pages.

**Site en ligne (GitHub Pages) :** https://mohamedaminebenmasseoud.github.io/EcoCampus/

## Aperçus de l'interface

| Tableau de bord (Clair) | Tableau de bord (Sombre + Mode Live) |
|---|---|
| ![Tableau de bord clair](portfolio-screenshots/01-dashboard-light.png) | ![Tableau de bord sombre live](portfolio-screenshots/04-dashboard-dark-live.png) |

| Consommation | Bâtiments & Carte de chaleur |
|---|---|
| ![Consommation](portfolio-screenshots/06-consommation.png) | ![Bâtiments et carte de chaleur](portfolio-screenshots/09-batiments-heatmap-full.png) |

| Analyses & Projection | Alertes |
|---|---|
| ![Analyses et projection](portfolio-screenshots/11-analyses-full.png) | ![Alertes](portfolio-screenshots/12-alertes.png) |

| Mesures | Rapport PDF |
|---|---|
| ![Mesures](portfolio-screenshots/13-mesures.png) | ![Rapport PDF](portfolio-screenshots/14-rapport.png) |

<details>
<summary>Voir toutes les captures (vue complète, thème sombre, vue bâtiments et mobile)</summary>

| Vue | Aperçu |
|---|---|
| Tableau de bord — Page complète | ![Tableau de bord complet](portfolio-screenshots/02-dashboard-full.png) |
| Tableau de bord — Thème sombre | ![Tableau de bord sombre](portfolio-screenshots/03-dashboard-dark.png) |
| Tableau de bord — Mobile (390×844) | ![Tableau de bord mobile](portfolio-screenshots/05-dashboard-mobile.png) |
| Consommation — Page complète | ![Consommation complète](portfolio-screenshots/07-consommation-full.png) |
| Bâtiments — Cartes | ![Bâtiments](portfolio-screenshots/08-batiments.png) |
| Analyses — Comparaison de périodes | ![Analyses](portfolio-screenshots/10-analyses.png) |

</details>

## Arborescence
```
EcoCampus_FolkValley/
├── README.md                          Présentation et guide d'exécution
├── docs/                              Dossier des livrables
│   ├── FICHE_ANALYSE_ECOCAMPUS.md     Phase 1 : analyse des besoins et spécifications
│   ├── CAHIER_DE_RECETTE.md           Cahier de recette : 41 cas de test (module C et module Web)
│   ├── TESTS_RESPONSIVE.md            Tests multi-résolutions (320 px à 1920 px)
│   ├── DEMO_ET_ARCHITECTURE.md        Architecture, scénario de démonstration, contrôles qualité
│   └── RAPPORT_MODIFICATIONS_2026-11-11.md  Modifications du 11/11/2026 (remarques de l'enseignante)
├── module_c/                          Phase 2 : traitement des données en C99
│   ├── main.c                         Programme principal (menu console interactif)
│   ├── gestion.h / gestion.c          Structures de données, algorithmes et exports JSON
│   ├── measures_in.csv                Jeu de données de référence (140 mesures, 48 anomalies, août-sept. 2025 et 2026)
│   └── ecocampus.exe                  Exécutable Windows prêt à l'emploi (GCC C99)
└── web/                               Phase 3 : interface et visualisation responsive
    ├── index.html                     Tableau de bord (une carte par ressource, score éco par ressource, objectif, alertes)
    ├── pages/                         Les autres pages (chargées sans rechargement par le menu)
    │   ├── consommation.html          Synthèse par ressource, répartition, consommation journalière
    │   ├── alertes.html               Toutes les alertes et recommandations
    │   ├── batiments.html             Cartes par bâtiment et carte de chaleur (une ressource à la fois)
    │   ├── mesures.html               Tableau complet (avec moyenne mobile et tendance) et export CSV
    │   ├── analyses.html              Comparaison de deux mois ou années, évolution d'une série et projection
    │   └── rapport.html               Rapport de situation (téléchargement PDF)
    ├── css/style.css                  Feuille de styles responsive (variables CSS, flex, grid)
    ├── js/                            JavaScript natif en modules ES (sans framework ni outil de build)
    │   ├── main.js                    Point d'entrée : initialisation globale
    │   ├── state.js, utils.js         Configuration et état partagé, utilitaires et formats
    │   ├── data.js, filters.js        Chargement et validation des JSON, filtres
    │   ├── calculs.js                 Moyenne mobile (mêmes règles que le C), comparaison de périodes, régression
    │   ├── page.js, nav.js            Rendu d'une page et navigation sans rechargement
    │   ├── charts.js, blocks.js       Graphiques et blocs partagés entre plusieurs pages
    │   ├── ui.js                      Compteurs animés, notifications, écran de chargement
    │   ├── components/                Listes et calendrier personnalisés, thème et fond Live, PDF
    │   └── views/                     Une vue par page : render() et init()
    └── data/                          Données exportées par le module C
        ├── data.json                  Mesures et alertes (option 8 du C)
        └── tendances.json             Moyennes mobiles et tendances (option 10 du C)
```
Le module C écrit directement ses fichiers JSON dans `web/data/`, où le site les lit avec l'API standard `fetch()`.

## Module C

### Fichiers
- `gestion.h` / `gestion.c` : structures (`Mesure`, `StatBatiment`) et fonctions (chargement CSV strict, ajout, recherche, suppression, tri, statistiques, détection d'anomalies, exports JSON sécurisés)
- `main.c` : programme principal (menu console) ; le dossier de sortie est défini par `DOSSIER_WEB` (`../web/data/`)

### Prérequis
- Système d'exploitation : Windows (ou Linux/macOS avec GCC standard)
- Compilateur : GCC avec support C99 ou supérieur (`gcc --version`)
- Python 3 (`python -m http.server`) ou extension VS Code **Live Server** pour le Web

### Compilation (dans le dossier `module_c`)
```powershell
cd module_c
gcc -std=c99 -Wall -Wextra -Wpedantic -o ecocampus.exe main.c gestion.c
```
*Compilation vérifiée : 0 erreur, 0 avertissement (`-Wall -Wextra -Wpedantic`).*

### Exécution (dans le dossier `module_c`)
```powershell
.\ecocampus.exe                                        # measures_in.csv -> ../web/data/data.json
.\ecocampus.exe measures_in.csv ../web/data/data.json  # avec chemins explicites
```
Le programme doit être lancé depuis `module_c/` : le CSV y est lu et les JSON sont écrits dans `../web/data/`.

**Important :** `data.json` est régénéré lorsqu'on choisit l'option **8** du menu (puis 0 pour quitter).

Au lancement, le programme charge le CSV, détecte les anomalies et affiche les mesures pour vérification. Un menu console permet ensuite :
1. Afficher les mesures
2. Ajouter une mesure (avec validation stricte des dates, ressources, seuils > 0 et nombres finis)
3. Rechercher par bâtiment
4. Rechercher par ressource
5. Supprimer une mesure (par son numéro)
6. Trier les mesures (valeur ou date, croissant ou décroissant)
7. Afficher les statistiques de consommation par bâtiment
8. Exporter les données vers JSON (`web/data/data.json`)
9. Afficher les tendances par moyenne mobile
10. Exporter les tendances vers JSON (`web/data/tendances.json`)
0. Quitter

## Format d'entrée (measures_in.csv)
Fichier texte au format CSV avec une ligne d'en-tête et 5 colonnes strictement séparées par des virgules :
```csv
batiment,ressource,valeur,seuil,date
Bibliotheque,electricite,161.5,120.0,2026-09-20
```
- **batiment** : chaîne de caractères sans virgule (ex. `Bibliotheque`, `Laboratoire`, `Administration`, `Residence`).
- **ressource** : chaîne obligatoire parmi `electricite`, `eau`, `chauffage`.
- **valeur** : nombre flottant fini supérieur ou égal à 0.0 (les valeurs négatives, `nan` et `inf` sont rejetées).
- **seuil** : nombre flottant fini strictement supérieur à 0.0 (les seuils <= 0.0, `nan` et `inf` sont rejetés).
- **date** : format strict `AAAA-MM-JJ` valide selon le calendrier grégorien (années bissextiles gérées).

Toute ligne incomplète, corrompue ou avec champs superflus est ignorée avec un avertissement sur stderr.

## Format de sortie (data.json)
Tableau JSON conforme au standard RFC 8259 :

| Champ | Type | Description |
|---|---|---|
| `batiment` | String | Nom du bâtiment |
| `ressource` | String | `electricite` / `eau` / `chauffage` |
| `valeur` | Float | Quantité mesurée (nombre fini >= 0) |
| `seuil` | Float | Seuil de référence (nombre fini > 0) |
| `date` | String | Date du relevé (`AAAA-MM-JJ`) |
| `alerte` | Boolean | `true` si `valeur > seuil`, sinon `false` |

## Module Web

### Pages
| Page | Fichier | Contenu |
|---|---|---|
| Tableau de bord | `index.html` | Une carte par ressource (charge / seuil, dépassements, pic), charge par rapport au seuil, répartition par bâtiment, score éco par ressource, objectif de réduction, alertes récentes, recommandations |
| Consommation | `pages/consommation.html` | Synthèse par ressource, charge par rapport au seuil, répartition par bâtiment, consommation journalière |
| Alertes | `pages/alertes.html` | Alertes par gravité, liste complète des alertes et des recommandations |
| Bâtiments | `pages/batiments.html` | Cartes par bâtiment (dernière mesure de chaque ressource), carte de chaleur bâtiment × jour pour une ressource à la fois |
| Mesures | `pages/mesures.html` | Tableau trié (valeur, moyenne mobile, seuil, charge, tendance, statut), export CSV |
| Analyses | `pages/analyses.html` | Comparaison de deux mois ou de deux années (un panneau par ressource), évolution d'une série et projection |
| Rapport | `pages/rapport.html` | Une carte par ressource, synthèse par bâtiment et par ressource, tendances, téléchargement du rapport en PDF |

**Règle de présentation :** l'eau, l'électricité et le chauffage ne sont jamais additionnés ni moyennés ensemble. Chaque indicateur, graphique, score ou tableau est donné ressource par ressource (unités différentes : kWh, m³).

Fonctions communes : filtres par bâtiment, ressource et période (et par statut sur la page Mesures) ; thème clair / sombre mémorisé ; mode Live (fond animé et effet verre) ; listes déroulantes et calendriers personnalisés utilisables au clavier ; menu latéral repliable ; pastille d'alertes du menu qui disparaît une fois la page Alertes consultée.

Fonctions avancées :
- **Comparaison de deux périodes** (deux mois ou deux années au choix ; par défaut, le dernier mois comparé au même mois de l'année précédente) : moyenne des mesures de chaque bâtiment et variation en %, dans un panneau par ressource (couleur et échelle propres) ;
- **Graphique de série** (valeur, moyenne mobile, projection linéaire sur 3 jours d'après les mesures des 30 derniers jours) ;
- **Score éco par ressource** (part des mesures sous leur seuil), **objectif de réduction** (−5 à −20 %), **carte de chaleur** ;
- **Rapport PDF** téléchargé directement, dessiné à partir des données avec jsPDF (sans boîte d'impression).

### Organisation du code
- **Navigation sans rechargement** : un clic dans le menu récupère la page demandée et ne remplace que le contenu de `<main>` (`fetch` + `history.pushState`) ; le menu, le fond et les données restent en place. Chaque page reste aussi utilisable ouverte seule.
- **Chemins** : chaque page déclare `<base href>` vers la racine de `web/` ; tous les chemins (`css/`, `js/`, `data/`, `pages/`) s'écrivent depuis cette racine, que la page soit dans `web/` ou dans `web/pages/`.
- **Modules ES** : le JavaScript est découpé en modules (`web/js/`, sans framework ni outil de build). Chaque page déclare sa vue (`<main data-vue="…">`) ; le module correspondant de `js/views/` en gère l'affichage (`render()`) et les écouteurs (`init()`).

### Lancement du serveur Web local
Les modules JavaScript et la lecture des JSON par `fetch()` exigent que le dossier `web/` soit servi par un serveur HTTP local (une page ouverte directement depuis le disque en `file://` ne fonctionne pas) :

**Option 1 — Python (recommandé en ligne de commande) :**
```powershell
cd web
python -m http.server 8000
```
Puis ouvrir dans un navigateur : `http://localhost:8000`

**Option 2 — VS Code Live Server :**
- Clic droit sur `web/index.html` → **Open with Live Server** (port 5500 par défaut).

### Mise à jour des données
1. Dans `module_c/`, exécuter `.\ecocampus.exe` puis sélectionner l'option **8** (et **10** pour les tendances).
2. Dans le site, cliquer sur le bouton d'actualisation ↻ ou recharger la page (`F5`). Après une mise à jour du code, utiliser `Ctrl+F5` pour éviter les fichiers en cache.

## Documents de conception, recette et démonstration

Les livrables sont dans le dossier `docs/` :

1. [Fiche d'analyse du projet](docs/FICHE_ANALYSE_ECOCAMPUS.md) : besoins, acteurs, fonctionnalités C / Web, contraintes et critères d'acceptation (phase 1), avec les évolutions ajoutées depuis.
2. [Cahier de recette](docs/CAHIER_DE_RECETTE.md) : 41 cas de test (validation C, intégrité JSON, cohérence C ↔ Web, fonctionnalités Web).
3. [Tests responsive](docs/TESTS_RESPONSIVE.md) : protocole et résultats multi-résolutions (320 px à 1920 px).
4. [Architecture, démo et contrôles qualité](docs/DEMO_ET_ARCHITECTURE.md) : schéma C → JSON → Web, règles de calcul communes, scénario de démonstration, accessibilité.
5. [Rapport des modifications du 11/11/2026](docs/RAPPORT_MODIFICATIONS_2026-11-11.md) : changements faits suite aux remarques de l'enseignante.

Livrables de la phase 4 (soutenance), dans le dossier `livrables/` :
- [EcoCampus_Soutenance.pptx](livrables/EcoCampus_Soutenance.pptx) : support de présentation (7 diapositives, notes de l'orateur).
- [EcoCampus_Rapport.docx](livrables/EcoCampus_Rapport.docx) et sa version [PDF](livrables/EcoCampus_Rapport.pdf) : rapport de projet (avec une synthèse de la recette).
- [EcoCampus_Cahier_de_recette.docx](livrables/EcoCampus_Cahier_de_recette.docx) et sa version [PDF](livrables/EcoCampus_Cahier_de_recette.pdf) : cahier de recette complet (41 cas de test).

## Limites connues et perspectives

- **Architecture découplée par fichiers** : le module C et le module Web communiquent par des fichiers JSON et non par une API en continu. Il faut relancer l'export C pour voir de nouvelles mesures dans le Web.
- **Stockage en mémoire vive** : le module C charge les mesures dans un tableau statique de taille fixe (`MAX_MESURES = 500`). Les ajouts et suppressions faits dans le menu sont exportés dans le JSON mais ne réécrivent pas le CSV source.
- **Dépendances CDN** : Chart.js (graphiques) et jsPDF (rapport PDF) sont chargés depuis un CDN. Une connexion Internet est requise pour les graphiques et le PDF ; les tableaux et indicateurs restent utilisables hors ligne.
- **Statistiques C toutes ressources confondues** : l'option 7 du module C calcule encore les totaux et moyennes par bâtiment en additionnant électricité, eau et chauffage (unités différentes). Le module Web, lui, sépare toujours les ressources. À aligner si l'on applique la même règle au module C.
