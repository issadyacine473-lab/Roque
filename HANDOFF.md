# État du projet

Mis à jour le 2 janvier 2027 par Claude Code. Règles et direction artistique : [AGENTS.md](AGENTS.md).

Site en ligne : https://roque.playroque.workers.dev (voir « Mise en ligne »). L'ancien, https://roque-echecs-h1tn.netlify.app, reste en service avec la version précédente. En attente de l'utilisateur : ses retours sur téléphone, une adresse de contact pour la page de confidentialité (`NEXT_PUBLIC_CONTACT`), un nom de domaine avant d'ouvrir aux moteurs de recherche. Ne touche à aucun autre de ses projets Supabase. Tout ce qui suit est commité.

## Lancer

```sh
pnpm install
pnpm dev:web      # http://localhost:3000/home
pnpm dev          # avec le serveur local, voir README.md
pnpm check        # types et tests unitaires
pnpm build:e2e && pnpm test:e2e
```

## Fonctionne

- Règles complètes, Chess960 compris (`chess-core`), vérifiées par perft.
- Partie contre l'ordinateur (huit adversaires, Stockfish dans un Web Worker) et à deux sur le même appareil.
- Analyse. `/analysis` propose ta dernière partie (`AnalysisHub.tsx`) ; l'échiquier libre est à `/analysis?board=1`. Ouvrir une partie terminée lance sa lecture, l'échiquier la suit, et une lecture arrêtée reprend où elle en était (`begun` dans `features/analysis/store.ts`). Ensuite deux onglets : **Bilan** (précision, courbe, décompte) et **Coups** (moteur, variantes, notes).
- Revue guidée (`ReviewPanel.tsx`, `lessonsOf` dans `packages/analysis`) : six moments au plus. Tes erreurs sont des questions à résoudre sur l'échiquier (`useSolver`), les coups brillants et les erreurs adverses sont montrés. `?moment=<demi-coup>` ouvre un moment, `?ply=` un coup.
- Sur téléphone, l'écran d'analyse tient sans défiler (`fill` de `GameLayout`, `.game-fill` dans `globals.css`) : le panneau défile en lui-même, l'action reste en bas.
- Image à partager d'une partie (`lib/share-card.ts`, `ShareDialog.tsx`), dessinée sur l'appareil avec les pièces du joueur.
- Import PGN, éditeur de position, analyses enregistrées.
- En ligne : recherche, invitation par lien, pendules serveur, nulle, coupure et reprise, revanche, parties en plusieurs jours, spectateurs. Invités en amical, comptes en classé (Glicko-2).
- Comptes : pseudo, mot de passe, code de secours, sans e-mail. Synchronisation entre appareils, export, suppression. `/account`, `/community` (amis, fil, en direct), `/rankings`, `/notifications`, `/player/[name]` (suivre, défier, bloquer, signaler), `/privacy`.
- Tout cela est visible si `NEXT_PUBLIC_SUPABASE_URL` et sa clé publique sont définis. Code : `stores/online.ts`, `lib/supabase.ts`, `lib/sync.ts`, `features/people`, `features/account`. Serveur : voir `docs/ARCHITECTURE.md`.
- Premier lancement (`/start`) : niveau, adversaire, nom et pièce, puis la partie. `Jouer` y mène tant que rien n'a été joué sur l'appareil (`lib/known.ts`).
- Scènes de victoire (`lib/feat.ts`, `features/game/FeatScene.tsx`) : premier succès contre un adversaire, nouveau palier. Montrées une fois, avant le résultat.
- Page publique (`app/[locale]/page.tsx`, `features/landing`) et couleur des pièces au choix (émeraude comprise).
- Recherche (Ctrl K) : pages, actions, adversaires, leçons, finales, parties célèbres et ouvertures (`components/shell/palette-more.ts`).
- Un indice ne coûte plus de points : l'exercice ne compte simplement pas (`helped` dans `useSolver`).
- Hors ligne après une première visite (`public/sw.js`).
- Pannes : un moteur muet est abandonné puis relancé (`packages/chess-engine/src/uci.ts`, `lib/engine.ts`), et un script perdu en route recharge la page une fois (`RELOAD` dans `lib/prepaint.ts` ; rien dans `<head>`, l'hébergeur y ajoute ses notes).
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

- Netlify, équipe `yacine-issad`, offre gratuite, projet `roque-echecs-h1tn`, adresse provisoire et non indexée. Réglages dans `netlify.toml`.
- Le déploiement est manuel (connecteur Netlify, depuis une copie propre du dépôt, jamais depuis un dossier qui contient `.env.local`). Chaque envoi entame le quota mensuel gratuit : vérifie avant avec `pnpm check` et les parcours.
- `@netlify/plugin-nextjs` doit rester déclaré : sans lui, Netlify ne reconnaît pas Next.js et tout répond 404.
- L'offre gratuite impose la pastille « Powered by Netlify » aux équipes créées depuis le 30 octobre 2026, ce qui est le cas de celle-ci. L'utilisateur veut la retirer : il faut une offre payante, une équipe plus ancienne ou un autre hébergeur, à lui de choisir. Ne la masque pas en CSS : `--badge` (`globals.css`) lui réserve sa place quand elle est là.
- Projet `playroque` (https://playroque.netlify.app), créé le 2 janvier avec l'accord de l'utilisateur dans une autre de ses équipes, plus ancienne, où la pastille peut être désactivée. Encore vide : cette équipe a épuisé ses crédits gratuits du mois (« account credit usage exceeded »), ils reviennent sans doute le 11 janvier. Ses crédits sont partagés avec d'autres sites de l'utilisateur : ne touche pas à ces sites, et un envoi en production coûte 15 crédits sur 300. L'ancien site reste en service.
- **Cloudflare, adresse principale** : https://roque.playroque.workers.dev, en ligne depuis le 2 janvier, sans pastille. Offre gratuite, compte créé par l'utilisateur pour cela, Worker `roque`. Ne passe pas à une offre payante.
  - `pnpm build:static` écrit le site en simples fichiers dans `apps/web/out` (environ 400 fichiers, 12 Mo ; limite gratuite : 20 000 fichiers). Les fichiers sont servis sans quota ; seules les pages passent par `apps/web/cloudflare/worker.mjs`, qui choisit la langue (100 000 appels par jour).
  - Dans ce mode, `page.export.tsx` remplace `page.node.tsx` et `proxy.node.ts` est ignoré (`pageExtensions` dans `next.config.ts`). Une route à paramètre a besoin des deux. Les en-têtes sont dans `headers.ts`, communs aux deux hébergeurs.
  - Essai en local : `pnpm build:e2e:static && E2E_STATIC=1 pnpm test:e2e` (émulateur officiel, 32 parcours sur 32).
  - Publier : construis avec les variables `NEXT_PUBLIC_*` de `netlify.toml`, `NEXT_PUBLIC_SITE_URL=https://roque.playroque.workers.dev` et `ROQUE_NOINDEX=1` tant que l'adresse est provisoire, puis suis les trois étapes décrites en tête de `scripts/cloudflare.mjs` (connecteur Cloudflare, sans clé) ou `npx wrangler deploy` (avec une clé). Une publication est gratuite.
- Les projets `roque-chess` et `roque-realtime` de la même équipe sont vides et n'ont pas été créés par Claude Code : n'y touche pas sans l'accord de l'utilisateur.

- Supabase, projet gratuit `roque` (`sqwwivnsztqtznibfoql`, Paris) : base et fonction `play`. Limites de l'offre gratuite : 500 000 appels par mois, 200 connexions simultanées, et mise en pause après une semaine sans activité.

## Pas encore là

- Clubs, messages privés, tournois, messages pendant les parties : rien n'est construit, rien n'est affiché.
- Détection de triche et écran de modération. Les signalements se lisent dans `private.reports`.
- Connexion par Google ou Apple, récupération par e-mail.

## Problèmes connus

- `packages/chess-engine/src/calibration.json` donne à l'adversaire `architect` un classement sans valeur (huit victoires sur huit, marge énorme). L'interface ne l'affiche pas ; ne l'utilise pas ailleurs. Le script de calibration devrait l'ignorer.
- Dans une analyse, `evaluations[].score` est toujours du côté des Blancs, pas du joueur au trait : passe par `lib/judge.ts` pour juger un coup.
- Les problèmes tactiques viennent d'un extrait de la base Lichess, pas de la base complète.

## Vérifié

- 188 tests unitaires, dont 23 sur le serveur de jeu. Types sans erreur.
- 32 parcours Playwright sur la version de production : partie contre l'ordinateur, premier lancement, première victoire, jeu en ligne à deux navigateurs, comptes, partie classée entre amis, spectateur, correspondance, synchronisation, code de secours, suppression, hors ligne, et 28 écrans en téléphone et ordinateur, sombre et clair, sans débordement, sans erreur de console, sans objet coupé (aussi en 360×640, 844×390 et 768×1024), sans bouton recouvert et sans défaut relevé par axe (WCAG 2.2 AA). Contrastes vérifiés dans les cinq palettes, en sombre et en clair.
- Première visite sur téléphone lent simulé (processeur ÷4, 1,6 Mb/s) : LCP 0,7 à 0,8 s, CLS 0.
- À l'œil : 360×800 à 1920×1080, sombre, clair, français et anglais sur les écrans principaux.
- Jamais vérifié : vrai lecteur d'écran, vrais téléphones, Safari et Firefox, serveur de jeu sous charge, workflow `.github/workflows/ci.yml` (il se lance sur `main` et les pull requests).
