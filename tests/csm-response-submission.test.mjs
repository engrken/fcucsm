import test from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createCsmInvitationRecord } from "../src/lib/csm-invitation.ts";
import { getCsmInstrument } from "../src/lib/csm-model.ts";
import { submitCsmResponse } from "../src/lib/csm-response-submission.server.ts";

const now = "2026-12-20T12:00:00.000Z";
const token = randomBytes(32).toString("base64url");
const tokenHash = createHash("sha256").update(token).digest("hex");
const invitationContext = {
  organizationId: "org-demo-01",
  serviceId: "DEMO-SVC-01",
  questionnaireVersionId: "EDU-ON-SITE-1.0",
  profile: "institutional_education",
  channel: "on_site",
};

function makeInvitation() {
  return {
    record: createCsmInvitationRecord(invitationContext, {
      id: randomUUID(),
      tokenHash,
      issuedAt: now,
    }),
    instrument: getCsmInstrument("institutional_education", "on_site"),
    allowedClientTypes: ["Student", "Parent or Guardian", "Visitor"],
    acceptingResponses: true,
  };
}

function makePayload() {
  return {
    transactionDate: "2026-12-19",
    clientType: "Student",
    contextAnswers: {
      si1: "aware-found",
      si2: "easy",
      si3: "helped-much",
    },
    answers: {
      sqd0: 5,
      sqd1: 4,
      sqd2: 4,
      sqd3: 3,
      sqd4: 5,
      sqd5: "NA",
      sqd6: 4,
      sqd7: 4,
      sqd8: 5,
    },
    comment: "Clear service instructions.",
  };
}

class AtomicMemoryRepository {
  invitation;
  responses = [];
  atomicCalls = 0;

  constructor(invitation = makeInvitation()) {
    this.invitation = invitation;
  }

  async findInvitationByTokenHash(hash) {
    if (hash !== this.invitation.record.tokenHash) return null;
    // Return a detached preflight snapshot, like an independent DB read.
    return structuredClone(this.invitation);
  }

  async redeemAndCreateResponseAtomically(command) {
    this.atomicCalls += 1;
    const current = this.invitation.record;
    const contextMatches =
      command.invitationId === current.id &&
      command.tokenHash === current.tokenHash &&
      command.expectedContext.organizationId === current.organizationId &&
      command.expectedContext.serviceId === current.serviceId &&
      command.expectedContext.questionnaireVersionId === current.questionnaireVersionId &&
      command.expectedContext.profile === current.profile &&
      command.expectedContext.channel === current.channel;

    // This synchronous compare-and-set models the repository transaction's
    // conditional UPDATE. Only one concurrent caller can move the state.
    if (
      !contextMatches ||
      !this.invitation.acceptingResponses ||
      current.redeemedAt !== null ||
      current.revokedAt !== null ||
      Date.parse(current.issuedAt) > Date.parse(now) ||
      Date.parse(current.expiresAt) <= Date.parse(now)
    ) {
      return { kind: "not_redeemable" };
    }

    this.invitation = {
      ...this.invitation,
      record: { ...current, redeemedAt: now },
    };
    await Promise.resolve();

    this.responses.push(command.response);
    return { kind: "created", responseId: "response-" + this.responses.length };
  }
}

function makeInput(overrides = {}) {
  return {
    token,
    payload: makePayload(),
    expectedOrganizationId: "org-demo-01",
    organizationToday: "2026-12-20",
    now,
    ...overrides,
  };
}

test("submits one validated response using invitation-bound tenant and service metadata", async () => {
  const repository = new AtomicMemoryRepository();
  const result = await submitCsmResponse(makeInput(), repository);

  assert.deepEqual(result, { ok: true, responseId: "response-1" });
  assert.equal(repository.responses.length, 1);
  assert.equal(repository.responses[0].organizationId, "org-demo-01");
  assert.equal(repository.responses[0].serviceId, "DEMO-SVC-01");
  assert.equal(repository.responses[0].questionnaireVersionId, "EDU-ON-SITE-1.0");
  assert.equal(repository.responses[0].answers.sqd0, 5);
  assert.equal(repository.invitation.record.redeemedAt, now);
});

test("does not consume an invitation when the respondent payload is invalid", async () => {
  const repository = new AtomicMemoryRepository();
  const payload = makePayload();
  payload.answers.sqd0 = [4, 5];

  const result = await submitCsmResponse(makeInput({ payload }), repository);
  assert.equal(result.ok, false);
  assert.equal(repository.atomicCalls, 0);
  assert.equal(repository.invitation.record.redeemedAt, null);
  assert.equal(repository.responses.length, 0);
});

test("rejects a tenant mismatch before attempting the atomic repository operation", async () => {
  const repository = new AtomicMemoryRepository();
  const result = await submitCsmResponse(
    makeInput({ expectedOrganizationId: "org-another-tenant" }),
    repository,
  );

  assert.deepEqual(result, { ok: false, reason: "not_accepted" });
  assert.equal(repository.atomicCalls, 0);
  assert.equal(repository.responses.length, 0);
});

test("rejects a suspended organization or service before consuming the token", async () => {
  const invitation = makeInvitation();
  invitation.acceptingResponses = false;
  const repository = new AtomicMemoryRepository(invitation);

  const result = await submitCsmResponse(makeInput(), repository);
  assert.deepEqual(result, { ok: false, reason: "not_accepted" });
  assert.equal(repository.atomicCalls, 0);
});

test("does not expose invitation existence for malformed or unknown tokens", async () => {
  const repository = new AtomicMemoryRepository();
  const malformed = await submitCsmResponse(makeInput({ token: "short" }), repository);
  const unknown = await submitCsmResponse(makeInput({ token: randomBytes(32).toString("base64url") }), repository);

  assert.deepEqual(malformed, { ok: false, reason: "not_accepted" });
  assert.deepEqual(unknown, { ok: false, reason: "not_accepted" });
  assert.equal(repository.atomicCalls, 0);
});

test("only one concurrent submission can redeem the same invitation", async () => {
  const repository = new AtomicMemoryRepository();
  const results = await Promise.all([
    submitCsmResponse(makeInput(), repository),
    submitCsmResponse(makeInput(), repository),
  ]);

  assert.equal(results.filter((item) => item.ok).length, 1);
  assert.equal(results.filter((item) => !item.ok && item.reason === "not_accepted").length, 1);
  assert.equal(repository.responses.length, 1);
  assert.equal(repository.invitation.record.redeemedAt, now);
});

test("maps an atomic compare-and-set miss to the same generic rejection", async () => {
  const repository = new AtomicMemoryRepository();
  repository.redeemAndCreateResponseAtomically = async () => ({ kind: "not_redeemable" });

  const result = await submitCsmResponse(makeInput(), repository);
  assert.deepEqual(result, { ok: false, reason: "not_accepted" });
});

test("does not include the raw token in the persisted response object", async () => {
  const repository = new AtomicMemoryRepository();
  await submitCsmResponse(makeInput(), repository);
  assert.equal(JSON.stringify(repository.responses[0]).includes(token), false);
});
