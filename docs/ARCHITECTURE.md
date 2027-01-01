# Architecture

Monorepo pnpm, TypeScript strict.

| Dossier | Rôle |
|---|---|
| `apps/web` | Site Next.js 16. Tout fonctionne sans serveur de jeu, sauf les parties en ligne. |
| `apps/realtime` | Serveur de parties WebSocket (Node, `ws`). Un seul processus. |
| `packages/chess-core` | Règles, Chess960, PGN, FEN, nulles. Aucune dépendance. |
| `packages/chess-engine` | Stockfish dans un Web Worker, huit adversaires et leur calibration. |
| `packages/analysis`, `coaching` | Revue de partie, qualité des coups, ROQUE DNA, conseils. |
| `packages/matchmaking` | Appariement pur, sans réseau. |
| `packages/ratings` | Glicko-2. |
| `packages/shared` | Protocole en ligne (zod), cadences. |
| `packages/ui` | Échiquier, pièces, logo, portraits, thèmes. |

## Parties en ligne

Le serveur décide de tout : légalité des coups, pendules, fin de partie. Le client affiche et demande.

- **Identité** : un invité reçoit un jeton signé (HMAC) gardé dans le navigateur. Le serveur n'en stocke rien.
- **Coups** : chaque coup porte son numéro de demi-coup, un renvoi après coupure est donc sans effet. Le retard rendu à la pendule est borné par l'aller-retour mesuré côté serveur, et par 300 ms.
- **Coupure** : le client se reconnecte seul, rejoint ses parties et renvoie le coup en attente. Au bout de 20 à 180 s selon la cadence, l'adversaire peut réclamer la victoire.
- **Redémarrage** : avec `DATA_DIR`, chaque partie est un fichier JSON écrit de façon atomique ; les parties en cours reprennent.
- **Moteur** : coupé dans toute l'application tant qu'une partie contre quelqu'un est en cours.

Limite connue : un seul processus. Pour en avoir plusieurs, il faudra répartir les parties et partager l'appariement.

## Données locales

Parties, analyses, études et cartes de révision dans IndexedDB (`lib/storage.ts`), réglages dans `localStorage`. Export et effacement dans Réglages, Données.

## Hors ligne

`public/sw.js` garde les pages principales dès la première visite, le moteur et les problèmes dès leur premier usage. Pages : réseau d'abord, copie sinon.
