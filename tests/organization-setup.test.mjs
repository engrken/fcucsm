import test from "node:test";
import assert from "node:assert/strict";
import { normalizeOrganizationCode, validateOrganizationSetup } from "../src/lib/organization-setup.ts";

const profile = {
  name: "Example Organization",
  code: "EXAMPLE-ORG",
  sector: "other",
  timezone: "UTC",
  operatingFunction: "Service Quality",
  privacyContactRole: "Privacy Lead",
};
const units = [{ id: 1, name: "Client Services", type: "department" }];
const services = [{ id: 1, name: "Client Support", unitId: 1, category: "General", status: "Draft" }];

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
    [...units, { id: 2, name: "client services", type: "team" }],
    [...services, { ...services[0], id: 2, name: "client support" }],
  );
  assert.equal(result.errors.some((error) => error.includes("unit names must be unique")), true);
  assert.equal(result.errors.some((error) => error.includes("Service names must be unique")), true);
});

test("rejects services assigned to a missing unit", () => {
  const result = validateOrganizationSetup(profile, units, [{ ...services[0], unitId: 99 }]);
  assert.equal(result.errors.some((error) => error.includes("existing organizational unit")), true);
});

test("warns when governance roles or services are not configured", () => {
  const result = validateOrganizationSetup({ ...profile, operatingFunction: "", privacyContactRole: "" }, units, []);
  assert.equal(result.errors.length, 0);
  assert.equal(result.warnings.length >= 2, true);
});
