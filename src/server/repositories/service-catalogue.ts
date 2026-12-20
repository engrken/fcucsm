import "server-only";

import { application } from "@/lib/config";
import { getDatabase } from "@/lib/db";

export interface PublicServiceCatalogueItem {
  code: string;
  name: string;
  publicDescription: string | null;
  category: string | null;
  organizationalUnit: string;
}

/**
 * Public reads expose only services deliberately activated and listed by the
 * configured organization. Internal notes, completion definitions, staff
 * identities, and non-public unit information are never returned.
 */
export async function listPublicServices(): Promise<PublicServiceCatalogueItem[]> {
  const rows = await getDatabase()`
    SELECT
      s.code,
      s.name,
      s.public_description AS "publicDescription",
      s.service_category AS category,
      u.name AS "organizationalUnit"
    FROM service AS s
    INNER JOIN institution AS i ON i.id = s.institution_id
    INNER JOIN organizational_unit AS u
      ON u.id = s.organizational_unit_id
     AND u.institution_id = s.institution_id
    WHERE i.code = ${application.initialInstitutionCode}
      AND i.status = 'active'
      AND u.is_active = true
      AND s.status = 'active'
      AND s.is_listed_publicly = true
    ORDER BY u.display_order, u.name, s.display_order, s.name
  `;

  return rows as unknown as PublicServiceCatalogueItem[];
}
