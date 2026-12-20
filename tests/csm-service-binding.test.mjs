import test from "node:test";
import assert from "node:assert/strict";
import {
  CSM_DEMO_SERVICE_BINDINGS,
  getCsmDemoServiceBinding,
  getDefaultCsmDemoChannel,
  isCsmDemoChannelAllowed,
} from "../src/lib/csm-service-binding.ts";

test("every public demo service has one unique, complete service binding", () => {
  const ids = CSM_DEMO_SERVICE_BINDINGS.map((service) => service.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(ids.length, 4);
  for (const service of CSM_DEMO_SERVICE_BINDINGS) {
    assert.ok(service.serviceName.length > 0);
    assert.ok(service.office.length > 0);
    assert.ok(service.sampleVersion.length > 0);
    assert.ok(service.channels.length > 0);
  }
});

test("school service mappings use the institution-defined education profile", () => {
  assert.ok(CSM_DEMO_SERVICE_BINDINGS.every((service) => service.profile === "institutional_education"));
});

test("only configured channels are accepted for each service", () => {
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-01", "on_site"), true);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-01", "online"), true);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-03", "on_site"), true);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-03", "online"), false);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-04", "online"), true);
  assert.equal(isCsmDemoChannelAllowed("DEMO-SVC-04", "on_site"), false);
});

test("each service default channel is one of its permitted channels", () => {
  for (const service of CSM_DEMO_SERVICE_BINDINGS) {
    const channel = getDefaultCsmDemoChannel(service.id);
    assert.ok(channel);
    assert.equal(service.channels.includes(channel), true);
  }
});

test("unknown services fail closed and cannot select a channel", () => {
  assert.equal(getCsmDemoServiceBinding("not-a-service"), null);
  assert.equal(getDefaultCsmDemoChannel("not-a-service"), null);
  assert.equal(isCsmDemoChannelAllowed("not-a-service", "online"), false);
});
