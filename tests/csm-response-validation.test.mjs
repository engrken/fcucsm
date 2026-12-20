import test from "node:test";
import assert from "node:assert/strict";
import { getCsmInstrument } from "../src/lib/csm-model.ts";
import { validateCsmResponseSubmission } from "../src/lib/csm-response-validation.ts";

function makeTrusted(profile = "institutional_education", channel = "on_site") {
  return {
    organizationId: "org-demo-01",
    serviceId: "DEMO-SVC-01",
    questionnaireVersionId: profile === "arta_harmonized" ? "ARTA-ON-SITE-1.0" : "EDU-ON-SITE-1.0",
    profile,
    channel,
    instrument: getCsmInstrument(profile, channel),
    allowedClientTypes: profile === "arta_harmonized"
      ? ["Citizen", "Business", "Government (employee or another agency)"]
      : ["Student", "Parent or Guardian", "Alumnus/Alumna", "Faculty or Staff", "Visitor", "Other"],
    today: "2026-12-20",
  };
}

function makeSubmission(profile = "institutional_education") {
  return {
    transactionDate: "2026-12-19",
    clientType: profile === "arta_harmonized" ? "Citizen" : "Student",
    contextAnswers: profile === "arta_harmonized"
      ? { cc1: "1", cc2: "1", cc3: "1" }
      : { si1: "aware-found", si2: "easy", si3: "helped-much" },
    answers: {
      sqd0: 5,
      sqd1: 4,
      sqd2: 4,
      sqd3: 3,
      sqd4: 5,
      sqd5: "NA",
      sqd6: 4,
      sqd7: 4,
      sqd8: 5,
    },
    comment: "  The instructions were clear.  ",
  };
}

function hasError(result, field, code) {
  return !result.ok && result.errors.some((error) => error.field === field && error.code === code);
}

test("validates a complete education response and returns server-trusted binding fields", () => {
  const result = validateCsmResponseSubmission(makeSubmission(), makeTrusted());
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.organizationId, "org-demo-01");
  assert.equal(result.value.serviceId, "DEMO-SVC-01");
  assert.equal(result.value.questionnaireVersionId, "EDU-ON-SITE-1.0");
  assert.equal(result.value.profile, "institutional_education");
  assert.equal(result.value.channel, "on_site");
  assert.equal(result.value.clientType, "Student");
  assert.equal(result.value.comment, "The instructions were clear.");
  assert.equal(result.value.answers.sqd5, "NA");
});

test("validates ARTA context items against the selected profile", () => {
  const result = validateCsmResponseSubmission(
    makeSubmission("arta_harmonized"),
    makeTrusted("arta_harmonized"),
  );
  assert.equal(result.ok, true);
});

test("rejects a missing required SQD item", () => {
  const input = makeSubmission();
  delete input.answers.sqd8;
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "answers.sqd8", "required"));
});

test("rejects invalid SQD values instead of coercing strings or out-of-range ratings", () => {
  const input = makeSubmission();
  input.answers.sqd0 = "5";
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "answers.sqd0", "invalid_value"));
  input.answers.sqd0 = 6;
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "answers.sqd0", "invalid_value"));
});

test("rejects multiple marks for an SQD item", () => {
  const input = makeSubmission();
  input.answers.sqd0 = [4, 5];
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "answers.sqd0", "multiple_marks"));
});

test("accepts a one-value array as exactly one selected mark", () => {
  const input = makeSubmission();
  input.answers.sqd0 = [5];
  const result = validateCsmResponseSubmission(input, makeTrusted());
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.answers.sqd0, 5);
});

test("rejects extra answer keys and unknown context fields", () => {
  const input = makeSubmission();
  input.answers.sqd9 = 5;
  input.contextAnswers.contactNumber = "not permitted";
  const result = validateCsmResponseSubmission(input, makeTrusted());
  assert.ok(hasError(result, "answers", "unexpected_answer"));
  assert.ok(hasError(result, "contextAnswers", "unexpected_answer"));
});

test("enforces education skip logic when the respondent was not aware of service information", () => {
  const input = makeSubmission();
  input.contextAnswers = { si1: "not-aware", si2: "na", si3: "na" };
  assert.equal(validateCsmResponseSubmission(input, makeTrusted()).ok, true);
  input.contextAnswers.si2 = "easy";
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "contextAnswers.si2", "skip_logic_mismatch"));
});

test("enforces ARTA skip logic when the respondent did not know about the Citizen's Charter", () => {
  const input = makeSubmission("arta_harmonized");
  input.contextAnswers = { cc1: "4", cc2: "5", cc3: "4" };
  assert.equal(validateCsmResponseSubmission(input, makeTrusted("arta_harmonized")).ok, true);
  input.contextAnswers.cc3 = "3";
  assert.ok(hasError(
    validateCsmResponseSubmission(input, makeTrusted("arta_harmonized")),
    "contextAnswers.cc3",
    "skip_logic_mismatch",
  ));
});

test("requires valid context choices and a valid broad client category", () => {
  const input = makeSubmission();
  input.contextAnswers.si2 = "made-up-choice";
  input.clientType = "Student Number";
  const result = validateCsmResponseSubmission(input, makeTrusted());
  assert.ok(hasError(result, "contextAnswers.si2", "invalid_value"));
  assert.ok(hasError(result, "clientType", "invalid_value"));
});

test("allows an omitted or blank optional category and comment", () => {
  const input = makeSubmission();
  input.clientType = "";
  input.comment = "   ";
  const result = validateCsmResponseSubmission(input, makeTrusted());
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.value.clientType, null);
    assert.equal(result.value.comment, null);
  }
});

test("rejects invalid or future transaction dates", () => {
  const input = makeSubmission();
  input.transactionDate = "2026-02-30";
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "transactionDate", "invalid_date"));
  input.transactionDate = "2026-12-21";
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "transactionDate", "future_transaction"));
});

test("rejects comments above 500 characters", () => {
  const input = makeSubmission();
  input.comment = "x".repeat(501);
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "comment", "too_long"));
});

test("rejects extra request fields, including identity and tenant overrides", () => {
  const input = {
    ...makeSubmission(),
    name: "Respondent",
    email: "respondent@example.test",
    organizationId: "org-other",
    serviceId: "DEMO-SVC-99",
    questionnaireVersionId: "UNTRUSTED-1.0",
  };
  assert.ok(hasError(validateCsmResponseSubmission(input, makeTrusted()), "input", "unexpected_field"));
});

test("rejects a non-object body and an inconsistent trusted instrument", () => {
  assert.ok(hasError(validateCsmResponseSubmission([], makeTrusted()), "input", "invalid_object"));
  const trusted = makeTrusted();
  trusted.instrument = getCsmInstrument("arta_harmonized", "on_site");
  assert.ok(hasError(validateCsmResponseSubmission(makeSubmission(), trusted), "context", "invalid_trusted_context"));
});
