# ROQUE, consignes pour les agents

Plusieurs agents travaillent sur ce dépôt à tour de rôle (Claude Code, Codex). Lis ce fichier, puis [HANDOFF.md](HANDOFF.md), **avant de modifier quoi que ce soit**. Une instruction directe de l'utilisateur passe toujours avant ce qui est écrit ici.

## À l'attention de Codex

À la demande de l'utilisateur, Claude Code reprend la direction artistique et mène la refonte UI/UX décrite plus bas. Quand Claude Code n'aura plus de crédit, tu prendras la suite, avec la même direction artistique.

1. **Base de travail** : la branche `claude/happy-archimedes-z0ict9`. `main` ne contient que le commit initial, ne repars pas de là.
2. **Est-ce ton tour ?** Regarde la date du dernier commit de cette branche (`git fetch && git log -1 --format=%ci origin/claude/happy-archimedes-z0ict9`).
   - Moins de 3 heures : Claude Code est probablement dessus. Ne touche pas aux fichiers listés dans « En cours » de HANDOFF.md.
   - Plus de 3 heures, ou si l'utilisateur te demande de continuer : le relais est à toi.
3. **Où écrire** : crée `codex/<sujet>` à partir de la dernière version de cette branche et pousse dessus. Pas de force-push sur la branche d'un autre agent.
4. **En partant** : mets HANDOFF.md à jour (fait, en cours, problèmes connus, suite) dans le même commit que ton travail. L'agent suivant ne sait que ce qui y est écrit.

## Direction artistique en vigueur

« ROQUE, la culture de la compétition appliquée aux échecs. » Validée par l'utilisateur le 1er janvier 2027, sauf la couleur : le 2 janvier il a demandé de retirer le vert, d'essayer le saumon et le monochrome, puis de proposer des palettes mieux accordées et de corriger les cadrages. Le même jour, il a tranché : « En noir et blanc c'est mieux », puis : « pas que noir et blanc, tu peux mettre des couleurs, juste le noir et blanc doit prédominer ». Elle remplace toute version antérieure.

- **Une seule chose par écran** : un bel objet, une action principale, deux ou trois blocs au plus. Calme et hiérarchie de Revolut, puissance d'une marque de sport. Ne montre pas deux fois la même information ; pas de mini-échiquiers dans les listes. Modèles : `/home`, `/play`, `/compete`.
- **Gabarit** : tout se règle sur une seule colonne (`.col`, largeur `--col`, la même pour les pages et les échiquiers) ; `.duo` met l'objet et les commandes côte à côte, `.poster` donne sa hauteur à la scène. Ne redéfinis pas de largeur ni de marge dans un écran. Trois formats, en variantes Tailwind : `desk:` (ordinateur), `hand:` (téléphone et tablette), `side:` (deux colonnes en main : tablette, ou téléphone couché, dont la barre passe à gauche). Un écran secondaire a toujours un retour (`Page back="…"`), un écran vide utilise `Blank`. Titre en `headline`, puis deux moitiés, l'objet sur une scène noire (`components/ui/Stage.tsx`) et les commandes. Sur téléphone, l'objet passe au-dessus. Le reste vient dessous ou dans des onglets.
- **Couleur** : **le noir et blanc domine, la couleur ponctue** (palette `ink`, par défaut, en sombre et en clair). Neutres : fonds, scènes, pièces, cases, boutons, cadres des choix. En couleur : ce qui compte maintenant. Saumon pour le dernier coup, la pièce choisie, la victoire, l'adversaire battu, la progression ; jaune, ambre et rouge pour les notes d'analyse ; rouge (`danger`) pour les erreurs et l'échec au roi. Jamais plus d'une grande surface colorée par écran, et un état ne se dit jamais par la couleur seule. Autres palettes au choix (Réglages, Affichage) : `night` nuit, `plum` prune, `clay` argile, `mono` sans aucune couleur (états dits par l'inversion, pièce choisie cernée de noir, `ring`). Tout vient de `scripts/palettes.mjs`, qui écrit `palettes.css` (ne le modifie pas à la main), et de `PALETTE_BOARDS` dans `themes.ts`. Aucune couleur en dur dans un composant. Plus de vert dans l'interface. **Exception demandée par l'utilisateur le 2 janvier : les pièces.** Chacun choisit la couleur des siennes (émeraude, saumon, saphir, or, noir) dans les réglages, indépendamment des cases : `PIECE_COLORS` et `pieceVars` dans `themes.ts`, prop `mine` de `GameLayout`. En partie, ton camp la porte ; ailleurs, ce sont les Noirs. Bouton principal blanc sur fond sombre (noir en clair), texte sombre sur le saumon.
- **Page publique** (`/`) : une vraie page d'accueil, longue, avec le produit qui fonctionne dedans (problème du jour, adversaires, partie commentée, couleur des pièces). Elle s'affiche à chaque visite de `/` ; l'app s'ouvre par `/home`. Les nombres sont calculés depuis le contenu, jamais écrits à la main.
- **Cadrage** : un grand objet est **toujours entier**. Il se place avec la classe `stand` : même marge que le texte (`--pad`, 20 ou 32 px), posé sur la ligne où finit le texte ; seule sa taille (`--tall`) varie. Deux objets : `Pair`. Aucun décalage négatif ni pourcentage écrit à la main. Un test Playwright échoue si un objet dépasse de sa scène.
- **Thèmes** : sombre par défaut, clair, ou celui de l'appareil, dans chaque palette. En `mono`, la classe `hue` passe en gris ce qui a sa propre couleur.
- **Formes** : surfaces unies, sans bordure ni ombre appuyée, rayons de 18 à 28 px, boutons en pilule. Le relief est réservé à l'objet principal. La diagonale du logo en fond (`cut`) : compétition, duels, victoire et profil seulement.
- **Logo** : le cavalier coupé en diagonale, silhouette et proportions intactes, monochrome dans la navigation. Le mot ROQUE est dessiné pour la marque (`packages/ui/brand/wordmark.mjs`), sans police, choisi par l'utilisateur le 2 janvier : une seule coupe traverse le mot et la moitié basse a glissé ; le Q a sa propre coupe, plus raide, et le socle du cavalier pour queue. Ne le remplace pas par du texte. Dans l'app, `components/ui/Logo.tsx` : à l'ouverture, les moitiés basses glissent à leur place, ensemble, une seule fois. Ni lame, ni couleur, ni survol : l'utilisateur a demandé plus simple.
- **Icônes** : deux familles, jamais mélangées dans un même rôle. Les lieux, modes et distinctions : glyphes pleins `Icon` (`packages/ui/src/icons`), droits, taillés en deux comme le cavalier, jamais de demi-teinte. Les actions (fermer, chercher, annuler…) : Lucide au trait, en 16, 20 ou 24 px ; l'épaisseur et les angles vifs viennent de `.lucide` dans `globals.css`, pas de `strokeWidth` dans les composants.
- **Illustrations** : un seul rendu pour tous les grands objets, `packages/ui/src/cast.tsx` : tête claire, coupe, socle ardoise, arête éclairée et légère épaisseur dessous, comme sur les images de l'utilisateur. Ni pli, ni fondu, ni ombre portée, ni halo derrière. Objet entier, jamais sous un texte.
- **Adversaires** : huit animaux fournis par l'utilisateur, **définitifs** : Arthur l'ours, Noa le renard, Viktor le loup, Elena le cygne, Elias le rhinocéros, Akira l'aigle, Sofia la chouette, The Architect le cavalier ROQUE. Vectorisés dans `packages/ui/src/portraits-art.ts` ; ne change pas les silhouettes. Version accentuée (`tone="salmon"`, grise en `mono`) quand l'adversaire a été battu.
- **Typographie** : Geist pour tout, en gras serré pour les titres (`headline`) et les chiffres (`figure`), Geist Mono pour les pendules et la notation. Capitales rares.
- **Navigation** : mobile, barre basse (Accueil, Apprendre, Jouer, Analyse, Profil), le cavalier sert d'icône à Jouer ; ordinateur, barre latérale rétractable.
- **Mouvement** : 150 à 300 ms, jamais bloquant, mouvement réduit respecté (seule exception de durée : les scènes de victoire). Entre deux écrans, la page se fond et l'objet commun voyage (`PageFade`, `ViewTransition` nommé `foe-card`, `lib/flight.ts`). Attention : une `ViewTransition` rend l'écran sourd aux clics tant qu'elle dure, donc jamais pendant une partie ; l'entrée dans une partie en ligne se fait sans fondu (`transitionTypes: ['game']`).
- **Ton** : tutoiement en français, phrases courtes et concrètes, aucun slogan artificiel.

À ne pas faire : **aucune modélisation 3D** (l'utilisateur l'a refusée deux fois ; les reflets et le relief dessinés sont bienvenus), néons, halos, verre dépoli, dégradés décoratifs, carrousels et cartes coupées au bord, graphiques vides, points d'interrogation à la place de statistiques, emojis en guise d'icônes, animations permanentes, esthétique enfantine, militaire ou futuriste.

## Règles du produit

- Rien de faux : pas d'utilisateurs, de statistiques ni de classements inventés, pas de bouton sans effet. Une fonction indisponible est masquée (`features` dans `apps/web/src/lib/env.ts`), pas simulée.
- Aucune aide du moteur pendant une partie compétitive en cours.
- Pas de service payant, d'achat, de ressource cloud ni de déploiement sans accord explicite de l'utilisateur.
- **Ce dépôt est public** : aucun secret, aucune donnée personnelle.
- Le serveur (`packages/server`) fait autorité sur les parties en ligne. Les invités jouent en amical ; une partie classée demande un compte.
- Licences respectées : Stockfish est sous GPL-3, voir `scripts/copy-engine.mjs`.
- Accessibilité WCAG 2.2 AA : contraste, clavier, lecteur d'écran, mouvement réduit.

## Conventions

- pnpm 10, Node 22, TypeScript strict. `apps/web` en Next.js 16, logique dans `packages/*`.
- Textes : `apps/web/src/i18n/messages/fr` fait référence, `en` est typé dessus. Toute chaîne visible existe dans les deux langues. En français, espace insécable avant `: ; ! ?` et à l'intérieur des guillemets.
- Données locales dans IndexedDB (`lib/storage.ts`), réglages dans `stores/settings.ts`.
- `useSearchParams` impose une limite `<Suspense>` dans la page.
- Avant de pousser : `pnpm check`, et `pnpm build:e2e && pnpm test:e2e` si un parcours change. Après un changement visuel, captures en 390×844 et 1440×900, dans les deux thèmes.

Commandes : voir HANDOFF.md.
