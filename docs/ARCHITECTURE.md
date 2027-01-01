# Architecture

Monorepo pnpm, TypeScript strict.

| Dossier | Rôle |
|---|---|
| `apps/web` | Site Next.js 16. Tout fonctionne sans serveur de jeu, sauf les parties en ligne. |
| `apps/realtime` | Serveur de parties WebSocket (Node, `ws`). Un seul processus. |
| `packages/chess-core` | Règles, Chess960, PGN, FEN, nulles. Aucune dépendance. |
| `packages/chess-engine` | Stockfish dans un Web Worker, huit adversaires et leur calibration. |
| `packages/database` | Accès Postgres/Supabase, vérification de jetons JWT/Supabase, règlement Glicko-2 transactionnel, implémentation mémoire pour les tests. |
| `packages/analysis`, `coaching` | Revue de partie, qualité des coups, ROQUE DNA, conseils. |
| `packages/matchmaking` | Appariement pur, sans réseau. |
| `packages/ratings` | Glicko-2. |
| `packages/shared` | Protocole en ligne (zod), cadences. |
| `packages/ui` | Échiquier, pièces, logo, portraits, thèmes. |
| `supabase` | Configuration locale et migration SQL initiale (RLS activé sur toutes les tables publiques). |

## Parties en ligne

Le serveur décide de tout : légalité des coups, pendules, fin de partie. Le client affiche et demande.

- **Identité** : un invité reçoit un jeton signé (HMAC) gardé dans le navigateur. Avec `DATABASE_URL` et Supabase configurés (`SUPABASE_JWT_SECRET` ou `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`), un compte authentifié joue avec son pseudo, ses classements Glicko-2 par catégorie, le blocage et les parties classées.
- **Coups** : chaque coup porte son numéro de demi-coup, un renvoi après coupure est donc sans effet. Le retard rendu à la pendule est borné par l'aller-retour mesuré côté serveur, et par 300 ms.
- **Correspondance** : les parties par jour (`1d` à `14d`) autorisent plusieurs parties simultanées, réinitialisent la pendule à chaque coup et ne sont jamais annulées après 40 s.
- **Spectateurs** : `/watch` s'abonne à `watchLive` ; les parties classées en cours sont diffusées avec deux demi-coups de différé pour les spectateurs.
- **Coupure** : le client se reconnecte seul, rejoint ses parties et renvoie le coup en attente. Au bout de 20 à 180 s selon la cadence en direct, l'adversaire peut réclamer la victoire.
- **Redémarrage** : avec `DATABASE_URL`, les parties sont stockées dans Postgres ; sinon avec `DATA_DIR`, chaque partie est un fichier JSON écrit de façon atomique.
- **Moteur** : coupé dans toute l'application tant qu'une partie contre quelqu'un est en cours.

Limite connue : un seul processus. Pour en avoir plusieurs, il faudra répartir les parties et partager l'appariement.

## Données locales

Parties, analyses, études et cartes de révision dans IndexedDB (`lib/storage.ts`), réglages dans `localStorage`. Export et effacement dans Réglages, Données.

## Hors ligne

`public/sw.js` garde les pages principales dès la première visite, le moteur et les problèmes dès leur premier usage. Pages : réseau d'abord, copie sinon.
