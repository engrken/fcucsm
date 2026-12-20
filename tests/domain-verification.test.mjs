import test from "node:test";
import assert from "node:assert/strict";
import {
  createOrganizationDomainChallenge,
  matchesOrganizationDomainChallenge,
} from "../src/server/tenant/domain-verification.ts";

const fixedNow = new Date("2026-12-20T10:00:00.000Z");

test("creates a one-time DNS TXT challenge with only a SHA-256 persistence value", () => {
  const challenge = createOrganizationDomainChallenge("SURVEY.EXAMPLE.ORG.", fixedNow);

  assert.equal(challenge.hostname, "survey.example.org");
  assert.equal(challenge.recordName, "_csm-verification.survey.example.org");
  assert.equal(challenge.recordType, "TXT");
  assert.match(challenge.recordValue, /^[A-Za-z0-9_-]{43}$/);
  assert.match(challenge.tokenHash, /^[a-f0-9]{64}$/);
  assert.equal(challenge.expiresAt, "2026-12-21T10:00:00.000Z");
  assert.equal(matchesOrganizationDomainChallenge(challenge.recordValue, challenge.tokenHash), true);
  assert.equal(Object.isFrozen(challenge), true);
});

test("generates distinct challenge secrets for repeated requests", () => {
  const first = createOrganizationDomainChallenge("survey.example.org", fixedNow);
  const second = createOrganizationDomainChallenge("survey.example.org", fixedNow);

  assert.notEqual(first.recordValue, second.recordValue);
  assert.notEqual(first.tokenHash, second.tokenHash);
});

test("rejects a mismatched token and malformed stored hash", () => {
  const challenge = createOrganizationDomainChallenge("survey.example.org", fixedNow);

  assert.equal(matchesOrganizationDomainChallenge("A".repeat(43), challenge.tokenHash), false);
  assert.equal(matchesOrganizationDomainChallenge(challenge.recordValue, "invalid"), false);
  assert.equal(matchesOrganizationDomainChallenge("", challenge.tokenHash), false);
});

test("requires a bare, valid DNS hostname", () => {
  for (const hostname of [
    "https://survey.example.org",
    "survey.example.org:443",
    "survey.example.org/path",
    "*.example.org",
    "127.0.0.1",
  ]) {
    assert.throws(
      () => createOrganizationDomainChallenge(hostname, fixedNow),
      /hostname is required|hostname is invalid/,
    );
  }
});

test("rejects invalid clocks and challenge lifetimes outside five minutes to 72 hours", () => {
  assert.throws(
    () => createOrganizationDomainChallenge("survey.example.org", new Date("invalid")),
    /valid challenge creation time/,
  );
  assert.throws(
    () => createOrganizationDomainChallenge("survey.example.org", fixedNow, 60_000),
    /lifetime is outside/,
  );
  assert.throws(
    () => createOrganizationDomainChallenge("survey.example.org", fixedNow, 73 * 60 * 60 * 1000),
    /lifetime is outside/,
  );
});

test("does not accept a challenge token with an unsupported shape", () => {
  const challenge = createOrganizationDomainChallenge("survey.example.org", fixedNow);

  assert.equal(
    matchesOrganizationDomainChallenge(challenge.recordValue + "=", challenge.tokenHash),
    false,
  );
});
