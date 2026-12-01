/*
 * gestion.c - Implementation des fonctions de gestion des mesures EcoCampus.
 * Voir gestion.h pour la description de chaque fonction.
 */
#include <stdio.h>
#include <string.h>
#include <stdlib.h>
#include <math.h>
#include <errno.h>
#include "gestion.h"

/* Verifie qu'une mesure est exploitable :
   nom non vide et sans virgule, ressource connue, valeurs finies et positives,
   seuil de reference strictement positif (> 0),
   date AAAA-MM-JJ reelle (jours par mois et annees bissextiles). */
int mesure_valide(const Mesure *m)
{
    static const int jours_par_mois[12] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31};
    int a, mo, j, jours;
    if (m->batiment[0] == '\0' || strchr(m->batiment, ',') != NULL) return 0;  /* la virgule casserait le CSV */
    if (strcmp(m->ressource, "electricite") != 0 &&
        strcmp(m->ressource, "eau") != 0 &&
        strcmp(m->ressource, "chauffage") != 0) return 0;
    if (!isfinite(m->valeur) || !isfinite(m->seuil)) return 0;                  /* rejette NaN, Infinity, -Infinity */
    if (m->valeur < 0.0f || m->seuil <= 0.0f) return 0;                        /* valeur >= 0 et seuil de reference > 0 */

    /* Format de la date : 10 caracteres avec des '-' aux positions 4 et 7 */
    if (strlen(m->date) != 10 || m->date[4] != '-' || m->date[7] != '-') return 0;
    if (sscanf(m->date, "%4d-%2d-%2d", &a, &mo, &j) != 3) return 0;

    /* Le jour doit exister dans le mois (fevrier a 29 jours les annees bissextiles) */
    if (mo < 1 || mo > 12 || j < 1) return 0;
    jours = jours_par_mois[mo - 1];
    if (mo == 2 && ((a % 4 == 0 && a % 100 != 0) || a % 400 == 0)) jours = 29;
    if (j > jours) return 0;
    return 1;
}

/* Lit le fichier CSV ligne par ligne. Chaque ligne valide devient une Mesure ;
   les autres sont signalees puis ignorees. */
int charger_csv(const char *fichier, Mesure tab[], int *n)
{
    FILE *f = fopen(fichier, "r");
    char ligne[256];
    int ignorees = 0, num = 0;

    *n = 0;
    if (f == NULL) return -1;

    while (fgets(ligne, sizeof(ligne), f) != NULL) {
        Mesure m;
        char val_str[64], seuil_str[64], extra[64];
        char *fin_val, *fin_seuil;
        double v, s;
        int nmatch;

        num++;
        ligne[strcspn(ligne, "\r\n")] = '\0';                 /* retire le saut de ligne */
        if (ligne[0] == '\0') continue;                       /* ligne vide */
        if (num == 1 && strncmp(ligne, "batiment", 8) == 0)   /* ligne d'en-tete */
            continue;

        /* Format attendu : batiment,ressource,valeur,seuil,date (exactement 5 champs).
           extra permet de detecter les lignes ayant un 6e champ superflu. */
        nmatch = sscanf(ligne, "%49[^,],%19[^,],%63[^,],%63[^,],%10s%63s",
                        m.batiment, m.ressource, val_str, seuil_str, m.date, extra);
        if (nmatch != 5) {
            printf("[Attention] ligne %d ignoree (format CSV invalide ou champs manquants/en trop) : %s\n", num, ligne);
            ignorees++;
            continue;
        }

        /* Conversion stricte et controle de finitude de la valeur */
        errno = 0;
        v = strtod(val_str, &fin_val);
        if (fin_val == val_str || *fin_val != '\0' || errno == ERANGE || !isfinite(v)) {
            printf("[Attention] ligne %d ignoree (valeur numerique non finie ou invalide) : %s\n", num, ligne);
            ignorees++;
            continue;
        }

        /* Conversion stricte et controle de finitude du seuil */
        errno = 0;
        s = strtod(seuil_str, &fin_seuil);
        if (fin_seuil == seuil_str || *fin_seuil != '\0' || errno == ERANGE || !isfinite(s)) {
            printf("[Attention] ligne %d ignoree (seuil numerique non fini ou invalide) : %s\n", num, ligne);
            ignorees++;
            continue;
        }

        m.valeur = (float)v;
        m.seuil = (float)s;

        if (!mesure_valide(&m)) {
            printf("[Attention] ligne %d ignoree (donnees invalides ou hors limites) : %s\n", num, ligne);
            ignorees++;
            continue;
        }

        if (*n >= MAX_MESURES) {
            printf("[Attention] tableau plein (%d mesures max)\n", MAX_MESURES);
            break;
        }
        m.alerte = 0;            /* calcule ensuite par detecter_anomalies */
        tab[(*n)++] = m;
    }
    fclose(f);
    return ignorees;
}


/* Ajoute une mesure a la fin du tableau si elle est valide et s'il reste de la place. */
int ajouter_mesure(Mesure tab[], int *n, Mesure m)
{
    if (*n >= MAX_MESURES || !mesure_valide(&m)) return 0;
    m.alerte = (m.valeur > m.seuil);
    tab[(*n)++] = m;
    return 1;
}

/* Supprime une mesure en decalant d'une case vers la gauche toutes les suivantes. */
int supprimer_mesure(Mesure tab[], int *n, int indice)
{
    int i;
    if (indice < 0 || indice >= *n) return 0;
    for (i = indice; i < *n - 1; i++)
        tab[i] = tab[i + 1];
    (*n)--;
    return 1;
}

/* Parcours lineaire : stocke l'indice de chaque mesure du batiment demande. */
int rechercher_par_batiment(const Mesure tab[], int n, const char *batiment, int resultats[])
{
    int i, k = 0;
    for (i = 0; i < n; i++)
        if (strcmp(tab[i].batiment, batiment) == 0)
            resultats[k++] = i;
    return k;
}

/* Meme principe pour la ressource (electricite, eau, chauffage). */
int rechercher_par_ressource(const Mesure tab[], int n, const char *ressource, int resultats[])
{
    int i, k = 0;
    for (i = 0; i < n; i++)
        if (strcmp(tab[i].ressource, ressource) == 0)
            resultats[k++] = i;
    return k;
}


/* Tri a bulles : on compare les voisins et on les echange s'ils sont dans le
   mauvais ordre ; apres chaque passage le plus grand (ou petit) element est en place. */
void trier_par_valeur(Mesure tab[], int n, int croissant)
{
    int i, j;
    Mesure tmp;
    for (i = 0; i < n - 1; i++)
        for (j = 0; j < n - 1 - i; j++) {
            int echange = croissant ? (tab[j].valeur > tab[j+1].valeur)
                                    : (tab[j].valeur < tab[j+1].valeur);
            if (echange) { tmp = tab[j]; tab[j] = tab[j+1]; tab[j+1] = tmp; }
        }
}

/* Meme tri a bulles sur la date. Le format AAAA-MM-JJ permet de comparer
   les dates directement comme des chaines avec strcmp. */
void trier_par_date(Mesure tab[], int n, int croissant)
{
    int i, j;
    Mesure tmp;
    for (i = 0; i < n - 1; i++)
        for (j = 0; j < n - 1 - i; j++) {
            int c = strcmp(tab[j].date, tab[j+1].date);
            int echange = croissant ? (c > 0) : (c < 0);
            if (echange) { tmp = tab[j]; tab[j] = tab[j+1]; tab[j+1] = tmp; }
        }
}


/* Une mesure est une anomalie si sa valeur depasse son seuil. */
int detecter_anomalies(Mesure tab[], int n)
{
    int i, nb = 0;
    for (i = 0; i < n; i++) {
        tab[i].alerte = (tab[i].valeur > tab[i].seuil) ? 1 : 0;
        nb += tab[i].alerte;
    }
    return nb;
}

/* stats[] doit pouvoir contenir au moins n elements (au pire un batiment par mesure,
   donc MAX_MESURES). Retourne le nombre de batiments distincts. */
int calculer_stats(const Mesure tab[], int n, StatBatiment stats[])
{
    int i, k, nb = 0;
    for (i = 0; i < n; i++) {
        /* Cherche le batiment de la mesure dans la liste deja construite */
        for (k = 0; k < nb; k++)
            if (strcmp(stats[k].batiment, tab[i].batiment) == 0) break;
        if (k == nb) {                      /* nouveau batiment : initialisation */
            strcpy(stats[nb].batiment, tab[i].batiment);
            stats[nb].nb = 0;
            stats[nb].total = 0;
            stats[nb].min = tab[i].valeur;
            stats[nb].max = tab[i].valeur;
            nb++;
        }
        /* Mise a jour du compteur, du total, du min et du max */
        stats[k].nb++;
        stats[k].total += tab[i].valeur;
        if (tab[i].valeur < stats[k].min) stats[k].min = tab[i].valeur;
        if (tab[i].valeur > stats[k].max) stats[k].max = tab[i].valeur;
    }
    /* La moyenne se calcule une fois tous les totaux connus */
    for (k = 0; k < nb; k++)
        stats[k].moyenne = stats[k].total / stats[k].nb;
    return nb;
}

/* Ecrit s entre guillemets en echappant " et \ et les caracteres de controle. */
static void ecrire_chaine_json(FILE *f, const char *s)
{
    fputc('"', f);
    for (; *s; s++) {
        if (*s == '"' || *s == '\\') fprintf(f, "\\%c", *s);
        else if ((unsigned char)*s < 0x20) fprintf(f, "\\u%04x", (unsigned char)*s);
        else fputc(*s, f);
    }
    fputc('"', f);
}

/* Genere un tableau JSON d'objets ({batiment, ressource, valeur, seuil, date, alerte})
   pour le module Web. La virgule n'est ecrite qu'entre deux objets. */
int exporter_json(const char *fichier, const Mesure tab[], int n)
{
    int i;
    FILE *f = fopen(fichier, "w");
    if (f == NULL) return 0;

    fprintf(f, "[\n");
    for (i = 0; i < n; i++) {
        if (!isfinite(tab[i].valeur) || !isfinite(tab[i].seuil)) {
            fclose(f);
            return 0;
        }
        fprintf(f, "  {\n");
        fprintf(f, "    \"batiment\": ");
        ecrire_chaine_json(f, tab[i].batiment);
        fprintf(f, ",\n    \"ressource\": ");
        ecrire_chaine_json(f, tab[i].ressource);
        fprintf(f, ",\n    \"valeur\": %.1f,\n", tab[i].valeur);
        fprintf(f, "    \"seuil\": %.1f,\n", tab[i].seuil);
        fprintf(f, "    \"date\": ");
        ecrire_chaine_json(f, tab[i].date);
        fprintf(f, ",\n");
        fprintf(f, "    \"alerte\": %s\n", tab[i].alerte ? "true" : "false");   /* booleen JSON, sans guillemets */
        fprintf(f, "  }%s\n", (i < n - 1) ? "," : "");
    }
    fprintf(f, "]\n");
    if (ferror(f)) {
        fclose(f);
        return 0;
    }
    fclose(f);
    return 1;
}

/* ===== Options bonus ===================================================== */

/* Memes batiment et ressource ? */
static int meme_serie(const Mesure *a, const Mesure *b)
{
    return strcmp(a->batiment, b->batiment) == 0 && strcmp(a->ressource, b->ressource) == 0;
}

static const char *texte_tendance(int t)
{
    return t > 0 ? "hausse" : (t < 0 ? "baisse" : "stable");
}

/* Pour chaque serie batiment/ressource : on rassemble ses indices, on les trie par date
   (tri par insertion, stable), puis on calcule la moyenne des 'fenetre' dernieres valeurs.
   La tendance compare chaque moyenne mobile a la precedente (seuil de 2 %). */
int calculer_tendances(const Mesure tab[], int n, int fenetre, PointTendance pts[])
{
    int i, j, k, p, q, m, nb = 0;
    int idx[MAX_MESURES];
    if (fenetre < 1) fenetre = 1;

    for (i = 0; i < n; i++) {
        int deja = 0;
        for (j = 0; j < i && !deja; j++)          /* serie deja traitee a une mesure precedente ? */
            deja = meme_serie(&tab[j], &tab[i]);
        if (deja) continue;

        m = 0;
        for (k = i; k < n; k++)
            if (meme_serie(&tab[k], &tab[i])) idx[m++] = k;

        for (p = 1; p < m; p++) {                 /* tri par insertion des indices selon la date */
            int cle = idx[p];
            q = p - 1;
            while (q >= 0 && strcmp(tab[idx[q]].date, tab[cle].date) > 0) {
                idx[q + 1] = idx[q];
                q--;
            }
            idx[q + 1] = cle;
        }

        for (p = 0; p < m; p++) {
            int debut = (p + 1 > fenetre) ? p + 1 - fenetre : 0;
            float somme = 0;
            PointTendance *pt = &pts[nb++];
            for (q = debut; q <= p; q++) somme += tab[idx[q]].valeur;

            strcpy(pt->batiment, tab[idx[p]].batiment);
            strcpy(pt->ressource, tab[idx[p]].ressource);
            strcpy(pt->date, tab[idx[p]].date);
            pt->valeur = tab[idx[p]].valeur;
            pt->moyenne_mobile = somme / (p - debut + 1);

            if (p == 0) {
                pt->tendance = 0;                 /* pas de point precedent */
            } else {
                float prec = pts[nb - 2].moyenne_mobile;
                if (pt->moyenne_mobile > prec * 1.02f)      pt->tendance = 1;
                else if (pt->moyenne_mobile < prec * 0.98f) pt->tendance = -1;
                else                                        pt->tendance = 0;
            }
        }
    }
    return nb;
}

void afficher_tendances(const PointTendance pts[], int nb)
{
    int i;
    printf("%-15s | %-11s | %-10s | %8s | %10s | %s\n",
           "Batiment", "Ressource", "Date", "Valeur", "Moy.mobile", "Tendance");
    printf("----------------+-------------+------------+----------+------------+---------\n");
    for (i = 0; i < nb; i++)
        printf("%-15s | %-11s | %s | %8.1f | %10.1f | %s\n",
               pts[i].batiment, pts[i].ressource, pts[i].date, pts[i].valeur,
               pts[i].moyenne_mobile, texte_tendance(pts[i].tendance));
}

int exporter_tendances_json(const char *fichier, const PointTendance pts[], int nb)
{
    int i;
    FILE *f = fopen(fichier, "w");
    if (f == NULL) return 0;

    fprintf(f, "[\n");
    for (i = 0; i < nb; i++) {
        if (!isfinite(pts[i].valeur) || !isfinite(pts[i].moyenne_mobile)) {
            fclose(f);
            return 0;
        }
        fprintf(f, "  {\n    \"batiment\": ");
        ecrire_chaine_json(f, pts[i].batiment);
        fprintf(f, ",\n    \"ressource\": ");
        ecrire_chaine_json(f, pts[i].ressource);
        fprintf(f, ",\n    \"date\": ");
        ecrire_chaine_json(f, pts[i].date);
        fprintf(f, ",\n    \"valeur\": %.1f,\n", pts[i].valeur);
        fprintf(f, "    \"moyenne_mobile\": %.1f,\n", pts[i].moyenne_mobile);
        fprintf(f, "    \"tendance\": \"%s\"\n", texte_tendance(pts[i].tendance));
        fprintf(f, "  }%s\n", (i < nb - 1) ? "," : "");
    }
    fprintf(f, "]\n");
    if (ferror(f)) {
        fclose(f);
        return 0;
    }
    fclose(f);
    return 1;
}

/* ===== Affichage ========================================================== */

/* Affiche une mesure sur une ligne (colonnes alignees avec afficher_mesures). */
void afficher_mesure(const Mesure *m, int indice)
{
    printf("%3d | %-15s | %-11s | %8.1f | %8.1f | %s | %s\n",
           indice, m->batiment, m->ressource, m->valeur, m->seuil, m->date,
           m->alerte ? "ALERTE" : "ok");
}

/* Affiche l'en-tete puis toutes les mesures (affichage de controle). */
void afficher_mesures(const Mesure tab[], int n)
{
    int i;
    printf("%3s | %-15s | %-11s | %8s | %8s | %-10s | %s\n",
           "N", "Batiment", "Ressource", "Valeur", "Seuil", "Date", "Etat");
    printf("----+-----------------+-------------+----------+----------+------------+-------\n");
    for (i = 0; i < n; i++)
        afficher_mesure(&tab[i], i);
}

/* Affiche le tableau des statistiques par batiment. */
void afficher_stats(const StatBatiment stats[], int nb)
{
    int k;
    printf("%-15s | %3s | %10s | %10s | %10s | %10s\n",
           "Batiment", "Nb", "Total", "Moyenne", "Min", "Max");
    printf("----------------+-----+------------+------------+------------+-----------\n");
    for (k = 0; k < nb; k++)
        printf("%-15s | %3d | %10.1f | %10.1f | %10.1f | %10.1f\n",
               stats[k].batiment, stats[k].nb, stats[k].total,
               stats[k].moyenne, stats[k].min, stats[k].max);
}
