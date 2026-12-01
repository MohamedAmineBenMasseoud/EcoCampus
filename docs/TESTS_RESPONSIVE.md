# Tests Responsive Design — EcoCampus (Tableau de Bord Web)

**Projet : EcoCampus — Folk Valley (DSI2, 2026 / 2027)**  
**Supervision : Mme Imene Jemmali**  
**Date des tests : 29 octobre 2026**  
**Environnement : Serveur local HTTP (`python -m http.server 8000`), Chrome / Chromium engine**

---

## 1. Méthodologie et Objectifs

L'interface web du projet EcoCampus a fait l'objet d'un audit ergonomique et responsive complet sur 6 résolutions d'écrans représentatives du parc d'appareils actuel (mobiles étroits, smartphones standards et larges, tablettes tactiles, ordinateurs portables et moniteurs de bureau Full HD).

Chaque profil d'affichage a été évalué selon les critères stricts suivants :
- Absence totale de débordement horizontal involontaire (`scrollWidth <= clientWidth`).
- Lisibilité typographique sans césure brutale de texte.
- Réorganisation fluide des grilles CSS (cartes indicateurs, filtres, graphiques et tableaux).
- Présence d'un conteneur de défilement horizontal dédié pour les données tabulaires (`.table-wrap` avec `overflow: auto`).
- Confort tactile des zones cliquables (boutons, sélecteurs, champs de recherche).
- Préservation de la lisibilité des graphiques Chart.js et des métriques d'alerte.

---

## 2. Résultats détaillés par résolution

### A. Mobile étroit : 320 × 568 px (ex. iPhone SE 1st gen / petits appareils)
- **Débordement horizontal observé** : **0 px** (`scrollWidth == clientWidth`).
- **Comportement des filtres** : passage automatique sur une seule colonne verticale (`grid-template-columns: 1fr`). Chaque champ (`<select>`, `<input type="date">`) dispose de la largeur totale pour afficher son libellé et sa valeur sans troncature.
- **Indicateurs clés (KPIs)** : réorganisation en pile verticale 1 colonne (`kpis: 1fr`). Espacements et marges adaptés (14px).
- **Cartes des bâtiments** : disposition en 1 colonne (`building-grid: 1fr`). Jauges et libellés condensés sans chevauchement.
- **Tableau des mesures** : défilement horizontal fluide limité à l'intérieur de `.table-wrap` ; l'en-tête de page et le reste du dashboard restent parfaitement stables.
- **Graphiques** : hauteur adaptée à 260px, redimensionnement dynamique de Chart.js.

### B. Mobile standard : 375 × 812 px (ex. iPhone X / 12 / 13 mini)
- **Débordement horizontal observé** : **0 px**.
- **Comportement général** : affichage aéré avec touch targets confortables (hauteur de 40px pour les boutons et sélecteurs).
- **Navigation mobile** : barre latérale convertie en barre supérieure compacte collante (`position: sticky`), liens de navigation défilables horizontalement sans barre de défilement disgracieuse.
- **Indicateurs clés** : lisibilité immédiate des indicateurs par ressource et des alertes signalées par badge critique rouge.

### C. Mobile large : 430 × 932 px (ex. iPhone 14/15 Pro Max, Galaxy S24 Ultra)
- **Débordement horizontal observé** : **0 px**.
- **Comportement général** : affichage harmonieux, boutons d'actions de l'en-tête (rechargement, mode Live, bascule thème) visibles sans chevauchement.

### D. Tablette : 768 × 1024 px (ex. iPad mini / iPad Air vertical)
- **Débordement horizontal observé** : **0 px**.
- **Grilles réactives** : déclenchement du breakpoint 2 colonnes pour les KPIs (`kpis: repeat(2, 1fr)`) et pour la section d'analyse.
- **Graphiques de consommation** : affichage élargi offrant une lecture précise des courbes d'évolution temporelle journalière et de la répartition par bâtiment.

### E. Ordinateur portable : 1366 × 768 px (PC portable standard)
- **Débordement horizontal observé** : **0 px**.
- **Mise en page plein écran** : barre latérale fixe à gauche (`--sidebar-w: 248px`) avec menu complet, astuce éco et profil de l'équipe Folk Valley.
- **Indicateurs clés** : 3 cartes (une par ressource) alignées côte à côte.
- **Graphiques et tableaux** : comparaison de deux périodes en pleine largeur, puis graphique de série.

### F. Grand écran : 1920 × 1080 px (Moniteur de bureau Full HD)
- **Débordement horizontal observé** : **0 px**.
- **Comportement général** : mise en page équilibrée, pas d'étirement excessif des composants grâce aux contraintes de dimensionnement fluide, lecture nette et contrastée.

---

## 3. Synthèse des problèmes constatés et corrections appliquées

| Problème identifié lors de l'audit | Cause technique | Correction CSS appliquée (`web/css/style.css`) |
|---|---|---|
| Risque de compression des sélecteurs sur écrans < 380px | Grille de filtres figée en 2 colonnes (`1fr 1fr`) à 560px | Ajout d'une media query `@media (max-width: 380px)` forçant `grid-template-columns: 1fr` |
| Barre de recherche et boutons de la topbar surchargés sur mobile étroit | Largeur fixe ou flex rigide | `@media (max-width: 480px) { .search { flex: 1 1 100%; order: 2; width: 100%; } }` |
| Cartes de bâtiments pouvant dépasser à 320px | `minmax(260px, 1fr)` trop large pour un écran de 320px avec marges | `@media (max-width: 480px) { .building-grid { grid-template-columns: 1fr; } }` |
| Rangs de ressources trop étroits sur 320px | Colonne fixe de 96px | `@media (max-width: 380px) { .res-row { grid-template-columns: 78px 1fr auto; font-size: 0.74rem; } }` |

---

## 4. Mise à jour du 6 novembre 2026 : passage à sept pages

Les résultats des sections 2 et 3 portent sur la version d'origine, où tout le tableau de bord tenait sur une seule page. Depuis, le site a été réorganisé :
- sept pages (`web/index.html` et `web/pages/`), avec navigation sans rechargement ;
- nouvel en-tête de page (icône, description, pastilles d'état des données) ;
- listes déroulantes et calendriers personnalisés à la place des contrôles natifs ;
- nouveaux blocs : carte de chaleur, score éco, objectif de réduction, comparaison de deux mois ou deux années, rapport.

Les règles responsive des sections 2 et 3 s'appliquent toujours ; les nouveaux blocs ont leurs propres règles (une colonne sous 900 px, carte de chaleur dans un conteneur à défilement horizontal `.heatmap-wrap`, calendrier limité à la largeur de l'écran sous 560 px).

Contrôle automatisé refait : aucune des sept pages ne déborde horizontalement à **526 px** de large, la plus petite largeur accessible au navigateur de test sans interface.

**À refaire à la main** dans le mode appareil du navigateur, aux largeurs 320, 375 et 430 px : en-tête de page, filtres et calendriers, carte de chaleur, pages Analyses et Rapport.

---

## 5. Mise à jour du 11 novembre 2026

Changements d'interface (détail : [RAPPORT_MODIFICATIONS_2026-11-11.md](RAPPORT_MODIFICATIONS_2026-11-11.md)) :
- la barre de recherche et la cloche de l'en-tête ont été retirées (la ligne « barre de recherche » de la section 3 ne s'applique plus) ;
- tableau de bord : 3 cartes, une par ressource, au lieu de 4 indicateurs ;
- page Analyses : un panneau par ressource pour la comparaison de deux périodes (3 colonnes sur grand écran, empilés sur téléphone) ;
- barre de filtres : 4 champs et le bouton « Réinitialiser » sur une ligne à partir de 901 px (5 champs sur la page Mesures).

Contrôle automatisé (moteur Chromium, largeur de fenêtre fixée par le script) : **0 px de débordement horizontal** sur les sept pages aux largeurs **320, 375, 430 et 768 px**. Les panneaux de comparaison s'empilent bien sur une colonne à 420 px (vérifié en capture d'écran).

---

## 6. Tests non réalisables et raisons techniques

- **Terminaux réels iOS Safari / Android physiques** : les tests ont été exécutés avec le moteur de rendu Chromium via redimensionnement précis du viewport et émulation des métriques d'affichage. Les comportements spécifiques à Safari WebKit (notamment la barre d'adresse rétractable native d'iOS) nécessitent un contrôle final de confort sur terminal réel par l'équipe.
