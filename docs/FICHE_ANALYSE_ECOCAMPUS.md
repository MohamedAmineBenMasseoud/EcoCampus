# Fiche d'Analyse Synthétique — Projet EcoCampus

**Atelier Mini-Projet DSI2 — Phase 1 (Analyse du besoin & Conception)**  
**Année Universitaire 2026 / 2027 — Enseignante : Mme Imene Jemmali**  
**Équipe de développement : Folk Valley (DSI21)**

---

## A. Présentation du Besoin & Problématique

### 1. Contexte
Dans le cadre de la transition écologique et de la maîtrise budgétaire, la direction d'un campus universitaire fictif souhaite optimiser l'utilisation de ses ressources énergétiques (électricité, eau, chauffage) réparties sur plusieurs bâtiments d'usages variés (Bibliothèque, Laboratoire, Résidence, Administration, Salles de cours).

### 2. Problématique
En l'absence de système de surveillance centralisé, les situations d'anomalies (surconsommations, fuites d'eau continues, veilles d'équipements non désactivées le week-end, surchauffe de locaux inoccupés) ne sont repérées qu'a posteriori lors de la réception des factures. Il est donc indispensable de concevoir un système automatisé capable d'ingérer les relevés, de confronter chaque valeur à son seuil de référence, et d'offrir une restitution visuelle instantanée aux gestionnaires.

### 3. Objectif général de la solution
Développer une application hybride associant :
- Un **module C** assurant le traitement natif, l'application d'algorithmes (tri, filtrage, statistiques) et la détection automatique d'anomalies.
- Un **module Web** servant de tableau de bord de visualisation interactif et responsive.
- Un **fichier d'échange structuré (JSON)** faisant office de passerelle simple et fiable entre les deux environnements sans recourir à un serveur applicatif lourd.

---

## B. Acteurs du Système

1. **Le Gestionnaire d'Énergie / Responsable Technique du Campus (Utilisateur final)** :
   - Consulte le tableau de bord pour superviser la consommation globale et par bâtiment.
   - Filtre les mesures par ressource, bâtiment, période ou niveau d'alerte.
   - Identifie immédiatement les anomalies (mises en évidence visuelle rouge).
   - Exporte les données filtrées au format CSV pour ses rapports d'activité.

2. **L'Équipe de Développement (Folk Valley)** :
   - Modélise les structures de données en C et implémente les algorithmes de traitement.
   - Définit et respecte le format d'échange JSON normalisé.
   - Intègre les composants d'interface Web (HTML5/CSS3/JavaScript).
   - Valide la chaîne de traitement de bout en bout via un cahier de recette rigoureux.

---

## C. Fonctionnalités du Module C

| Fonctionnalité prévue | Description & Rôle | Implémentée & Vérifiée |
|---|---|:---:|
| **Modélisation d'une mesure** | Structure `Mesure` (`batiment`, `ressource`, `valeur`, `seuil`, `date`, `alerte`). | ✅ Oui |
| **Chargement du CSV** | Fonction `charger_csv()` : lit `measures_in.csv`, valide le calendrier réel et ignore les lignes corrompues. | ✅ Oui |
| **Ajout d'une mesure** | Fonction `ajouter_mesure()` : insertion contrôlée d'une nouvelle mesure avec calcul automatique de l'alerte. | ✅ Oui |
| **Recherche multicritère** | Fonctions `rechercher_par_batiment()` et `rechercher_par_ressource()`. | ✅ Oui |
| **Suppression** | Fonction `supprimer_mesure()` : suppression par index avec décalage propre des cellules. | ✅ Oui |
| **Algorithme de tri** | Fonctions `trier_par_valeur()` et `trier_par_date()` via un tri à bulles (croissant/décroissant). | ✅ Oui |
| **Calcul des statistiques** | Fonction `calculer_stats()` : nombre, somme, moyenne, min et max par bâtiment. | ✅ Oui |
| **Détection des anomalies** | Fonction `detecter_anomalies()` : drapeau `alerte = (valeur > seuil)`. | ✅ Oui |
| **Exportation JSON** | Fonction `exporter_json()` : génération de `web/data/data.json` conforme à l'Annexe A. | ✅ Oui |
| **Bonus : Tendances mobiles** | Fonction `calculer_tendances()` : moyenne mobile sur 3 relevés et export dans `tendances.json`. | ✅ Oui |

---

## D. Fonctionnalités du Module Web

| Fonctionnalité prévue | Description & Rôle | Implémentée & Vérifiée |
|---|---|:---:|
| **Chargement dynamique** | Lecture asynchrone de `data.json` via `fetch()` au chargement et au rechargement. | ✅ Oui |
| **Indicateurs clés (KPIs)** | Une carte par ressource : charge moyenne / seuil, nombre de dépassements, pic. Aucun total mélangeant les ressources. | ✅ Oui |
| **Filtres interactifs** | Filtrage combiné par bâtiment, par ressource et par intervalle de dates ; filtre par statut (alerte/normal) sur la page Mesures. | ✅ Oui |
| **Recherche textuelle** | Prévue en phase 1, puis retirée le 11/11/2026 (jugée superflue : les filtres couvrent le besoin). | ➖ Retirée |
| **Mise en valeur visuelle** | Signalement visuel rouge/critique des dépassements de seuil et badges d'alerte. | ✅ Oui |
| **Graphiques de consommation** | Graphique d'évolution journalière et graphique de répartition par bâtiment (Chart.js via CDN). | ✅ Oui |
| **Cartes des bâtiments** | Vue synthétique par bâtiment avec état des 3 ressources et jauges visuelles. | ✅ Oui |
| **Tableau interactif** | Tri dynamique des colonnes par clic sur les en-têtes et export CSV côté client. | ✅ Oui |
| **Design Responsive** | Adaptation multi-écrans du mobile étroit (320px) au grand écran (1920px). | ✅ Oui |
| **Bonus : Thème sombre / clair** | Bascule visuelle instantanée mémorisée dans le navigateur via `localStorage`. | ✅ Oui |

---

## E. Contraintes & Choix Techniques

1. **Langages & Normes** :
   - C standard (Norme C99), compilé avec les drapeaux stricts `gcc -std=c99 -Wall -Wextra -Wpedantic`.
   - Technologies Web pures : HTML5 sémantique, CSS3 (variables, Flexbox, Grid), JavaScript Vanilla (ES6+).
   - Aucun framework front-end lourd (ni React, ni Angular, ni Vue). Utilisation autorisée de Chart.js via CDN.

2. **Format d'échange retenu (JSON)** :
   - Choix du format JSON (recommandé dans l'Annexe A) pour son interopérabilité naturelle avec `fetch()` en JavaScript.
   - Schéma strict : `{ "batiment": "...", "ressource": "...", "valeur": 0.0, "seuil": 0.0, "date": "AAAA-MM-JJ", "alerte": true/false }`.

3. **Architecture et Exécution** :
   - Découplage strict : le C s'exécute localement en console, génère les fichiers de sortie dans `web/data/`.
   - Le Web est servi par un serveur HTTP local léger (`python -m http.server 8000` ou Live Server VS Code) pour contourner les restrictions CORS des navigateurs modernes lors de la lecture de fichiers locaux ; le découpage du JavaScript en modules ES l'exige également.

4. **Gestion des erreurs et robustesse** :
   - Rejet des fichiers absents avec code d'erreur explicite.
   - Détection mathématique stricte de la finitude (`isfinite()`) : rejet de `NaN`, `Infinity`, des consommations négatives et des seuils nuls/négatifs.
   - Validation calendaire réelle des dates (années bissextiles gérées, rejet des dates impossibles comme `2026-02-30`).

---

## F. Critères d'Acceptation & Scénarios de Test

| Fonctionnalité clé | Critère d'acceptation | Méthode concrète de test |
|---|---|---|
| **Chargement CSV** | 140 mesures doivent être chargées sans erreur depuis `measures_in.csv`. | Lancer `ecocampus.exe`, vérifier le message `140 mesure(s) chargee(s)`. |
| **Détection d'anomalies** | Exactement 48 alertes doivent être identifiées sur le jeu fourni. | Contrôler le compteur console (`48 alerte(s)`) et les lignes `ALERTE`. |
| **Tri des données** | La plus petite consommation doit apparaître en tête lors du tri croissant. | Option 6 > 1, vérifier que `Administration chauffage 8.5` est premier. |
| **Robustesse aux erreurs** | Une ligne contenant `nan`, `inf` ou un seuil nul doit être ignorée. | Charger un CSV de test corrompu, vérifier l'affichage des avertissements. |
| **Validité de l'export JSON** | `data.json` doit être validé sans erreur par un parseur strict RFC 8259. | Exécuter un script Python `json.load()` sur `data.json`. |
| **Affichage Web** | Les cartes par ressource doivent afficher 24 / 49 (électricité), 20 / 46 (eau) et 4 / 45 (chauffage) dépassements ; le menu Alertes en compte 48. | Ouvrir `http://localhost:8000/`, contrôler les cartes indicateurs. |
| **Filtrage client** | Sélectionner « Bibliothèque » doit restreindre la vue à 28 mesures. | Choisir « Bibliotheque » dans la liste Bâtiment des filtres (pages Consommation, Alertes, Mesures ou Analyses). |
| **Responsive mobile** | Aucun défilement horizontal de la page entière à 320px de largeur. | Tester dans l'émulateur navigateur à 320 × 568 px. |

---

## G. Évolutions ajoutées après la phase 1

Le module Web a été enrichi au-delà des fonctionnalités prévues ci-dessus :

| Évolution | Description | Où |
|---|---|---|
| **Site de sept pages** | Tableau de bord, Consommation, Alertes, Bâtiments, Mesures, Analyses, Rapport ; changement de page sans rechargement. | `web/index.html`, `web/pages/` |
| **Comparaison de périodes** | Deux mois ou deux années au choix : moyenne de chaque bâtiment et variation en %, un panneau par ressource. Remplace la comparaison de deux journées (option 11 du C, retirée). | Page Analyses |
| **Projection** | Graphique d'une série (valeur, moyenne mobile) prolongé de 3 jours par régression linéaire sur les mesures des 30 derniers jours. | Page Analyses |
| **Moyenne mobile et tendance par mesure** | Deux colonnes du tableau des mesures, triables. | Page Mesures |
| **Score éco et objectif** | Score par ressource (part des mesures sous leur seuil) ; objectif de réduction de −5 à −20 % par ressource. | Tableau de bord |
| **Carte de chaleur** | Charge de chaque bâtiment, jour par jour, pour une ressource choisie (Élec. / Eau / Chauf.). | Page Bâtiments |
| **Rapport PDF** | Rapport de situation téléchargé directement, dessiné à partir des données, ressource par ressource. | Page Rapport |
| **Code en modules** | JavaScript découpé en modules ES : une vue par page (`web/js/views/`). | `web/js/` |

Ces évolutions sont testées dans le cahier de recette (cas 20, 21 et 28 à 38). Le détail des changements du 11/11/2026 est dans [RAPPORT_MODIFICATIONS_2026-11-11.md](RAPPORT_MODIFICATIONS_2026-11-11.md).
