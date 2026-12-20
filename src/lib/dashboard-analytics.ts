export type DashboardWindow = "month" | "quarter" | "six-months";
export type DashboardServiceFilter = "all" | "client-inquiry" | "records-requests";

export interface DashboardMonthlyServiceSample {
  id: Exclude<DashboardServiceFilter, "all">;
  name: string;
  responses: number;
  invitations: number;
  satisfiedResponses: number;
  ratingDistribution: [number, number, number, number, number];
}

export interface DashboardMonthlySample {
  key: string;
  label: string;
  services: DashboardMonthlyServiceSample[];
}

export interface DashboardTotals {
  responses: number;
  invitations: number;
  satisfiedResponses: number;
  ratingPoints: number;
  ratingDistribution: [number, number, number, number, number];
}

export interface DashboardServiceSummary extends DashboardTotals {
  id: Exclude<DashboardServiceFilter, "all">;
  name: string;
  responseRate: number;
  averageRating: number;
  satisfactionRate: number;
}

export interface DashboardTrendPoint extends DashboardTotals {
  key: string;
  label: string;
  averageRating: number;
}

export interface DashboardAnalytics {
  window: DashboardWindow;
  service: DashboardServiceFilter;
  periodLabel: string;
  totals: DashboardTotals;
  responseRate: number;
  averageRating: number;
  satisfactionRate: number;
  trend: DashboardTrendPoint[];
  serviceBreakdown: DashboardServiceSummary[];
  ratingDistribution: { rating: number; count: number; percentage: number }[];
}

export const SAMPLE_DASHBOARD_MONTHS: DashboardMonthlySample[] = [
  { key: "2026-07", label: "Jul", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 10, invitations: 14, satisfiedResponses: 9, ratingDistribution: [0, 0, 1, 3, 6] },
    { id: "records-requests", name: "Records & Document Requests", responses: 16, invitations: 22, satisfiedResponses: 14, ratingDistribution: [0, 0, 2, 3, 11] },
  ] },
  { key: "2026-08", label: "Aug", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 12, invitations: 16, satisfiedResponses: 11, ratingDistribution: [0, 1, 0, 4, 7] },
    { id: "records-requests", name: "Records & Document Requests", responses: 18, invitations: 26, satisfiedResponses: 16, ratingDistribution: [0, 0, 2, 4, 12] },
  ] },
  { key: "2026-09", label: "Sep", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 13, invitations: 18, satisfiedResponses: 12, ratingDistribution: [0, 0, 1, 4, 8] },
    { id: "records-requests", name: "Records & Document Requests", responses: 19, invitations: 26, satisfiedResponses: 16, ratingDistribution: [0, 0, 3, 4, 12] },
  ] },
  { key: "2026-10", label: "Oct", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 15, invitations: 20, satisfiedResponses: 14, ratingDistribution: [1, 0, 0, 5, 9] },
    { id: "records-requests", name: "Records & Document Requests", responses: 21, invitations: 30, satisfiedResponses: 17, ratingDistribution: [0, 0, 4, 4, 13] },
  ] },
  { key: "2026-11", label: "Nov", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 18, invitations: 25, satisfiedResponses: 17, ratingDistribution: [1, 0, 0, 5, 12] },
    { id: "records-requests", name: "Records & Document Requests", responses: 25, invitations: 35, satisfiedResponses: 17, ratingDistribution: [1, 0, 7, 4, 13] },
  ] },
  { key: "2026-12", label: "Dec", services: [
    { id: "client-inquiry", name: "Client Inquiry & Assistance", responses: 18, invitations: 25, satisfiedResponses: 17, ratingDistribution: [0, 0, 1, 5, 12] },
    { id: "records-requests", name: "Records & Document Requests", responses: 25, invitations: 35, satisfiedResponses: 18, ratingDistribution: [0, 0, 7, 5, 13] },
  ] },
];

const windowCounts: Record<DashboardWindow, number> = {
  month: 1,
  quarter: 3,
  "six-months": 6,
};

function emptyTotals(): DashboardTotals {
  return {
    responses: 0,
    invitations: 0,
    satisfiedResponses: 0,
    ratingPoints: 0,
    ratingDistribution: [0, 0, 0, 0, 0],
  };
}

function addSample(totals: DashboardTotals, sample: DashboardMonthlyServiceSample): void {
  totals.responses += sample.responses;
  totals.invitations += sample.invitations;
  totals.satisfiedResponses += sample.satisfiedResponses;
  for (let index = 0; index < 5; index += 1) {
    const count = sample.ratingDistribution[index];
    totals.ratingDistribution[index] += count;
    totals.ratingPoints += count * (index + 1);
  }
}

function deriveRates(totals: DashboardTotals) {
  return {
    responseRate: totals.invitations > 0 ? totals.responses / totals.invitations * 100 : 0,
    averageRating: totals.responses > 0 ? totals.ratingPoints / totals.responses : 0,
    satisfactionRate: totals.responses > 0 ? totals.satisfiedResponses / totals.responses * 100 : 0,
  };
}

export function getDashboardAnalytics(
  window: DashboardWindow = "six-months",
  service: DashboardServiceFilter = "all",
  samples: DashboardMonthlySample[] = SAMPLE_DASHBOARD_MONTHS,
): DashboardAnalytics {
  const selectedMonths = samples.slice(-windowCounts[window]);
  const totals = emptyTotals();
  const serviceTotals = new Map<Exclude<DashboardServiceFilter, "all">, DashboardTotals & { name: string }>();

  for (const month of selectedMonths) {
    for (const sample of month.services) {
      if (service !== "all" && sample.id !== service) continue;
      addSample(totals, sample);
      const current = serviceTotals.get(sample.id) ?? { ...emptyTotals(), name: sample.name };
      addSample(current, sample);
      serviceTotals.set(sample.id, current);
    }
  }

  const trend = selectedMonths.map((month) => {
    const point = emptyTotals();
    for (const sample of month.services) {
      if (service === "all" || sample.id === service) addSample(point, sample);
    }
    return {
      ...point,
      key: month.key,
      label: month.label,
      averageRating: point.responses > 0 ? point.ratingPoints / point.responses : 0,
    };
  });

  const serviceBreakdown = [...serviceTotals.entries()].map(([id, value]) => {
    const { name, ...serviceTotalsOnly } = value;
    return {
      id,
      name,
      ...serviceTotalsOnly,
      ...deriveRates(serviceTotalsOnly),
    };
  });

  const rates = deriveRates(totals);
  const ratingDistribution = totals.ratingDistribution.map((count, index) => ({
    rating: index + 1,
    count,
    percentage: totals.responses > 0 ? count / totals.responses * 100 : 0,
  }));

  const periodLabel = window === "month"
    ? "December 2026"
    : window === "quarter"
      ? "October–December 2026"
      : "July–December 2026";

  return {
    window,
    service,
    periodLabel,
    totals,
    ...rates,
    trend,
    serviceBreakdown,
    ratingDistribution,
  };
}

export function formatPercent(value: number): string {
  return value.toFixed(1) + "%";
}

export function formatRating(value: number): string {
  return value.toFixed(2);
}
