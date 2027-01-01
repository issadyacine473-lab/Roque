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

« ROQUE, la culture de la compétition appliquée aux échecs. » Fixée par l'utilisateur le 1er janvier 2027 au soir, avec sa planche de logos monochromes pour référence. Elle remplace toute version antérieure, y compris les cartes blanches arrondies, l'émeraude vif en aplat et les illustrations multicolores.

- **Priorité du 1er janvier 2027, tard le soir** : l'utilisateur a jugé la version précédente trop plate, puis bordélique. Référence pour le calme et la hiérarchie : Revolut. **Une seule chose par écran, un seul bel objet, deux ou trois blocs au plus.** Ne montre pas deux fois la même information, une seule action principale, pas de mini-échiquiers dans les listes. Le relief se concentre sur l'objet principal (`components/ui/Knight.tsx`), les surfaces restent unies et sans bordure, rayons de 18 à 28 px, boutons en pilule. Là où les points suivants disent autre chose, celui-ci l'emporte. Modèles à suivre : `/home` et `/play`.
- **Intention** : une marque de sport, pas une application pour enfants ni un tableau de bord SaaS. Puissance, précision, assurance. Dense et utile : chaque écran propose une activité, une découverte ou une progression.
- **Couleur** : environ 85 % de noir, blanc et gris, 10 % d'émeraude, 5 % d'orange pâle. Le bouton principal est blanc sur noir (noir sur blanc en clair). L'émeraude signale sélection, victoire, progression. L'orange pâle (`apricot`) est réservé aux défis, séries et événements. Uniquement les rôles de `apps/web/src/app/globals.css`, jamais de couleur en dur dans un composant.
- **Thèmes** : sombre par défaut, clair, monochrome intégral, ou celui de l'appareil (`appearance`).
- **Formes** : rayons de 4 à 12 px, filets fins, sections séparées par l'espace et la typographie. Une surface seulement quand un groupe en a besoin. Pas de capsules, pas d'ombres appuyées.
- **Logo** : le cavalier coupé en diagonale, silhouette et proportions intactes, monochrome dans la navigation. Sa coupe est un motif à employer avec retenue : confrontation, victoire, bannières, emblèmes.
- **Illustrations** : pièces de l'utilisateur en très grand, dessinées en vectoriel, monochromes, avec reflets et arêtes lumineuses comme le cavalier en relief de la planche, cadrées serré. Jamais de multicolore ni de modélisation 3D.
- **Adversaires** : profils vectoriels géométriques, noir, blanc et gris, tournés vers la droite et coupés par la diagonale comme le logo, avec arêtes et reflets dessinés ; émeraude ou orange pâle en touche (`packages/ui/src/portraits-art.ts`). **Provisoires** : l'utilisateur fait réaliser les portraits définitifs par ChatGPT, voir `apps/web/public/opponents/README.md`. Ne les redessine pas.
- **Typographie** : Geist pour l'interface, Space Grotesk pour les grands titres et les chiffres, Geist Mono pour les pendules et la notation. Les chiffres (classement, précision, séries) sont des éléments graphiques. Capitales rares : catégories et événements.
- **Navigation** : mobile, barre basse fixe et discrète (Accueil, Apprendre, Jouer, Analyse, Profil), le cavalier sert d'icône à Jouer ; ordinateur, barre latérale rétractable et toute la largeur utile exploitée.
- **Mouvement** : 150 à 300 ms, jamais bloquant, mouvement réduit respecté.
- **Ton** : tutoiement en français, phrases courtes et concrètes, aucun slogan artificiel.

À ne pas faire : **aucune modélisation 3D** (ni échiquier, ni pièces, ni personnages, ni rendus : l'utilisateur l'a refusée deux fois ; les reflets et le relief dessinés sont bienvenus), néons, halos, verre dépoli, dégradés décoratifs, carrousels systématiques et cartes coupées au bord, graphiques vides, points d'interrogation à la place de statistiques, emojis en guise d'icônes, animations permanentes, esthétique militaire ou futuriste.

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
