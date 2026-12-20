import type { CsmChannel, CsmResponse } from "./csm-model";

export type CsmDemoPopulation = "External" | "Internal";

export interface CsmDemoCoverageRow {
  id: string;
  period: string;
  functionalArea: string;
  office: string;
  service: string;
  population: CsmDemoPopulation;
  channel: CsmChannel;
  transactions: number;
  responses: number;
}

export interface CsmDemoResponse {
  id: string;
  period: string;
  transactionDate: string;
  functionalArea: string;
  office: string;
  service: string;
  population: CsmDemoPopulation;
  channel: CsmChannel;
  answers: CsmResponse;
}

export interface CsmDemoFilters {
  period: string;
  functionalArea: string;
  office: string;
  service: string;
  population: string;
  channel: string;
}

export const ALL_CSM_DEMO_FILTER = "All";

export const DEFAULT_CSM_DEMO_FILTERS: CsmDemoFilters = {
  period: ALL_CSM_DEMO_FILTER,
  functionalArea: ALL_CSM_DEMO_FILTER,
  office: ALL_CSM_DEMO_FILTER,
  service: ALL_CSM_DEMO_FILTER,
  population: ALL_CSM_DEMO_FILTER,
  channel: ALL_CSM_DEMO_FILTER,
};

/**
 * Synthetic, channel-level denominators. Grouped totals reconcile to the CSM
 * administration demonstration: 12 completed transactions and 8 responses.
 */
export const csmDemoCoverageRows: readonly CsmDemoCoverageRow[] = [
  { id: "registrar-onsite", period: "FY 2026", functionalArea: "Administration", office: "Registrar’s Office", service: "Request for Academic Records", population: "External", channel: "on_site", transactions: 3, responses: 2 },
  { id: "registrar-online", period: "FY 2026", functionalArea: "Administration", office: "Registrar’s Office", service: "Request for Academic Records", population: "External", channel: "online", transactions: 2, responses: 1 },
  { id: "cashier-onsite", period: "FY 2026", functionalArea: "Finance & Auxiliary Services", office: "Cashier’s Office", service: "Assessment and Payment", population: "External", channel: "on_site", transactions: 2, responses: 1 },
  { id: "cashier-online", period: "FY 2026", functionalArea: "Finance & Auxiliary Services", office: "Cashier’s Office", service: "Assessment and Payment", population: "External", channel: "online", transactions: 1, responses: 1 },
  { id: "library-onsite", period: "FY 2026", functionalArea: "Library & Learning Resources", office: "Library", service: "Library Borrowing and Assistance", population: "External", channel: "on_site", transactions: 2, responses: 1 },
  { id: "it-online", period: "FY 2026", functionalArea: "ICT & Digital Services", office: "Information Technology Office", service: "Internal IT Service Request", population: "Internal", channel: "online", transactions: 2, responses: 2 },
];

/**
 * Synthetic answer records shared by the response register and report preview.
 * No respondent identity, contact details, or free-text comments are included.
 */
export const csmDemoResponses: readonly CsmDemoResponse[] = [
  {
    id: "DEMO-001", period: "FY 2026", transactionDate: "2026-12-18", functionalArea: "Administration", office: "Registrar’s Office", service: "Request for Academic Records", population: "External", channel: "on_site",
    answers: { sqd0: 5, sqd1: 5, sqd2: 4, sqd3: 4, sqd4: 4, sqd5: 4, sqd6: 5, sqd7: 5, sqd8: 4 },
  },
  {
    id: "DEMO-002", period: "FY 2026", transactionDate: "2026-12-18", functionalArea: "Administration", office: "Registrar’s Office", service: "Request for Academic Records", population: "External", channel: "on_site",
    answers: { sqd0: 4, sqd1: 4, sqd2: 4, sqd3: 3, sqd4: 4, sqd5: "NA", sqd6: 5, sqd7: 4, sqd8: 4 },
  },
  {
    id: "DEMO-003", period: "FY 2026", transactionDate: "2026-12-17", functionalArea: "Administration", office: "Registrar’s Office", service: "Request for Academic Records", population: "External", channel: "online",
    answers: { sqd0: 4, sqd1: 3, sqd2: 4, sqd3: 4, sqd4: 4, sqd5: 3, sqd6: 4, sqd7: 4, sqd8: 5 },
  },
  {
    id: "DEMO-004", period: "FY 2026", transactionDate: "2026-12-17", functionalArea: "Finance & Auxiliary Services", office: "Cashier’s Office", service: "Assessment and Payment", population: "External", channel: "on_site",
    answers: { sqd0: 3, sqd1: 4, sqd2: 4, sqd3: 4, sqd4: 3, sqd5: 4, sqd6: 4, sqd7: 5, sqd8: 4 },
  },
  {
    id: "DEMO-005", period: "FY 2026", transactionDate: "2026-12-17", functionalArea: "Finance & Auxiliary Services", office: "Cashier’s Office", service: "Assessment and Payment", population: "External", channel: "online",
    answers: { sqd0: 5, sqd1: 5, sqd2: 5, sqd3: 4, sqd4: 4, sqd5: "NA", sqd6: 5, sqd7: 5, sqd8: 5 },
  },
  {
    id: "DEMO-006", period: "FY 2026", transactionDate: "2026-12-16", functionalArea: "Library & Learning Resources", office: "Library", service: "Library Borrowing and Assistance", population: "External", channel: "on_site",
    answers: { sqd0: 4, sqd1: 4, sqd2: 3, sqd3: 3, sqd4: 4, sqd5: 3, sqd6: 4, sqd7: 4, sqd8: 3 },
  },
  {
    id: "DEMO-007", period: "FY 2026", transactionDate: "2026-12-16", functionalArea: "ICT & Digital Services", office: "Information Technology Office", service: "Internal IT Service Request", population: "Internal", channel: "online",
    answers: { sqd0: 4, sqd1: 4, sqd2: 4, sqd3: 4, sqd4: 3, sqd5: 4, sqd6: 4, sqd7: 4, sqd8: 4 },
  },
  {
    id: "DEMO-008", period: "FY 2026", transactionDate: "2026-12-15", functionalArea: "ICT & Digital Services", office: "Information Technology Office", service: "Internal IT Service Request", population: "Internal", channel: "online",
    answers: { sqd0: 5, sqd1: 5, sqd2: 4, sqd3: 5, sqd4: 5, sqd5: 4, sqd6: 5, sqd7: 5, sqd8: 5 },
  },
];

function matchesFilters(item: CsmDemoCoverageRow | CsmDemoResponse, filters: CsmDemoFilters): boolean {
  return (filters.period === ALL_CSM_DEMO_FILTER || item.period === filters.period)
    && (filters.functionalArea === ALL_CSM_DEMO_FILTER || item.functionalArea === filters.functionalArea)
    && (filters.office === ALL_CSM_DEMO_FILTER || item.office === filters.office)
    && (filters.service === ALL_CSM_DEMO_FILTER || item.service === filters.service)
    && (filters.population === ALL_CSM_DEMO_FILTER || item.population === filters.population)
    && (filters.channel === ALL_CSM_DEMO_FILTER || item.channel === filters.channel);
}

export function filterCsmDemoCoverage(filters: CsmDemoFilters): CsmDemoCoverageRow[] {
  return csmDemoCoverageRows.filter((row) => matchesFilters(row, filters));
}

export function filterCsmDemoResponses(filters: CsmDemoFilters): CsmDemoResponse[] {
  return csmDemoResponses.filter((response) => matchesFilters(response, filters));
}
