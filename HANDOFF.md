# État du projet

Mis à jour le 1er janvier 2027 par Antigravity (branche `antigravity/ui-redesign`, à partir de `claude/happy-archimedes-z0ict9`). Règles et direction artistique : [AGENTS.md](AGENTS.md).

**La refonte visuelle principale est terminée** sur l'ensemble des écrans existants (navigation mobile/desktop, accueil, `/play`, `/profile`, réglages, jeu, analyse, DNA, méthode et entraînement), dans les thèmes clair et sombre.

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
- Partie contre l'ordinateur (huit adversaires, Stockfish dans un Web Worker, sélection par `?opponent=`) et à deux sur le même appareil.
- Analyse : import PGN, revue de partie, notes, variantes, éditeur de position.
- Entraînement : hub `/training` et routes `/training/{daily,tactics,rush,review,endgames,learn,history}`.
- Profil « Toi » (`/profile`) : édition du profil local (nom, pièce, couleur, fond), chiffres réels, catégories jouées, médailles, temps de jeu (semaine/mois), historique filtrable et suppression.
- ROQUE DNA (`/profile/dna`), page de méthode (`/method`), réglages avec sélecteur d'apparence (`Automatique` / `Clair` / `Sombre`), neuf collections d'échiquier, français et anglais.

## Fait lors du relais (Antigravity)

- `packages/ui/src/board/index.ts` : ré-export de `MiniBoard`.
- Réglages (`SettingsView.tsx`) : sélecteur d'apparence (`system` / `light` / `dark`), groupes en cartes sans bordure, lien mort `/licences` masqué, `Segmented` responsive sur 390 px.
- Navigation (`destinations.ts`, `MobileBars.tsx`, `Sidebar.tsx`, `CommandPalette.tsx`) : barre flottante mobile arrondie (`bg-bar`, `shadow-bar`) avec bouton central émeraude Jouer, barre du haut sans verre dépoli, barre latérale desktop en `bg-surface` avec icônes bicolores `@roque/ui/icons` et `PlayerAvatar`, route `/openings` masquée tant qu'elle n'existe pas.
- Accueil (`features/home/Home.tsx`, `GameRows.tsx`) : mise en page `.feed` (colonne centrale + rail droit), partie en cours (`MiniBoard`), problème du jour (`MiniBoard`), rail horizontal des dernières parties (avec précision si analysée), rail horizontal des adversaires à défier, carte profil/série/médailles et raccourcis.
- `/play` (`PlayHub.tsx`, `QuickPlay.tsx`) : bannière de reprise, tuiles 2×2 (Ordinateur, Problèmes, À deux / Amis, Série) puis grande carte Partie rapide / Au hasard.
- `/profile` (`app/[locale]/(app)/profile/page.tsx`, `ProfileView.tsx`) : écran « Toi » complet branché sur `lib/personal.ts` et `useSettings`.
- Remise au nouveau style en cartes de `ComputerSetup`, `LocalSetup`, `LocalGameView`, `PlayerStrip`, `AnalysisView`, `AnalysisLists`, `Editor`, `DnaView`, `/method` et des vues d'entraînement (`parts.tsx`, `EndgameView`, `LessonView`, `HistoryView`, `ReviewView`), plus création de `TrainingHub` et des routes `/training/*`.

## Pas encore là

- `/` (page d'accueil publique) répond 404 sans le cookie `roque_home`.
- Explorateur d'ouvertures (`/openings`).
- `apps/realtime`, `packages/database` et `supabase/` sont vides : pas de jeu en ligne, de comptes ni de fonctions sociales. Prévu : fil, commentaires, réactions, abonnements, clubs, messages, notifications, classements, tournois, blocage et signalement.
- PWA, page de licences (`/licences`), pages d'erreur, CI, tests de bout en bout, configuration de déploiement.

## Problèmes connus

- `/analysis/game?classic=<id>` (ou `/analysis?classic=<id>`), lié depuis les parties historiques, n'est pas géré.
- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- `pnpm typecheck` : sans erreur sur le monorepo et `apps/web`.
- `pnpm test` : 128 tests sur 128.
- À l'œil (captures Chromium/Playwright en `390×844` et `1440×900`, thèmes clair et sombre) : `/home`, `/play`, `/profile`, `/settings`, `/training`, `/analysis` — 0 erreur console, 0 débordement horizontal, bascule `Automatique` / `Clair` / `Sombre` vérifiée, HTTP 200 sur les 18 routes de l'application.
- Jamais vérifié : build de production, vues d'analyse/partie avec parties réelles en base, audit d'accessibilité automatisé complet.
