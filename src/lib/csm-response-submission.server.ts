import {
  validateCsmInvitation,
  type CsmInvitationContext,
  type CsmInvitationRecord,
} from "./csm-invitation.ts";
import { hashCsmInvitationToken } from "./csm-invitation-token.server.ts";
import type { CsmInstrument } from "./csm-model.ts";
import {
  validateCsmResponseSubmission,
  type CsmSubmissionError,
  type CsmValidatedResponseSubmission,
} from "./csm-response-validation.ts";

export interface CsmSubmissionInvitation {
  record: CsmInvitationRecord;
  /** Exact immutable questionnaire snapshot referenced by record.questionnaireVersionId. */
  instrument: CsmInstrument;
  /** Approved, tenant-specific category choices for this published service. */
  allowedClientTypes: readonly string[];
  /** False when the organization, service, or collection authority is suspended. */
  acceptingResponses: boolean;
}

export interface CsmAtomicSubmissionCommand {
  invitationId: string;
  tokenHash: string;
  expectedContext: CsmInvitationContext;
  response: CsmValidatedResponseSubmission;
}

export type CsmAtomicSubmissionResult =
  | { kind: "created"; responseId: string }
  | { kind: "not_redeemable" };

/**
 * Persistence port for CSM respondent submissions.
 *
 * redeemAndCreateResponseAtomically MUST:
 * 1. conditionally mark the exact invitation redeemed only if all bindings
 *    match and it remains unexpired, unrevoked, and unused;
 * 2. insert the response in the SAME database transaction;
 * 3. rely on a UNIQUE response.invitation_id constraint as a second guard;
 * 4. commit both changes together, or roll both back on any error.
 *
 * A read-then-write implementation is not compliant. See
 * docs/CSM-RESPONSE-REPOSITORY.md before implementing a database adapter.
 */
export interface CsmResponseSubmissionRepository {
  findInvitationByTokenHash(tokenHash: string): Promise<CsmSubmissionInvitation | null>;
  redeemAndCreateResponseAtomically(
    command: CsmAtomicSubmissionCommand,
  ): Promise<CsmAtomicSubmissionResult>;
}

export interface SubmitCsmResponseInput {
  /** Raw high-entropy token received from the request; never persist or log it. */
  token: string;
  /** Body contains respondent answers only, never tenant or questionnaire bindings. */
  payload: unknown;
  /** Resolved from a verified request host or equivalent trusted server scope. */
  expectedOrganizationId: string;
  /** Calendar date calculated using the organization's configured timezone. */
  organizationToday: string;
  /** Server time used for preflight only; the database clock is authoritative at commit. */
  now: string;
}

export type SubmitCsmResponseResult =
  | { ok: true; responseId: string }
  | { ok: false; reason: "not_accepted" }
  | { ok: false; reason: "invalid_submission"; errors: CsmSubmissionError[] };

const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

function isValidInvitationSnapshot(value: CsmSubmissionInvitation): boolean {
  const record = value?.record;
  if (
    !record ||
    !isNonEmpty(record.id) ||
    !isNonEmpty(record.organizationId) ||
    !isNonEmpty(record.serviceId) ||
    !isNonEmpty(record.questionnaireVersionId) ||
    (record.profile !== "arta_harmonized" && record.profile !== "institutional_education") ||
    (record.channel !== "on_site" && record.channel !== "online") ||
    !/^[a-f0-9]{64}$/.test(record.tokenHash) ||
    value.acceptingResponses !== true ||
    !value.instrument ||
    value.instrument.profile !== record.profile ||
    !Array.isArray(value.instrument.questions) ||
    !Array.isArray(value.instrument.contextQuestions) ||
    !Array.isArray(value.allowedClientTypes) ||
    value.allowedClientTypes.some((item) => !isNonEmpty(item)) ||
    new Set(value.allowedClientTypes).size !== value.allowedClientTypes.length
  ) {
    return false;
  }
  return true;
}

/**
 * Coordinates preflight validation and the repository's atomic commit.
 * Preflight checks are intentionally not treated as replay protection: the
 * repository must repeat all security-critical predicates in its transaction.
 */
export async function submitCsmResponse(
  input: SubmitCsmResponseInput,
  repository: CsmResponseSubmissionRepository,
): Promise<SubmitCsmResponseResult> {
  if (
    typeof input?.token !== "string" ||
    !TOKEN_PATTERN.test(input.token) ||
    !isNonEmpty(input.expectedOrganizationId) ||
    typeof input.organizationToday !== "string" ||
    typeof input.now !== "string"
  ) {
    return { ok: false, reason: "not_accepted" };
  }

  const tokenHash = hashCsmInvitationToken(input.token);
  const invitation = await repository.findInvitationByTokenHash(tokenHash);
  if (!invitation || !isValidInvitationSnapshot(invitation) || !invitation.acceptingResponses) {
    return { ok: false, reason: "not_accepted" };
  }

  const record = invitation.record;
  const expectedContext: CsmInvitationContext = {
    organizationId: input.expectedOrganizationId,
    serviceId: record.serviceId,
    questionnaireVersionId: record.questionnaireVersionId,
    profile: record.profile,
    channel: record.channel,
  };

  const invitationValidation = validateCsmInvitation(
    record,
    tokenHash,
    expectedContext,
    input.now,
  );
  if (!invitationValidation.ok) return { ok: false, reason: "not_accepted" };

  const validation = validateCsmResponseSubmission(input.payload, {
    ...expectedContext,
    instrument: invitation.instrument,
    allowedClientTypes: invitation.allowedClientTypes,
    today: input.organizationToday,
  });
  if (!validation.ok) {
    return { ok: false, reason: "invalid_submission", errors: validation.errors };
  }

  // The repository must re-check invitation state, bindings, expiry,
  // tenant/service eligibility, and unique response linkage atomically.
  const committed = await repository.redeemAndCreateResponseAtomically({
    invitationId: record.id,
    tokenHash,
    expectedContext,
    response: validation.value,
  });

  if (committed.kind !== "created" || !isNonEmpty(committed.responseId)) {
    return { ok: false, reason: "not_accepted" };
  }

  return { ok: true, responseId: committed.responseId };
}
