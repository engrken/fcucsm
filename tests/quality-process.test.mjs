import test from "node:test";
import assert from "node:assert/strict";
import {
  createQualityProcess,
  createQualityProvider,
  nextQualityProcessReference,
  nextQualityProviderReference,
  qualityProviderEvaluationError,
  requiresExternalProviderEvaluation,
  validateQualityProcessDraft,
  validateQualityProviderDraft,
} from "../src/lib/quality-process.ts";

const links = {
  serviceRefs: ["DEMO-SVC-01", "DEMO-SVC-02"],
  providerRefs: ["DEMO-PROV-01", "DEMO-PROV-02"],
  riskRefs: ["DEMO-RISK-01", "DEMO-RISK-02"],
};

const processDraft = {
  name: "Academic records request and release",
  serviceRef: "DEMO-SVC-01",
  functionalArea: "Administration",
  accountableUnit: "Registrar’s Office",
  supportingUnits: ["ICT Office"],
  input: "Verified request",
  output: "Released record or status update",
  indicator: "Requests completed within published turnaround time",
  target: "≥ 90% within 3 working days",
  actual: "86% sample result",
  reviewFrequency: "Monthly",
  providerRef: "DEMO-PROV-01",
  riskRefs: ["DEMO-RISK-01"],
  status: "Needs attention",
};

const providerDraft = {
  name: "External platform provider",
  kind: "External provider",
  scope: "Platform hosting and technical support",
  accountableUnit: "Information Technology Office",
  evaluationStatus: "Acceptable",
  reviewFrequency: "Quarterly",
  nextReviewDate: "2027-03-31",
  evidenceReference: "EVD-PLATFORM-01",
};

test("validates and creates a process linked to existing service, provider, and risk records", () => {
  assert.deepEqual(validateQualityProcessDraft(processDraft, links), []);
  const process = createQualityProcess(processDraft, 1, "DEMO-PROC-01", links);
  assert.equal(process?.serviceRef, "DEMO-SVC-01");
  assert.deepEqual(process?.riskRefs, ["DEMO-RISK-01"]);
  assert.equal(nextQualityProcessReference([{ reference: "DEMO-PROC-02" }]), "DEMO-PROC-03");
});

test("allows support processes without a customer-facing service but requires valid provider and KPI controls", () => {
  assert.deepEqual(validateQualityProcessDraft({ ...processDraft, serviceRef: "" }, links), []);
  assert.ok(validateQualityProcessDraft({ ...processDraft, providerRef: "MISSING" }, links).some((error) => error.includes("provider")));
  assert.ok(validateQualityProcessDraft({ ...processDraft, riskRefs: ["MISSING-RISK"] }, links).some((error) => error.includes("risk")));
  assert.ok(validateQualityProcessDraft({ ...processDraft, indicator: "", target: "" }, links).length >= 2);
  assert.equal(createQualityProcess({ ...processDraft, riskRefs: ["MISSING-RISK"] }, 2, "DEMO-PROC-02", links), null);
});

test("rejects duplicate risk links and inconsistent accountability assignments", () => {
  assert.ok(validateQualityProcessDraft({ ...processDraft, riskRefs: ["DEMO-RISK-01", "DEMO-RISK-01"] }, links).some((error) => error.includes("duplicates")));
  assert.ok(validateQualityProcessDraft({ ...processDraft, supportingUnits: ["Registrar’s Office"] }, links).some((error) => error.includes("supporting")));
});

test("validates provider ownership, evaluation evidence, and review schedules", () => {
  assert.deepEqual(validateQualityProviderDraft(providerDraft), []);
  assert.ok(validateQualityProviderDraft({ ...providerDraft, evidenceReference: "" }).some((error) => error.includes("evidence reference")));
  assert.ok(validateQualityProviderDraft({ ...providerDraft, nextReviewDate: "2027-02-30" }).some((error) => error.includes("valid next review date")));
  assert.ok(validateQualityProviderDraft(providerDraft, [{ id: 8, reference: "DEMO-PROV-08", ...providerDraft }]).some((error) => error.includes("already exists")));
  const provider = createQualityProvider(providerDraft, 1, "DEMO-PROV-01");
  assert.equal(provider?.evaluationStatus, "Acceptable");
  assert.equal(nextQualityProviderReference([{ reference: "DEMO-PROV-02" }]), "DEMO-PROV-03");
});

test("keeps internal-unit monitoring separate from external-provider evaluation", () => {
  const internal = { ...providerDraft, kind: "Internal unit", evaluationStatus: "Internal control" };
  assert.deepEqual(validateQualityProviderDraft(internal), []);
  assert.equal(requiresExternalProviderEvaluation(internal), false);
  assert.equal(requiresExternalProviderEvaluation(providerDraft), true);
  assert.equal(qualityProviderEvaluationError({ id: 1, reference: "DEMO-PROV-01", ...internal }, "Internal control", "", ""), null);
  assert.ok(validateQualityProviderDraft({ ...internal, evaluationStatus: "Acceptable" }).some((error) => error.includes("Internal control")));
});

test("does not allow an external provider to be accepted without evidence and a future review date", () => {
  const provider = { id: 1, reference: "DEMO-PROV-04", ...providerDraft };
  assert.match(qualityProviderEvaluationError(provider, "Acceptable", "", "2027-03-31") ?? "", /evidence reference/i);
  assert.match(qualityProviderEvaluationError(provider, "Conditionally accepted", "EVD-01", "") ?? "", /next review date/i);
  assert.equal(qualityProviderEvaluationError(provider, "Acceptable", "EVD-01", "2027-03-31"), null);
});
