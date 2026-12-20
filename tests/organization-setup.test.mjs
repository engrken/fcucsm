import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOrganizationCode, validateOrganizationSetup } from "../src/lib/organization-setup.ts";
import { normalizeOrganizationHostname, resolveOrganizationForHostname } from "../src/lib/organization-domain.ts";

const profile = {
  name: "Example Organization",
  code: "EXAMPLE-ORG",
  sector: "other",
  timezone: "UTC",
  operatingFunction: "Service Quality",
  privacyContactRole: "Privacy Lead",
};
const units = [{ id: 1, name: "Client Services", type: "department", functionalArea: "Administration", parentUnitId: null }];
const services = [{ id: 1, name: "Client Support", unitId: 1, supportingUnitIds: [], category: "General", status: "Draft" }];

test("normalizes organization codes to a safe uppercase code", () => {
  assert.equal(normalizeOrganizationCode("Éxample Organization!"), "EXAMPLE-ORGANIZATION");
  assert.equal(normalizeOrganizationCode("  alpha__beta  "), "ALPHA__BETA");
});

test("accepts a valid organization setup", () => {
  const result = validateOrganizationSetup(profile, units, services);
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
});

test("rejects invalid organization codes and unsupported time zones", () => {
  const result = validateOrganizationSetup({ ...profile, code: "A", timezone: "Mars/Olympus" }, units, services);
  assert.equal(result.errors.some((error) => error.includes("organization code")), true);
  assert.equal(result.errors.some((error) => error.includes("time zone")), true);
});

test("requires at least one organizational unit", () => {
  const result = validateOrganizationSetup(profile, [], []);
  assert.equal(result.errors.some((error) => error.includes("at least one organizational unit")), true);
});

test("rejects duplicate unit and service names", () => {
  const result = validateOrganizationSetup(
    profile,
    [...units, { id: 2, name: "client services", type: "office", functionalArea: "Administration", parentUnitId: 1 }],
    [...services, { ...services[0], id: 2, name: "client support" }],
  );
  assert.equal(result.errors.some((error) => error.includes("unit names must be unique")), true);
  assert.equal(result.errors.some((error) => error.includes("Service names must be unique")), true);
});

test("rejects services assigned to a missing unit", () => {
  const result = validateOrganizationSetup(profile, units, [{ ...services[0], unitId: 99 }]);
  assert.equal(result.errors.some((error) => error.includes("existing organizational unit")), true);
});

test("accepts a college and department hierarchy under Academic Affairs", () => {
  const academicUnits = [
    { id: 1, name: "Office of Academic Affairs", type: "office", functionalArea: "Academic Affairs", parentUnitId: null },
    { id: 2, name: "College of Engineering", type: "college", functionalArea: "Academic Affairs", parentUnitId: 1 },
    { id: 3, name: "Electronics Engineering Department", type: "department", functionalArea: "Academic Affairs", parentUnitId: 2 },
  ];
  assert.deepEqual(validateOrganizationSetup(profile, academicUnits, []).errors, []);
});

test("rejects missing, cross-area, self, and cyclic unit parents", () => {
  assert.ok(validateOrganizationSetup(profile, [{ ...units[0], parentUnitId: 99 }], []).errors.some((error) => error.includes("parent unit must exist")));
  assert.ok(validateOrganizationSetup(profile, [units[0], { id: 2, name: "Research Office", type: "office", functionalArea: "Research", parentUnitId: 1 }], []).errors.some((error) => error.includes("same functional area")));
  assert.ok(validateOrganizationSetup(profile, [{ ...units[0], parentUnitId: 1 }], []).errors.some((error) => error.includes("own parent")));
  assert.ok(validateOrganizationSetup(profile, [{ ...units[0], parentUnitId: 2 }, { id: 2, name: "Support Team", type: "department", functionalArea: "Administration", parentUnitId: 1 }], []).errors.some((error) => error.includes("cycle")));
});

test("validates supporting units on a service", () => {
  const validUnits = [units[0], { id: 2, name: "Quality Office", type: "office", functionalArea: "Quality Assurance & Institutional Planning", parentUnitId: null }];
  assert.deepEqual(validateOrganizationSetup(profile, validUnits, [{ ...services[0], supportingUnitIds: [2] }]).errors, []);
  assert.ok(validateOrganizationSetup(profile, validUnits, [{ ...services[0], supportingUnitIds: [1, 99] }]).errors.some((error) => error.includes("Supporting units")));
});

test("requires a functional area for every organizational unit", () => {
  assert.ok(validateOrganizationSetup(profile, [{ ...units[0], functionalArea: "" }], []).errors.some((error) => error.includes("functional area")));
});

test("warns when governance roles or services are not configured", () => {
  const result = validateOrganizationSetup({ ...profile, operatingFunction: "", privacyContactRole: "" }, units, []);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length >= 2, true);
});


const activeDomain = {
  organizationId: "org-1",
  hostname: "portal.example.org",
  status: "active",
  verifiedAt: "2026-12-01T00:00:00.000Z",
};

test("normalizes a DNS hostname and removes a trailing dot and port", () => {
  assert.equal(normalizeOrganizationHostname("PORTAL.Example.ORG.:443"), "portal.example.org");
});

test("rejects URL strings, paths, user information, and invalid hosts", () => {
  assert.equal(normalizeOrganizationHostname("https://portal.example.org"), null);
  assert.equal(normalizeOrganizationHostname("portal.example.org/private"), null);
  assert.equal(normalizeOrganizationHostname("user@portal.example.org"), null);
  assert.equal(normalizeOrganizationHostname("not a host"), null);
  assert.equal(normalizeOrganizationHostname("localhost"), null);
});

test("resolves an exact active verified organization domain", () => {
  assert.equal(resolveOrganizationForHostname("PORTAL.EXAMPLE.ORG", [activeDomain]), "org-1");
});

test("does not resolve a parent, child, or lookalike domain", () => {
  assert.equal(resolveOrganizationForHostname("example.org", [activeDomain]), null);
  assert.equal(resolveOrganizationForHostname("sub.portal.example.org", [activeDomain]), null);
  assert.equal(resolveOrganizationForHostname("portal-example.org", [activeDomain]), null);
});

test("fails closed for pending, verified-only, suspended, and revoked domains", () => {
  for (const status of ["pending_verification", "verified", "suspended", "revoked"]) {
    assert.equal(resolveOrganizationForHostname("portal.example.org", [{ ...activeDomain, status }]), null);
  }
  assert.equal(resolveOrganizationForHostname("portal.example.org", [{ ...activeDomain, verifiedAt: null }]), null);
});

test("fails closed when multiple active mappings claim the same host", () => {
  assert.equal(resolveOrganizationForHostname("portal.example.org", [
    activeDomain,
    { ...activeDomain, organizationId: "org-2" },
  ]), null);
});

test("fails closed for invalid verification dates and blank tenant identifiers", () => {
  assert.equal(resolveOrganizationForHostname("portal.example.org", [{ ...activeDomain, verifiedAt: "invalid" }]), null);
  assert.equal(resolveOrganizationForHostname("portal.example.org", [{ ...activeDomain, organizationId: " " }]), null);
});
