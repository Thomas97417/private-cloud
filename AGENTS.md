# Guide du dépôt

## Structure

- `apps/web` contient le frontend React et TanStack Start.
- `packages/backend/convex` contient le schéma, les fonctions et l’authentification Convex.
- `packages/config` fournit la configuration TypeScript partagée. `packages/env` valide les variables du frontend.

## Commandes

- `bun install` installe les dépendances du monorepo. La version déclarée est Bun `1.3.0`.
- `bun run dev` lance le frontend et le backend depuis la racine. Le [README](README.md) décrit la première configuration de Convex avec `bun run dev:setup`.
- `bun run build` compile le projet. Si le backend Convex est modifié, vérifier ses types avec `bunx --bun tsc --project packages/backend/convex/tsconfig.json --noEmit` depuis la racine.

## Configuration locale

Les chemins de `.worktreeinclude` désignent les fichiers de configuration locale à copier dans les worktrees gérés par Codex. Ces fichiers sont ignorés par Git. Configurer les secrets du backend sur le déploiement Convex concerné. Les variables du frontend préfixées par `VITE_` sont accessibles dans le navigateur.
