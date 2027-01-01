# État du projet

Mis à jour le 1er janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

En cours (Claude Code) : le jeu en ligne. Serveur dans `apps/realtime`, écrans dans `apps/web/src/features/online`. Ne touche pas à ces dossiers tant que cette section est là.

## Lancer

```sh
pnpm install
pnpm dev:web      # http://localhost:3000/home
pnpm typecheck
pnpm test
```

Utilise `dev:web` : `pnpm dev`, `pnpm build` et `pnpm test:e2e` visent aussi un serveur temps réel et des tests de bout en bout qui n'existent pas encore.

## Fonctionne

- Règles complètes, Chess960 compris (`chess-core`), vérifiées par perft.
- Partie contre l'ordinateur (huit adversaires, Stockfish dans un Web Worker) et à deux sur le même appareil.
- Analyse : import PGN, revue de partie, notes, variantes, éditeur de position.
- ROQUE DNA (`/profile/dna`), page de méthode, réglages, quatorze collections d'échiquier, français et anglais.

## Interface

Tous les écrans suivent la direction validée par l'utilisateur. Repères dans le code :

- `components/ui/Stage.tsx` : la scène noire et `BigPiece`. `Relief`, `Knight`, `Emblem`, `Spark`, `Banner` à côté.
- `packages/ui/src/portraits.tsx` : `Portrait`, les huit adversaires (`tone`, `relief` pour les grands formats).
- `globals.css` : `figure` (grands chiffres), `headline` (titres), `sheet` (surface unie), `page` (colonne).
- `lib/standing.ts` : classement local, estimé contre les adversaires mesurés. Parties à la pendule et position normale seulement ; paliers après cinq parties. Toujours présenté comme une estimation.
- `lib/challenges.ts` : défis de la semaine, objectifs du jour, premiers pas, calculés sur l'historique réel.

La branche `antigravity/ui-redesign` est une autre refonte, partie du commit `c709aa9` et menée en parallèle. Elle touche les mêmes fichiers : ne la fusionne pas sans l'accord de l'utilisateur.

Suite prévue : le côté social (fil, communauté, clubs, messages), qui demande d'abord le serveur et la base.

## Pas encore là

- `apps/realtime` contient un serveur de parties (invités signés, appariement, invitations, pendules, reconnexion, sauvegarde sur disque). Il compile mais n'a ni tests ni écrans : ne définis pas encore `NEXT_PUBLIC_REALTIME_URL`. `packages/database` et `supabase/` sont vides : pas de comptes ni de fonctions sociales. Prévu : fil, commentaires, réactions, abonnements, clubs, messages, notifications, classements, tournois, blocage et signalement.
- Service worker (le manifeste existe, `/sw.js` non), CI, tests de bout en bout, configuration de déploiement.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- `pnpm test` : 137 tests sur 137. Typage sans erreur. Build de production d'`apps/web` réussi.
- À l'œil : écrans principaux en 360×800, 390×844, 768×1024, 1440×900 et 1920×1080, en sombre ; clair, monochrome et anglais sur les écrans principaux.
- Au clic : défi, confrontation, partie, abandon, résultat, revanche, historique, sur téléphone et ordinateur, sans erreur de console. 24 liens internes, aucun cassé.
- Jamais vérifié : 430×932 et 1024×768, lecteur d'écran, audit d'accessibilité complet, mesures de performance.
