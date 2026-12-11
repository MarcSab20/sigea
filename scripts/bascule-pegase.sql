-- ═══════════════════════════════════════════════════════════════════════════
-- Bascule SIGEA → PÉGASE d'une base EXISTANTE (à exécuter une seule fois)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Connexion : en superutilisateur, sur la base « postgres » (une base ne peut
-- pas être renommée depuis elle-même), services applicatifs ARRÊTÉS.
--
--   psql -U postgres -d postgres -v nouveau_mdp="'…'" -f scripts/bascule-pegase.sql
--
-- Les paramètres posés par ALTER DATABASE … SET (app.current_base_id, …)
-- suivent la base renommée. Les fonctions SQL sont renommées ensuite par la
-- migration Prisma 20261211150000_renommage_pegase (prisma migrate deploy).

\set ON_ERROR_STOP on

-- Coupe les connexions résiduelles, sinon le renommage échoue.
SELECT pg_terminate_backend(pid)
FROM pg_stat_activity
WHERE datname = 'sigea' AND pid <> pg_backend_pid();

ALTER DATABASE sigea RENAME TO pegase;
ALTER ROLE sigea_app RENAME TO pegase_app;

-- Un mot de passe stocké en MD5 est salé par le nom du rôle : PostgreSQL
-- l'efface au renommage. On le repose dans tous les cas (sans effet de bord
-- en SCRAM-SHA-256). Doit correspondre à DB_PASSWORD du fichier .env.
ALTER ROLE pegase_app PASSWORD :nouveau_mdp;
