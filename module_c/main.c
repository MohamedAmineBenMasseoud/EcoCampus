/*
 * main.c - Programme principal du Module C d'EcoCampus.
 *
 * Charge les mesures depuis un CSV, detecte les anomalies, puis propose un
 * menu console pour les gerer (afficher, ajouter, rechercher, supprimer,
 * trier, statistiques) et les exporter en JSON pour le module Web.
 *
 * Utilisation (depuis le dossier module_c) :
 *   ecocampus [fichier_entree.csv [fichier_sortie.json]]
 * Par defaut, les fichiers JSON sont ecrits dans ../web/data/ pour le module Web.
 */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
#include <errno.h>
#include "gestion.h"

/* Dossier des fichiers JSON lus par le module Web (relatif a module_c/) */
#define DOSSIER_WEB         "../web/data/"
#define FICHIER_DATA        DOSSIER_WEB "data.json"
#define FICHIER_TENDANCES   DOSSIER_WEB "tendances.json"

/* Donnees en memoire : tableau statique et nombre de mesures valides */
static Mesure mesures[MAX_MESURES];
static int nb_mesures = 0;

/* Affiche l'invite puis lit une ligne au clavier (fgets, sans depassement),
   retire le saut de ligne et copie au plus taille-1 caracteres dans dest. */
static void lire_texte(const char *invite, char *dest, int taille)
{
    char tmp[256];
    printf("%s", invite);
    if (fgets(tmp, sizeof(tmp), stdin) == NULL) tmp[0] = '\0';
    tmp[strcspn(tmp, "\r\n")] = '\0';
    strncpy(dest, tmp, taille - 1);
    dest[taille - 1] = '\0';
}

/* Lit un nombre reel fini. Retourne 1 si un nombre valide a ete saisi, 0 sinon
   (strtod + isfinite detectent le texte, NaN, Inf et les debordements). */
static int lire_reel(const char *invite, float *dest)
{
    char buf[64], *fin;
    double v;
    lire_texte(invite, buf, sizeof(buf));
    if (buf[0] == '\0') return 0;
    errno = 0;
    v = strtod(buf, &fin);
    if (fin == buf || *fin != '\0' || errno == ERANGE || !isfinite(v)) return 0;
    *dest = (float)v;
    return 1;
}

/* Lit un entier (0 si la saisie n'est pas un nombre : sert au choix du menu). */
static int lire_entier(const char *invite)
{
    char buf[64];
    lire_texte(invite, buf, sizeof(buf));
    return atoi(buf);
}

/* Affiche les k mesures dont les indices sont dans idx[] (resultat d'une recherche). */
static void afficher_resultats(const int idx[], int k)
{
    int i;
    if (k == 0) { printf("Aucun resultat.\n"); return; }
    for (i = 0; i < k; i++) afficher_mesure(&mesures[idx[i]], idx[i]);
    printf("%d resultat(s).\n", k);
}

/* Affiche les options du menu principal. */
static void menu(void)
{
    printf("\n===== EcoCampus - Module C =====\n");
    printf("1. Afficher les mesures\n");
    printf("2. Ajouter une mesure\n");
    printf("3. Rechercher par batiment\n");
    printf("4. Rechercher par ressource\n");
    printf("5. Supprimer une mesure\n");
    printf("6. Trier les mesures\n");
    printf("7. Statistiques par batiment\n");
    printf("8. Exporter vers le fichier JSON\n");
    printf("9. Tendance (moyenne mobile)\n");
    printf("10. Exporter les tendances (tendances.json)\n");
    printf("0. Quitter\n");
}

int main(int argc, char *argv[])
{
    const char *fichier_in  = (argc > 1) ? argv[1] : "measures_in.csv";
    const char *fichier_out = (argc > 2) ? argv[2] : FICHIER_DATA;
    int choix, ret, nb_alertes;
    int idx[MAX_MESURES];   /* indices retournes par les recherches */
    char buf[TAILLE_NOM];

    /* 1) Chargement du CSV : un fichier introuvable arrete le programme */
    ret = charger_csv(fichier_in, mesures, &nb_mesures);
    if (ret < 0) {
        printf("Erreur : impossible d'ouvrir le fichier '%s'.\n", fichier_in);
        return 1;
    }
    /* 2) Detection des anomalies et affichage de controle du chargement */
    nb_alertes = detecter_anomalies(mesures, nb_mesures);
    printf("%d mesure(s) chargee(s) depuis '%s' (%d ligne(s) ignoree(s)), %d alerte(s).\n",
           nb_mesures, fichier_in, ret, nb_alertes);
    afficher_mesures(mesures, nb_mesures);

    /* 3) Boucle du menu : s'arrete quand l'utilisateur choisit 0 */
    do {
        menu();
        choix = lire_entier("Votre choix : ");
        switch (choix) {
        case 1:
            afficher_mesures(mesures, nb_mesures);
            break;
        case 2: {   /* Ajout : saisie des champs, la validation est faite par ajouter_mesure */
            Mesure m;
            lire_texte("Batiment : ", m.batiment, TAILLE_NOM);
            lire_texte("Ressource (electricite/eau/chauffage) : ", m.ressource, TAILLE_RES);
            if (!lire_reel("Valeur : ", &m.valeur) || !lire_reel("Seuil : ", &m.seuil)) {
                printf("Erreur : valeur ou seuil non numerique ou invalide (doit etre un nombre reel fini).\n");
                break;
            }
            lire_texte("Date (AAAA-MM-JJ) : ", m.date, TAILLE_DATE);
            if (ajouter_mesure(mesures, &nb_mesures, m))
                printf("Mesure ajoutee%s.\n", mesures[nb_mesures-1].alerte ? " (ALERTE)" : "");
            else
                printf("Erreur : mesure invalide (ressource inconnue, valeur < 0, seuil <= 0, date impossible) ou tableau plein.\n");
            break;
        }
        case 3:
            lire_texte("Batiment : ", buf, sizeof(buf));
            afficher_resultats(idx, rechercher_par_batiment(mesures, nb_mesures, buf, idx));
            break;
        case 4:
            lire_texte("Ressource : ", buf, sizeof(buf));
            afficher_resultats(idx, rechercher_par_ressource(mesures, nb_mesures, buf, idx));
            break;
        case 5: {   /* Suppression : on saisit le numero (colonne N de l'affichage) */
            int i = lire_entier("Numero de la mesure a supprimer : ");
            printf(supprimer_mesure(mesures, &nb_mesures, i) ? "Mesure supprimee.\n"
                                                              : "Erreur : numero invalide.\n");
            break;
        }
        case 6: {   /* Tri : critere et sens, puis affichage du resultat */
            int c = lire_entier("1) Valeur croissante  2) Valeur decroissante  3) Date croissante  4) Date decroissante : ");
            if      (c == 1) trier_par_valeur(mesures, nb_mesures, 1);
            else if (c == 2) trier_par_valeur(mesures, nb_mesures, 0);
            else if (c == 3) trier_par_date(mesures, nb_mesures, 1);
            else if (c == 4) trier_par_date(mesures, nb_mesures, 0);
            else { printf("Choix invalide.\n"); break; }
            afficher_mesures(mesures, nb_mesures);
            break;
        }
        case 7: {   /* Statistiques : au plus un batiment par mesure, d'ou MAX_MESURES */
            StatBatiment stats[MAX_MESURES];
            int nb = calculer_stats(mesures, nb_mesures, stats);
            afficher_stats(stats, nb);
            break;
        }
        case 8:     /* Export : on recalcule les alertes pour que le JSON soit a jour */
            detecter_anomalies(mesures, nb_mesures);
            if (exporter_json(fichier_out, mesures, nb_mesures))
                printf("Fichier '%s' genere (%d mesures).\n", fichier_out, nb_mesures);
            else
                printf("Erreur : impossible d'ecrire '%s'.\n", fichier_out);
            break;
        case 9: {   /* Bonus : moyenne mobile sur FENETRE_TENDANCE mesures par serie */
            PointTendance pts[MAX_MESURES];
            int nb = calculer_tendances(mesures, nb_mesures, FENETRE_TENDANCE, pts);
            afficher_tendances(pts, nb);
            break;
        }
        case 10: {  /* Bonus : meme calcul, ecrit dans un JSON separe de data.json */
            PointTendance pts[MAX_MESURES];
            int nb = calculer_tendances(mesures, nb_mesures, FENETRE_TENDANCE, pts);
            if (exporter_tendances_json(FICHIER_TENDANCES, pts, nb))
                printf("Fichier '%s' genere (%d points).\n", FICHIER_TENDANCES, nb);
            else
                printf("Erreur : impossible d'ecrire '%s'.\n", FICHIER_TENDANCES);
            break;
        }
        case 0:
            printf("Au revoir.\n");
            break;
        default:
            printf("Choix invalide.\n");
        }
    } while (choix != 0);

    return 0;
}
