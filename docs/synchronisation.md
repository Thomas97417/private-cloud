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
| `CLOUDFLARE_BILLING_TOKEN` | Jeton avec **Billing Read**. Fugace interroge en priorité l’[API v2](https://developers.cloudflare.com/api/billing/usage/methods/query/) à accès restreint. La [v1](https://developers.cloudflare.com/api/billing/usage/methods/get-v1/) utilise le même jeton. |
| `FUGACE_CLOUDFLARE_DEDICATED` | Définir à `true` uniquement si les coûts R2 et Workers de ce compte peuvent être intégralement attribués à Fugace. Sinon ils restent affichés séparément. |

L’inventaire additionne les tailles des objets finalisés sous `transfers/`. Il exclut les envois multipart inachevés et les autres préfixes. La collecte s’arrête après 50 pages de 1 000 objets ou 45 secondes. Un résultat incomplet est écarté. La capacité réservée inclut les brouillons, elle reste la référence pour les admissions.

Les statistiques du script Fugace couvrent les dernières 24 heures. La jauge [Workers Free](https://developers.cloudflare.com/workers/platform/limits/#requests) cumule les requêtes de tous les Workers du compte depuis minuit UTC sur les 100 000 disponibles par jour. Ces mesures Analytics peuvent être échantillonnées et sont actualisées à chaque collecte. Après minuit, la jauge attend le premier relevé du jour.

Fugace déduit le forfait gratuit de la [liste des abonnements du compte](https://developers.cloudflare.com/api/accounts/subscriptions/methods/get/) avec le jeton Billing Read. La mention apparaît pour un compte gratuit sans abonnement Workers distinct, hors contrat spécifique, si la vérification date de moins de deux heures et qu’aucun montant Workers non nul n’est remonté. Elle ne modifie pas les données de facturation. Les coûts du compte correspondent aux montants `BilledCost` en USD renvoyés pour le mois civil UTC. Les frais fixes et les autres produits ne sont pas ajoutés au budget.

Si la v2 est inaccessible ou renvoie une liste vide, Fugace essaie la v1, sauf en cas de quota atteint. La v1 sélectionne les cycles par date de début. Fugace inclut donc le mois précédent dans la requête et filtre ensuite les lignes sur le mois en cours. Les deux versions ne sont jamais additionnées. La v1 peut omettre des corrections sur des périodes déjà facturées. La carte affiche la version utilisée et le dernier jour disponible. Un tiret indique un service sans ligne de coût. Si aucun relevé n’est exploitable, le dernier résultat valide du mois reste affiché avec un avertissement.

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

- Les relevés sont isolés par mois civil UTC. Chaque collecte remplace le cumul précédent, sans le sommer une deuxième fois. Une source en erreur conserve son dernier relevé du mois, daté et signalé dans l’interface. Les réponses brutes et les noms de fichiers ne sont pas enregistrés.
- Pour chaque service comparable, le budget retient le plus élevé entre l’estimation de Fugace et le coût disponible du fournisseur, même si ce dernier est plus ancien. Le taux de conversion indicatif est partagé avec le [simulateur](../packages/backend/shared/infrastructure.ts). Les journaux quotidiens affichent le modèle local seul. Les factures peuvent couvrir d’autres périodes et services.
- La marge variable est le revenu net Polar moins le coût retenu pour le budget. Elle nécessite des données de production, filtrées par produit, sans erreur et datant de moins de deux heures. Elle exclut les abonnements fixes et les frais généraux.
- Contrôler régulièrement les écarts avec [Cloudflare Billable Usage](https://developers.cloudflare.com/billing/manage/billable-usage/), le suivi d’équipe Convex et le tableau Polar. Une dépense réelle peut dépasser le seuil de suspension du gratuit.
