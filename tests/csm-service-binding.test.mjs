import test from "node:test";
import assert from "node:assert/strict";
import { CSM_DEMO_SERVICE_BINDINGS, getCsmDemoQuestionnaireVersionId, isCsmDemoChannelAllowed } from "../src/lib/csm-service-binding.ts";
test("each allowed service channel resolves to an immutable sample version ID", () => {
  for (const service of CSM_DEMO_SERVICE_BINDINGS) for (const channel of service.channels) assert.ok(getCsmDemoQuestionnaireVersionId(service.id, channel));
});
test("disallowed channels and unknown services cannot resolve a version", () => {
  assert.equal(getCsmDemoQuestionnaireVersionId("DEMO-SVC-03", "online"), null);
  assert.equal(getCsmDemoQuestionnaireVersionId("unknown", "on_site"), null);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-04", "on_site"), false);
});
