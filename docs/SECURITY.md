# Sécurité

- **Messages** : validés par zod (`packages/shared/src/protocol.ts`), 8 Ko au plus, 12 par seconde et par connexion (40 en rafale), 20 connexions par adresse.
- **Origine** : en production, `ALLOWED_ORIGINS` et un `GUEST_SECRET` de 32 caractères sont obligatoires, sinon le serveur refuse de démarrer.
- **Invités** : pas de pseudo libre, seulement un numéro. Pas de messagerie tant que le blocage et le signalement n'existent pas.
- **Site** : CSP stricte, `frame-ancestors 'none'`, aucun script ni police de tiers.
- **Secrets** : jamais dans le dépôt, qui est public. Tout `NEXT_PUBLIC_*` est visible par les visiteurs.

Accepté : la CSP autorise les scripts en ligne, dont Next.js a besoin pour ses pages statiques. Quelqu'un peut aussi s'aider d'un autre appareil pendant une partie ; il n'y a pas encore de détection.
