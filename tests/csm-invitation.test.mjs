import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  createCsmInvitationRecord,
  CSM_INVITATION_DEFAULT_TTL_SECONDS,
  CSM_INVITATION_MAX_TTL_SECONDS,
  CSM_INVITATION_MIN_TTL_SECONDS,
  redeemCsmInvitation,
  revokeCsmInvitation,
  validateCsmInvitation,
} from "../src/lib/csm-invitation.ts";

const now = "2026-12-20T12:00:00.000Z";
const context = {
  organizationId: "org-demo-01",
  serviceId: "DEMO-SVC-01",
  questionnaireVersionId: "EDU-ON-SITE-1.0",
  profile: "institutional_education",
  channel: "on_site",
};
const rawToken = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(rawToken).digest("hex");

function makeRecord(overrides = {}) {
  return createCsmInvitationRecord(context, {
    id: randomUUID(),
    tokenHash,
    issuedAt: now,
    ...overrides,
  });
}

test("creates an invitation with a seven-day default expiry and no raw token field", () => {
  const record = makeRecord();
  assert.equal(Date.parse(record.expiresAt) - Date.parse(record.issuedAt), CSM_INVITATION_DEFAULT_TTL_SECONDS * 1000);
  assert.equal("token" in record, false);
  assert.equal(record.tokenHash, tokenHash);
  assert.equal(record.redeemedAt, null);
  assert.equal(record.revokedAt, null);
});

test("accepts a valid token only for the exact tenant, service, version, profile, and channel", () => {
  assert.equal(validateCsmInvitation(makeRecord(), tokenHash, context, "2026-12-20T12:01:00.000Z").ok, true);
});

test("rejects a token whose digest does not match the invitation", () => {
  assert.deepEqual(validateCsmInvitation(makeRecord(), "0".repeat(64), context, "2026-12-20T12:01:00.000Z"), { ok: false, reason: "invalid_token" });
});

test("rejects expiry at the exact expiry instant", () => {
  const record = makeRecord({ ttlSeconds: CSM_INVITATION_MIN_TTL_SECONDS });
  assert.deepEqual(validateCsmInvitation(record, tokenHash, context, record.expiresAt), { ok: false, reason: "expired" });
});

test("rejects use before issuance time", () => {
  assert.deepEqual(validateCsmInvitation(makeRecord(), tokenHash, context, "2026-12-20T11:59:59.999Z"), { ok: false, reason: "not_yet_valid" });
});

test("rejects reuse after a successful redemption", () => {
  const redeemed = redeemCsmInvitation(makeRecord(), tokenHash, context, "2026-12-20T12:02:00.000Z");
  assert.equal(redeemed.ok, true);
  if (redeemed.ok) assert.deepEqual(validateCsmInvitation(redeemed.record, tokenHash, context, "2026-12-20T12:03:00.000Z"), { ok: false, reason: "already_redeemed" });
});

test("revokes an unused invitation and refuses later redemption", () => {
  const revoked = revokeCsmInvitation(makeRecord(), "2026-12-20T12:03:00.000Z");
  assert.equal(revoked.ok, true);
  if (revoked.ok) assert.deepEqual(validateCsmInvitation(revoked.record, tokenHash, context, "2026-12-20T12:04:00.000Z"), { ok: false, reason: "revoked" });
});

test("does not allow revoking an already redeemed invitation", () => {
  assert.deepEqual(revokeCsmInvitation({ ...makeRecord(), redeemedAt: "2026-12-20T12:02:00.000Z" }, "2026-12-20T12:03:00.000Z"), { ok: false, reason: "already_redeemed" });
});

test("rejects each mismatched binding dimension", () => {
  const record = makeRecord();
  const mismatches = [
    { ...context, organizationId: "org-other" },
    { ...context, serviceId: "DEMO-SVC-02" },
    { ...context, questionnaireVersionId: "EDU-ONLINE-1.0" },
    { ...context, profile: "arta_harmonized" },
    { ...context, channel: "online" },
  ];
  for (const mismatch of mismatches) assert.deepEqual(validateCsmInvitation(record, tokenHash, mismatch, "2026-12-20T12:01:00.000Z"), { ok: false, reason: "context_mismatch" });
});

test("enforces minimum and maximum invitation lifetimes", () => {
  assert.throws(() => makeRecord({ ttlSeconds: CSM_INVITATION_MIN_TTL_SECONDS - 1 }), /Invalid CSM invitation/);
  assert.throws(() => makeRecord({ ttlSeconds: CSM_INVITATION_MAX_TTL_SECONDS + 1 }), /Invalid CSM invitation/);
  assert.throws(() => makeRecord({ ttlSeconds: 1.5 }), /Invalid CSM invitation/);
});

test("rejects malformed IDs, digests, profile, channel, and timestamps", () => {
  assert.throws(() => createCsmInvitationRecord({ ...context, serviceId: " " }, { id: "x", tokenHash, issuedAt: now }), /Invalid CSM invitation/);
  assert.throws(() => createCsmInvitationRecord(context, { id: "x", tokenHash: "not-a-digest", issuedAt: now }), /Invalid CSM invitation/);
  assert.throws(() => createCsmInvitationRecord({ ...context, channel: "email" }, { id: "x", tokenHash, issuedAt: now }), /Invalid CSM invitation/);
  assert.throws(() => createCsmInvitationRecord(context, { id: "x", tokenHash, issuedAt: "invalid" }), /Invalid CSM invitation/);
});
