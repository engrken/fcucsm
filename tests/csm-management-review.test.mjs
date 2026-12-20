import test from "node:test";
import assert from "node:assert/strict";
import { calculateCsmManagementReviewSnapshot } from "../src/lib/csm-management-review.ts";

const inputs = {
  objectives: [
    { reference: "OBJ-1", objective: "Client satisfaction", target: "4.5", actual: "4.42", status: "Needs attention" },
    { reference: "OBJ-2", objective: "Complaint handling", target: "90%", actual: "88%", status: "Needs attention" },
    { reference: "OBJ-3", objective: "CAPA", target: "90%", actual: "75%", status: "In progress" },
    { reference: "OBJ-4", objective: "Accessibility", target: "3", actual: "2", status: "In progress" },
  ],
  risks: [
    { reference: "R1", kind: "Risk", title: "Privacy", impact: "High", status: "Under review" },
    { reference: "R2", kind: "Risk", title: "Accessibility", impact: "High", status: "In progress" },
    { reference: "R3", kind: "Risk", title: "Response rate", impact: "Medium", status: "Open" },
    { reference: "R4", kind: "Opportunity", title: "QR feedback", impact: "Medium", status: "In progress" },
  ],
  cases: [
    { id: "C1", type: "Complaint", topic: "Delayed", stage: "Investigation" },
    { id: "A1", type: "Appeal", topic: "Decision review", stage: "Acknowledged" },
    { id: "P1", type: "Compliment", topic: "Helpful", stage: "Recorded" },
  ],
  audits: [
    { id: "AUD-1", process: "Feedback handling", date: "Jan 12, 2027", status: "Planned" },
    { id: "AUD-2", process: "Service standards", date: "Jan 19, 2027", status: "Planned" },
    { id: "AUD-3", process: "CAPA", date: "Feb 02, 2027", status: "Follow-up" },
  ],
  findings: [
    { id: "NC-1", source: "Audit", finding: "Closure evidence incomplete", status: "In progress" },
    { id: "NC-2", source: "Process review", finding: "Review date missing", status: "Open" },
  ],
};

test("aggregates sample CSM responses and reconciles transaction coverage", () => {
  const result = calculateCsmManagementReviewSnapshot(inputs);
  assert.equal(result.responseCount, 8);
  assert.equal(result.transactionCount, 12);
  assert.equal(result.coverageResponseCount, 8);
  assert.equal(result.responseRate, 8 / 12 * 100);
  assert.equal(result.coverageReconciled, true);
});

test("keeps SQD0 separate from pooled SQD1-SQD8 and ranks reportable dimensions", () => {
  const result = calculateCsmManagementReviewSnapshot(inputs);
  assert.equal(result.sqd0.percentage, 87.5);
  assert.equal(typeof result.overallPercentage, "number");
  assert.ok(result.reportableDimensionCount > 0);
  assert.ok(result.priorityDimension);
  assert.ok(result.strongestDimension);
  assert.ok((result.priorityDimension?.percentage ?? 101) <= (result.strongestDimension?.percentage ?? -1));
});

test("counts management-review inputs without including compliment cases as complaints", () => {
  const result = calculateCsmManagementReviewSnapshot(inputs);
  assert.equal(result.objectiveCount, 4);
  assert.equal(result.objectivesNeedingAttention, 2);
  assert.equal(result.activeRiskCount, 3);
  assert.equal(result.highImpactRiskCount, 2);
  assert.equal(result.openComplaintAppealCount, 2);
  assert.equal(result.openQualityFindingCount, 2);
  assert.equal(result.pendingAuditCount, 3);
});

test("reports CSM improvement verification and evidence closure separately", () => {
  const result = calculateCsmManagementReviewSnapshot(inputs);
  assert.equal(result.csmActionCount, 3);
  assert.equal(result.csmActionsInProgress, 1);
  assert.equal(result.csmActionsForVerification, 1);
  assert.equal(result.csmActionsClosed, 1);
  assert.equal(result.csmActionsEffectiveWithEvidence, 1);
  assert.equal(result.csmActionsNeedingFollowUp, 2);
  assert.equal(result.evidenceReferenceCount, 3);
});
