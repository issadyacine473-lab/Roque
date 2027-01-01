# Portraits des adversaires

L'utilisateur les fait réaliser par ChatGPT. En attendant, l'application affiche des profils vectoriels provisoires (`packages/ui/src/portraits-art.ts`).

1. Dépose ici un fichier par adversaire : `arthur`, `noa`, `viktor`, `elena`, `elias`, `akira`, `sofia`, `architect`.
2. Format : carré, 1024 × 1024, WebP ou PNG, **fond transparent**, visage dans les deux tiers du haut, épaules coupées par le bord du bas.
3. Ajoute la ligne correspondante dans `IMAGES`, en haut de `packages/ui/src/portraits.tsx`. Par exemple : `arthur: '/opponents/arthur.webp'`.

Tous les écrans passent par le composant `Portrait` : rien d'autre à modifier.
