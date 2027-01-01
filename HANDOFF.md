# État du projet

Mis à jour le 1er janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

**Le projet est au milieu d'une refonte visuelle.** Tous les écrans fonctionnent ; leur habillage est repris une deuxième fois.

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

La première passe (cartes, barre flottante, accueil, `/play`, `/profile`, réglages, analyse, entraînement, ouvertures) est codée, mais **l'utilisateur la trouve inachevée et pas assez belle**. Deuxième passe en cours, plus proche de Take Take Take : émeraude vif pour les actions, couvertures illustrées, portraits en couleur, accueil en carrousels.

Fichiers à ne pas modifier en parallèle : `apps/web/src/app/globals.css`, `components/shell/*`, `components/ui/*`, `features/{home,play,profile,training,game,settings}/*`, `packages/ui/src/{icons,portraits}*`.

## Pas encore là

- `/` (page d'accueil publique) répond 404.
- `apps/realtime`, `packages/database` et `supabase/` sont vides : pas de jeu en ligne, de comptes ni de fonctions sociales. Prévu : fil, commentaires, réactions, abonnements, clubs, messages, notifications, classements, tournois, blocage et signalement.
- PWA, page de licences, pages d'erreur, CI, tests de bout en bout, configuration de déploiement.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- `pnpm test` : 128 tests sur 128. Typage de `apps/web` sans erreur.
- À l'œil, avant la refonte : le parcours d'analyse en 390×844 et 1440×900.
- Jamais vérifié : build de production, rendu du thème clair, vues d'entraînement, DNA, éditeur, autres résolutions, audit d'accessibilité.
