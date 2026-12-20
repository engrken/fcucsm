-- CSM Portal migration 0003.
-- Normalize the original seeded tenant and provisional unit to generic demo placeholders.
-- The first two migrations are immutable historical records; do not rewrite them.

DO $migration$
DECLARE
  tenant_id uuid;
BEGIN
  SELECT id
    INTO tenant_id
  FROM institution
  WHERE (code = 'FCU' AND name = 'Filamer Christian University')
     OR (code = 'DEMO' AND name = 'Demo Organization')
  ORDER BY CASE WHEN code = 'DEMO' THEN 0 ELSE 1 END
  LIMIT 1;

  IF tenant_id IS NULL THEN
    RAISE EXCEPTION 'Expected the original seed tenant or the normalized Demo Organization row; no tenant was changed';
  END IF;

  IF EXISTS (
    SELECT 1 FROM institution
    WHERE code = 'DEMO' AND id <> tenant_id
  ) THEN
    RAISE EXCEPTION 'A different tenant already uses the DEMO code; refusing to rename the seed tenant';
  END IF;

  UPDATE institution
     SET code = 'DEMO',
         name = 'Demo Organization',
         short_name = 'Demo',
         timezone = 'UTC',
         updated_at = now()
   WHERE id = tenant_id;

  IF NOT EXISTS (
    SELECT 1 FROM organizational_unit
    WHERE institution_id = tenant_id
      AND code = 'CSM-ADMIN'
      AND name = 'CSM Administration'
  ) THEN
    UPDATE organizational_unit
       SET code = 'CSM-ADMIN',
           name = 'CSM Administration',
           updated_at = now()
     WHERE institution_id = tenant_id
       AND code = 'RESEARCH-OFFICE'
       AND name = 'Research Office';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM organizational_unit
    WHERE institution_id = tenant_id
      AND code = 'CSM-ADMIN'
      AND name = 'CSM Administration'
  ) THEN
    RAISE EXCEPTION 'Expected the provisional CSM Administration unit after normalization; transaction must roll back';
  END IF;
END
$migration$;

UPDATE role_definition
   SET label = 'Organization Administrator',
       description = 'Manages organization settings, organizational units, and staff role assignments.'
 WHERE code = 'INSTITUTION_ADMIN';

UPDATE role_definition
   SET label = 'CSM Administrator',
       description = 'Manages questionnaire governance, campaign administration, report release, and improvement oversight within the organization-approved scope.'
 WHERE code = 'CSM_ADMIN';

INSERT INTO app_schema_migrations (version, description)
VALUES ('0003', 'Neutral demo organization seed and generic organization/CSM role labels')
ON CONFLICT (version) DO NOTHING;
