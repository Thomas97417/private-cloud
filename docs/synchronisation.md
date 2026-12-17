# Synchronisation du tableau de bord

Sur le déploiement Convex associé au frontend, ouvrir **Settings → Environment Variables**. Configurer les accès ci-dessous côté serveur, sans préfixe `VITE_`. Garder les accès de test et de production séparés. Utiliser des jetons dédiés, avec le minimum de droits. Aucun secret ne doit être transmis au navigateur.

Dans **Administration → Synchroniser**, chaque source affiche sa propre date de relevé en UTC ou la raison de son indisponibilité. Le bouton démarre une collecte pour tout le déploiement. Une minute sépare les démarrages, avec une seule collecte en cours. Un blocage expire au bout de 150 secondes. La planification automatique démarre à la septième minute de chaque heure. Les nouveaux envois ne dépendent d’aucun appel réseau vers les fournisseurs.

## Cloudflare

| Variable Convex | Utilisation |
| --- | --- |
| `R2_TRANSFERS_*` | Les quatre variables du stockage existant suffisent pour l’inventaire. La clé doit pouvoir lister les objets du bucket. |
| `CLOUDFLARE_ACCOUNT_ID` | Identifiant du compte, déduit de l’hôte R2 standard si absent. |
| `CLOUDFLARE_ANALYTICS_TOKEN` | Jeton de lecture des statistiques du compte pour les [requêtes du Worker](https://developers.cloudflare.com/cloudflare-for-platforms/workers-for-platforms/configuration/observability/). |
| `CLOUDFLARE_WORKER_NAME` | Nom du script à mesurer, par défaut `private-cloud` comme dans Wrangler. |
| `CLOUDFLARE_BILLING_TOKEN` | Jeton avec **Billing Read**. Fugace interroge en priorité l’[API v2](https://developers.cloudflare.com/api/billing/usage/methods/query/) pour les coûts. La [v1](https://developers.cloudflare.com/api/billing/usage/methods/get-v1/) utilise le même jeton. |
| `FUGACE_CLOUDFLARE_BILLING_DAY` | Jour d’ancrage UTC de secours entre 1 et 31. Utiliser le jour indiqué dans [Billable Usage](https://developers.cloudflare.com/billing/manage/billable-usage/). |
| `FUGACE_CLOUDFLARE_DEDICATED` | Définir à `true` uniquement si les coûts R2 et Workers de ce compte peuvent être intégralement attribués à Fugace. Sinon ils restent affichés séparément. |

L’inventaire additionne les tailles des objets finalisés sous `transfers/`. Il exclut les envois multipart inachevés et les autres préfixes. La collecte s’arrête après 50 pages de 1 000 objets ou 45 secondes. Un résultat incomplet est écarté. La capacité réservée inclut les brouillons, elle reste la référence pour les admissions.

Les statistiques du script Fugace couvrent les dernières 24 heures. La jauge [Workers Free](https://developers.cloudflare.com/workers/platform/limits/#requests) cumule les requêtes de tous les Workers du compte depuis minuit UTC sur les 100 000 disponibles par jour. Ces mesures Analytics peuvent être échantillonnées et sont actualisées à chaque collecte. Après minuit, la jauge attend le premier relevé du jour.

Fugace déduit le forfait gratuit de la [liste des abonnements du compte](https://developers.cloudflare.com/api/accounts/subscriptions/methods/get/) avec le jeton Billing Read. La mention apparaît pour un compte gratuit sans abonnement Workers distinct, hors contrat spécifique, si la vérification date de moins de deux heures et qu’aucun montant Workers non nul n’est remonté. Elle ne modifie pas les données de facturation. Les coûts du compte correspondent aux montants `BilledCost` en USD renvoyés pour le cycle Cloudflare actif. Les frais fixes et les autres produits ne sont pas ajoutés au budget.

La v2 demande les 31 derniers jours. Si elle est inaccessible ou vide, Fugace essaie la v1, sauf en cas de quota atteint. La v1 sélectionne les cycles par date de début. Les deux versions ne sont jamais additionnées. Fugace retient la période active R2 et Workers d’après `BillingPeriodStart` et, si disponible, `BillingPeriodEnd` (borne exclue). Plusieurs cycles incompatibles provoquent un avertissement. En l’absence de bornes complètes, Fugace estime le renouvellement à partir du jour configuré ou connu, limité au dernier jour des mois courts. Sans indication, le premier du mois UTC sert de référence. Un tiret indique un service sans ligne de coût.

Les [statistiques R2](https://developers.cloudflare.com/r2/platform/metrics-analytics/) utilisent `CLOUDFLARE_ANALYTICS_TOKEN`. Les jauges affichent les opérations réussies du compte et la part du bucket de transfert, par classe. Ces données peuvent être échantillonnées et ignorer certains échecs facturés. À défaut, les jauges indiquent les estimations locales. Le modèle suppose que Fugace bénéficie de toutes les franchises Standard, même en cas de partage. Des projets tiers peuvent avoir consommé une partie de ces franchises.

Sur un compte partagé, laisser `FUGACE_CLOUDFLARE_DEDICATED` absente ou à `false`. Pour chaque classe, le budget utilise le plus grand volume entre les opérations mesurées du bucket et les réservations locales. Les montants globaux de Cloudflare restent visibles sans suspendre les envois. Le bucket doit être dédié aux transferts Fugace.

## Alertes et seuil d’urgence

Définir `FUGACE_BUDGET_EMAIL` avec une adresse de réception unique et vérifier `RESEND_API_KEY` et `EMAIL_FROM`. Toutes les cinq minutes, Convex contrôle le cumul R2 et Workers du cycle Cloudflare et le cumul Convex du mois UTC. Les alertes à 50, 75, 90 et 100 % et au seuil d’urgence sont mises en file par Resend. Si plusieurs paliers sont franchis, seul le plus haut est signalé. La déduplication repart au début du cycle Cloudflare. Sans configuration e-mail, les protections et l’affichage des seuils fonctionnent toujours.

Les admissions recalculent le budget à chaque nouveau transfert. Le seuil de 100 % suspend les nouvelles réservations gratuites. Le seuil d’urgence (150 % par défaut) couvre toutes les offres. La reprise est automatique lorsque le cumul repasse sous le seuil, sous réserve des autres limites et de la pause manuelle. Les liens existants et les réservations acceptées restent accessibles.

La projection applique les tarifs et les franchises aux volumes extrapolés au rythme moyen de chaque période, journée en cours incluse. Elle ne descend jamais sous les coûts déjà retenus. Les écarts d’au moins 1 € et 25 % de l’estimation locale sont signalés pour les relevés comparables de moins de deux heures. Sur un compte partagé, la comparaison R2 porte sur les opérations du bucket. Ces indicateurs ne déclenchent aucune suspension.

## Convex

Pour la collecte horaire, configurer `FUGACE_CONVEX_USAGE_TOKEN` avec un jeton autorisé à lire la consommation du déploiement courant. L’application utilise l’URL interne `CONVEX_CLOUD_URL` et le [point de lecture de la consommation](https://docs.convex.dev/deployment-api/get-current-usage). Seuls les relevés mensuels avec `seedStatus=complete` sont acceptés. Une clé de déploiement classique donne des droits étendus. Éviter de la stocker dans l’application si un accès limité n’est pas disponible.

**Alternative sans clé supplémentaire**. Après une première collecte, depuis la racine du dépôt avec une CLI Convex authentifiée, lancer la commande suivante en remplaçant le nom du déploiement.

```sh
bun run scripts/pricing/import-usage.ts NOM_DU_DEPLOIEMENT
```

La commande lit et importe les compteurs du même déploiement. Cet import est ponctuel. La collecte suivante conserve le relevé en cas de jeton absent. Les appels, Go d’entrées/sorties, Go sortants et Go-heures d’actions sont mesurés. Leur coût reste une estimation au [tarif Starter Irlande](https://www.convex.dev/pricing), sans stockage, recherche ni partage des franchises avec d’autres projets.

## Polar

Configurer `POLAR_METRICS_TOKEN` avec un jeton d’organisation limité à `metrics:read`. À défaut, `POLAR_ORGANIZATION_TOKEN` est utilisé si présent. Le jeton et les identifiants produit doivent appartenir au même environnement que `POLAR_SERVER` (`sandbox` par défaut, `production` pour les ventes réelles).

Les [statistiques Polar](https://polar.sh/docs/api-reference/metrics/get) sont filtrées par les identifiants Plus et Pro mensuels et annuels configurés. Renseigner toutes les offres vendues. Sans identifiant, les chiffres portent sur toute l’organisation et la marge reste masquée. Les revenus et revenus nets sont les totaux de Polar en centimes divisés par 100. Vérifier la devise de règlement de l’organisation dans `POLAR_SETTLEMENT_CURRENCY` (USD par défaut, EUR également accepté). La devise affichée au client peut être différente. Les remboursements et frais déjà déduits par Polar ne sont pas déduits une deuxième fois.

## Interprétation et contrôles

- Les relevés Convex et Polar sont isolés par mois civil UTC. Le cycle Cloudflare peut traverser deux mois. Chaque collecte remplace le cumul précédent, sans le sommer une deuxième fois. Une source en erreur conserve son dernier relevé de la période active, daté et signalé dans l’interface. Les réponses brutes et les noms de fichiers ne sont pas enregistrés.
- Pour chaque service comparable, le budget retient le plus élevé entre l’estimation de Fugace et le coût disponible du fournisseur, même si ce dernier est plus ancien. Le taux de conversion indicatif est partagé avec le [simulateur](../packages/backend/shared/infrastructure.ts). Les journaux quotidiens affichent le modèle local seul. Les factures peuvent couvrir d’autres périodes et services.
- La marge variable est le revenu net Polar moins le coût retenu pour le budget. Elle nécessite des périodes dont les dates de début coïncident et des données de production, filtrées par produit, sans erreur et datant de moins de deux heures. Elle exclut les abonnements fixes et les frais généraux.
- Contrôler régulièrement les écarts avec [Cloudflare Billable Usage](https://developers.cloudflare.com/billing/manage/billable-usage/), le suivi d’équipe Convex et le tableau Polar. Une dépense réelle peut dépasser le seuil de suspension du gratuit.
