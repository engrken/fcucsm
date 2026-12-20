export type OrganizationDomainStatus =
  | "pending_verification"
  | "verified"
  | "active"
  | "suspended"
  | "revoked";

export interface OrganizationDomainMapping {
  organizationId: string;
  hostname: string;
  status: OrganizationDomainStatus;
  verifiedAt: string | Date | null;
}

function isValidDomainName(hostname: string): boolean {
  if (!hostname || hostname.length > 253 || !hostname.includes(".")) return false;
  const labels = hostname.split(".");
  return labels.every((label) =>
    label.length > 0 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
  );
}

/**
 * Normalizes a trusted request Host value to an exact DNS hostname.
 * This helper does not establish that the request header itself is trusted.
 */
export function normalizeOrganizationHostname(value: string): string | null {
  const raw = value.trim();
  if (!raw || /[\/\\?#@\s]/.test(raw) || raw.includes("://")) return null;

  try {
    const parsed = new URL("http://" + raw);
    if (parsed.username || parsed.password || parsed.pathname !== "/" || parsed.search || parsed.hash) {
      return null;
    }
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    return isValidDomainName(hostname) ? hostname : null;
  } catch {
    return null;
  }
}

/**
 * Resolves only one exact, active, verified domain mapping.
 * Ambiguous, unverified, suspended, and revoked mappings fail closed.
 */
export function resolveOrganizationForHostname(
  requestHostname: string,
  mappings: readonly OrganizationDomainMapping[],
): string | null {
  const hostname = normalizeOrganizationHostname(requestHostname);
  if (!hostname) return null;

  const matches = mappings.filter((mapping) => {
    if (mapping.status !== "active" || !mapping.verifiedAt) return false;
    const verifiedAt = mapping.verifiedAt instanceof Date
      ? mapping.verifiedAt.getTime()
      : Date.parse(mapping.verifiedAt);
    if (!Number.isFinite(verifiedAt)) return false;
    return normalizeOrganizationHostname(mapping.hostname) === hostname;
  });

  if (matches.length !== 1) return null;
  const organizationId = matches[0].organizationId.trim();
  return organizationId ? organizationId : null;
}
