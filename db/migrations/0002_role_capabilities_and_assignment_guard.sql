-- FCUCSM migration 0002.
-- Adds a declarative capability map and prevents duplicate active assignments.

ALTER TABLE role_definition
  ADD COLUMN IF NOT EXISTS capabilities jsonb NOT NULL DEFAULT '[]'::jsonb;

UPDATE role_definition SET capabilities = CASE code
  WHEN 'PLATFORM_OWNER' THEN '["platform:configure","platform:incident"]'::jsonb
  WHEN 'INSTITUTION_ADMIN' THEN '["institution:manage","units:manage","staff:assign"]'::jsonb
  WHEN 'CSM_ADMIN' THEN '["questionnaires:manage","campaigns:manage","reports:publish","improvements:manage"]'::jsonb
  WHEN 'UNIT_COORDINATOR' THEN '["services:manage","campaigns:operate","reports:read:unit"]'::jsonb
  WHEN 'ANALYST' THEN '["reports:read:aggregate","reports:export"]'::jsonb
  WHEN 'AUDITOR' THEN '["audit:read","methodology:read"]'::jsonb
  ELSE capabilities
END;

CREATE UNIQUE INDEX IF NOT EXISTS role_assignment_active_scope_unique_idx
  ON role_assignment (
    staff_identity_id, role_code, scope_type,
    institution_id, organizational_unit_id, service_id
  ) NULLS NOT DISTINCT
  WHERE effective_until IS NULL;

INSERT INTO app_schema_migrations (version, description)
VALUES ('0002', 'Role capability registry and active role assignment uniqueness')
ON CONFLICT (version) DO NOTHING;
