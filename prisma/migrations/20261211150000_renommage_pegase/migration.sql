-- ═══════════════════════════════════════════════════════════════════════════
-- PÉGASE — Renommage des objets SQL hérités de SIGEA
-- ═══════════════════════════════════════════════════════════════════════════
--
-- Les migrations antérieures ne sont PAS modifiées : Prisma contrôle leur
-- somme de contrôle et refuserait de démarrer sur une base où elles ont déjà
-- été appliquées. On renomme donc ici, après coup.
--
-- ALTER FUNCTION … RENAME conserve l'OID : les déclencheurs et les politiques
-- RLS qui appellent ces fonctions continuent de pointer dessus sans être
-- recréés. Chaque renommage est conditionnel, pour que la migration passe
-- aussi bien sur une base neuve que sur une base où rls.sql n'a jamais été
-- appliqué, ou déjà renommée à la main.

DO $$
DECLARE
  r record;
BEGIN
  FOR r IN
    SELECT p.oid::regprocedure AS signature,
           'pegase_' || substr(p.proname, 7) AS nouveau,
           p.proname AS ancien
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = current_schema()
      AND p.proname IN (
        'sigea_snapshot_immuable',
        'sigea_snapshot_no_delete',
        'sigea_visa_immuable',
        'sigea_base_courante',
        'sigea_rmia_courante',
        'sigea_role_courant',
        'sigea_perimetre_national'
      )
  LOOP
    IF EXISTS (
      SELECT 1 FROM pg_proc p2
      JOIN pg_namespace n2 ON n2.oid = p2.pronamespace
      WHERE n2.nspname = current_schema() AND p2.proname = r.nouveau
    ) THEN
      RAISE NOTICE 'Fonction % déjà présente : % conservée telle quelle', r.nouveau, r.ancien;
    ELSE
      EXECUTE format('ALTER FUNCTION %s RENAME TO %I', r.signature, r.nouveau);
    END IF;
  END LOOP;
END
$$;
