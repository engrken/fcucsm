import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeOrganizationHostname,
  resolveOrganizationForHostname,
} from "../src/lib/organization-domain.ts";

const organizationId = "123e4567-e89b-12d3-a456-426614174000";
const activeMapping = {
  organizationId,
  hostname: "survey.example.org",
  status: "active",
  verifiedAt: "2026-12-20T10:00:00.000Z",
};

test("normalizes host case, a single trailing dot, and a valid port", () => {
  assert.equal(
    normalizeOrganizationHostname("SURVEY.EXAMPLE.ORG.:443"),
    "survey.example.org",
  );
});

test("normalizes internationalized domain names to ASCII punycode", () => {
  assert.equal(normalizeOrganizationHostname("bücher.example"), "xn--bcher-kva.example");
});

test("rejects URL components, wildcard hosts, malformed labels, and IP literals", () => {
  for (const hostname of [
    "",
    "https://survey.example.org",
    "survey.example.org/path",
    "user@survey.example.org",
    "survey.example.org?tenant=demo",
    "*.example.org",
    "-bad.example.org",
    "bad-.example.org",
    "bad..example.org",
    "127.0.0.1",
    "survey.123",
  ]) {
    assert.equal(normalizeOrganizationHostname(hostname), null, hostname);
  }
});

test("resolves only one exact active hostname with a valid verification timestamp and tenant UUID", () => {
  assert.equal(
    resolveOrganizationForHostname("SURVEY.EXAMPLE.ORG", [activeMapping]),
    organizationId,
  );
  assert.equal(resolveOrganizationForHostname("example.org", [activeMapping]), null);
  assert.equal(resolveOrganizationForHostname("survey.example.org.evil", [activeMapping]), null);
  assert.equal(
    resolveOrganizationForHostname("survey.example.org", [
      { ...activeMapping, organizationId: "  " },
    ]),
    null,
  );
});

test("fails closed for unverified, pending, suspended, revoked, and malformed mappings", () => {
  for (const status of ["pending_verification", "verified", "suspended", "revoked"]) {
    assert.equal(
      resolveOrganizationForHostname("survey.example.org", [
        { ...activeMapping, status },
      ]),
      null,
    );
  }

  assert.equal(
    resolveOrganizationForHostname("survey.example.org", [
      { ...activeMapping, verifiedAt: "not-a-date" },
    ]),
    null,
  );
  assert.equal(
    resolveOrganizationForHostname("survey.example.org", [
      { ...activeMapping, hostname: "not a hostname" },
    ]),
    null,
  );
});

test("fails closed when more than one active verified record matches", () => {
  assert.equal(
    resolveOrganizationForHostname("survey.example.org", [
      activeMapping,
      { ...activeMapping, organizationId: "123e4567-e89b-12d3-a456-426614174001" },
    ]),
    null,
  );
});

test("fails closed for blank or oversized organization identifiers", () => {
  for (const organizationId of ["", " ", "x".repeat(129), null]) {
    assert.equal(
      resolveOrganizationForHostname("survey.example.org", [
        { ...activeMapping, organizationId },
      ]),
      null,
    );
  }
});
