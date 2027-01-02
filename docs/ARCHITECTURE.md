# Architecture

Monorepo pnpm, TypeScript strict.

| Dossier | Rôle |
|---|---|
| `apps/web` | Site Next.js 16. Tout fonctionne sans Supabase, sauf les comptes et les parties en ligne. |
| `supabase` | Migrations Postgres et fonction `play`. Aucune machine à garder allumée. |
| `packages/server` | Ce que fait la fonction `play` : règles, pendules, appariement, classements, comptes. Sans état. |
| `apps/local` | Remplaçant local de Supabase pour le développement et les tests : Postgres embarqué (PGlite), les vraies migrations, la vraie fonction. |
| `packages/chess-core` | Règles, Chess960, PGN, FEN, nulles. Aucune dépendance. |
| `packages/chess-engine` | Stockfish dans un Web Worker, huit adversaires et leur calibration. |
| `packages/analysis`, `coaching` | Revue de partie, qualité des coups, ROQUE DNA, conseils. |
| `packages/matchmaking` | Appariement pur, sans réseau. |
| `packages/ratings` | Glicko-2. |
| `packages/shared` | Protocole en ligne (zod), cadences. |
| `packages/ui` | Échiquier, pièces, logo, portraits, thèmes. |

## En ligne

Une seule fonction sans état (`play`) décide de tout : légalité des coups, pendules, fin de partie, classement. Le client demande par HTTP, et écoute les réponses destinées aux autres sur Supabase Realtime. Seul le serveur écrit sur ces canaux.

- **Base** : tables dans le schéma `private`, jamais exposé. Le site passe par des fonctions SQL : `srv_*` réservées au serveur, les autres ouvertes à tous ou aux comptes.
- **Canaux** : `inbox:<secret>` par personne, `game:<id>` par partie.
- **Identité** : un invité reçoit un jeton signé (HMAC). Un compte est un pseudo, un mot de passe et un code de secours montré une fois ; l'adresse `<pseudo>@players.roque.invalid` n'existe que pour Supabase Auth.
- **Coups** : chacun porte son numéro de demi-coup, un renvoi est donc sans effet. Deux coups simultanés se départagent par la version de la partie.
- **Présence** : `touch`, toutes les 3 s en partie. Il donne aussi l'heure du serveur et la version de la partie : un message perdu se rattrape tout seul.
- **Pendule** : le client signale un temps écoulé, le serveur vérifie. Une tâche par minute (`sweep`) termine les parties que plus personne ne regarde.
- **Absence** : au bout de 25 à 180 s selon la cadence, l'adversaire peut réclamer la victoire.
- **Moteur** : coupé partout pendant une partie en direct, et sur toute ligne qui passe par la position d'une partie par correspondance.
- **Synchronisation** : `lib/sync.ts` envoie parties, tentatives et cartes dans `vault`, et récupère celles des autres appareils.

### Déployer la fonction

Le code est lu depuis ce dépôt public, à un commit précis. Après un changement dans `packages/{server,shared,ratings,matchmaking,chess-core}` : pousse, puis déploie `supabase/functions/play` avec un `deno.json` dont les chemins `../../../packages/…` sont remplacés par `https://raw.githubusercontent.com/<dépôt>/<commit>/packages/…`, `verify_jwt: false`. La base s'applique avec les fichiers de `supabase/migrations`, dans l'ordre.

### Signalements

Ils arrivent dans `private.reports`, à lire dans l'éditeur SQL de Supabase. Il n'y a pas d'écran de modération.

## Données locales

Parties, analyses, études et cartes de révision dans IndexedDB (`lib/storage.ts`), réglages dans `localStorage`. Export et effacement dans Réglages, Données.

## Hors ligne

`public/sw.js` garde les pages principales dès la première visite, le moteur et les problèmes dès leur premier usage. Pages : réseau d'abord, copie sinon.
