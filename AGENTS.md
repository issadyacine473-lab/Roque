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

Elle remplace toute version antérieure (interface sombre, dense, à filets fins, sans cartes).

- **Intention** : un réseau social et une plateforme d'échecs réunis, avec la clarté et la générosité d'une application mobile grand public. L'application Take Take Take sert de référence de structure seulement : ni sa marque, ni son violet, ni ses illustrations, ni ses textes.
- **Surfaces** : fond gris clair, cartes blanches sans bordure, rayon 24 px, marge intérieure 20 px. Une carte ne contient jamais une autre carte ; un sous-groupe utilise `bg-raised`.
- **Thèmes** : clair et sombre, réglage `appearance` (`system` par défaut). Les composants utilisent uniquement les rôles de couleur de `apps/web/src/app/globals.css` ; aucune couleur d'interface en dur.
- **Couleur** : l'émeraude est la seule couleur d'action. `bg-brand` (émeraude vif, texte `brand-ink`) pour les boutons principaux, `text-emerald` pour les liens, icônes et états actifs. Le doré est réservé aux médailles.
- **Illustrations** : ce sont elles qui apportent la couleur. Aplats vifs coupés par la diagonale du logo (`components/ui/Cover.tsx`), pièces de l'utilisateur en très grand (`BigPiece`), vignettes de `components/ui/Art.tsx`. Ces teintes ne signalent jamais une action ni un état.
- **Adversaires** : une teinte par personnage, des yeux, un visage en deux plans (`packages/ui/src/portraits.tsx`). Pas de retour aux portraits gris sur fond noir.
- **Composition** : une image, un libellé court, un titre, un bouton. Carrousels (`Rail`) à l'accueil, tuiles carrées (`Tile`) pour les modes. Jamais d'écran qui s'ouvre sur un grand vide.
- **Typographie** : Geist. Titres francs (600) au-dessus des cartes, texte courant 15 px, Geist Mono pour les pendules et la notation.
- **Identité** : le cavalier facetté coupé en diagonale (`@roque/ui/brand`), le jeu de pièces « signature » de l'utilisateur (`look: 'roque'`, par défaut partout), les icônes à deux tons coupées par la même diagonale (`@roque/ui/icons`). Lucide pour les petites icônes utilitaires.
- **Navigation** : sur mobile, barre flottante arrondie avec un grand bouton central Jouer ; sur ordinateur, barre latérale, colonne centrale d'environ 680 px et colonne de droite.
- **Ton** : tutoiement en français, phrases courtes et concrètes.

À ne pas faire : mode 3D (essayé puis abandonné à la demande de l'utilisateur), dégradés, halos, verre dépoli, emojis en guise d'icônes, slogans, animations permanentes.

## Règles du produit

- Rien de faux : pas d'utilisateurs, de statistiques ni de classements inventés, pas de bouton sans effet. Une fonction indisponible est masquée (`features` dans `apps/web/src/lib/env.ts`), pas simulée.
- Aucune aide du moteur pendant une partie compétitive en cours.
- Pas de service payant, d'achat, de ressource cloud ni de déploiement sans accord explicite de l'utilisateur.
- **Ce dépôt est public** : aucun secret, aucune donnée personnelle.
- Le serveur fait autorité sur les parties en ligne. Les invités jouent en amical ; une partie classée demande un compte.
- Licences respectées : Stockfish est sous GPL-3, voir `scripts/copy-engine.mjs`.
- Accessibilité WCAG 2.2 AA : contraste, clavier, lecteur d'écran, mouvement réduit.

## Conventions

- pnpm 10, Node 22, TypeScript strict. `apps/web` en Next.js 16, logique dans `packages/*`.
- Textes : `apps/web/src/i18n/messages/fr` fait référence, `en` est typé dessus. Toute chaîne visible existe dans les deux langues.
- Données locales dans IndexedDB (`lib/storage.ts`), réglages dans `stores/settings.ts`.
- `useSearchParams` impose une limite `<Suspense>` dans la page.
- Avant de pousser : `pnpm typecheck` et `pnpm test`. Après un changement visuel, captures en 390×844 et 1440×900, dans les deux thèmes.

Commandes : voir HANDOFF.md.
