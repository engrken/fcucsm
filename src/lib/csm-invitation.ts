import type { CsmChannel, CsmProfile } from "./csm-model";

export const CSM_INVITATION_DEFAULT_TTL_SECONDS = 7 * 24 * 60 * 60;
export const CSM_INVITATION_MIN_TTL_SECONDS = 60;
export const CSM_INVITATION_MAX_TTL_SECONDS = 30 * 24 * 60 * 60;

export interface CsmInvitationContext {
  organizationId: string;
  serviceId: string;
  questionnaireVersionId: string;
  profile: CsmProfile;
  channel: CsmChannel;
}

export interface CsmInvitationRecord extends CsmInvitationContext {
  id: string;
  /** SHA-256 hex digest of a high-entropy opaque token; never the raw token. */
  tokenHash: string;
  issuedAt: string;
  expiresAt: string;
  redeemedAt: string | null;
  revokedAt: string | null;
}

export type CsmInvitationFailure =
  | "invalid_token" | "invalid_record" | "not_yet_valid" | "expired"
  | "revoked" | "already_redeemed" | "context_mismatch";

export type CsmInvitationValidation =
  | { ok: true; record: CsmInvitationRecord }
  | { ok: false; reason: CsmInvitationFailure };

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= 256;
}

function parseTime(value: string): number | null {
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isSha256Hex(value: string): boolean {
  return /^[a-f0-9]{64}$/.test(value);
}

export function createCsmInvitationRecord(
  context: CsmInvitationContext,
  input: { id: string; tokenHash: string; issuedAt: string; ttlSeconds?: number },
): CsmInvitationRecord {
  const issuedAt = parseTime(input.issuedAt);
  const ttlSeconds = input.ttlSeconds ?? CSM_INVITATION_DEFAULT_TTL_SECONDS;
  if (!isNonEmpty(input.id)
    || !isNonEmpty(context.organizationId)
    || !isNonEmpty(context.serviceId)
    || !isNonEmpty(context.questionnaireVersionId)
    || !isSha256Hex(input.tokenHash)
    || issuedAt === null
    || !Number.isSafeInteger(ttlSeconds)
    || ttlSeconds < CSM_INVITATION_MIN_TTL_SECONDS
    || ttlSeconds > CSM_INVITATION_MAX_TTL_SECONDS
    || (context.profile !== "arta_harmonized" && context.profile !== "institutional_education")
    || (context.channel !== "on_site" && context.channel !== "online")) {
    throw new Error("Invalid CSM invitation configuration.");
  }

  return {
    ...context,
    id: input.id,
    tokenHash: input.tokenHash,
    issuedAt: new Date(issuedAt).toISOString(),
    expiresAt: new Date(issuedAt + ttlSeconds * 1000).toISOString(),
    redeemedAt: null,
    revokedAt: null,
  };
}

export function validateCsmInvitation(
  record: CsmInvitationRecord,
  tokenHash: string,
  expectedContext: CsmInvitationContext,
  now: string,
): CsmInvitationValidation {
  const nowTime = parseTime(now);
  const issuedTime = parseTime(record.issuedAt);
  const expiresTime = parseTime(record.expiresAt);
  if (!isSha256Hex(tokenHash) || tokenHash !== record.tokenHash) return { ok: false, reason: "invalid_token" };
  if (nowTime === null || issuedTime === null || expiresTime === null || expiresTime <= issuedTime) {
    return { ok: false, reason: "invalid_record" };
  }
  if (nowTime < issuedTime) return { ok: false, reason: "not_yet_valid" };
  if (record.revokedAt !== null) return { ok: false, reason: "revoked" };
  if (record.redeemedAt !== null) return { ok: false, reason: "already_redeemed" };
  if (nowTime >= expiresTime) return { ok: false, reason: "expired" };

  const matches = record.organizationId === expectedContext.organizationId
    && record.serviceId === expectedContext.serviceId
    && record.questionnaireVersionId === expectedContext.questionnaireVersionId
    && record.profile === expectedContext.profile
    && record.channel === expectedContext.channel;
  if (!matches) return { ok: false, reason: "context_mismatch" };
  return { ok: true, record };
}

/**
 * Pure state transition for testing and domain validation.
 * Production redemption MUST use an atomic conditional database update so
 * concurrent requests cannot both redeem the same invitation.
 */
export function redeemCsmInvitation(
  record: CsmInvitationRecord,
  tokenHash: string,
  expectedContext: CsmInvitationContext,
  now: string,
): CsmInvitationValidation {
  const validation = validateCsmInvitation(record, tokenHash, expectedContext, now);
  if (!validation.ok) return validation;
  const redeemedTime = parseTime(now);
  if (redeemedTime === null) return { ok: false, reason: "invalid_record" };
  return { ok: true, record: { ...record, redeemedAt: new Date(redeemedTime).toISOString() } };
}

export function revokeCsmInvitation(
  record: CsmInvitationRecord,
  now: string,
): { ok: true; record: CsmInvitationRecord } | { ok: false; reason: "invalid_record" | "already_redeemed" | "already_revoked" } {
  const nowTime = parseTime(now);
  const issuedTime = parseTime(record.issuedAt);
  const expiresTime = parseTime(record.expiresAt);
  if (nowTime === null || issuedTime === null || expiresTime === null || expiresTime <= issuedTime || nowTime < issuedTime) {
    return { ok: false, reason: "invalid_record" };
  }
  if (record.redeemedAt !== null) return { ok: false, reason: "already_redeemed" };
  if (record.revokedAt !== null) return { ok: false, reason: "already_revoked" };
  return { ok: true, record: { ...record, revokedAt: new Date(nowTime).toISOString() } };
}
