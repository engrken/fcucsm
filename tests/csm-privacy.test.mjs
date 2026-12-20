import test from "node:test";
import assert from "node:assert/strict";
import { CSM_MINIMUM_REPORT_GROUP_SIZE, shouldSuppressCsmReport } from "../src/lib/csm-privacy.ts";
test("uses a documented small-group default", () => assert.equal(CSM_MINIMUM_REPORT_GROUP_SIZE, 5));
test("suppresses non-empty groups below the minimum", () => { for (const n of [1,2,3,4]) assert.equal(shouldSuppressCsmReport(n), true); });
test("does not suppress groups at or above the minimum", () => { for (const n of [5,6,10,100]) assert.equal(shouldSuppressCsmReport(n), false); });
test("does not treat an empty group as a disclosed result", () => assert.equal(shouldSuppressCsmReport(0), false));
test("fails closed for invalid counts or thresholds", () => {
  assert.equal(shouldSuppressCsmReport(-1), true);
  assert.equal(shouldSuppressCsmReport(2.5), true);
  assert.equal(shouldSuppressCsmReport(Number.MAX_SAFE_INTEGER + 1), true);
  assert.equal(shouldSuppressCsmReport(10, 1), true);
  assert.equal(shouldSuppressCsmReport(10, 2.5), true);
});
