# État du projet

Mis à jour le 1er janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

**Refonte en cours (Claude Code)** : direction monochrome et compétitive, voir AGENTS.md. La version colorée à cartes arrondies est écartée, ne repars pas de celle-ci.

En cours : simplification de tous les écrans. L'utilisateur a validé la direction (« sur la bonne voie, finalise tout »). Accueil, Jouer, Compétition, Apprendre, Adversaires, Profil et ROQUE DNA sont refaits ; restent la partie, les exercices, l'analyse, les réglages et la page publique. Finitions dans `apps/web/src` et `packages/ui`. Ne touche pas à ces dossiers tant que cette section est là.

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

## Refonte UI/UX (Claude Code)

Fait : thèmes sombre, clair et monochrome ; navigation ; accueil ; `/play` ; adversaires ; écran de confrontation ; partie ; écran de résultat ; `/compete` ; apprentissage ; ROQUE DNA (verrouillé et complet) ; profil avec bannières et distinctions ; page publique ; 404 et erreurs ; quatorze collections, couleurs des pièces et des cases indépendantes.

Repères dans le code :

- `components/ui/Stage.tsx` : fond noir coupé par la diagonale, et `BigPiece`, la pièce en grand. `Emblem`, `Spark`, `Banner` à côté.
- `globals.css` : `figure` (grands chiffres), `headline` (titres), `lines` (filets entre lignes), `page` (colonne).
- `lib/standing.ts` : classement local, estimé contre les adversaires mesurés. Parties à la pendule et position normale seulement ; paliers après cinq parties. Toujours présenté comme une estimation.
- `lib/challenges.ts` : défis de la semaine, objectifs du jour, premiers pas, calculés sur l'historique réel.

Portraits des adversaires : provisoires. L'utilisateur les fait réaliser par ChatGPT, format et emplacement dans `apps/web/public/opponents/README.md`.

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
- Ces deux vérifications datent d'avant la simplification, seuls `/home` et `/play` ont été revus depuis.
- À l'œil, après la refonte : principaux écrans en 390×844 et 1440×900, joueur neuf et joueur avec 26 parties analysées, en sombre et en clair.
- Au clic : défi, confrontation, partie, abandon, résultat, revanche, historique, sur téléphone et ordinateur, sans erreur de console.
- Jamais vérifié : 430×932 et 1024×768, éditeur, DNA avec un profil complet, lecteur d'écran, audit d'accessibilité, mesures de performance.
