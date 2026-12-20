import "server-only";

import { application } from "@/lib/config";
import { createActiveOrganizationScope } from "@/lib/organization-scope";
import { getDatabase } from "@/lib/db";
import type { ActiveOrganizationScope } from "@/lib/organization-scope";

/**
 * Resolves the one configured organization for the current single-tenant
 * deployment. This is not a request-host resolver and must be replaced by a
 * trusted domain-to-organization resolver before multi-tenant routing ships.
 *
 * The organization code comes from server configuration, never from the
 * browser. The query returns at most two rows so duplicate configuration or
 * data corruption fails closed rather than choosing an arbitrary tenant.
 */
export async function getConfiguredOrganizationScope(): Promise<ActiveOrganizationScope> {
  const rows = await getDatabase()`
    SELECT
      id::text AS id,
      code,
      name,
      status
    FROM institution
    WHERE code = ${application.initialInstitutionCode}
      AND status = 'active'
    LIMIT 2
  `;

  return createActiveOrganizationScope(
    rows as unknown as readonly unknown[],
    application.initialInstitutionCode,
  );
}
