import { createHash, randomBytes, randomUUID } from "node:crypto";
import {
  createCsmInvitationRecord,
  CSM_INVITATION_DEFAULT_TTL_SECONDS,
  type CsmInvitationContext,
  type CsmInvitationRecord,
} from "./csm-invitation.ts";

/**
 * SERVER-ONLY MODULE. Never import into a Client Component or browser bundle.
 * Persist only record.tokenHash and return the raw token once to a trusted
 * delivery flow. Never log the raw token.
 */
export function hashCsmInvitationToken(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

export function issueCsmInvitationToken(
  context: CsmInvitationContext,
  now = new Date().toISOString(),
  ttlSeconds = CSM_INVITATION_DEFAULT_TTL_SECONDS,
): { token: string; record: CsmInvitationRecord } {
  const token = randomBytes(32).toString("base64url");
  const record = createCsmInvitationRecord(context, {
    id: randomUUID(),
    tokenHash: hashCsmInvitationToken(token),
    issuedAt: now,
    ttlSeconds,
  });
  return { token, record };
}
