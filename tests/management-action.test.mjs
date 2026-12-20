import test from "node:test";
import assert from "node:assert/strict";
import {
  allowedManagementActionTransitions,
  canCloseManagementAction,
  createManagementAction,
  nextManagementActionId,
  transitionManagementAction,
  validateManagementActionDraft,
} from "../src/lib/management-action.ts";

const draft = {
  sourceType: "Management review",
  sourceRef: "MR-2026-DEMO",
  functionalArea: "Institutional Leadership & Governance",
  action: "Approve and implement the revised service feedback workflow.",
  accountableUnit: "Top Management",
  supportingUnits: ["CSM Administration"],
  dueDate: "2027-02-15",
  priority: "High",
};

const sourceOptions = [{
  sourceType: "Management review",
  sourceRef: "MR-2026-DEMO",
  label: "CSM and quality management review",
  functionalArea: "Institutional Leadership & Governance",
  accountableUnit: "Top Management",
  supportingUnits: ["CSM Administration"],
}];

function makeAction(overrides = {}) {
  const created = createManagementAction(draft, "MRA-001");
  assert.ok(created);
  return { ...created, ...overrides };
}

test("validates a linked source record, accountability fields, priority, and calendar-valid target date", () => {
  assert.deepEqual(validateManagementActionDraft(draft, sourceOptions), []);
  assert.ok(validateManagementActionDraft({ ...draft, sourceRef: "x", dueDate: "2027-02-30" }, sourceOptions).length >= 3);
  assert.ok(validateManagementActionDraft({ ...draft, functionalArea: "", accountableUnit: "" }).length >= 2);
  assert.ok(validateManagementActionDraft({ ...draft, supportingUnits: ["Quality Office", " quality office "] }).some((error) => error.includes("duplicates")));
});

test("supports audit records as a first-class corrective-action source", () => {
  assert.deepEqual(validateManagementActionDraft({ ...draft, sourceType: "Internal audit", sourceRef: "DEMO-AUD-01" }), []);
});

test("creates proposed actions with a deterministic next identifier", () => {
  const existing = [makeAction(), makeAction({ id: "MRA-004" })];
  assert.equal(nextManagementActionId(existing), "MRA-005");
  assert.equal(createManagementAction(draft, "MRA-005", sourceOptions)?.status, "Proposed");
  assert.equal(createManagementAction(draft, "MRA-005", sourceOptions)?.accountableUnit, "Top Management");
  assert.equal(createManagementAction({ ...draft, sourceRef: "MISSING-01" }, "MRA-006", sourceOptions), null);
});

test("requires approval before implementation and a verification stage before closure", () => {
  assert.deepEqual(allowedManagementActionTransitions("Proposed"), ["Approved", "Deferred"]);
  assert.equal(transitionManagementAction(makeAction(), "In progress").ok, false);
  assert.equal(transitionManagementAction(makeAction({ status: "In progress" }), "Closed").ok, false);
});

test("blocks closure unless effectiveness, evidence, and verification notes are all present", () => {
  const action = makeAction({
    status: "For verification",
    verificationResult: "Effective",
    evidenceReference: "EVD-01",
    verificationNotes: "The revised checklist was checked against a sample case.",
  });
  assert.equal(canCloseManagementAction(action), true);
  assert.equal(transitionManagementAction(action, "Closed").action.status, "Closed");
  assert.equal(canCloseManagementAction({ ...action, evidenceReference: "" }), false);
  assert.equal(canCloseManagementAction({ ...action, verificationNotes: "checked" }), false);
  assert.equal(transitionManagementAction({ ...action, verificationNotes: "" }, "Closed").ok, false);
});

test("returns ineffective actions to implementation instead of allowing closure", () => {
  const action = makeAction({ status: "For verification", verificationResult: "Not effective" });
  const result = transitionManagementAction(action, "In progress");
  assert.equal(result.ok, true);
  assert.equal(result.action.status, "In progress");
  assert.match(result.message, /not effective/i);
  assert.equal(transitionManagementAction(action, "Closed").ok, false);
});

test("allows a deferred proposal to be reconsidered without bypassing approval", () => {
  const deferred = makeAction({ status: "Deferred" });
  assert.equal(transitionManagementAction(deferred, "Proposed").action.status, "Proposed");
  assert.equal(transitionManagementAction(deferred, "In progress").ok, false);
});
