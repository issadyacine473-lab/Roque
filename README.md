# ROQUE

Plateforme d’échecs gratuite, sans publicité. Jouer contre huit adversaires, à deux ou en ligne, s’entraîner, analyser.

```sh
pnpm install
pnpm dev:web          # http://localhost:3000, sans serveur de jeu
```

Avec les parties en ligne :

```sh
echo 'NEXT_PUBLIC_REALTIME_URL=ws://localhost:8787' > apps/web/.env.local
pnpm dev              # site et serveur de jeu (en direct, correspondance, spectateur)
```

Comptes et parties classées : optionnels, activables avec Postgres/Supabase (migration dans `supabase/migrations/`, variables dans `.env.example`).

| Commande | Effet |
|---|---|
| `pnpm check` | Types et tests unitaires |
| `pnpm build:e2e && pnpm test:e2e` | Parcours complets dans un navigateur, audit d’accessibilité compris |
| `pnpm build` | Versions de production |

Documentation : [architecture](docs/ARCHITECTURE.md), [sécurité](docs/SECURITY.md), [variables](.env.example), [état du projet](HANDOFF.md), [consignes aux agents](AGENTS.md).

Déploiement Netlify : `netlify.toml` / `apps/web/netlify.toml` pour le site Next.js (`roque-chess`) et `apps/realtime/netlify.toml` + `apps/realtime/netlify/server/index.ts` pour le serveur WebSocket via Netlify Server (`roque-realtime`).

L’analyse utilise Stockfish, sous licence GPL-3. Sources et licences : page `/licences`.
