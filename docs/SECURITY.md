# Sécurité

- **Messages** : validés par zod (`packages/shared/src/protocol.ts`), taille bornée, nombre de requêtes limité par adresse et par personne (empreintes d'adresses effacées sous deux jours).
- **Base** : tout est dans un schéma non exposé, RLS active, sans politique : seules les fonctions prévues répondent. La clé publique du site ne donne accès à rien d'autre.
- **Comptes** : mots de passe gérés par Supabase Auth. L'inscription passe par `play` ; le formulaire public de Supabase Auth est fermé par un déclencheur. Le code de secours n'est gardé que sous forme d'empreinte.
- **Invités** : pas de pseudo libre, seulement un numéro, et jamais de partie classée.
- **Entre personnes** : pas de messagerie. Bloquer empêche de s'inviter, de se suivre et d'être appariés. Signaler écrit dans `private.reports`.
- **Site** : CSP stricte, `frame-ancestors 'none'`, aucun script ni police de tiers.
- **Secrets** : jamais dans le dépôt, qui est public. Tout `NEXT_PUBLIC_*` est visible par les visiteurs.

Accepté : la CSP autorise les scripts en ligne, dont Next.js a besoin pour ses pages statiques. Quelqu'un peut aussi s'aider d'un autre appareil pendant une partie ; il n'y a pas encore de détection.
