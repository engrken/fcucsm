import test from "node:test";
import assert from "node:assert/strict";
import { hashCsmInvitationToken, issueCsmInvitationToken } from "../src/lib/csm-invitation-token.server.ts";

const context = {
  organizationId: "org-demo-01",
  serviceId: "DEMO-SVC-01",
  questionnaireVersionId: "EDU-ON-SITE-1.0",
  profile: "institutional_education",
  channel: "on_site",
};

test("issues cryptographically random opaque tokens and persists only their digest", () => {
  const first = issueCsmInvitationToken(context, "2026-12-20T12:00:00.000Z");
  const second = issueCsmInvitationToken(context, "2026-12-20T12:00:00.000Z");
  assert.equal(first.token.length, 43);
  assert.notEqual(first.token, second.token);
  assert.equal(first.record.tokenHash, hashCsmInvitationToken(first.token));
  assert.equal("token" in first.record, false);
  assert.notEqual(first.record.id, second.record.id);
});

test("rejects invalid invitation configuration", () => {
  assert.throws(() => issueCsmInvitationToken({ ...context, questionnaireVersionId: "" }), /Invalid CSM invitation/);
});
