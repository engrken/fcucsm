import test from "node:test";
import assert from "node:assert/strict";
import {
  CSM_DEMO_SERVICE_REGISTER,
  createCsmDemoService,
  nextCsmDemoServiceCode,
  validateCsmDemoServiceDraft,
} from "../src/lib/csm-service-register.ts";

const draft = {
  name: "Student advising appointment",
  functionalArea: "Academic Affairs",
  unit: "College of Engineering",
  category: "Academic support",
};

test("the shared service register has unique stable references and explicit questionnaire eligibility", () => {
  const codes = CSM_DEMO_SERVICE_REGISTER.map((service) => service.code);
  assert.equal(new Set(codes).size, codes.length);
  assert.equal(CSM_DEMO_SERVICE_REGISTER.filter((service) => service.questionnaireBinding).length, 4);
  assert.deepEqual(CSM_DEMO_SERVICE_REGISTER.find((service) => service.code === "DEMO-SVC-03")?.questionnaireBinding?.channels, ["on_site"]);
  assert.deepEqual(CSM_DEMO_SERVICE_REGISTER.find((service) => service.code === "DEMO-SVC-04")?.questionnaireBinding?.channels, ["online"]);
});

test("new catalogue services are created as draft and are not silently questionnaire-enabled", () => {
  assert.deepEqual(validateCsmDemoServiceDraft(draft, CSM_DEMO_SERVICE_REGISTER), []);
  const service = createCsmDemoService(draft, 5, CSM_DEMO_SERVICE_REGISTER);
  assert.equal(service?.code, "DEMO-SVC-05");
  assert.equal(service?.status, "Draft");
  assert.equal(service?.questionnaireBinding, null);
  assert.equal(nextCsmDemoServiceCode([...CSM_DEMO_SERVICE_REGISTER, service]), "DEMO-SVC-06");
});

test("rejects incomplete and duplicate service entries", () => {
  assert.ok(validateCsmDemoServiceDraft({ ...draft, name: "  " }).some((error) => error.includes("service name")));
  assert.ok(validateCsmDemoServiceDraft({ ...draft, name: "request FOR academic records" }, CSM_DEMO_SERVICE_REGISTER).some((error) => error.includes("already exists")));
  assert.equal(createCsmDemoService(draft, 0), null);
});
