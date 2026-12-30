# Private Cloud

Le forfait gratuit de Private Cloud permet de transférer jusqu’à 500 Mo entre deux appareils sur 24 heures glissantes, en 3 envois maximum de 3 fichiers chacun. L’émetteur se connecte et reçoit un lien, un code de transfert et un QR code. Les destinataires ont deux heures après l’envoi et se partagent 10 téléchargements sans compte.

L’application utilise React, TanStack Start, Convex, Better Auth et Cloudflare R2. Les fichiers sont envoyés directement du navigateur vers R2. Convex vérifie les fichiers reçus, gère les liens et lance la purge des transferts expirés toutes les cinq minutes.

## Après clonage

Prévoir Bun `1.3.0`, Node.js `22.12+` pour Vite et Wrangler, un compte Convex et un compte Cloudflare avec R2 activé. Pour l’inscription par email, il faut aussi une clé Resend. OpenSSL est utilisé dans la commande qui génère le secret Better Auth.

### 1. Installer les dépendances et initialiser Convex

Depuis la racine du clone, installer les dépendances et associer le dépôt à un déploiement Convex de développement.

```bash
bun install
bun run dev:setup
```

La CLI enregistre le déploiement choisi dans `packages/backend/.env.local`, notamment dans `CONVEX_DEPLOYMENT`. Dans un worktree, copier les fichiers locaux répertoriés dans [.worktreeinclude](.worktreeinclude) s’ils existent. Démarrer le frontend et Convex depuis le même checkout.

### 2. Relier le frontend au déploiement Convex

Créer `apps/web/.env` et y copier les deux URL du **même déploiement Development** depuis le dashboard Convex.

```dotenv
VITE_CONVEX_URL=https://ton-deploiement.convex.cloud
VITE_CONVEX_SITE_URL=https://ton-deploiement.convex.site
```

L’URL en `.cloud` sert au client Convex et celle en `.site` aux routes HTTP de l’authentification. Copier les URL complètes affichées, y compris leur suffixe régional. Garder les secrets dans **Settings → Environment Variables** du déploiement Convex. Les variables `VITE_*` sont accessibles au navigateur. [Variables d’environnement Convex](https://docs.convex.dev/production/environment-variables)

Les pages `/terms` et `/privacy` affichent les coordonnées publiques de l’exploitant. Les variables frontend `VITE_LEGAL_OPERATOR` et `VITE_LEGAL_CONTACT_EMAIL` définissent son nom et son adresse e-mail de contact pour chaque déploiement.

### 3. Configurer la connexion et les emails

Renseigner les variables d’authentification sur le déploiement **Development**. Les fonctions Convex lisent les valeurs de ce déploiement. Le script ci-dessous s’exécute depuis la racine du clone.

```bash
cd packages/backend
bunx --bun convex env set SITE_URL http://localhost:3001
bunx --bun convex env set BETTER_AUTH_URL http://localhost:3001
bunx --bun convex env set BETTER_AUTH_SECRET "$(openssl rand -base64 32)"
cd ../..
```

Générer le secret une seule fois par déploiement. `SITE_URL` définit l’origine autorisée et `BETTER_AUTH_URL` sert de base pour les liens et les retours de connexion. En production, renseigner l’origine HTTPS publique du site dans les deux variables du déploiement **Production**. [Convex et Better Auth avec TanStack Start](https://labs.convex.dev/better-auth/framework-guides/tanstack-start)

Ajouter aussi ces variables dans **Settings → Environment Variables** de Convex. Resend envoie les emails de vérification et de réinitialisation du mot de passe.

| Variable | Valeur |
| --- | --- |
| `RESEND_API_KEY` | Clé d’envoi Resend |
| `EMAIL_FROM` | Adresse d’expédition sur un domaine vérifié dans Resend, par exemple `Private Cloud <bonjour@ton-domaine.fr>` |

Pour tester avec ton propre compte avant de vérifier un domaine, mettre `onboarding@resend.dev` dans `EMAIL_FROM` et créer le compte Private Cloud avec l’adresse associée au compte Resend. [Expéditeur de test Resend](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain)

Pour utiliser les boutons de connexion sociale, créer les applications OAuth et configurer leurs identifiants dans Convex. En production, reprendre l’origine publique du site pour les URL de retour.

| Fournisseur | Variables dans Convex | URL de retour locale |
| --- | --- | --- |
| Google | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | `http://localhost:3001/api/auth/callback/google` |
| GitHub | `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | `http://localhost:3001/api/auth/callback/github` |

Better Auth exige la vérification de l’adresse locale avant une liaison OAuth automatique. Un changement d’adresse demande une confirmation sur l’ancienne adresse puis une vérification de la nouvelle. Seul le dernier lien de récupération émis est utilisable, pendant 15 minutes. Une réinitialisation réussie ferme toutes les sessions. Les liens de récupération antérieurs à cette mise à jour nécessitent une nouvelle demande.

Les limites de requêtes d’authentification sont partagées dans Convex. Vérifier en préproduction que le proxy transmet une adresse client fiable dans `CF-Connecting-IP` et que deux clients distincts ne partagent pas le même compteur. Les envois d’e-mails ont aussi une limite par compte ou par adresse.

### 4. Configurer le bucket de transfert R2

Créer un bucket R2 privé de classe **Standard**, dédié aux transferts. Dans **R2 → Overview → API Tokens → Manage**, choisir **Create Account API token**. Donner au jeton un nom reconnaissable comme `private-cloud-r2-transferts-dev`, sélectionner **Object Read & Write**, puis limiter l’accès à ce bucket. Copier l’**Access Key ID**, la **Secret Access Key** et l’URL **S3 API**. La clé secrète s’affiche une seule fois. [Créer des clés S3 pour R2](https://developers.cloudflare.com/r2/get-started/s3/#2-generate-api-credentials)

Renseigner les quatre variables du bucket de transfert dans Convex.

| Valeur Cloudflare | Variable Convex |
| --- | --- |
| Nom exact du bucket, par exemple `private-cloud` | `R2_TRANSFERS_BUCKET` |
| Endpoint S3 en HTTPS, sans le suffixe `/nom-du-bucket` | `R2_TRANSFERS_ENDPOINT` |
| Access Key ID | `R2_TRANSFERS_ACCESS_KEY_ID` |
| Secret Access Key | `R2_TRANSFERS_SECRET_ACCESS_KEY` |

Les [plafonds des offres](packages/backend/shared/plans.ts) s’appliquent à chaque nouvel envoi. Un brouillon réserve le nombre d’octets annoncé et un transfert pendant 24 heures glissantes, même après annulation. Une reprise du même brouillon ne consomme rien de plus.

| Offre | Volume par envoi | Fichiers par envoi | Volume sur 24 h | Envois sur 24 h |
| --- | ---: | ---: | ---: | ---: |
| Gratuit | 500 Mo | 3 | 500 Mo | 3 |
| Plus | 2 Go | 15 | 15 Go | 25 |
| Pro | 5 Go | 20 | 50 Go | 50 |

`TRANSFER_DAILY_BYTES` permet de réduire le volume gratuit sur un déploiement de test. Laisser cette variable absente pour utiliser les plafonds publics. Une valeur supérieure à `500000000` octets ne relève pas le plafond public. Une valeur inférieure à 500 Mo réduit aussi le plafond par envoi dans le catalogue et l’espace de transfert. Les pages statiques présentent la grille publique. Les offres payantes ignorent cette variable.

Dans **Settings → CORS Policy** du bucket de transfert, ajouter l’objet ci-dessous à la liste existante. Pour une liste vide, coller le tableau complet. En production, autoriser l’origine HTTPS du frontend. [Configuration CORS de R2](https://developers.cloudflare.com/r2/buckets/cors/)

```json
[
  {
    "AllowedOrigins": ["http://localhost:3001"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": [
      "Cache-Control",
      "Content-Disposition",
      "Content-Type",
      "If-None-Match"
    ],
    "MaxAgeSeconds": 3600
  }
]
```

Dans **Object Lifecycle Rules**, ajouter une règle de secours pour le préfixe `transfers/`. Configurer la suppression des objets et l’abandon des envois multipart incomplets après un jour. Convex lance sa propre purge des transferts après leur expiration et des brouillons après deux heures. [Cycle de vie des objets R2](https://developers.cloudflare.com/r2/buckets/object-lifecycles/)

#### Configurer le secret de téléchargement

Générer une valeur dédiée avec `openssl rand -base64 32`, différente pour chaque environnement. Utiliser **la même valeur** pour `TRANSFER_DOWNLOAD_SECRET` côté Convex et côté Worker.

1. Dans Convex, ajouter la variable dans **Settings → Environment Variables** du déploiement ciblé.
2. En local, créer `apps/web/.dev.vars` (ignoré par Git) avec une ligne `TRANSFER_DOWNLOAD_SECRET=<valeur générée>`, puis redémarrer Vite.
3. En production, ajouter la variable comme [secret d’exécution du Worker](https://developers.cloudflare.com/workers/configuration/secrets/) dans **Settings → Variables and Secrets**. Ne jamais utiliser un préfixe `VITE_` ni réutiliser `BETTER_AUTH_SECRET`.

Le Worker signe chaque demande de fichier à destination de Convex. En cas de secret absent, trop court (moins de 32 caractères) ou différent, les téléchargements et les aperçus échouent sans exposer de lien de lecture R2 au navigateur.

Au clic sur « Télécharger » ou « Tout télécharger », le navigateur envoie le code du transfert en POST au Worker. Celui-ci utilise `TRANSFER_DOWNLOAD_SECRET` pour générer un ticket chiffré valable 30 secondes, limité au fichier choisi ou au ZIP. Le navigateur lance ensuite le téléchargement en GET avec ce ticket. Convex vérifie l’accès et décompte le téléchargement à cette étape. Un téléchargement déjà lancé peut durer plus de 30 secondes. Les URL contenant un ticket restent privées et ne doivent pas apparaître dans les journaux.

Pour toutes les offres, le lien, le code, le QR code et les anciens liens d’un même transfert partagent un compteur. Chaque fichier individuel ou ZIP complet consomme une place dès l’autorisation, même si le téléchargement est interrompu. Les entrées suivantes du ZIP restent soumises à l’expiration et à la révocation. Ouvrir le lien et afficher les aperçus privés de l’expéditeur ne consomme rien. Les transferts antérieurs à la mise à jour démarrent à zéro et les anciennes URL R2 déjà signées expirent sous cinq minutes.

### 5. Démarrer et vérifier un transfert

```bash
bun run dev
```

1. Ouvrir [Private Cloud en local](http://localhost:3001) et se connecter.
2. Sur `/transfert`, choisir « Envoyer », envoyer un petit fichier et copier le lien généré. L’ancienne adresse `/upload` redirige vers cette page.
3. Ouvrir ce lien dans une fenêtre de navigation privée et télécharger le fichier. Vérifier qu’il reste neuf téléchargements dans la liste des transferts actifs de l’expéditeur.
4. Sans se connecter, cliquer sur « Accéder aux transferts » depuis l’accueil, puis choisir « Recevoir ». Coller le lien ou saisir la partie après le `#`. Les quatre groupes de quatre caractères sont acceptés avec ou sans tirets, en majuscules ou en minuscules.
5. Révoquer le lien depuis l’écran d’envoi et vérifier que le lien et le code ne permettent plus de télécharger les fichiers.
6. Sur un autre transfert de plusieurs fichiers, alterner téléchargements individuels et archives ZIP. Le dixième doit fonctionner et le suivant doit afficher la limite atteinte, y compris depuis un autre navigateur.

Les tests locaux du compteur et du Worker se lancent avec `bun test ./packages/backend/tests/download-quota.test.ts` et `bun run --cwd apps/web test:downloads`. Ils simulent Convex et le stockage.

Chaque transfert dispose de budgets distincts de 60 ouvertures et de 60 lectures individuelles par minute, aperçus compris. Les ZIP sont limités à deux générations simultanées et à un débit de quatre démarrages par minute. Les réservations sont renouvelées à chaque fichier et expirent après dix minutes sans renouvellement. La révocation empêche toute nouvelle autorisation, y compris pour le fichier suivant d’un ZIP. Un fichier dont la lecture est déjà autorisée peut finir de se télécharger.

Convex utilise `BETTER_AUTH_SECRET` pour retrouver le même code dans les transferts actifs. Changer ce secret invalide les codes déjà émis. L’index `by_code_hash` contient uniquement les empreintes des codes. L’index `by_share_hash` reste dédié aux reprises d’envoi et aux anciens liens.

Pour tester le QR code entre deux appareils, servir le frontend à une URL HTTPS accessible aux deux et configurer cette origine dans Convex et dans le CORS de R2. Après une modification de `apps/web/.env`, relancer le frontend.

### 6. Configurer les abonnements Polar

La page `/pricing` présente le forfait gratuit et les offres Plus et Pro. Le [composant Convex Polar](https://www.convex.dev/components/polar) synchronise les tarifs. Chaque fréquence de facturation correspond à son propre produit dans Polar. [Variantes de produits Polar](https://polar.sh/docs/features/products#variants)

1. Dans [Polar Sandbox](https://sandbox.polar.sh/), créer les produits du tableau ci-dessous avec un prix fixe en EUR, taxes incluses, pour chacun. Si les produits mensuels existent déjà, conserver leurs identifiants et ajouter les produits annuels. Définir les montants annuels dans Polar. Les deux fréquences d’une même offre donnent les mêmes plafonds de transfert. Publier les produits et activer le changement d’offre dans le portail client. Désactiver les abonnements multiples par client. [Visibilité des produits](https://polar.sh/docs/features/products#visibility)
2. Créer un jeton d’organisation avec les droits `products:read`, `customers:write`, `checkouts:write` et `customer_sessions:write`. Le renseigner sur le déploiement Convex comme `POLAR_ORGANIZATION_TOKEN` et régler `POLAR_SERVER` sur `sandbox`. Renseigner les identifiants de produits dans les variables du tableau.
3. Créer un webhook sur l’URL Convex `.convex.site` suivie de `/polar/events`. Sélectionner `product.created`, `product.updated`, `subscription.created` et `subscription.updated`. Renseigner sa clé de signature sur Convex comme `POLAR_WEBHOOK_SECRET` et relancer `bun run dev:server` pour enregistrer la route.
4. Depuis `packages/backend`, exécuter `bunx --bun convex run billing:syncProducts` pour importer les produits. Sur `/pricing`, comparer les prix par mois dans les modes « Mensuel » et « Annuel ». Vérifier le total annuel lors de l’achat de test, puis vérifier l’offre et les plafonds dans `/transfert`. Tester aussi le passage du mensuel à l’annuel depuis le portail Polar.

| Produit Polar | Récurrence | Tarif proposé | Variable Convex |
| --- | --- | --- | --- |
| Plus mensuel | Tous les mois | 5,90 € | `POLAR_PLUS_PRODUCT_ID` |
| Pro mensuel | Tous les mois | 12,90 € | `POLAR_PRO_PRODUCT_ID` |
| Plus annuel | Tous les ans | À définir | `POLAR_PLUS_YEARLY_PRODUCT_ID` |
| Pro annuel | Tous les ans | À définir | `POLAR_PRO_YEARLY_PRODUCT_ID` |

Pour chaque offre, fixer le prix du produit annuel à un montant inférieur à douze mensualités. Le montant saisi dans Polar est celui facturé à l’année. `/pricing` propose l’annuel pour les offres qui respectent cette condition et affiche le montant annuel divisé par douze. Avec deux mensualités offertes, les tarifs mensuels du tableau correspondent à 59,00 €/an pour Plus et à 129,00 €/an pour Pro.

Pour estimer la marge de ces offres, consulter [les scénarios de rentabilité](docs/rentabilite.md) et lancer `bun run scripts/pricing/estimate.ts`. Cette simulation locale ne modifie aucun produit Polar.

Passer en production avec une organisation, des produits, un jeton et un webhook Polar de production après validation de l’éligibilité du service par Polar. Régler `POLAR_SERVER` sur `production` et utiliser l’URL publique du site pour `SITE_URL`. Le webhook et la synchronisation doivent cibler le même déploiement Convex que le frontend. [Documentation du composant](https://github.com/convex/polar#usage)

#### Consulter le catalogue et modifier les tarifs

Les prix sont définis dans **Polar → Catalog**. Pour voir la copie synchronisée, ouvrir **Data** dans le déploiement Convex utilisé par le site, sélectionner le composant **`polar`** au-dessus de la liste des tables, puis ouvrir **`products`**. Le champ `priceAmount` dans `prices` contient le tarif en centimes. [Navigation dans les composants Convex](https://docs.convex.dev/components/using#dashboard)

Modifier le produit correspondant à l’offre et à la fréquence dans Polar. Conserver un seul prix fixe actif en EUR sur ce produit. Dès que Convex traite le webhook `product.updated`, le nouveau tarif s’affiche sur `/pricing`. [Événement `product.updated`](https://polar.sh/docs/api-reference/webhooks/product.updated)

Si `/pricing` affiche encore l’ancien tarif, ouvrir **Settings → Webhooks** dans Polar, sélectionner le webhook du déploiement concerné et vérifier dans **Deliveries** que `product.updated` a reçu une réponse `2xx`. La synchronisation manuelle permet d’importer le catalogue initial ou de rattraper une livraison en échec. [Configuration des webhooks Polar](https://polar.sh/docs/integrate/webhooks/endpoints)

Depuis `packages/backend`, utiliser ces commandes pour le déploiement de production. `billing:syncProducts` se termine sans affichage. `billing:getCatalog` affiche les tarifs utilisés par `/pricing`. Pour le développement, retirer `--prod`.

```bash
# Synchroniser les produits depuis Polar
bunx --bun convex run --prod billing:syncProducts

# Vérifier les tarifs enregistrés
bunx --bun convex run --prod billing:getCatalog
```

## Administration des transferts

La page `/admin` demande une connexion. Pour ouvrir l’accès, se connecter avec le compte voulu, ouvrir `/admin` et copier son identifiant sur l’écran « Accès réservé ». Sur le déploiement Convex correspondant, dans **Settings → Environment Variables**, définir `FUGACE_ADMIN_USER_IDS` avec cet identifiant Better Auth. Séparer plusieurs identifiants par des virgules. Recharger la page. Le lien **Administration** apparaît dans le menu du compte. Sans cette variable, personne ne peut lire les dépenses ou modifier les protections depuis l’application. La retirer révoque l’accès sans désactiver les limites.

Les réglages sont propres à chaque déploiement. Ils persistent dans Convex. Au premier déploiement, la purge planifiée toutes les cinq minutes reprend les transferts existants par lots. Les nouveaux envois attendent la fin de ce comptage si des données existent déjà. Les anciens envois du jour sont inclus dans le total, sans reconstituer leur offre ni toutes les opérations passées.

| Réglage initial | Effet sur les nouveaux transferts |
| --- | --- |
| 1 000 Go de stockage simultané | Toutes offres confondues. Le volume annoncé est réservé dès la création, jusqu’à confirmation de suppression, même après annulation. |
| 3 000 envois par jour | Tous les brouillons créés entre deux minuits UTC. Reprendre le même brouillon ne consomme rien de plus. Les quotas personnels restent sur 24 heures glissantes. |
| Seuil gratuit de 80 % | Suspend le gratuit à 800 Go réservés ou 2 400 envois. Le nombre d’envois est arrondi à l’entier supérieur. Une baisse du stockage ou le changement de jour peut rouvrir le gratuit. |
| Budget de 25 € | Suspend les nouveaux envois gratuits dès que le cumul des dépenses variables des cycles actifs atteint ce seuil. Chaque fournisseur se renouvelle séparément. |
| Seuil d’urgence de 150 % | À 37,50 € par défaut, suspend aussi les nouveaux envois Plus et Pro. Réglable de 100 à 1 000 %. Les réservations et téléchargements en cours sont préservés. |
| Suspension manuelle, désactivée | Bloque les nouveaux envois pour toutes les offres jusqu’à la levée de la suspension. Les brouillons déjà réservés et les téléchargements restent disponibles. |

Le tableau affiche le détail par fournisseur et un historique quotidien des cycles actifs. Les [hypothèses de coûts](docs/rentabilite.md) reposent sur les réservations, les pics journaliers de volume réservé et les autorisations de téléchargement. Les envois interrompus peuvent être surévalués. Les reprises, refus, ouvertures répétées et usages externes peuvent coûter davantage. Les franchises sont supposées disponibles pour Fugace. Le modèle provisionne 1 seconde CPU par ZIP et 100 ms par action Convex. Les abonnements fixes sont exclus. Cloudflare suit son cycle de facturation et Convex le mois UTC. La projection est indicative.

### Synchronisation des fournisseurs

Les [instructions de connexion](docs/synchronisation.md) détaillent les accès, les périodes et le calcul du budget. Les relevés sont collectés côté serveur chaque heure et à la demande dans **Administration → Synchroniser**. Les clés restent dans les variables du déploiement Convex. Le tableau distingue le stockage R2 finalisé, les relevés des fournisseurs et les estimations locales.

Configurer `FUGACE_BUDGET_EMAIL` sur Convex avec l’adresse de réception des alertes. Le composant Resend utilise les mêmes `EMAIL_FROM` et `RESEND_API_KEY` que l’authentification. Un contrôle toutes les cinq minutes couvre les seuils de 50, 75, 90 et 100 % ainsi que le seuil d’urgence.

**Le budget ne plafonne pas la facture.** Conserver les alertes Cloudflare et surveiller les factures Convex. Le tableau ne modifie aucun paramètre de facturation chez les fournisseurs.

## Suivi des erreurs avec Sentry

Le [guide Sentry](docs/sentry.md) explique comment configurer les deux projets, tester le filtrage des données et envoyer les source maps depuis le build. Sans DSN, aucun rapport ne part vers Sentry.

## Déployer en production

Dans Convex **Production**, configurer les variables d’authentification et de stockage des étapes 3 et 4. Utiliser l’origine HTTPS du Worker dans `SITE_URL`, `BETTER_AUTH_URL` et `AllowedOrigins` du bucket R2. Configurer `TRANSFER_DOWNLOAD_SECRET` des deux côtés avant de déployer le backend depuis `packages/backend` avec `bunx --bun convex deploy`, puis le Worker dans la même fenêtre. Les anciennes pages ouvertes doivent être rechargées. Les URL de lecture R2 déjà émises par la version précédente peuvent rester valides jusqu’à cinq minutes.

Pour Cloudflare Workers Builds, choisir la racine du dépôt comme **Root directory**. Renseigner `VITE_CONVEX_URL` et `VITE_CONVEX_SITE_URL` dans les variables de build avec les URL du déploiement Convex **Production**. Exécuter les mêmes commandes depuis la racine pour un déploiement manuel, avec ces variables exportées dans le terminal. [Configuration Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

| Réglage | Commande |
| --- | --- |
| Build command | `bun run --cwd apps/web build` |
| Deploy command | `bun run --cwd apps/web deploy` |

Le build Vite utilise `apps/web/wrangler.jsonc`. La commande de déploiement cible `apps/web/dist/server/wrangler.json`, qui associe le serveur compilé aux fichiers statiques.

### Référencement de Fugace

L’origine canonique est `https://fugace.link` par défaut. Pour changer de domaine, définir `VITE_SITE_URL` au build avec la nouvelle origine HTTPS, sans chemin ni paramètres. Garder la même valeur sur les builds de prévisualisation. Seule l’origine canonique autorise l’indexation. La variable `VITE_CONVEX_SITE_URL` reste réservée aux appels HTTP vers Convex.

TanStack Start rend les titres, descriptions, URL canoniques, cartes Open Graph et X ainsi que les données JSON-LD dans le HTML initial. Le [sitemap](https://fugace.link/sitemap.xml) contient l’accueil, les tarifs et les deux pages légales. Pour ajouter une page, renseigner [publicPages](apps/web/src/lib/seo/pages.ts), utiliser `head: publicPageHead` dans sa route et mettre à jour les URL attendues dans les tests.

Les autres pages héritent de `noindex, nofollow`, y compris les écrans de transfert, le compte et le retour de paiement. Le [fichier robots](https://fugace.link/robots.txt) laisse les robots consulter les pages HTML pour [lire la directive noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing). Le contrôle d’accès reste assuré par l’application et Convex.

Sur `/pricing`, le serveur charge uniquement le catalogue public `billing:getCatalog`. Si Convex ne répond pas sous deux secondes, les plafonds des offres restent affichés et le navigateur reprend le chargement des prix. Le compte et l’abonnement sont chargés côté client.

Depuis la racine, `bun run --cwd apps/web test:seo` compile le frontend puis vérifie les réponses du Worker avec un catalogue simulé. Après déploiement, vérifier que l’accueil de `https://fugace.link` est indexable et soumettre `https://fugace.link/sitemap.xml` dans Google Search Console.

## Dépannage

### « A provided trusted origin is invalid »

Vérifier que `SITE_URL` est définie sur le déploiement Convex ciblé par `VITE_CONVEX_URL`. En local, `SITE_URL` et `BETTER_AUTH_URL` doivent correspondre à l’origine du site, par exemple `http://localhost:3001`.

```bash
cd packages/backend
bunx --bun convex env get SITE_URL
bunx --bun convex env get BETTER_AUTH_URL
```

### Cloudflare R2 renvoie un 403 à la prérequête d’envoi

Vérifier la règle dans **CORS Policy** du bucket de transfert. L’origine de la page doit correspondre exactement à l’origine autorisée, protocole et port compris. La règle doit autoriser `PUT` et les quatre en-têtes listés à l’étape 4.

### Vite ne trouve plus un fichier `node_modules/.vite/deps/chunk-*.js`

Recharger la page en vidant le cache du navigateur. Si l’erreur persiste, arrêter le frontend Vite et le relancer avec `--force` pour reconstruire les dépendances précompilées. Garder le déploiement Convex de développement actif.

```bash
cd apps/web
bun run dev --force
```

### « Object is missing the required field from » lors de l’inscription

Vérifier que `EMAIL_FROM` et `RESEND_API_KEY` sont renseignées sur le déploiement Convex. Si le compte existe déjà, demander un nouvel email de vérification sur `/verify-email`.

### « Could not find a declaration file for module react/jsx-runtime »

Le backend utilise du JSX pour les emails. Il déclare donc `@types/react` dans ses dépendances de développement. Relancer `bun install` à la racine si ces types ne sont pas installés.

Lancer ce contrôle TypeScript depuis la racine du dépôt.

```bash
bunx --bun tsc --project packages/backend/convex/tsconfig.json --noEmit
```

## Structure du projet

```text
private-cloud/
├── apps/web/             # Frontend React + TanStack Start
├── packages/backend/    # Fonctions, authentification et schéma Convex
├── packages/config/     # Configuration TypeScript partagée
└── packages/env/        # Validation des variables du frontend
```

## Commandes utiles

À exécuter depuis la racine du dépôt.

| Commande | Description |
| --- | --- |
| `bun install` | Installer les dépendances du monorepo |
| `bun run dev:setup` | Configurer Convex lors de la première installation |
| `bun run dev` | Lancer le frontend et le backend en développement |
| `bun run dev:web` | Lancer uniquement le frontend |
| `bun run dev:server` | Lancer uniquement le backend Convex en développement |
| `bun run build` | Construire l’application pour la production |
| `bun test ./packages/backend/tests` | Tester les règles de sécurité et les fonctions Convex avec des données fictives |
| `bun run --cwd apps/web test:security` | Compiler le Worker et tester les en-têtes et téléchargements avec Convex et R2 simulés |

## TODO

Pour afficher les coordonnées de l’exploitant sur `/terms` et `/privacy`, configurer les variables du frontend dans `apps/web/.env` en local et dans les variables de build en production.

- [ ] Ajouter `VITE_LEGAL_OPERATOR` avec le nom public de l’exploitant.
- [ ] Ajouter `VITE_LEGAL_CONTACT_EMAIL` avec son adresse e-mail de contact publique.
