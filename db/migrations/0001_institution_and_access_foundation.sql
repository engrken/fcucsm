-- FCUCSM migration 0001. Applied to Neon production main on 2026-12-20.
-- Keep released migrations immutable.

CREATE TABLE IF NOT EXISTS app_schema_migrations (
  version text PRIMARY KEY,
  description text NOT NULL,
  applied_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS institution (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  short_name text,
  timezone text NOT NULL DEFAULT 'Asia/Manila',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS organizational_unit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institution(id) ON DELETE RESTRICT,
  parent_unit_id uuid,
  code text NOT NULL CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  unit_type text NOT NULL DEFAULT 'other'
    CHECK (unit_type IN ('college', 'office', 'department', 'center', 'service_unit', 'other')),
  is_active boolean NOT NULL DEFAULT true,
  is_provisional boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, id),
  UNIQUE (institution_id, code),
  FOREIGN KEY (institution_id, parent_unit_id)
    REFERENCES organizational_unit(institution_id, id) ON DELETE RESTRICT,
  CHECK (parent_unit_id IS NULL OR parent_unit_id <> id)
);

CREATE INDEX IF NOT EXISTS organizational_unit_parent_idx
  ON organizational_unit (institution_id, parent_unit_id, display_order);

CREATE TABLE IF NOT EXISTS service (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL REFERENCES institution(id) ON DELETE RESTRICT,
  organizational_unit_id uuid NOT NULL,
  code text NOT NULL CHECK (code ~ '^[A-Z0-9][A-Z0-9_-]{1,31}$'),
  name text NOT NULL CHECK (length(trim(name)) > 0),
  internal_description text,
  public_description text,
  service_category text,
  completion_definition text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'active', 'archived')),
  is_listed_publicly boolean NOT NULL DEFAULT false,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (institution_id, id),
  UNIQUE (institution_id, code),
  FOREIGN KEY (institution_id, organizational_unit_id)
    REFERENCES organizational_unit(institution_id, id) ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS service_unit_status_idx
  ON service (institution_id, organizational_unit_id, status, display_order);

CREATE INDEX IF NOT EXISTS service_public_catalogue_idx
  ON service (institution_id, status, display_order)
  WHERE status = 'active' AND is_listed_publicly = true;

CREATE TABLE IF NOT EXISTS role_definition (
  code text PRIMARY KEY,
  label text NOT NULL,
  description text NOT NULL,
  default_scope_type text NOT NULL
    CHECK (default_scope_type IN ('global', 'institution', 'unit', 'service')),
  is_system_role boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS staff_identity (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  identity_provider text NOT NULL,
  provider_subject text NOT NULL,
  email text,
  display_name text,
  is_active boolean NOT NULL DEFAULT true,
  last_sign_in_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (identity_provider, provider_subject)
);

CREATE INDEX IF NOT EXISTS staff_identity_email_idx
  ON staff_identity (lower(email)) WHERE email IS NOT NULL;

CREATE TABLE IF NOT EXISTS role_assignment (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  staff_identity_id uuid NOT NULL REFERENCES staff_identity(id) ON DELETE RESTRICT,
  role_code text NOT NULL REFERENCES role_definition(code) ON DELETE RESTRICT,
  scope_type text NOT NULL CHECK (scope_type IN ('global', 'institution', 'unit', 'service')),
  institution_id uuid REFERENCES institution(id) ON DELETE RESTRICT,
  organizational_unit_id uuid,
  service_id uuid,
  home_unit_id uuid,
  assigned_by uuid REFERENCES staff_identity(id) ON DELETE RESTRICT,
  effective_from timestamptz NOT NULL DEFAULT now(),
  effective_until timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (institution_id, organizational_unit_id)
    REFERENCES organizational_unit(institution_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (institution_id, service_id)
    REFERENCES service(institution_id, id) ON DELETE RESTRICT,
  FOREIGN KEY (institution_id, home_unit_id)
    REFERENCES organizational_unit(institution_id, id) ON DELETE RESTRICT,
  CHECK (effective_until IS NULL OR effective_until > effective_from),
  CHECK (
    (scope_type = 'global' AND institution_id IS NULL AND organizational_unit_id IS NULL AND service_id IS NULL)
    OR (scope_type = 'institution' AND institution_id IS NOT NULL AND organizational_unit_id IS NULL AND service_id IS NULL)
    OR (scope_type = 'unit' AND institution_id IS NOT NULL AND organizational_unit_id IS NOT NULL AND service_id IS NULL)
    OR (scope_type = 'service' AND institution_id IS NOT NULL AND organizational_unit_id IS NULL AND service_id IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS role_assignment_active_lookup_idx
  ON role_assignment (staff_identity_id, institution_id, role_code, effective_from)
  WHERE effective_until IS NULL;

CREATE TABLE IF NOT EXISTS audit_event (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid REFERENCES institution(id) ON DELETE RESTRICT,
  actor_staff_identity_id uuid REFERENCES staff_identity(id) ON DELETE RESTRICT,
  action text NOT NULL,
  subject_type text NOT NULL,
  subject_id uuid,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  occurred_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS audit_event_institution_time_idx
  ON audit_event (institution_id, occurred_at DESC);

INSERT INTO institution (code, name, short_name, timezone)
VALUES ('FCU', 'Filamer Christian University', 'FCU', 'Asia/Manila')
ON CONFLICT (code) DO NOTHING;

-- Research Office is the provisional CSM operating owner. No person is assigned.
INSERT INTO organizational_unit (
  institution_id, code, name, unit_type, is_active, is_provisional, display_order
)
SELECT id, 'RESEARCH-OFFICE', 'Research Office', 'office', true, true, 10
FROM institution WHERE code = 'FCU'
ON CONFLICT (institution_id, code) DO NOTHING;

INSERT INTO role_definition (code, label, description, default_scope_type, display_order)
VALUES
  ('PLATFORM_OWNER', 'Platform Owner', 'Technical ownership, platform configuration, and incident response. Does not automatically grant access to respondent answers.', 'global', 10),
  ('INSTITUTION_ADMIN', 'Institution Administrator', 'Manages institution settings, organizational units, and staff role assignments.', 'institution', 20),
  ('CSM_ADMIN', 'Research Office / CSM Administrator', 'Primary CSM operations role for the Research Office: questionnaire governance, campaign administration, reporting release, and improvement oversight.', 'institution', 30),
  ('UNIT_COORDINATOR', 'Unit / Service Coordinator', 'Manages services and campaign operations only within assigned organizational units or services.', 'unit', 40),
  ('ANALYST', 'Quality / Research Analyst', 'Reviews permitted aggregate results, methodology, and approved report exports. Raw respondent identity is not included by default.', 'unit', 50),
  ('AUDITOR', 'Auditor / Read-only Reviewer', 'Read-only access to explicitly assigned records, methodology, and audit events.', 'institution', 60)
ON CONFLICT (code) DO NOTHING;

INSERT INTO app_schema_migrations (version, description)
VALUES ('0001', 'Institution, organizational units, service catalogue, staff roles, assignments, and audit foundation')
ON CONFLICT (version) DO NOTHING;
