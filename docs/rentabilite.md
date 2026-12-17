# Fugace — coût des transferts et marge des abonnements

Estimation du 17 décembre 2026. **Garder les volumes de Plus et Pro et surveiller les téléchargements par lien.** Les deux offres couvrent les coûts techniques simulés avec un destinataire, même lorsque tous les plafonds sont atteints. En revanche, la répétition des téléchargements peut absorber la marge. Il manque les factures, la répartition des usages et les coûts d’exploitation pour conclure sur le bénéfice réel.

## Effet des limites

Le forfait gratuit permet **3 transferts de 3 fichiers maximum chacun sur 24 h glissantes**, avec **500 Mo au total**. Un seul envoi de 500 Mo épuise le volume disponible. On peut aussi envoyer 200 Mo, puis 200 Mo et enfin 100 Mo. À tous les plafonds avec un destinataire et des fichiers de même taille, le coût marginal simulé passe de **0,049 à 0,022 € par compte et par mois**.

Sur 24 h glissantes, **Plus passe de 100 à 25 transferts pour 15 Go** et **Pro de 200 à 50 transferts pour 50 Go**. Les volumes par transfert restent inchangés. Plus permet donc jusqu’à 375 fichiers par jour et Pro jusqu’à 1 000. À volume égal, limiter le nombre de fichiers réduit les opérations de signature, de vérification et de téléchargement.

Le [serveur de téléchargement](../packages/backend/convex/transferDownloads.ts) limite chaque transfert à **10 téléchargements** partagés entre les destinataires. Un fichier demandé séparément et un ZIP complet coûtent chacun une place. Les ouvertures de page et les demandes refusées peuvent encore engendrer des appels Convex.

## Marge par abonné sur 30 jours

Hypothèses TTC du [README](../README.md#6-configurer-les-abonnements-polar), à remplacer par le catalogue réel. Le déploiement de développement renvoyait des prix absents. L’annuel est ramené au mois, avec un seul paiement par an. Tous les montants du tableau sont en euros, par mois, hors frais fixes et avant franchises partagées.

| Abonnement TTC | CA HT | Frais variables de paiement et de virement | Disponible avant infrastructure | Marge en usage régulier | Marge à tous les plafonds, 1 destinataire | Marge à tous les plafonds, 10 destinataires |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Plus 5,90 €/mois | 4,92 | 0,87 | 4,05 | 3,99 | 3,38 | 2,13 |
| Plus 59 €/an | 4,10 | 0,38 | 3,72 | 3,67 | 3,05 | 1,81 |
| Pro 12,90 €/mois | 10,75 | 1,35 | 9,40 | 9,22 | 7,47 | 4,19 |
| Pro 129 €/an | 8,96 | 0,78 | 8,18 | 8,00 | 6,25 | 2,98 |

Les calculs conservent les montants non arrondis. Chaque destinataire ouvre chaque lien une fois et télécharge soit le fichier unique, soit le ZIP entier. Le Worker lit chaque fichier du ZIP séparément dans R2.

| Profil simulé, répété chaque jour | Gratuit | Plus | Pro |
| --- | ---: | ---: | ---: |
| Régulier, 10 % du volume, fichiers de 500 Mo au plus, 1 destinataire | 0,003 € | 0,054 € | 0,181 € |
| 100 % du volume, un gros fichier par envoi, 1 destinataire | 0,018 € | 0,492 € | 1,601 € |
| Tous les plafonds, fichiers de même taille, 1 destinataire | 0,022 € | 0,667 € | 1,929 € |
| Idem, 3 destinataires | 0,030 € | 0,944 € | 2,657 € |
| Idem, 10 destinataires | 0,059 € | 1,914 € | 5,204 € |

À tous les plafonds, avec un destinataire, les **0,67 € de Plus** se répartissent entre R2 (0,32 €) et Convex (0,35 €). Pour **Pro, 1,93 €** se répartissent entre R2 (1,02 €) et Convex (0,91 €). Ces profils ne donnent aucune borne absolue.

À tous les plafonds et à 100 ms par opération simulée, la marge reste positive avec dix téléchargements complets par lien. Le modèle suppose que le Worker reste dans son forfait pour le relais des fichiers et des ZIP. À 300 ms, un seul destinataire coûte 1,07 € sur Plus et 2,98 € sur Pro par mois.

## Seuil pour l’ensemble du service

Avec **1 000 gratuits** qui envoient chacun un fichier de 50 Mo par jour, et des abonnés en usage régulier, **2 Plus mensuels ou 1 Pro mensuel** couvrent les dépenses modélisées. En annuel, il faut 3 Plus ou 1 Pro. Ces seuils supposent que les franchises sont disponibles pour Fugace et que les autres frais sont nuls.

Exemple avec ces 1 000 gratuits, 20 Plus et 5 Pro mensuels en usage régulier. Sur les 182,50 € TTC, il reste 127,90 € après TVA et frais variables. R2 coûte 1,64 €, Convex 0,46 € et les frais fixes 6,77 €. La marge est de **119,03 €/mois** avant les postes exclus ci-dessous. Si les payants atteignent tous leurs plafonds, elle passe à **107,90 €** avec un destinataire et **68,05 €** avec dix.

## Hypothèses et sources

Relancer `bun run scripts/pricing/estimate.ts` depuis la racine. Le [modèle](../scripts/pricing/model.ts) reprend les [limites par défaut](../packages/backend/shared/plans.ts) et le [découpage des fichiers](../packages/backend/shared/transfers.ts). Modifier les prix et les paramètres de simulation dans le modèle sans toucher à Polar.

- Vente en France métropolitaine, [TVA de 20 %](https://www.economie.gouv.fr/entreprises/gerer-sa-fiscalite-et-ses-impots/autres-impots-et-taxes/entreprises-ce-que-vous-devez-savoir-sur-la-tva), [1 € pour 1,0704 USD au 16 décembre](https://www.ecb.europa.eu/stats/policy_and_exchange_rates/euro_reference_exchange_rates/html/eurofxref-graph-usd.en.html). [Polar Starter](https://polar.sh/docs/merchant-of-record/fees) prélève 5 % du TTC et 0,50 USD par paiement, plus 1,5 % pour une carte émise hors États-Unis. Pour un [virement en zone euro](https://polar.sh/docs/features/finance/payouts), prévoir 0,50 % du solde et 0,25 USD, avec une provision de 2 USD si aucun autre virement dans les 30 jours précédents. Un virement par mois pour tout le service.
- [R2 Standard](https://developers.cloudflare.com/r2/pricing/) facture la moyenne des pics quotidiens. Hypothèse prudente de pics simultanés égaux au volume quotidien, sans retard de purge. Tarif prospectif de 0,0185 USD/Go-mois, contre 0,015 actuellement. La hausse s’applique le 1er janvier 2027 aux nouveaux abonnements à l’usage, le 15 mars aux existants. Sortie gratuite. Classes A et B à 4,50 et 0,36 USD par million. Un PUT ou, au-delà de 64 Mio, un envoi par partie de 16 Mio et trois opérations de gestion. Chaque fichier nécessite deux HEAD pour l’envoi, puis un GET par destinataire.
- [Convex Starter en Irlande](https://www.convex.dev/pricing) coûte 2,86 USD par million d’appels, 0,429 USD par Go-heure, 0,286 USD par Go d’entrées/sorties de base et 0,1716 USD par Go sortant. Estimation de 10 ko en base et 2 ko sortants par appel. Les fichiers transitent par R2. Pour chaque transfert, compter création, validation, partage, actualisation de la liste, une signature par fichier ou lot de trois parties, une ouverture par destinataire et une signature par fichier téléchargé.
- [Actions Node](https://docs.convex.dev/production/state/limits) estimées à 0,5 Go et 100 ms par signature, partage, ouverture, vérification de fichier et part de purge d’un transfert. Ces durées et les octets par appel sont des hypothèses à mesurer. Le calcul du parc ajoute les tâches planifiées et 100 ms par passage de purge. Il déduit une seule fois les franchises Convex (1 million d’appels, 20 Go-h, 1 Go en base en lecture/écriture et 1 Go sortant) et R2 (10 Go-mois, 1 million A, 10 millions B), puis arrondit les unités R2 au supérieur.
- [Workers Paid](https://developers.cloudflare.com/workers/platform/pricing/) à 5 USD/mois. Hors dépassements CPU des ZIP et requêtes, [emails Resend](https://resend.com/pricing), stockage des métadonnées, authentification, avatars, reprises, incidents, remboursements, litiges, écarts de change, domaine, acquisition, support et rémunérations. Déduire ces frais de la marge du parc. Les provisions mensuelles ne prédisent pas les dates d’encaissement.

## Suivi dans Fugace

Le [tableau d’administration](../README.md#administration-des-transferts) applique les mêmes tarifs variables via [le calcul partagé](../packages/backend/shared/infrastructure.ts). Il utilise les tailles déclarées et les autorisations observées au lieu de répéter une journée type. Il ajoute les dépassements Workers estimés sur les requêtes de téléchargement et une provision de 1 s CPU par ZIP. Les frais fixes des simulations commerciales restent hors de ce compteur. Les [relevés externes](synchronisation.md) peuvent augmenter la dépense retenue pour le budget. La colonne historique conserve la seule estimation locale.

## À suivre après le changement de plafonds

Relever sur 30 jours les prix et commissions Polar, les pics R2, les actions et octets facturés par Convex et le CPU des ZIP. Comparer les médianes et les 95ᵉ et 99ᵉ centiles de fichiers par compte, de téléchargements par transfert et de durée des actions. Surveiller aussi les retards de [purge](../packages/backend/convex/transferCleanupDb.ts). Les lots pleins de 32 transferts ou 250 réservations déclenchent un traitement supplémentaire. Les réservations expirées ne comptent plus dans le quota, mais un retard de suppression des fichiers augmente le stockage.
