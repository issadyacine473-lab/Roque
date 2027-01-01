# État du projet

Mis à jour le 1er janvier 2027 par Antigravity (suite de la branche `claude/happy-archimedes-z0ict9`). Règles et direction artistique : [AGENTS.md](AGENTS.md).

Rien en cours. Tout ce qui suit est commité.

## Lancer

```sh
pnpm install
pnpm dev:web      # http://localhost:3000/home, sans jeu en ligne
pnpm dev          # avec le serveur de jeu, voir README.md
pnpm check        # types et tests unitaires
pnpm build:e2e && pnpm test:e2e
```

## Fonctionne

- Règles complètes, Chess960 compris (`chess-core`), vérifiées par perft.
- Partie contre l'ordinateur (huit adversaires, Stockfish dans un Web Worker) et à deux sur le même appareil.
- Analyse : import PGN, revue de partie, notes, variantes, éditeur de position.
- Jeu en ligne entre invités : recherche, invitation par lien, pendules serveur, nulle, coupure et reprise, revanche, historique. Visible seulement si `NEXT_PUBLIC_REALTIME_URL` est défini.
- **Mode spectateur en direct** (`/watch`, lien direct `/play/online?id=…`) : liste des parties en cours mise à jour en temps réel, compteur de spectateurs, partage du lien de la partie, échiquier en lecture seule, différé de deux demi-coups sur les parties classées en cours.
- **Parties par correspondance en ligne** (`1d`, `3d`, `7d` et sélecteur personnalisé) : plusieurs parties simultanées, pendule par coup sans annulation automatique après 40 s, liste « Tes parties en ligne » sur `/home` et `/play`.
- **Comptes, profils et parties classées (infrastructure prête)** : migration SQL Supabase + RLS (`supabase/migrations/20270101000000_initial.sql`), package `@roque/database` (profils, classements Glicko-2, historique, blocages, vérificateur JWT/Supabase, implémentations mémoire et Postgres), liaison optionnelle dans `apps/realtime` (`DATABASE_URL` + `SUPABASE_*`), écrans `/account` et `/player?handle=…`, option Classée/Amicale et synchronisation du profil quand `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` sont configurés.
- Hors ligne après une première visite (`public/sw.js`).
- ROQUE DNA (`/profile/dna`), page de méthode, réglages, quatorze collections d'échiquier, français et anglais.

## Interface

Tous les écrans suivent la direction validée par l'utilisateur. Repères dans le code :

- `components/ui/Stage.tsx` : la scène noire et `BigPiece`. `Relief`, `Knight`, `Emblem`, `Spark`, `Banner` à côté.
- `packages/ui/src/portraits.tsx` : `Portrait`, les huit adversaires (`tone`, `relief` pour les grands formats).
- `globals.css` : `figure` (grands chiffres), `headline` (titres), `sheet` (surface unie), `page` (colonne).
- `lib/standing.ts` : classement local, estimé contre les adversaires mesurés. Parties à la pendule et position normale seulement ; paliers après cinq parties. Toujours présenté comme une estimation.
- `lib/challenges.ts` : défis de la semaine, objectifs du jour, premiers pas, calculés sur l'historique réel.

La branche `antigravity/ui-redesign` est une autre refonte, partie du commit `c709aa9` et menée en parallèle. Elle touche les mêmes fichiers : ne la fusionne pas sans l'accord de l'utilisateur.

## Pas encore là

- **Mise en ligne (prête côté code et projets Netlify)** : deux projets Netlify gratuits sont créés et configurés dans l'équipe `yacine-issad` :
  - `roque-chess` (`https://roque-chess.netlify.app`, Next.js via `netlify.toml` / `apps/web/netlify.toml`, `NEXT_PUBLIC_REALTIME_URL` configuré).
  - `roque-realtime` (`https://roque-realtime.netlify.app`, Netlify Server WebSocket via `apps/realtime/netlify.toml` et `apps/realtime/netlify/server/index.ts`, `ALLOWED_ORIGINS`, `NODE_ENV` et `GUEST_SECRET` configurés).
  - Il reste à connecter le dépôt `issadyacine473-lab/Roque` dans chaque projet Netlify (ou fournir `NETLIFY_AUTH_TOKEN` pour déployer via CLI) et à passer la visibilité en public quand souhaité (privé par défaut sur Netlify Free).
- **Base Supabase** : le plan gratuit limite à 2 projets actifs (`pi-bank` et `PulseJournal` sont déjà actifs) ; rien n'a été mis en pause. La migration `supabase/migrations/20270101000000_initial.sql` et `@roque/database` sont prêts dès qu'une place est libérée.
- **Social et communauté** : fil, clubs, messages privés, classements globaux, tournois, signalement et modération. Ces entrées restent masquées (`features.community`).
- **Détection de triche** : analyse serveur a posteriori non encore implémentée.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration l'ignore déjà par défaut (sauf `--architect`).
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- 165 tests unitaires (`@roque/database` : 6, `apps/realtime` : 22, dont spectateurs, différé classé, correspondance, authentification de compte, blocages et règlement Glicko-2). Types sans erreur, builds `@roque/realtime` et `@roque/web` (65 pages) propres.
- 12 parcours Playwright sur la version de production : partie contre l'ordinateur, jeu en ligne à deux navigateurs, mode spectateur via `/watch`, correspondance `3d` via lien, hors ligne, et 23 écrans (dont `/watch` et `/account`) en téléphone et ordinateur, sombre et clair, sans débordement, sans erreur de console et sans défaut relevé par axe (WCAG 2.2 AA).
- Première visite sur téléphone lent simulé (processeur ÷4, 1,6 Mb/s) : LCP 0,7 à 0,8 s, CLS 0 (mesuré avant l'ajout de `/watch`, `/account`, `/player`).
- Jamais vérifié : vrai lecteur d'écran, vrais téléphones, Safari et Firefox, serveur de jeu sous charge, base Supabase réelle (uniquement testé en mémoire et par vérification statique de la migration), workflow `.github/workflows/ci.yml`.
