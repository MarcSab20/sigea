# Bascule SIGEA → PÉGASE d'un déploiement existant

Une installation **neuve** n'a rien à faire : tout est déjà nommé `pegase`.
Ce qui suit ne concerne qu'un serveur sur lequel SIGEA tourne déjà, avec des données.

## Ce qui se fait tout seul

| Élément | Mécanisme |
|---|---|
| Fonctions SQL `sigea_*` (déclencheurs d'immuabilité, RLS) | Migration Prisma `20261211150000_renommage_pegase` — `ALTER FUNCTION … RENAME`, l'OID est conservé, déclencheurs et politiques suivent |
| Session navigateur (`sigea-auth`) | Reprise au premier chargement (`auth.store.ts`) |
| Empreinte du poste (`sigea-device-id`) | Reprise au premier chargement (`api.ts`) — évite de redemander le second facteur |
| File hors ligne IndexedDB (`sigea-offline`) | Recopiée dans `pegase-offline` puis supprimée (`outbox.ts`) — **aucune saisie d'escale non synchronisée n'est perdue** |
| Cookie de rafraîchissement (`sigea_refresh`) | Encore accepté par `auth-service` jusqu'à son expiration |

## Ce qui demande une intervention, dans l'ordre

1. **Vider les files RabbitMQ.** Les nouvelles files (`pegase.notifications`, `pegase.messagerie`, `pegase.pdf.archives`) sont créées au démarrage ; les messages restés dans les files `sigea.*` ne seraient plus consommés. Arrêter la saisie, attendre que les files `sigea.*` soient à 0 (console RabbitMQ), puis arrêter les services.

2. **Renommer la base et le rôle** (services arrêtés, PostgreSQL démarré) :
   ```bash
   docker compose -f docker/docker-compose.yml stop
   docker compose -f docker/docker-compose.yml start postgres
   docker exec -i sigea_postgres psql -U sigea_app -d postgres \
     -v nouveau_mdp="'<DB_PASSWORD>'" < scripts/bascule-pegase.sql
   ```
   Le mot de passe est reposé car PostgreSQL l'efface au renommage d'un rôle s'il est stocké en MD5.

3. **Utilisateur RabbitMQ.** `RABBITMQ_DEFAULT_USER` n'agit qu'à la création du nœud. Sur un nœud existant :
   ```bash
   docker exec sigea_rabbitmq rabbitmqctl add_user pegase '<RABBITMQ_PASSWORD>'
   docker exec sigea_rabbitmq rabbitmqctl set_permissions -p / pegase '.*' '.*' '.*'
   ```

4. **Volume des pièces justificatives.** Le volume Compose s'appelle désormais `pegase_pieces` ; Docker en créerait un vide. Recopier avant de redémarrer (le préfixe `docker_` dépend du nom du projet Compose, vérifier avec `docker volume ls`) :
   ```bash
   docker volume create docker_pegase_pieces
   docker run --rm -v docker_sigea_pieces:/src:ro -v docker_pegase_pieces:/dst alpine cp -a /src/. /dst/
   ```
   Le volume `archives` garde son nom : seul son point de montage change (`/var/lib/pegase/archives`), les chemins en base sont relatifs.

5. **Recréer les conteneurs** (les noms `sigea_*` deviennent `pegase_*`), puis appliquer la migration :
   ```bash
   docker compose -f docker/docker-compose.yml down        # supprime les conteneurs, PAS les volumes
   docker compose -f docker/docker-compose.yml up -d --build
   npx prisma migrate deploy
   ```

## Points d'attention hors serveur

- **QR codes déjà imprimés.** Les documents émis avant la bascule pointent vers `https://sigea.mindef.cm`. Garder ce nom DNS en alias de `pegase.mindef.cm` (ou fixer `VERIFICATION_PUBLIC_URL` sur l'ancien nom) tant que ces documents circulent.
- **Applications d'authentification.** Le libellé des nouveaux enrôlements devient `PEGASE-FAC`. Les enrôlements existants affichent toujours `SIGEA-FAC` mais les codes restent valides (le secret ne change pas).
- **Expéditeur SMS.** `FAC-PEGASE` doit être déclaré auprès de l'opérateur avant usage ; à défaut, fixer `SMS_EXPEDITEUR=FAC-SIGEA` dans l'environnement.
- **Compte de démonstration.** Le jeu d'essai crée `admin.pegase` ; une base existante garde son `admin.sigea`.
