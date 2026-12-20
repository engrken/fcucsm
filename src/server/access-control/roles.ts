export type StaffScopeType = "global" | "institution" | "unit" | "service";

export interface StaffRoleDefinition {
  code: string;
  label: string;
  description: string;
  defaultScope: StaffScopeType;
  capabilities: readonly string[];
}

/**
 * Generic, conventional staff-role defaults for CSM Portal.
 * Database role assignments remain the source of authorization.
 * Never use this registry alone to authorize a request.
 */
export const STAFF_ROLE_DEFINITIONS = [
  {
    code: "PLATFORM_OWNER",
    label: "Platform Owner",
    description:
      "Technical ownership, platform configuration, and incident response. This role does not automatically grant access to respondent answers.",
    defaultScope: "global",
    capabilities: ["platform:configure", "platform:incident"],
  },
  {
    code: "INSTITUTION_ADMIN",
    label: "Organization Administrator",
    description:
      "Manages institution settings, organizational units, and staff role assignments.",
    defaultScope: "institution",
    capabilities: ["institution:manage", "units:manage", "staff:assign"],
  },
  {
    code: "CSM_ADMIN",
    label: "CSM Administrator",
    description:
      "Primary CSM operations role: questionnaire governance, measurement-period administration, reporting release, and improvement oversight.",
    defaultScope: "institution",
        capabilities: [
      "questionnaires:manage",
      "measurement-periods:manage",
      "reports:publish",
      "improvements:manage",
    ],
  },
  {
    code: "UNIT_COORDINATOR",
    label: "Unit / Service Coordinator",
    description:
      "Manages services and post-transaction CSM operations only within assigned organizational units or services.",
    defaultScope: "unit",
    capabilities: ["services:manage", "measurement-periods:operate", "reports:read:unit"],
  },
  {
    code: "ANALYST",
    label: "Quality / Research Analyst",
    description:
      "Reviews permitted aggregate results, methodology, and approved report exports. Raw respondent identity is not included by default.",
    defaultScope: "unit",
    capabilities: ["reports:read:aggregate", "reports:export"],
  },
  {
    code: "AUDITOR",
    label: "Auditor / Read-only Reviewer",
    description:
      "Read-only access to explicitly assigned records, methodology, and audit events.",
    defaultScope: "institution",
    capabilities: ["audit:read", "methodology:read"],
  },
] as const satisfies readonly StaffRoleDefinition[];

export type StaffRoleCode = (typeof STAFF_ROLE_DEFINITIONS)[number]["code"];

/** Respondents do not need a staff account or a staff role. */
export const RESPONDENT_ACCESS_MODEL = {
  accountRequired: false,
  identityStoredWithAnswers: false,
  accessPath: "post-transaction-link",
} as const;
