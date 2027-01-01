# État du projet

Mis à jour le 1er janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

**Le projet est au milieu d'une refonte visuelle.** Les fondations (couleurs, cartes, contrôles) sont en place, mais les écrans utilisent encore l'ancienne composition. L'accueil en particulier est visuellement cassé tant que sa nouvelle version n'est pas écrite.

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
- ROQUE DNA (`/profile/dna`), page de méthode, réglages, neuf collections d'échiquier, français et anglais.

## En cours : refonte UI/UX (Claude Code)

Fichiers à ne pas modifier en parallèle : `apps/web/src/app/globals.css`, `components/shell/*`, `components/ui/*`, `features/home/*`, `features/play/*`, `features/profile/*`, `features/settings/*`, `packages/ui/src/icons/*`.

Fait :
- thèmes clair et sombre, réglage `appearance` appliqué avant le premier affichage ;
- `Card`, `Heading`, `PlayerAvatar`, `MiniBoard`, icônes à deux tons, contrôles agrandis ;
- `lib/personal.ts` : médailles, temps de jeu et séries calculés à partir des données réelles ;
- textes français passés au tutoiement, textes des nouveaux écrans (`messages/*/social.ts`).

Reste, dans l'ordre :
1. sélecteur d'apparence dans les réglages (le réglage existe, pas encore son contrôle) ;
2. barre flottante mobile, barre du haut, barre latérale ;
3. accueil : partie en cours, problème du jour, dernières parties, adversaires à défier ;
4. `/play` : tuiles 2×2 puis grande carte « Au hasard » ;
5. `/profile` (« Toi ») : niveau par catégorie, médailles, temps de jeu, historique ;
6. réglages, analyse, partie et entraînement remis au nouveau style.

## Pas encore là

- `/` (page d'accueil publique) et `/profile` répondent 404.
- Entraînement : les vues existent dans `features/training`, mais aucune route ne les expose. Il manque le hub et `/training/{tactics,daily,rush,review,endgames,learn,history}`.
- Explorateur d'ouvertures (`/openings`).
- `apps/realtime`, `packages/database` et `supabase/` sont vides : pas de jeu en ligne, de comptes ni de fonctions sociales. Prévu : fil, commentaires, réactions, abonnements, clubs, messages, notifications, classements, tournois, blocage et signalement.
- PWA, page de licences, pages d'erreur, CI, tests de bout en bout, configuration de déploiement.

## Problèmes connus

- `/analysis/game?classic=<id>`, lié depuis les parties historiques, n'est pas géré.
- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- `pnpm test` : 128 tests sur 128. Typage de `apps/web` sans erreur.
- À l'œil, avant la refonte : le parcours d'analyse en 390×844 et 1440×900.
- Jamais vérifié : build de production, rendu du thème clair, vues d'entraînement, DNA, éditeur, autres résolutions, audit d'accessibilité.
