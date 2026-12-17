# Suivi des erreurs de Fugace

Les erreurs du navigateur et du Worker Cloudflare arrivent dans `fugace-web`. Les fonctions Convex utilisent [convex-sentry](https://www.convex.dev/components/convex-sentry) et le projet `fugace-convex`. Dans Sentry, le filtre `runtime:browser`, `runtime:worker` ou `runtime:convex` distingue les trois environnements d’exécution.

## Configuration

Copier le DSN public de chaque projet dans **Settings → Projects → Client Keys (DSN)**. Vérifier que le masquage des IP reste activé dans les deux projets. Le DSN identifie la destination des événements. Le jeton d’envoi des source maps donne accès à l’API et doit rester secret.

| Emplacement | Variable | Valeur |
| --- | --- | --- |
| Build web | `VITE_SENTRY_DSN` | DSN HTTPS public de `fugace-web`, commun au navigateur et au Worker |
| Build web | `VITE_SENTRY_ENVIRONMENT` | `development`, `preview` ou `production` |
| Build web | `SENTRY_ORG` et `SENTRY_PROJECT` | Identifiant de l’organisation et `fugace-web` |
| Secret de build web | `SENTRY_AUTH_TOKEN` | [Jeton d’organisation Sentry](https://docs.sentry.io/account/auth-tokens/) pour l’envoi des source maps |
| Convex | `SENTRY_DSN` | DSN de `fugace-convex` |
| Convex | `SENTRY_ENVIRONMENT` | Même nom d’environnement que pour le web |
| Convex et build web | `SENTRY_RELEASE` | Identifiant de version facultatif, idéalement le SHA du commit déployé |

### En développement

Placer les deux variables `VITE_SENTRY_*` dans `apps/web/.env.local` et choisir `development`. Les SDK web démarrent uniquement dans une compilation Vite avec DSN. Le serveur `bun run dev` ne transmet pas les erreurs web. Pour essayer le build local, utiliser `bun run --cwd apps/web build` puis `bun run --cwd apps/web serve`.

Renseigner les variables du backend dans **Convex → Development → Settings → Environment Variables**. Le composant est installé sur ce déploiement au prochain lancement de `bun run dev:server`. Pour garder les événements exclusivement dans les tables Convex, définir `SENTRY_LOCAL_ONLY=true`. Ce réglage a priorité sur le DSN. Sans DSN ni mode local, la capture Convex est désactivée.

### En production

Renseigner les variables du backend dans **Convex → Production** et celles du web dans **Cloudflare Workers Builds**. Choisir explicitement `production` pour les deux environnements. Garder `SENTRY_LOCAL_ONLY` absent. Ne jamais préfixer le jeton de build par `VITE_`.

Le [plugin Vite de Sentry](https://docs.sentry.io/platforms/javascript/guides/react/sourcemaps/uploading/vite/) s’active lorsque `SENTRY_ORG`, `SENTRY_PROJECT` et `SENTRY_AUTH_TOKEN` sont présents dans l’environnement de la commande de build. Il transmet à Sentry les bundles et leurs source maps, code source inclus, et retire les fichiers `.map` de la distribution. Sans ces trois variables, les erreurs peuvent encore remonter, avec des lignes de JavaScript compilé. Pour un build local, exporter les variables dans le terminal qui lance Vite.

Suivre la [procédure de déploiement](../README.md#déployer-en-production). Contrôler les deux envois de source maps dans le journal du build et vérifier les alertes dans les deux projets. Pour désactiver le suivi, retirer le DSN de Convex et les variables Sentry du build, puis reconstruire et redéployer le web.

## Couverture et confidentialité

- Le navigateur signale les erreurs JavaScript avec une pile de l’application, les erreurs de rendu des routes et les échecs techniques des transferts et du paiement. Les envois vers R2 sont signalés après épuisement des reprises.
- Le Worker signale les exceptions, les réponses serveur en échec, y compris celles de l’authentification, et les erreurs pendant les téléchargements et la génération des ZIP.
- Convex signale les erreurs des actions instrumentées, notamment R2, Polar, les e-mails et les purges. La mutation qui enregistre les relevés des fournisseurs signale les nouveaux échecs de collecte. Les refus métier courants comme les quotas atteints sont ignorés.
- Les rapports utilisent des noms d’opération prédéfinis et des emplacements de code filtrés. Les messages bruts, arguments, URL signées, liens de transfert, cookies, e-mails, noms et contenus de fichiers sont exclus. Le suivi des performances, les journaux automatiques et Session Replay restent désactivés. Sentry peut déduire le pays et la région de la connexion.
- Dans le tableau de bord Convex, sélectionner **Data → convexSentry** pour consulter les événements et groupes. En cas d’erreur temporaire, le composant réessaie l’envoi et limite les doublons pendant une minute. Une tâche quotidienne purge les événements traités de plus de sept jours. La conservation dans Sentry se règle séparément.

Une mutation annulée perd aussi les événements qu’elle a écrits. Pour capturer une erreur avant de la relancer, utiliser `monitored` dans l’action appelante. Les requêtes et mutations ne bénéficient pas d’une capture globale. L’intégration native de Convex suit un circuit distinct qui ne passe pas par les filtres de ce dépôt.

## Vérification sans envoi externe

Depuis la racine, ces tests utilisent un transport simulé et des données fictives.

```bash
bun test ./packages/backend/tests/sentry.test.ts
bun run --cwd apps/web test:sentry
```
