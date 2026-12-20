export const ORGANIZATION_TIMEZONES = [
  "UTC", "Asia/Manila", "Asia/Singapore", "Asia/Tokyo",
  "Australia/Sydney", "Europe/London", "America/New_York",
] as const;

export type OrganizationTimezone = (typeof ORGANIZATION_TIMEZONES)[number];
export type OrganizationSector = "education" | "public-sector" | "private-company" | "nonprofit" | "healthcare" | "other";
export type OrganizationUnitType = "college" | "office" | "department" | "center" | "service-unit" | "other";

export const ORGANIZATION_FUNCTIONAL_AREAS = [
  "Academic Affairs",
  "Administration",
  "Research",
  "Community Extension & Outreach",
  "Student Affairs & Services",
  "Quality Assurance & Institutional Planning",
  "ICT & Digital Services",
  "Library & Learning Resources",
  "Facilities & General Services",
  "Finance & Auxiliary Services",
  "Institutional Leadership & Governance",
] as const;

export const DEFAULT_ORGANIZATION_FUNCTIONAL_AREA = "Administration";
export type StandardApplicability = "not-assessed" | "applicable" | "not-applicable" | "historical-reference";

export interface OrganizationProfile {
  name: string;
  code: string;
  sector: OrganizationSector;
  timezone: string;
  operatingFunction: string;
  privacyContactRole: string;
}

export interface OrganizationUnitDraft {
  id: number;
  name: string;
  type: OrganizationUnitType;
  functionalArea: string;
  parentUnitId: number | null;
}

export interface OrganizationServiceDraft {
  id: number;
  name: string;
  unitId: number;
  supportingUnitIds: number[];
  category: string;
  status: "Draft" | "Active";
}

export interface OrganizationSetupValidation {
  errors: string[];
  warnings: string[];
}

const ORGANIZATION_CODE_PATTERN = /^[A-Z0-9][A-Z0-9_-]{1,23}$/;

export function normalizeOrganizationCode(value: string): string {
  return value.normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
}

export function validateOrganizationSetup(
  profile: OrganizationProfile,
  units: OrganizationUnitDraft[],
  services: OrganizationServiceDraft[],
): OrganizationSetupValidation {
  const errors: string[] = [];
  const warnings: string[] = [];
  const name = profile.name.trim();

  if (name.length < 2) errors.push("Enter an organization name with at least 2 characters.");
  else if (name.length > 120) errors.push("Organization name must not exceed 120 characters.");

  if (!ORGANIZATION_CODE_PATTERN.test(profile.code.trim())) {
    errors.push("Use a 2–24 character organization code with letters, numbers, hyphens, or underscores.");
  }

  if (!ORGANIZATION_TIMEZONES.includes(profile.timezone as OrganizationTimezone)) {
    errors.push("Choose a supported time zone.");
  }

  if (!profile.operatingFunction.trim()) warnings.push("Designate the function responsible for CSM administration.");
  if (!profile.privacyContactRole.trim()) warnings.push("Designate a privacy contact role or privacy lead.");

  if (units.length === 0) errors.push("Add at least one organizational unit.");
  const normalizedUnitNames = units.map((unit) => unit.name.trim().toLocaleLowerCase());
  if (normalizedUnitNames.some((unitName) => unitName.length < 2)) {
    errors.push("Every organizational unit must have a name of at least 2 characters.");
  }
  if (new Set(normalizedUnitNames).size !== normalizedUnitNames.length) {
    errors.push("Organizational unit names must be unique within this setup.");
  }
  const validUnitIds = units.every((unit) => Number.isSafeInteger(unit.id) && unit.id > 0)
    && new Set(units.map((unit) => unit.id)).size === units.length;
  if (!validUnitIds) errors.push("Organizational unit identifiers must be unique positive integers.");
  if (units.some((unit) => unit.functionalArea.trim().length < 2)) {
    errors.push("Every organizational unit must be assigned to a functional area.");
  }

  const unitIds = new Set(units.map((unit) => unit.id));
  const unitById = new Map(units.map((unit) => [unit.id, unit]));
  for (const unit of units) {
    if (unit.parentUnitId === null) continue;
    const parent = unitById.get(unit.parentUnitId);
    if (!parent) errors.push("Every parent unit must exist in the same organization.");
    else if (parent.id === unit.id) errors.push("An organizational unit cannot be its own parent.");
    else if (parent.functionalArea !== unit.functionalArea) errors.push("Parent and child units must belong to the same functional area.");
  }
  for (const unit of units) {
    const visited = new Set<number>();
    let current: OrganizationUnitDraft | undefined = unit;
    while (current?.parentUnitId !== null && current?.parentUnitId !== undefined) {
      if (visited.has(current.id)) {
        errors.push("Organizational unit hierarchy cannot contain a cycle.");
        break;
      }
      visited.add(current.id);
      current = unitById.get(current.parentUnitId);
      if (!current) break;
    }
  }
  const normalizedServiceNames = services.map((service) => service.name.trim().toLocaleLowerCase());
  if (normalizedServiceNames.some((serviceName) => serviceName.length < 2)) {
    errors.push("Every sample service must have a name of at least 2 characters.");
  }
  if (services.some((service) => !unitIds.has(service.unitId))) {
    errors.push("Every service must be assigned to an existing organizational unit.");
  }
  if (services.some((service) => {
    const supporting = service.supportingUnitIds ?? [];
    return supporting.some((id) => !unitIds.has(id) || id === service.unitId)
      || new Set(supporting).size !== supporting.length;
  })) {
    errors.push("Supporting units must be unique existing units and cannot duplicate the accountable unit.");
  }
  if (new Set(normalizedServiceNames).size !== normalizedServiceNames.length) {
    errors.push("Service names must be unique within this setup.");
  }

  if (services.length === 0) warnings.push("No services have been added yet. The public service directory will remain empty.");
  if (!profile.operatingFunction.trim() || !profile.privacyContactRole.trim()) {
    warnings.push("Governance ownership is incomplete. Confirm responsible roles before live use.");
  }

  return { errors, warnings: [...new Set(warnings)] };
}
