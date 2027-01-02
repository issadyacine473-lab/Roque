# ROQUE

Plateforme d’échecs gratuite, sans publicité. Jouer contre huit adversaires, à deux ou en ligne, s’entraîner, analyser.

```sh
pnpm install
pnpm dev:web          # http://localhost:3000, sans serveur de jeu
```

Avec les comptes et les parties en ligne :

```sh
cp .env.example apps/web/.env.local
pnpm dev              # site et serveur local, tout en mémoire, sans compte Supabase
```

| Commande | Effet |
|---|---|
| `pnpm check` | Types et tests unitaires |
| `pnpm build:e2e && pnpm test:e2e` | Parcours complets dans un navigateur, audit d’accessibilité compris |
| `pnpm build` | Version de production |

Documentation : [architecture](docs/ARCHITECTURE.md), [sécurité](docs/SECURITY.md), [variables](.env.example), [état du projet](HANDOFF.md), [consignes aux agents](AGENTS.md).

L’analyse utilise Stockfish, sous licence GPL-3. Sources et licences : page `/licences`.
