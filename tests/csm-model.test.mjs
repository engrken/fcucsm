import test from "node:test";
import assert from "node:assert/strict";
import {
  calculateCsmResponseRate,
  calculateCsmScores,
  getCsmInstrument,
  interpretCsmPercentage,
  nextCsmVersion,
  validateCsmInstrument,
} from "../src/lib/csm-model.ts";

const sample = {
  sqd0: 5,
  sqd1: 5,
  sqd2: 4,
  sqd3: 3,
  sqd4: 4,
  sqd5: "NA",
  sqd6: 5,
  sqd7: 4,
  sqd8: 2,
};

test("ARTA reference includes CC1–CC3 and all SQD0–SQD8 items", () => {
  const instrument = getCsmInstrument("arta_harmonized", "on_site");
  assert.deepEqual(instrument.contextQuestions.map((question) => question.code), ["CC1", "CC2", "CC3"]);
  assert.deepEqual(instrument.questions.map((question) => question.code), ["SQD0","SQD1","SQD2","SQD3","SQD4","SQD5","SQD6","SQD7","SQD8"]);
  assert.equal(instrument.contextQuestions[1].choices.at(-1)?.value, "5");
});

test("online profile uses the online-specific SQD4, SQD6, and SQD7 wording", () => {
  const instrument = getCsmInstrument("arta_harmonized", "online");
  assert.match(instrument.questions.find((question) => question.id === "sqd4")?.statement ?? "", /website/i);
  assert.match(instrument.questions.find((question) => question.id === "sqd6")?.statement ?? "", /online transaction was secure/i);
  assert.match(instrument.questions.find((question) => question.id === "sqd7")?.statement ?? "", /online support/i);
});

test("education profile is explicitly separate from Citizen's Charter", () => {
  const instrument = getCsmInstrument("institutional_education", "on_site");
  assert.equal(instrument.contextTitle, "Service Information and Standards");
  assert.match(instrument.notice, /not an ARTA compliance declaration/i);
  assert.deepEqual(instrument.contextQuestions.map((question) => question.code), ["SI1","SI2","SI3"]);
});

test("SQD0 is scored separately from the pooled SQD1–SQD8 percentage", () => {
  const result = calculateCsmScores([sample]);
  assert.equal(result.sqd0.percentage, 100);
  assert.equal(result.overallValid, 7);
  assert.equal(result.overallPositive, 5);
  assert.equal(result.overallPercentage, 5 / 7 * 100);
});

test("N/A is excluded from the valid denominator and tracked separately", () => {
  const result = calculateCsmScores([sample, { ...sample, sqd5: 4 }]);
  assert.equal(result.dimensions.sqd5.notApplicable, 1);
  assert.equal(result.dimensions.sqd5.valid, 1);
  assert.equal(result.dimensions.sqd5.percentage, 100);
  assert.equal(result.overallNotApplicable, 1);
});

test("multiple check marks are invalid rather than counted as two answers", () => {
  const result = calculateCsmScores([{ ...sample, sqd2: [4, 5] }]);
  assert.equal(result.dimensions.sqd2.invalid, 1);
  assert.equal(result.dimensions.sqd2.valid, 0);
  assert.equal(result.overallInvalid, 1);
});

test("unanswered and unsupported values are not silently converted to N/A", () => {
  const result = calculateCsmScores([{ ...sample, sqd1: null, sqd8: "4" }]);
  assert.equal(result.dimensions.sqd1.unanswered, 1);
  assert.equal(result.dimensions.sqd8.invalid, 1);
  assert.equal(result.overallUnanswered, 1);
  assert.equal(result.overallInvalid, 1);
});

test("uses the ARTA MC 2023-05 adjectival bands", () => {
  assert.equal(interpretCsmPercentage(59.99), "Poor");
  assert.equal(interpretCsmPercentage(60), "Fair");
  assert.equal(interpretCsmPercentage(80), "Satisfactory");
  assert.equal(interpretCsmPercentage(94.99), "Satisfactory");
  assert.equal(interpretCsmPercentage(95), "Outstanding");
});

test("returns no score when no valid numeric answers exist", () => {
  const result = calculateCsmScores([{ sqd0: "NA", sqd1: "NA", sqd2: "NA", sqd3: "NA", sqd4: "NA", sqd5: "NA", sqd6: "NA", sqd7: "NA", sqd8: "NA" }]);
  assert.equal(result.sqd0.percentage, null);
  assert.equal(result.overallPercentage, null);
});

test("validates CSM wording and preserves a monotonic version sequence", () => {
  const instrument = getCsmInstrument("institutional_education", "on_site");
  const wording = Object.fromEntries(instrument.questions.map((question) => [question.id, question.statement]));
  assert.deepEqual(validateCsmInstrument("institutional_education", "on_site", wording), []);
  wording.sqd8 = wording.sqd7;
  assert.ok(validateCsmInstrument("institutional_education", "on_site", wording).some((error) => error.includes("duplicates")));
  assert.equal(nextCsmVersion(null), "1.0");
  assert.equal(nextCsmVersion("2.9"), "2.10");
  assert.throws(() => nextCsmVersion("1.x"));
});

test("calculates response rate without permitting responses to exceed transactions", () => {
  assert.equal(calculateCsmResponseRate(200, 150), 75);
  assert.equal(calculateCsmResponseRate(0, 0), null);
  assert.equal(calculateCsmResponseRate(100, 101), null);
});
