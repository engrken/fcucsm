-- CSM Portal migration 0004.
-- Adds durable, tenant-scoped organization-domain reservations and DNS proof state.
-- This migration is source-controlled only until it is validated in an approved
-- isolated database environment. It does not create or activate any domain rows.

CREATE TABLE IF NOT EXISTS organization_domain (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  institution_id uuid NOT NULL
    REFERENCES institution(id) ON DELETE RESTRICT,
  hostname text NOT NULL,
  domain_kind text NOT NULL
    CHECK (domain_kind IN ('platform_subdomain', 'custom_domain')),
  status text NOT NULL DEFAULT 'pending_verification'
    CHECK (status IN ('pending_verification', 'verified', 'active', 'suspended', 'revoked')),
  verification_method text NOT NULL DEFAULT 'dns_txt'
    CHECK (verification_method IN ('dns_txt', 'platform_controlled')),
  verification_token_hash text,
  challenge_expires_at timestamptz,
  verified_at timestamptz,
  activated_at timestamptz,
  suspended_at timestamptz,
  revoked_at timestamptz,
  created_by_staff_identity_id uuid
    REFERENCES staff_identity(id) ON DELETE RESTRICT,
  updated_by_staff_identity_id uuid
    REFERENCES staff_identity(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),

  UNIQUE (institution_id, id),

  CONSTRAINT organization_domain_hostname_format_check
    CHECK (
      hostname = lower(hostname)
      AND length(hostname) BETWEEN 3 AND 253
      AND hostname ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$'
      AND split_part(hostname, '.', array_length(string_to_array(hostname, '.'), 1)) !~ '^[0-9]'
    ),

  CONSTRAINT organization_domain_verification_method_check
    CHECK (
      (domain_kind = 'custom_domain' AND verification_method = 'dns_txt')
      OR (domain_kind = 'platform_subdomain' AND verification_method = 'platform_controlled')
    ),

  CONSTRAINT organization_domain_challenge_hash_check
    CHECK (
      verification_token_hash IS NULL
      OR verification_token_hash ~ '^[a-f0-9]{64}$'
    ),

  CONSTRAINT organization_domain_timestamp_order_check
    CHECK (
      updated_at >= created_at
      AND (activated_at IS NULL OR (verified_at IS NOT NULL AND activated_at >= verified_at))
      AND (suspended_at IS NULL OR (activated_at IS NOT NULL AND suspended_at >= activated_at))
      AND (revoked_at IS NULL OR revoked_at >= created_at)
    ),

  CONSTRAINT organization_domain_status_evidence_check
    CHECK (
      (
        status = 'pending_verification'
        AND (
          (
            verification_method = 'dns_txt'
            AND verification_token_hash IS NOT NULL
            AND challenge_expires_at IS NOT NULL
            AND challenge_expires_at > created_at
          )
          OR (
            verification_method = 'platform_controlled'
            AND verification_token_hash IS NULL
            AND challenge_expires_at IS NULL
          )
        )
        AND verified_at IS NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'verified'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'active'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'suspended'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NOT NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'revoked'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND revoked_at IS NOT NULL
      )
    )
);

-- A pending or suspended domain remains reserved. Revocation releases the
-- hostname for a future, separately verified reservation while preserving
-- the old record for audit history.
CREATE UNIQUE INDEX IF NOT EXISTS organization_domain_hostname_reserved_unique_idx
  ON organization_domain (hostname)
  WHERE status <> 'revoked';

CREATE INDEX IF NOT EXISTS organization_domain_tenant_status_idx
  ON organization_domain (institution_id, status, created_at DESC);

INSERT INTO app_schema_migrations (version, description)
VALUES (
  '0004',
  'Organization-domain reservations with globally unique hostnames and hashed DNS TXT verification state'
)
ON CONFLICT (version) DO NOTHING;

    ),

  CONSTRAINT organization_domain_challenge_hash_check
    CHECK (
      verification_token_hash IS NULL
      OR verification_token_hash ~ '^[a-f0-9]{64}$'
    ),

  CONSTRAINT organization_domain_timestamp_order_check
    CHECK (
      updated_at >= created_at
      AND (activated_at IS NULL OR (verified_at IS NOT NULL AND activated_at >= verified_at))
      AND (suspended_at IS NULL OR (activated_at IS NOT NULL AND suspended_at >= activated_at))
      AND (revoked_at IS NULL OR revoked_at >= created_at)
    ),

  CONSTRAINT organization_domain_status_evidence_check
    CHECK (
      (
        status = 'pending_verification'
        AND verification_token_hash IS NOT NULL
        AND challenge_expires_at IS NOT NULL
        AND challenge_expires_at > created_at
        AND verified_at IS NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'verified'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'active'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'suspended'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NOT NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'revoked'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND revoked_at IS NOT NULL
      )
    )
);

-- A pending or suspended domain remains reserved. Revocation releases the
-- hostname for a future, separately verified reservation while preserving
-- the old record for audit history.
CREATE UNIQUE INDEX IF NOT EXISTS organization_domain_hostname_reserved_unique_idx
  ON organization_domain (hostname)
  WHERE status <> 'revoked';

CREATE INDEX IF NOT EXISTS organization_domain_tenant_status_idx
  ON organization_domain (institution_id, status, created_at DESC);

INSERT INTO app_schema_migrations (version, description)
VALUES (
  '0004',
  'Organization-domain reservations with globally unique hostnames and hashed DNS TXT verification state'
)
ON CONFLICT (version) DO NOTHING;

    ),

  CONSTRAINT organization_domain_challenge_hash_check
    CHECK (
      verification_token_hash IS NULL
      OR verification_token_hash ~ '^[a-f0-9]{64}$'
    ),

  CONSTRAINT organization_domain_timestamp_order_check
    CHECK (
      updated_at >= created_at
      AND (activated_at IS NULL OR (verified_at IS NOT NULL AND activated_at >= verified_at))
      AND (suspended_at IS NULL OR (activated_at IS NOT NULL AND suspended_at >= activated_at))
      AND (revoked_at IS NULL OR revoked_at >= created_at)
    ),

  CONSTRAINT organization_domain_status_evidence_check
    CHECK (
      (
        status = 'pending_verification'
        AND verification_token_hash IS NOT NULL
        AND challenge_expires_at IS NOT NULL
        AND challenge_expires_at > created_at
        AND verified_at IS NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'verified'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'active'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'suspended'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND verified_at IS NOT NULL
        AND activated_at IS NOT NULL
        AND suspended_at IS NOT NULL
        AND revoked_at IS NULL
      )
      OR (
        status = 'revoked'
        AND verification_token_hash IS NULL
        AND challenge_expires_at IS NULL
        AND revoked_at IS NOT NULL
      )
    )
);

-- A pending or suspended domain remains reserved. Revocation releases the
-- hostname for a future, separately verified reservation while preserving
-- the old record for audit history.
CREATE UNIQUE INDEX IF NOT EXISTS organization_domain_hostname_reserved_unique_idx
  ON organization_domain (hostname)
  WHERE status <> 'revoked';

CREATE INDEX IF NOT EXISTS organization_domain_tenant_status_idx
  ON organization_domain (institution_id, status, created_at DESC);

INSERT INTO app_schema_migrations (version, description)
VALUES (
  '0004',
  'Organization-domain reservations with globally unique hostnames and hashed DNS TXT verification state'
)
ON CONFLICT (version) DO NOTHING;
