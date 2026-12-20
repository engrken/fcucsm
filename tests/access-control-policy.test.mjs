import test from "node:test";
import assert from "node:assert/strict";
import { canAccessCapability } from "../src/server/access-control/policy.ts";
import { RESPONDENT_ACCESS_MODEL, STAFF_ROLE_DEFINITIONS } from "../src/server/access-control/roles.ts";

const now = new Date("2026-12-20T12:00:00.000Z");
const institutionTarget = { type: "institution", institutionId: "inst-1" };
const unitTarget = {
  type: "unit",
  institutionId: "inst-1",
  organizationalUnitId: "unit-1",
};
const serviceTarget = {
  type: "service",
  institutionId: "inst-1",
  organizationalUnitId: "unit-1",
  serviceId: "service-1",
};

function grant(overrides = {}) {
  return {
    staffIdentityIsActive: true,
    roleIsActive: true,
    roleDefaultScope: "institution",
    capabilities: ["services:manage"],
    scope: { type: "institution", institutionId: "inst-1" },
    effectiveFrom: "2020-01-01T00:00:00.000Z",
    effectiveUntil: null,
    ...overrides,
  };
}

test("allows a capability for the matching institution", () => {
  assert.equal(canAccessCapability([grant()], "services:manage", institutionTarget, now), true);
});

test("denies a capability not present on the assigned role", () => {
  assert.equal(canAccessCapability([grant()], "reports:export", institutionTarget, now), false);
});

test("denies inactive staff identities", () => {
  assert.equal(
    canAccessCapability([grant({ staffIdentityIsActive: false })], "services:manage", institutionTarget, now),
    false,
  );
});

test("denies inactive role definitions", () => {
  assert.equal(
    canAccessCapability([grant({ roleIsActive: false })], "services:manage", institutionTarget, now),
    false,
  );
});

test("does not activate a future-dated assignment early", () => {
  assert.equal(
    canAccessCapability(
      [grant({ effectiveFrom: "2026-12-20T12:00:00.001Z" })],
      "services:manage",
      institutionTarget,
      now,
    ),
    false,
  );
});

test("treats effectiveUntil as an exclusive end time", () => {
  assert.equal(
    canAccessCapability(
      [grant({ effectiveUntil: "2026-12-20T12:00:00.000Z" })],
      "services:manage",
      institutionTarget,
      now,
    ),
    false,
  );
});

test("institution scope includes its child units and services", () => {
  assert.equal(canAccessCapability([grant()], "services:manage", unitTarget, now), true);
  assert.equal(canAccessCapability([grant()], "services:manage", serviceTarget, now), true);
});

test("institution scope cannot cross into another institution", () => {
  assert.equal(
    canAccessCapability(
      [grant()],
      "services:manage",
      { type: "institution", institutionId: "inst-2" },
      now,
    ),
    false,
  );
});

test("unit scope includes only that unit and its services", () => {
  const unitGrant = grant({
    roleDefaultScope: "unit",
    scope: { type: "unit", institutionId: "inst-1", organizationalUnitId: "unit-1" },
  });
  assert.equal(canAccessCapability([unitGrant], "services:manage", unitTarget, now), true);
  assert.equal(canAccessCapability([unitGrant], "services:manage", serviceTarget, now), true);
  assert.equal(
    canAccessCapability(
      [unitGrant],
      "services:manage",
      { type: "unit", institutionId: "inst-1", organizationalUnitId: "unit-2" },
      now,
    ),
    false,
  );
});

test("unit scope cannot authorize institution-wide operations", () => {
  const unitGrant = grant({
    roleDefaultScope: "unit",
    scope: { type: "unit", institutionId: "inst-1", organizationalUnitId: "unit-1" },
  });
  assert.equal(canAccessCapability([unitGrant], "services:manage", institutionTarget, now), false);
});

test("service scope is limited to the exact service", () => {
  const serviceGrant = grant({
    roleDefaultScope: "service",
    scope: { type: "service", institutionId: "inst-1", serviceId: "service-1" },
  });
  assert.equal(canAccessCapability([serviceGrant], "services:manage", serviceTarget, now), true);
  assert.equal(
    canAccessCapability(
      [serviceGrant],
      "services:manage",
      { ...serviceTarget, serviceId: "service-2" },
      now,
    ),
    false,
  );
  assert.equal(canAccessCapability([serviceGrant], "services:manage", unitTarget, now), false);
});

test("refuses an assignment broader than its role default scope", () => {
  const widened = grant({
    roleDefaultScope: "unit",
    scope: { type: "institution", institutionId: "inst-1" },
  });
  assert.equal(canAccessCapability([widened], "services:manage", serviceTarget, now), false);
});

test("allows assignment scope to narrow the role default scope", () => {
  const narrowed = grant({
    roleDefaultScope: "institution",
    scope: { type: "unit", institutionId: "inst-1", organizationalUnitId: "unit-1" },
  });
  assert.equal(canAccessCapability([narrowed], "services:manage", serviceTarget, now), true);
});

test("global scope is required for global targets", () => {
  const globalGrant = grant({
    roleDefaultScope: "global",
    scope: { type: "global" },
  });
  assert.equal(
    canAccessCapability([globalGrant], "services:manage", { type: "global" }, now),
    true,
  );
  assert.equal(canAccessCapability([grant()], "services:manage", { type: "global" }, now), false);
});

test("fails closed when assignment timestamps are invalid", () => {
  assert.equal(
    canAccessCapability([grant({ effectiveFrom: "not-a-date" })], "services:manage", institutionTarget, now),
    false,
  );
});

test("fails closed for a blank capability or invalid evaluation time", () => {
  assert.equal(canAccessCapability([grant()], "  ", institutionTarget, now), false);
  assert.equal(canAccessCapability([grant()], "services:manage", institutionTarget, new Date(NaN)), false);
});

test("fails closed when a scoped target or grant has a blank identifier", () => {
  const blankTarget = { type: "institution", institutionId: " " };
  const blankGrant = grant({ scope: { type: "institution", institutionId: " " } });
  assert.equal(canAccessCapability([grant()], "services:manage", blankTarget, now), false);
  assert.equal(canAccessCapability([blankGrant], "services:manage", institutionTarget, now), false);
});


test("staff role defaults use measurement-period capability names", () => {
  const csmAdmin = STAFF_ROLE_DEFINITIONS.find((role) => role.code === "CSM_ADMIN");
  const unitCoordinator = STAFF_ROLE_DEFINITIONS.find((role) => role.code === "UNIT_COORDINATOR");
  assert.ok(csmAdmin?.capabilities.includes("measurement-periods:manage"));
  assert.ok(unitCoordinator?.capabilities.includes("measurement-periods:operate"));
  assert.equal(csmAdmin?.capabilities.some((capability) => capability.startsWith("campaigns:")), false);
});

test("respondent access is designed around post-transaction links without a staff account", () => {
  assert.equal(RESPONDENT_ACCESS_MODEL.accountRequired, false);
  assert.equal(RESPONDENT_ACCESS_MODEL.identityStoredWithAnswers, false);
  assert.equal(RESPONDENT_ACCESS_MODEL.accessPath, "post-transaction-link");
});
