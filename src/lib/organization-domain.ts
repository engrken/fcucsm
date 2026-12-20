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
  if (labels[labels.length - 1]?.match(/^\d+$/)) return false;

  return labels.every((label) =>
    label.length > 0 &&
    label.length <= 63 &&
    /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label),
  );
}

function isIpv4Literal(hostname: string): boolean {
  const labels = hostname.split(".");
  return labels.length === 4 &&
    labels.every((label) => /^\d{1,3}$/.test(label) && Number(label) <= 255);
}

/**
 * Normalizes a trusted request Host value to an exact DNS hostname.
 * Ports are discarded; URL schemes, paths, user-info, IP literals, wildcards,
 * and malformed DNS labels are rejected. This helper does not establish that
 * the request header itself is trusted.
 */
export function normalizeOrganizationHostname(value: string): string | null {
  if (typeof value !== "string") return null;

  const raw = value.trim();
  if (!raw || /[\/\\?#@\s]/.test(raw) || raw.includes("://")) return null;

  try {
    const parsed = new URL("http://" + raw);
    if (
      parsed.username ||
      parsed.password ||
      parsed.pathname !== "/" ||
      parsed.search ||
      parsed.hash
    ) {
      return null;
    }

    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    return isValidDomainName(hostname) && !isIpv4Literal(hostname)
      ? hostname
      : null;
  } catch {
    return null;
  }
}

/**
 * Resolves only one exact, active, verified domain mapping.
 * Ambiguous, unverified, suspended, revoked, malformed, or non-tenant mappings
 * fail closed. The caller must separately verify the parent organization is
 * active before binding request context.
 */
export function resolveOrganizationForHostname(
  requestHostname: string,
  mappings: readonly OrganizationDomainMapping[],
): string | null {
  const hostname = normalizeOrganizationHostname(requestHostname);
  if (!hostname || !Array.isArray(mappings)) return null;

  const matches = mappings.filter((mapping) => {
    if (!mapping || typeof mapping !== "object") return false;
    if (mapping.status !== "active" || !mapping.verifiedAt) return false;

    const verifiedAt = mapping.verifiedAt instanceof Date
      ? mapping.verifiedAt.getTime()
      : typeof mapping.verifiedAt === "string"
        ? Date.parse(mapping.verifiedAt)
        : Number.NaN;

    if (!Number.isFinite(verifiedAt)) return false;
    return normalizeOrganizationHostname(mapping.hostname) === hostname;
  });

  if (matches.length !== 1) return null;

  const organizationId =
    typeof matches[0].organizationId === "string"
      ? matches[0].organizationId.trim()
      : "";
  return organizationId.length > 0 && organizationId.length <= 128
    ? organizationId
    : null;
}
