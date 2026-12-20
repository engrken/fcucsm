import {
  calculateCsmResponseRate,
  calculateCsmScores,
  getCsmInstrument,
  type CsmQuestionScore,
} from "./csm-model.ts";
import { CSM_MINIMUM_REPORT_GROUP_SIZE } from "./csm-privacy.ts";
import { csmDemoCoverageRows, csmDemoResponses } from "./csm-demo-data.ts";
import { CSM_DEMO_IMPROVEMENT_RECORDS } from "./csm-improvement-demo-data.ts";

export interface ReviewObjective {
  reference: string;
  objective: string;
  target: string;
  actual: string;
  status: string;
}

export interface ReviewRisk {
  reference: string;
  kind: string;
  title: string;
  impact: string;
  status: string;
}

export interface ReviewCase {
  id: string;
  type: string;
  topic: string;
  stage: string;
}

export interface ReviewAudit {
  id: string;
  process: string;
  date: string;
  status: string;
}

export interface ReviewFinding {
  id: string;
  source: string;
  finding: string;
  status: string;
}

export interface CsmManagementReviewInputs {
  objectives: readonly ReviewObjective[];
  risks: readonly ReviewRisk[];
  cases: readonly ReviewCase[];
  audits: readonly ReviewAudit[];
  findings: readonly ReviewFinding[];
}

export interface CsmManagementReviewDimension extends CsmQuestionScore {
  code: string;
  dimension: string;
  reportable: boolean;
}

export interface CsmManagementReviewSnapshot {
  responseCount: number;
  transactionCount: number;
  coverageResponseCount: number;
  responseRate: number | null;
  coverageReconciled: boolean;
  sqd0: CsmQuestionScore;
  overallPercentage: number | null;
  overallInterpretation: string | null;
  overallPositive: number;
  overallValid: number;
  dimensions: CsmManagementReviewDimension[];
  strongestDimension: CsmManagementReviewDimension | null;
  priorityDimension: CsmManagementReviewDimension | null;
  reportableDimensionCount: number;
  objectiveCount: number;
  objectivesNeedingAttention: number;
  activeRiskCount: number;
  highImpactRiskCount: number;
  openComplaintAppealCount: number;
  openQualityFindingCount: number;
  pendingAuditCount: number;
  csmActionCount: number;
  csmActionsInProgress: number;
  csmActionsForVerification: number;
  csmActionsClosed: number;
  csmActionsEffectiveWithEvidence: number;
  csmActionsNeedingFollowUp: number;
  evidenceReferenceCount: number;
}

export function calculateCsmManagementReviewSnapshot(
  inputs: CsmManagementReviewInputs,
): CsmManagementReviewSnapshot {
  const responseAnswers = csmDemoResponses.map((response) => response.answers);
  const scores = calculateCsmScores(responseAnswers);
  const transactionCount = csmDemoCoverageRows.reduce((total, row) => total + row.transactions, 0);
  const coverageResponseCount = csmDemoCoverageRows.reduce((total, row) => total + row.responses, 0);
  const responseRate = calculateCsmResponseRate(transactionCount, csmDemoResponses.length);
  const instrument = getCsmInstrument("institutional_education", "on_site");

  const dimensions = instrument.questions
    .filter((question) => question.id !== "sqd0")
    .map((question) => {
      const score = scores.dimensions[question.id as Exclude<typeof question.id, "sqd0">];
      return {
        ...score,
        code: question.code,
        dimension: question.dimension,
        reportable: score.valid >= CSM_MINIMUM_REPORT_GROUP_SIZE && score.percentage !== null,
      };
    });

  const rankedDimensions = dimensions
    .filter((dimension) => dimension.reportable)
    .slice()
    .sort((left, right) => (right.percentage ?? -1) - (left.percentage ?? -1));

  const actions = CSM_DEMO_IMPROVEMENT_RECORDS;
  const activeRisks = inputs.risks.filter((item) => item.kind === "Risk" && item.status !== "Closed");
  const openComplaintsAppeals = inputs.cases.filter((item) =>
    (item.type === "Complaint" || item.type === "Appeal") && item.stage !== "Closed",
  );

  return {
    responseCount: csmDemoResponses.length,
    transactionCount,
    coverageResponseCount,
    responseRate,
    coverageReconciled: coverageResponseCount === csmDemoResponses.length,
    sqd0: scores.sqd0,
    overallPercentage: scores.overallPercentage,
    overallInterpretation: scores.overallInterpretation,
    overallPositive: scores.overallPositive,
    overallValid: scores.overallValid,
    dimensions,
    strongestDimension: rankedDimensions[0] ?? null,
    priorityDimension: rankedDimensions.at(-1) ?? null,
    reportableDimensionCount: rankedDimensions.length,
    objectiveCount: inputs.objectives.length,
    objectivesNeedingAttention: inputs.objectives.filter((item) => item.status === "Needs attention").length,
    activeRiskCount: activeRisks.length,
    highImpactRiskCount: activeRisks.filter((item) => item.impact === "High").length,
    openComplaintAppealCount: openComplaintsAppeals.length,
    openQualityFindingCount: inputs.findings.filter((item) => item.status !== "Closed").length,
    pendingAuditCount: inputs.audits.filter((item) => item.status !== "Closed" && item.status !== "Completed").length,
    csmActionCount: actions.length,
    csmActionsInProgress: actions.filter((item) => item.status === "In progress").length,
    csmActionsForVerification: actions.filter((item) => item.status === "For verification").length,
    csmActionsClosed: actions.filter((item) => item.status === "Closed").length,
    csmActionsEffectiveWithEvidence: actions.filter((item) =>
      item.status === "Closed" && item.effectiveness === "Effective" && item.evidenceReference.trim().length >= 3,
    ).length,
    csmActionsNeedingFollowUp: actions.filter((item) =>
      item.status !== "Closed" || item.effectiveness !== "Effective" || item.evidenceReference.trim().length < 3,
    ).length,
    evidenceReferenceCount: 3,
  };
}
