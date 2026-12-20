import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { normalizeOrganizationHostname } from "../../lib/organization-domain.ts";

const DEFAULT_CHALLENGE_TTL_MS = 24 * 60 * 60 * 1000;
const MIN_CHALLENGE_TTL_MS = 5 * 60 * 1000;
const MAX_CHALLENGE_TTL_MS = 72 * 60 * 60 * 1000;
const TOKEN_HASH_PATTERN = /^[a-f0-9]{64}$/;

export interface OrganizationDomainChallenge {
  hostname: string;
  recordName: string;
  recordType: "TXT";
  recordValue: string;
  tokenHash: string;
  expiresAt: string;
}

/**
 * Creates a one-time DNS TXT proof-of-control challenge.
 *
 * Return recordValue to the authorized operator exactly once and persist only
 * tokenHash plus expiresAt. Never log the token, include it in URLs, or expose
 * it through public organization lookup endpoints.
 */
export function createOrganizationDomainChallenge(
  hostnameInput: string,
  now: Date = new Date(),
  ttlMs = DEFAULT_CHALLENGE_TTL_MS,
): OrganizationDomainChallenge {
  if (
    typeof hostnameInput !== "string" ||
    /[:\/\\?#@\s]/.test(hostnameInput) ||
    hostnameInput.includes("://")
  ) {
    throw new Error("A bare DNS hostname is required for domain verification.");
  }

  const hostname = normalizeOrganizationHostname(hostnameInput);
  if (!hostname) {
    throw new Error("The requested organization hostname is invalid.");
  }

  const nowMs = now instanceof Date ? now.getTime() : Number.NaN;
  if (!Number.isFinite(nowMs)) {
    throw new Error("A valid challenge creation time is required.");
  }

  if (
    !Number.isInteger(ttlMs) ||
    ttlMs < MIN_CHALLENGE_TTL_MS ||
    ttlMs > MAX_CHALLENGE_TTL_MS
  ) {
    throw new Error("The DNS verification challenge lifetime is outside the allowed range.");
  }

  const recordValue = randomBytes(32).toString("base64url");
  const tokenHash = createHash("sha256").update(recordValue, "utf8").digest("hex");

  return Object.freeze({
    hostname,
    recordName: "_csm-verification." + hostname,
    recordType: "TXT" as const,
    recordValue,
    tokenHash,
    expiresAt: new Date(nowMs + ttlMs).toISOString(),
  });
}

/**
 * Constant-time comparison for a submitted DNS TXT value against its stored
 * SHA-256 hash. A database transaction must still consume the challenge once.
 */
export function matchesOrganizationDomainChallenge(
  recordValue: string,
  expectedTokenHash: string,
): boolean {
  if (
    typeof recordValue !== "string" ||
    !/^[A-Za-z0-9_-]{43}$/.test(recordValue) ||
    typeof expectedTokenHash !== "string" ||
    !TOKEN_HASH_PATTERN.test(expectedTokenHash)
  ) {
    return false;
  }

  const actual = createHash("sha256").update(recordValue, "utf8").digest();
  const expected = Buffer.from(expectedTokenHash, "hex");

  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
