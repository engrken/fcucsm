import test from "node:test";
import assert from "node:assert/strict";
import {
  assertActiveOrganizationScope,
  createActiveOrganizationScope,
} from "../src/lib/organization-scope.ts";

const organization = {
  id: "123e4567-e89b-12d3-a456-426614174000",
  code: "DEMO",
  name: "Demo Organization",
  status: "active",
};

test("creates a frozen server-side scope for exactly one active configured organization", () => {
  const scope = createActiveOrganizationScope([organization], "DEMO");

  assert.equal(scope.organizationId, organization.id);
  assert.equal(scope.organizationCode, "DEMO");
  assert.equal(scope.organizationName, "Demo Organization");
  assert.equal(Object.isFrozen(scope), true);
  assert.doesNotThrow(() => assertActiveOrganizationScope(scope));
});

test("fails closed when the configured organization is missing", () => {
  assert.throws(
    () => createActiveOrganizationScope([], "DEMO"),
    /exactly one active database record/,
  );
});

test("fails closed when organization resolution is ambiguous", () => {
  assert.throws(
    () => createActiveOrganizationScope([organization, organization], "DEMO"),
    /exactly one active database record/,
  );
});

test("rejects a row that does not match the configured organization code", () => {
  assert.throws(
    () => createActiveOrganizationScope([{ ...organization, code: "OTHER" }], "DEMO"),
    /does not match the configured organization/,
  );
});

test("rejects inactive organizations", () => {
  for (const status of ["inactive", "suspended", "archived", null]) {
    assert.throws(
      () => createActiveOrganizationScope([{ ...organization, status }], "DEMO"),
      /not active/,
    );
  }
});

test("rejects malformed organization identifiers and invalid configured codes", () => {
  assert.throws(
    () => createActiveOrganizationScope([{ ...organization, id: "demo" }], "DEMO"),
    /identifier is invalid/,
  );
  assert.throws(
    () => createActiveOrganizationScope([organization], "demo"),
    /valid configured organization code/,
  );
});

test("rejects malformed records and blank or oversized organization names", () => {
  assert.throws(() => createActiveOrganizationScope([null], "DEMO"), /record is invalid/);
  assert.throws(
    () => createActiveOrganizationScope([{ ...organization, name: "  " }], "DEMO"),
    /name is invalid/,
  );
  assert.throws(
    () => createActiveOrganizationScope([{ ...organization, name: "x".repeat(161) }], "DEMO"),
    /name is invalid/,
  );
});

test("does not accept a JSON-cloned or browser-constructed scope at a repository boundary", () => {
  const scope = createActiveOrganizationScope([organization], "DEMO");
  assert.throws(
    () => assertActiveOrganizationScope(JSON.parse(JSON.stringify(scope))),
    /server-created active organization scope/,
  );
  assert.throws(
    () => assertActiveOrganizationScope({
      organizationId: organization.id,
      organizationCode: "DEMO",
      organizationName: "Demo Organization",
    }),
    /server-created active organization scope/,
  );
});
