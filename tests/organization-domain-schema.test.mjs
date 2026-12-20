import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const migration = readFileSync(
  new URL("../db/migrations/0004_organization_domain_reservations.sql", import.meta.url),
  "utf8",
);

test("creates a tenant-safe organization-domain table without changing existing tenant rows", () => {
  assert.match(migration, /CREATE TABLE IF NOT EXISTS organization_domain/i);
  assert.match(migration, /institution_id uuid NOT NULL\s+REFERENCES institution\(id\) ON DELETE RESTRICT/i);
  assert.match(migration, /UNIQUE \(institution_id, id\)/i);
  assert.doesNotMatch(migration, /INSERT INTO organization_domain/i);
  assert.doesNotMatch(migration, /UPDATE institution/i);
  assert.doesNotMatch(migration, /DELETE FROM institution/i);
});

test("enforces canonical DNS hostnames, supported domain kinds, and explicit lifecycle evidence", () => {
  assert.match(migration, /hostname = lower\(hostname\)/i);
  assert.match(migration, /organization_domain_hostname_format_check/i);
  assert.match(migration, /organization_domain_verification_method_check/i);
  assert.ok(migration.includes("platform_controlled"));
  assert.ok(migration.includes("domain_kind = 'custom_domain' AND verification_method = 'dns_txt'"));
  assert.ok(migration.includes("domain_kind = 'platform_subdomain' AND verification_method = 'platform_controlled'"));
  assert.ok(migration.includes("split_part(hostname, '.', array_length(string_to_array(hostname, '.'), 1)) !~ '^[0-9]'"));
  assert.match(migration, /platform_subdomain/);
  assert.match(migration, /custom_domain/);
  for (const status of ["pending_verification", "verified", "active", "suspended", "revoked"]) {
    assert.ok(migration.includes(status), "missing status " + status);
  }
  assert.match(migration, /organization_domain_status_evidence_check/i);
  assert.ok(migration.includes("verification_method = 'platform_controlled'"));
});

test("stores only a SHA-256 challenge hash and retains pending/suspended hostname reservations", () => {
  assert.match(migration, /verification_token_hash text/i);
  assert.match(migration, /\^\[a-f0-9\]\{64\}\$/i);
  assert.match(
    migration,
    /CREATE UNIQUE INDEX IF NOT EXISTS organization_domain_hostname_reserved_unique_idx\s+ON organization_domain \(hostname\)\s+WHERE status <> 'revoked'/i,
  );
  assert.match(migration, /challenge_expires_at/i);
});

test("records the migration in the version ledger", () => {
  assert.match(migration, /INSERT INTO app_schema_migrations/i);
  assert.match(migration, /'0004'/);
});
