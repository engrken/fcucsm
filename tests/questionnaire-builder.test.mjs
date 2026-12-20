import test from "node:test";
import assert from "node:assert/strict";
import {
  moveQuestion,
  nextQuestionnaireVersion,
  validateQuestionnaire,
} from "../src/lib/questionnaire-builder.ts";

const validQuestions = [
  { id: 1, prompt: "How satisfied were you with the service?", type: "rating", required: true },
  { id: 2, prompt: "What could we improve?", type: "text", required: false },
];

test("accepts valid rating and optional text questions", () => {
  assert.deepEqual(validateQuestionnaire(validQuestions), []);
});

test("requires at least one question and limits the instrument to 30 questions", () => {
  assert.match(validateQuestionnaire([]).join(" "), /at least one question/);
  const tooMany = Array.from({ length: 31 }, (_, index) => ({
    id: index + 1,
    prompt: "Question number " + (index + 1),
    type: "rating",
    required: true,
  }));
  assert.match(validateQuestionnaire(tooMany).join(" "), /no more than 30/);
});

test("rejects duplicate identifiers and duplicate prompts after whitespace and case normalization", () => {
  const invalid = [
    { id: 1, prompt: "How satisfied are you?", type: "rating", required: true },
    { id: 1, prompt: "  HOW   SATISFIED ARE YOU? ", type: "single_choice", required: false },
  ];
  const errors = validateQuestionnaire(invalid);
  assert.match(errors.join(" "), /unique positive identifier/);
  assert.match(errors.join(" "), /duplicates another question/);
});

test("rejects blank, too-short, oversized, and unsupported question definitions", () => {
  const errors = validateQuestionnaire([
    { id: 0, prompt: "  ", type: "unknown", required: "yes" },
    { id: 2, prompt: "x".repeat(241), type: "text", required: true },
  ]);
  assert.match(errors.join(" "), /unique positive identifier/);
  assert.match(errors.join(" "), /at least 3 characters/);
  assert.match(errors.join(" "), /unsupported answer type/);
  assert.match(errors.join(" "), /whether a response is required/);
  assert.match(errors.join(" "), /must not exceed 240/);
});

test("uses a major version for first publication and increments the minor revision thereafter", () => {
  assert.equal(nextQuestionnaireVersion(null), "1.0");
  assert.equal(nextQuestionnaireVersion("1.0"), "1.1");
  assert.equal(nextQuestionnaireVersion("2.9"), "2.10");
});

test("rejects malformed published version values", () => {
  for (const version of ["", "1", "v1.0", "0.1", "1.-1", "01.0"]) {
    assert.throws(() => nextQuestionnaireVersion(version), /invalid|supported range/);
  }
});

test("moves a question one position without mutating the original array", () => {
  const original = [{ id: 1 }, { id: 2 }, { id: 3 }];
  const moved = moveQuestion(original, 3, -1);
  assert.deepEqual(moved.map((item) => item.id), [1, 3, 2]);
  assert.deepEqual(original.map((item) => item.id), [1, 2, 3]);
});

test("keeps question order unchanged when a move is outside the list", () => {
  const original = [{ id: 1 }, { id: 2 }];
  assert.deepEqual(moveQuestion(original, 1, -1), original);
  assert.deepEqual(moveQuestion(original, 3, 1), original);
});
