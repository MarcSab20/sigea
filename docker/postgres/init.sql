-- Initialisation PostgreSQL PÉGASE
-- Extensions nécessaires
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Variables de session pour RLS (valeurs par défaut inoffensives)
ALTER DATABASE pegase SET app.current_base_id = '';
-- « current_role » est un mot réservé : sans guillemets, cette ligne est une
-- erreur de syntaxe et fait échouer l'initialisation du conteneur.
ALTER DATABASE pegase SET app."current_role" = '';
