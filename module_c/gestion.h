/*
 * gestion.h - Module C (traitement des donnees) du projet EcoCampus.
 *
 * Declare les structures de donnees et les fonctions de gestion des mesures
 * de consommation (electricite, eau, chauffage) des batiments du campus :
 * chargement CSV, ajout, recherche, suppression, tri, statistiques,
 * detection d'anomalies et export JSON.
 */
#ifndef GESTION_H
#define GESTION_H

/* Tailles maximales (tableaux statiques, '\0' final inclus) */
#define MAX_MESURES 500   /* nombre maximal de mesures stockees */
#define TAILLE_NOM  50    /* nom de batiment */
#define TAILLE_RES  20    /* nom de ressource */
#define TAILLE_DATE 11    /* "AAAA-MM-JJ" = 10 caracteres + '\0' */

/* Une mesure de consommation relevee dans un batiment. */
typedef struct {
    char  batiment[TAILLE_NOM];
    char  ressource[TAILLE_RES];   /* "electricite", "eau" ou "chauffage" */
    float valeur;                  /* quantite mesuree */
    float seuil;                   /* seuil de reference */
    char  date[TAILLE_DATE];       /* format AAAA-MM-JJ */
    int   alerte;                  /* 1 si valeur > seuil, 0 sinon */
} Mesure;

/* Statistiques agregees pour un batiment (toutes ressources confondues). */
typedef struct {
    char  batiment[TAILLE_NOM];
    int   nb;        /* nombre de mesures */
    float total;     /* somme des valeurs */
    float moyenne;   /* total / nb */
    float min;       /* plus petite valeur */
    float max;       /* plus grande valeur */
} StatBatiment;

/* --- Option bonus : tendance (moyenne mobile) --------------------------- */

#define FENETRE_TENDANCE 3   /* taille par defaut de la moyenne mobile */

/* Un point d'une serie (meme batiment + meme ressource) classee par date,
   avec sa moyenne mobile. */
typedef struct {
    char  batiment[TAILLE_NOM];
    char  ressource[TAILLE_RES];
    char  date[TAILLE_DATE];
    float valeur;
    float moyenne_mobile;   /* moyenne des 'fenetre' dernieres valeurs de la serie */
    int   tendance;         /* 1 = hausse, -1 = baisse, 0 = stable (variation < 2 %) */
} PointTendance;

/* Remplit pts[] (au moins n elements) : pour chaque couple batiment/ressource,
   les mesures sont classees par date et une moyenne mobile est calculee.
   Retourne le nombre de points. */
int  calculer_tendances(const Mesure tab[], int n, int fenetre, PointTendance pts[]);
void afficher_tendances(const PointTendance pts[], int nb);
/* Exporte les tendances dans un JSON separe (data.json n'est pas modifie). */
int  exporter_tendances_json(const char *fichier, const PointTendance pts[], int nb);

/* --- Fichiers ---------------------------------------------------------- */

/* Charge le CSV dans tab et met le nombre de mesures lues dans *n.
   Retourne le nombre de lignes ignorees, ou -1 si le fichier est introuvable. */
int  charger_csv(const char *fichier, Mesure tab[], int *n);
/* Ecrit les n mesures dans un fichier JSON. Retourne 1 si succes, 0 sinon. */
int  exporter_json(const char *fichier, const Mesure tab[], int n);

/* --- Gestion des mesures ----------------------------------------------- */

/* Ajoute m en fin de tableau (calcule son alerte). Retourne 0 si invalide ou plein. */
int  ajouter_mesure(Mesure tab[], int *n, Mesure m);
/* Supprime la mesure a l'indice donne (decale les suivantes). Retourne 0 si indice invalide. */
int  supprimer_mesure(Mesure tab[], int *n, int indice);
/* Recherches exactes : remplissent resultats[] avec les indices trouves
   et retournent leur nombre. */
int  rechercher_par_batiment(const Mesure tab[], int n, const char *batiment, int resultats[]);
int  rechercher_par_ressource(const Mesure tab[], int n, const char *ressource, int resultats[]);

/* --- Tri (tri a bulles) : croissant = 1 pour l'ordre croissant, 0 decroissant */
void trier_par_valeur(Mesure tab[], int n, int croissant);
void trier_par_date(Mesure tab[], int n, int croissant);

/* --- Analyse ------------------------------------------------------------ */

/* Recalcule le champ alerte de chaque mesure. Retourne le nombre d'alertes. */
int  detecter_anomalies(Mesure tab[], int n);
/* Remplit stats[] (un element par batiment distinct). Retourne le nombre de batiments. */
int  calculer_stats(const Mesure tab[], int n, StatBatiment stats[]);

/* --- Validation et affichage ------------------------------------------- */

/* Retourne 1 si la mesure est correcte (nom, ressource, valeurs, date). */
int  mesure_valide(const Mesure *m);
void afficher_mesures(const Mesure tab[], int n);          /* tableau avec en-tete */
void afficher_mesure(const Mesure *m, int indice);         /* une ligne */
void afficher_stats(const StatBatiment stats[], int nb);

#endif
