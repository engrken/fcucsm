export const ORGANIZATION_TIMEZONES = [
  "UTC", "Asia/Manila", "Asia/Singapore", "Asia/Tokyo",
  "Australia/Sydney", "Europe/London", "America/New_York",
] as const;

export type OrganizationTimezone = (typeof ORGANIZATION_TIMEZONES)[number];
export type OrganizationSector = "education" | "public-sector" | "private-company" | "nonprofit" | "healthcare" | "other";
export type OrganizationUnitType = "office" | "department" | "team" | "service-unit" | "other";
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
}

export interface OrganizationServiceDraft {
  id: number;
  name: string;
  unitId: number;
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

  const unitIds = new Set(units.map((unit) => unit.id));
  const normalizedServiceNames = services.map((service) => service.name.trim().toLocaleLowerCase());
  if (normalizedServiceNames.some((serviceName) => serviceName.length < 2)) {
    errors.push("Every sample service must have a name of at least 2 characters.");
  }
  if (services.some((service) => !unitIds.has(service.unitId))) {
    errors.push("Every service must be assigned to an existing organizational unit.");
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
