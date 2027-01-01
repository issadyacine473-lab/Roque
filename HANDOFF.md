# État du projet

Mis à jour le 1er janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

**Nouvelle refonte en cours (Claude Code), démarrée le 1er janvier 2027 au soir** : direction monochrome et compétitive, voir AGENTS.md. L'utilisateur a écarté la version colorée à cartes arrondies. Ne repars pas de celle-ci.

En cours : tout `apps/web/src` (jetons, navigation, accueil, jeu, adversaires, apprentissage, DNA, profil), `packages/ui`. Ne touche pas à ces fichiers tant que cette section est là.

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

## Refonte UI/UX (Claude Code)

Fait : émeraude vif, couvertures illustrées, portraits en couleur, accueil en carrousels, `/play` en tuiles, choix des adversaires, profil « Toi », entraînement, « Revivre l'histoire », écran de partie plein écran sur téléphone, bannière de fin de partie, ouvertures et répertoire, page publique `/` avec le problème du jour jouable, `/licences`, pages 404 et d'erreur, manifeste.

Reste à soigner : panneaux d'analyse sur téléphone, éditeur de position, ROQUE DNA avec un vrai profil.

La branche `antigravity/ui-redesign` est une autre refonte, partie du commit `c709aa9` et menée en parallèle. Elle touche les mêmes fichiers : ne la fusionne pas sans l'accord de l'utilisateur.

Suite prévue : le côté social (fil, communauté, clubs, messages), qui demande d'abord le serveur et la base.

## Pas encore là

- `apps/realtime`, `packages/database` et `supabase/` sont vides : pas de jeu en ligne, de comptes ni de fonctions sociales. Prévu : fil, commentaires, réactions, abonnements, clubs, messages, notifications, classements, tournois, blocage et signalement.
- Service worker (le manifeste existe, `/sw.js` non), CI, tests de bout en bout, configuration de déploiement.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- `pnpm test` : 128 tests sur 128. Typage sans erreur. Build de production d'`apps/web` réussi.
- À l'œil : principaux écrans en 390×844 et 1440×900, en clair ; accueil, `/play` et fin de partie en sombre ; quelques écrans en 360×800, 768×1024 et 1920×1080 ; accueil et `/play` en anglais.
- Au clic : accueil, défi d'un adversaire, partie, reprise ; page publique, solution du problème, `/play` ; coup joué puis abandon.
- Contrastes des couleurs de texte calculés : 4,5:1 ou plus dans les deux thèmes.
- Jamais vérifié : 430×932 et 1024×768, éditeur, DNA avec un profil complet, lecteur d'écran, audit d'accessibilité, mesures de performance.
