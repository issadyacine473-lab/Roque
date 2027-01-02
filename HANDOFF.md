# État du projet

Mis à jour le 2 janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

Site de test en ligne : https://roque-echecs-h1tn.netlify.app (voir « Mise en ligne »). En attente de l'utilisateur : ses retours sur téléphone, et le choix d'une place pour Supabase : il a accepté un projet gratuit le 2 janvier, mais son compte a déjà atteint la limite de deux projets actifs. Ne mets en pause ni ne supprime aucun de ses projets sans qu'il l'ait désigné. Couleurs tranchées : le noir et blanc domine, avec des touches de couleur ; les autres palettes restent dans les réglages. Tout ce qui suit est commité.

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
- Premier lancement (`/start`) : niveau, adversaire, nom et pièce, puis la partie. `Jouer` y mène tant que rien n'a été joué sur l'appareil (`lib/known.ts`).
- Scènes de victoire (`lib/feat.ts`, `features/game/FeatScene.tsx`) : premier succès contre un adversaire, nouveau palier. Montrées une fois, avant le résultat.
- Page publique (`app/[locale]/page.tsx`, `features/landing`) et couleur des pièces au choix (émeraude comprise).
- Recherche (Ctrl K) : pages, actions, adversaires, leçons, finales, parties célèbres et ouvertures (`components/shell/palette-more.ts`).
- Un indice ne coûte plus de points : l'exercice ne compte simplement pas (`helped` dans `useSolver`).
- Hors ligne après une première visite (`public/sw.js`).
- ROQUE DNA (`/profile/dna`), page de méthode, réglages, quinze collections d'échiquier, français et anglais.

## Interface

Tous les écrans suivent la direction validée par l'utilisateur. Repères dans le code :

- `components/ui/Stage.tsx` : la scène noire et `BigPiece`. `Relief`, `Knight`, `Emblem`, `Spark`, `Banner` à côté. Tous les grands objets passent par `Cast` (`packages/ui/src/cast.tsx`) : ne leur redonne pas un rendu propre à un écran.
- Écran de partie sur téléphone : l'adversaire se tient au bord de l'échiquier (`game-foe` dans `globals.css`, prop `facing` de `PlayerStrip`), actions dans `ThumbBar`.
- Logo, icônes et favicon : `pnpm brand` les régénère (`packages/ui/brand` : `wordmark.mjs` dessine le mot, `slice.mjs` le découpe) ; icône de l'app en noir et blanc.
- `packages/ui/src/portraits.tsx` : `Portrait`, les huit adversaires (`tone`, `relief` pour les grands formats).
- `globals.css` : `figure` (grands chiffres), `headline` (titres), `sheet` (surface unie), `col`, `duo`, `poster` (gabarit).
- `lib/standing.ts` : classement local, estimé contre les adversaires mesurés. Parties à la pendule et position normale seulement ; paliers après cinq parties. Toujours présenté comme une estimation.
- `lib/challenges.ts` : défis de la semaine, objectifs du jour, premiers pas, calculés sur l'historique réel.

La branche `antigravity/ui-redesign` est une autre refonte, partie du commit `c709aa9` et menée en parallèle. Elle touche les mêmes fichiers : ne la fusionne pas sans l'accord de l'utilisateur.

## Mise en ligne

- Netlify, équipe `yacine-issad`, offre gratuite, projet `roque-echecs-h1tn`, adresse provisoire et non indexée. Réglages dans `netlify.toml`. Le jeu en ligne y est masqué.
- Le déploiement est manuel (connecteur Netlify, depuis une copie propre du dépôt, jamais depuis un dossier qui contient `.env.local`). Chaque envoi entame le quota mensuel gratuit : vérifie avant avec `pnpm check` et les parcours.
- `@netlify/plugin-nextjs` doit rester déclaré : sans lui, Netlify ne reconnaît pas Next.js et tout répond 404.
- L'offre gratuite impose la pastille « Powered by Netlify ». Ne la masque pas : `--badge` (`globals.css`) lui réserve sa place quand elle est là.
- Les projets `roque-chess` et `roque-realtime` de la même équipe sont vides et n'ont pas été créés par Claude Code : n'y touche pas sans l'accord de l'utilisateur.

## Pas encore là

- **Serveur de jeu** : pas hébergé. Il faut un hébergeur capable de garder un processus Node ouvert pour `apps/realtime`. Demande l'accord de l'utilisateur avant toute ressource.
- **Comptes** : demandent une base (Supabase envisagé). En dépendent : parties classées, pseudos, fil, clubs, messages, classements, tournois, blocage et signalement. `packages/database` et `supabase/` sont vides. Ces entrées restent masquées (`features.community`, `features.accounts`).
- Détection de triche, parties par correspondance en ligne, mode spectateur présenté à l'écran.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- 162 tests unitaires, dont 19 sur le serveur de jeu. Types sans erreur.
- 24 parcours Playwright sur la version de production : partie contre l'ordinateur, premier lancement, première victoire, jeu en ligne à deux navigateurs, hors ligne, et 22 écrans en téléphone et ordinateur, sombre et clair, sans débordement, sans erreur de console, sans objet coupé (aussi en 360×640, 844×390 et 768×1024), sans bouton recouvert et sans défaut relevé par axe (WCAG 2.2 AA). Contrastes vérifiés dans les cinq palettes, en sombre et en clair.
- Première visite sur téléphone lent simulé (processeur ÷4, 1,6 Mb/s) : LCP 0,7 à 0,8 s, CLS 0.
- À l'œil : 360×800 à 1920×1080, sombre, clair, français et anglais sur les écrans principaux.
- Jamais vérifié : vrai lecteur d'écran, vrais téléphones, Safari et Firefox, serveur de jeu sous charge, workflow `.github/workflows/ci.yml` (il se lance sur `main` et les pull requests).
