const organizationScopeBrand: unique symbol = Symbol("organization-scope");

export interface ActiveOrganizationScope {
  readonly organizationId: string;
  readonly organizationCode: string;
  readonly organizationName: string;
  readonly [organizationScopeBrand]: true;
}

interface OrganizationRecord {
  id?: unknown;
  code?: unknown;
  name?: unknown;
  status?: unknown;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Creates a branded organization scope from a server-loaded organization row.
 *
 * Keep the input records server-side. Never construct this scope from a
 * request body, query string, cookie, or other browser-controlled tenant ID.
 * A scope is valid only for one exact expected organization code and one
 * active database row.
 */
export function createActiveOrganizationScope(
  records: readonly unknown[],
  expectedOrganizationCode: string,
): ActiveOrganizationScope {
  const expectedCode = expectedOrganizationCode.trim();

  if (!/^[A-Z0-9][A-Z0-9_-]{1,31}$/.test(expectedCode)) {
    throw new Error("A valid configured organization code is required.");
  }

  if (records.length !== 1) {
    throw new Error("The configured organization must resolve to exactly one active database record.");
  }

  const record = records[0];
  if (!record || typeof record !== "object" || Array.isArray(record)) {
    throw new Error("The configured organization record is invalid.");
  }

  const organization = record as OrganizationRecord;
  const id = typeof organization.id === "string" ? organization.id.trim() : "";
  const code = typeof organization.code === "string" ? organization.code.trim() : "";
  const name = typeof organization.name === "string" ? organization.name.trim() : "";

  if (!UUID_PATTERN.test(id)) {
    throw new Error("The configured organization identifier is invalid.");
  }
  if (code !== expectedCode) {
    throw new Error("The database organization does not match the configured organization.");
  }
  if (organization.status !== "active") {
    throw new Error("The configured organization is not active.");
  }
  if (!name || name.length > 160) {
    throw new Error("The configured organization name is invalid.");
  }

  return Object.freeze({
    organizationId: id,
    organizationCode: code,
    organizationName: name,
    [organizationScopeBrand]: true as const,
  });
}

/**
 * Runtime guard for repository boundaries. The symbol brand is not serialized
 * and cannot be reconstructed from JSON received from a browser.
 */
export function assertActiveOrganizationScope(
  value: unknown,
): asserts value is ActiveOrganizationScope {
  if (
    !value ||
    typeof value !== "object" ||
    (value as Partial<ActiveOrganizationScope>)[organizationScopeBrand] !== true ||
    typeof (value as ActiveOrganizationScope).organizationId !== "string" ||
    !UUID_PATTERN.test((value as ActiveOrganizationScope).organizationId) ||
    typeof (value as ActiveOrganizationScope).organizationCode !== "string" ||
    typeof (value as ActiveOrganizationScope).organizationName !== "string"
  ) {
    throw new Error("A server-created active organization scope is required.");
  }
}
