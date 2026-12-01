# Rapport des modifications — 11 novembre 2026

**Projet : EcoCampus — Folk Valley (DSI21)**
**Objet : prise en compte des remarques de l'enseignante**

---

## 1. Ressources toujours séparées

**Remarque :** aucune donnée, aucun calcul, aucun graphique ni score ne doit mélanger l'eau, l'électricité et le chauffage (unités différentes : kWh, m³).

| Élément | Avant | Après |
|---|---|---|
| Score éco du campus | Un score unique sur 100, toutes ressources confondues | Un score par ressource (électricité 61 %, eau 78 %, chauffage 78 %) |
| Indicateurs du tableau de bord et du rapport | 4 cartes globales (mesures, alertes, charge moyenne, pire dépassement) | 3 cartes, une par ressource : charge moyenne / seuil, jauge, dépassements, pic |
| Synthèse par bâtiment (page Rapport et PDF) | Charge moyenne et pire mesure calculées sur les trois ressources d'un bâtiment | Une ligne par bâtiment **et** par ressource |
| Carte de chaleur (page Bâtiments) | Case = pire charge des trois ressources du jour | Une ressource à la fois (boutons Élec. / Eau / Chauf.) |
| Comparaison (page Analyses) | Un seul graphique mêlant kWh et m³ | Un panneau par ressource, dans sa couleur et à sa propre échelle |

## 2. Éléments retirés (jugés superflus)

- Barre de recherche et cloche de notifications de l'en-tête (sur les 7 pages).
- Raccourcis vers les pages en bas du tableau de bord.
- Graphique « Charge par rapport au seuil » de la page Bâtiments (déjà présent sur le tableau de bord et la page Consommation).
- Filtres de la page Bâtiments et clic sur une carte de bâtiment (le survol est conservé).
- Filtre « Statut » des pages Alertes, Analyses et Consommation (il ne servait à rien ou faussait les totaux) ; il reste sur la page Mesures.
- Tableau « Tendances » de la page Analyses : ses colonnes **Moy. mobile** et **Tendance** sont désormais dans le tableau de la page Mesures, pour chaque mesure.

## 3. Comparaison de deux mois ou de deux années

- **Module Web :** la page Analyses compare deux **mois** ou deux **années** (listes « Mois 1 / Mois 2 » ou « Année 1 / Année 2 »). Pour chaque bâtiment : moyenne des mesures de chaque période et variation en %. Par défaut, le dernier mois est comparé au même mois de l'année précédente, pour éviter l'effet des saisons (chauffage).

## 4. Jeu de données de démonstration enrichi

`module_c/measures_in.csv` passe de 20 à **140 mesures** (août et septembre 2025 et 2026, mêmes bâtiments et mêmes seuils), puis `data.json` et `tendances.json` sont régénérés par le programme C (options 8 et 10). Cela permet de montrer la comparaison de mois et d'années (ex. Laboratoire eau +24,6 % entre septembre 2025 et septembre 2026, fuite probable) et la projection sur chaque série.

La projection utilise maintenant les mesures des **30 derniers jours** (une droite tracée sur une année entière mélangeait été et hiver). Quand les données couvrent plusieurs années, les dates courtes affichent l'année (15/09/25).

## 5. Améliorations d'interface

- Graphique « Charge par rapport au seuil » plus lisible : sans remplissage, courbes sans dépassement artificiel, seuil 100 % neutre et zone de dépassement teintée.
- Pourcentages colorés selon leur niveau : vert sous 90 %, ambre de 90 à 100 %, rouge au-delà.
- Animations : apparition des cartes, compteur et jauges ; transition de la carte de chaleur au changement de ressource.
- Tableau de synthèse du Rapport regroupé par bâtiment, avec jauge de charge.
- Pastille rouge du menu « Alertes » : elle disparaît une fois la page Alertes consultée et ne revient que pour de nouvelles alertes.
- Mode Live : les panneaux de comparaison prennent l'aspect des listes déroulantes.

## 6. Corrections

- Barres du score par ressource invisibles.
- Numéro de version des fichiers mis à jour pour que les navigateurs ne gardent pas d'anciennes copies en cache.

## 7. Vérifications effectuées

- Module C : recompilation `gcc -std=c99 -Wall -Wextra` sans avertissement ; 140 mesures chargées, 39 alertes ; option 11 refusée (« Choix invalide »).
- Cohérence C ↔ Web (script Node.js) : 140 alertes et 140 points de tendance identiques, 0 écart.
- Site : les 7 pages se chargent sans erreur ; aucun débordement horizontal à 320, 375, 430 et 768 px ; rapport PDF de 4 pages généré et relu.
- Documents mis à jour : README, fiche d'analyse, cahier de recette, architecture et démonstration, tests responsive.

