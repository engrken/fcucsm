import test from "node:test";
import assert from "node:assert/strict";
import { CSM_DEMO_SERVICE_REGISTER } from "../src/lib/csm-service-register.ts";
import { CSM_DEMO_IMPROVEMENT_RECORDS } from "../src/lib/csm-improvement-demo-data.ts";
import {
  allowedCsmImprovementTransitions,
  canCloseCsmImprovement,
  canTransitionCsmImprovement,
  validateCsmImprovementDraft,
} from "../src/lib/csm-improvement.ts";

const validDraft = {
  serviceRef: "DEMO-SVC-01",
  sqdCode: "SQD4",
  finding: "Service requirements are difficult to locate.",
  rootCause: "The service page has outdated navigation and labels.",
  action: "Rewrite the service page and publish a quick guide.",
  owner: "Registrar's Office",
  dueDate: "2027-01-31",
};

test("validates the required finding, cause, action, owner, and due date", () => {
  assert.deepEqual(validateCsmImprovementDraft(validDraft, ["DEMO-SVC-01"]), []);
  assert.ok(validateCsmImprovementDraft({ ...validDraft, rootCause: "short" }, ["DEMO-SVC-01"]).some((error) => error.includes("root cause")));
  assert.ok(validateCsmImprovementDraft({ ...validDraft, sqdCode: "UNKNOWN" }, ["DEMO-SVC-01"]).some((error) => error.includes("SQD")));
  assert.ok(validateCsmImprovementDraft({ ...validDraft, dueDate: "2027-02-31" }, ["DEMO-SVC-01"]).some((error) => error.includes("date")));
});

test("a corrective action cannot close without effectiveness and evidence", () => {
  assert.equal(canCloseCsmImprovement("Not assessed", "EVD-01"), false);
  assert.equal(canCloseCsmImprovement("Effective", ""), false);
  assert.equal(canCloseCsmImprovement("Effective", "EVD-01"), true);
});

test("enforces the open, in-progress, verification, and closed lifecycle", () => {
  assert.deepEqual(allowedCsmImprovementTransitions("Open"), ["In progress"]);
  assert.deepEqual(allowedCsmImprovementTransitions("In progress"), ["For verification"]);
  assert.deepEqual(allowedCsmImprovementTransitions("For verification"), ["In progress", "Closed"]);
  assert.deepEqual(allowedCsmImprovementTransitions("Closed"), []);
});

test("only an effective action with evidence can move from verification to closed", () => {
  assert.equal(canTransitionCsmImprovement("For verification", "Closed", "Not effective", "EVD-01"), false);
  assert.equal(canTransitionCsmImprovement("For verification", "Closed", "Effective", ""), false);
  assert.equal(canTransitionCsmImprovement("For verification", "Closed", "Effective", "EVD-01"), true);
  assert.equal(canTransitionCsmImprovement("Open", "Closed", "Effective", "EVD-01"), false);
});

test("rejects an unknown or missing service reference", () => {
  assert.ok(validateCsmImprovementDraft({ ...validDraft, serviceRef: "UNKNOWN-SVC" }, ["DEMO-SVC-01"]).some((error) => error.includes("shared Service Register")));
  assert.ok(validateCsmImprovementDraft({ ...validDraft, serviceRef: undefined }, ["DEMO-SVC-01"]).some((error) => error.includes("shared Service Register")));
});

test("each sample improvement record links to a registered service", () => {
  const known = new Set(CSM_DEMO_SERVICE_REGISTER.map((service) => service.code));
  assert.equal(CSM_DEMO_IMPROVEMENT_RECORDS.length, 3);
  for (const record of CSM_DEMO_IMPROVEMENT_RECORDS) {
    assert.ok(known.has(record.serviceRef), "Improvement " + record.id + " has an unknown service reference");
  }
});
