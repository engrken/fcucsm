import "server-only";

import { getDatabase } from "@/lib/db";
import {
  assertActiveOrganizationScope,
  type ActiveOrganizationScope,
} from "@/lib/organization-scope";

export interface PublicServiceCatalogueItem {
  code: string;
  name: string;
  publicDescription: string | null;
  category: string | null;
  organizationalUnit: string;
}

/**
 * Public reads are explicitly bound to a server-created organization scope.
 * The tenant is checked again in SQL so a status/code change between scope
 * resolution and catalogue retrieval fails closed.
 */
export async function listPublicServices(
  organization: ActiveOrganizationScope,
): Promise<PublicServiceCatalogueItem[]> {
  assertActiveOrganizationScope(organization);

  const rows = await getDatabase()`
    SELECT
      s.code,
      s.name,
      s.public_description AS "publicDescription",
      s.service_category AS category,
      u.name AS "organizationalUnit"
    FROM service AS s
    INNER JOIN institution AS i
      ON i.id = s.institution_id
     AND i.id = ${organization.organizationId}
     AND i.code = ${organization.organizationCode}
     AND i.status = 'active'
    INNER JOIN organizational_unit AS u
      ON u.id = s.organizational_unit_id
     AND u.institution_id = s.institution_id
    WHERE s.institution_id = ${organization.organizationId}
      AND u.is_active = true
      AND s.status = 'active'
      AND s.is_listed_publicly = true
    ORDER BY u.display_order, u.name, s.display_order, s.name
  `;

  return rows as unknown as PublicServiceCatalogueItem[];
}
