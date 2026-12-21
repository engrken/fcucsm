import test from "node:test";
import assert from "node:assert/strict";
import { CSM_DEMO_SERVICE_REGISTER } from "../src/lib/csm-service-register.ts";
import {
  DEFAULT_CSM_DEMO_FILTERS,
  csmDemoCoverageRows,
  csmDemoResponses,
  filterCsmDemoCoverage,
  filterCsmDemoResponses,
} from "../src/lib/csm-demo-data.ts";

function total(rows, field) {
  return rows.reduce((sum, row) => sum + row[field], 0);
}

test("shared demo fixtures reconcile to the CSM administration totals", () => {
  assert.equal(total(csmDemoCoverageRows, "transactions"), 12);
  assert.equal(total(csmDemoCoverageRows, "responses"), 8);
  assert.equal(csmDemoResponses.length, 8);
  assert.equal(total(csmDemoCoverageRows, "responses"), csmDemoResponses.length);
});

test("each channel-level coverage row reconciles to matching answer records", () => {
  for (const coverage of csmDemoCoverageRows) {
    const matching = csmDemoResponses.filter((response) =>
      response.period === coverage.period
      && response.functionalArea === coverage.functionalArea
      && response.office === coverage.office
      && response.serviceRef === coverage.serviceRef
      && response.population === coverage.population
      && response.channel === coverage.channel,
    );
    assert.equal(matching.length, coverage.responses, coverage.id);
    assert.ok(Number.isSafeInteger(coverage.transactions));
    assert.ok(coverage.transactions >= coverage.responses);
    assert.ok(coverage.responses >= 0);
  }
});

test("all-scope filters return every row and response", () => {
  assert.equal(filterCsmDemoCoverage(DEFAULT_CSM_DEMO_FILTERS).length, csmDemoCoverageRows.length);
  assert.equal(filterCsmDemoResponses(DEFAULT_CSM_DEMO_FILTERS).length, 8);
});

test("channel filters use reconciled channel-specific transaction denominators", () => {
  const onSite = filterCsmDemoCoverage({ ...DEFAULT_CSM_DEMO_FILTERS, channel: "on_site" });
  const online = filterCsmDemoCoverage({ ...DEFAULT_CSM_DEMO_FILTERS, channel: "online" });
  assert.equal(total(onSite, "transactions"), 7);
  assert.equal(total(onSite, "responses"), 4);
  assert.equal(filterCsmDemoResponses({ ...DEFAULT_CSM_DEMO_FILTERS, channel: "on_site" }).length, 4);
  assert.equal(total(online, "transactions"), 5);
  assert.equal(total(online, "responses"), 4);
  assert.equal(filterCsmDemoResponses({ ...DEFAULT_CSM_DEMO_FILTERS, channel: "online" }).length, 4);
});

test("functional-area, office, service, population, and period filters compose", () => {
  const filters = {
    period: "FY 2026",
    functionalArea: "Administration",
    office: "Registrar’s Office",
    serviceRef: "DEMO-SVC-01",
    population: "External",
    channel: "online",
  };
  const coverage = filterCsmDemoCoverage(filters);
  const responses = filterCsmDemoResponses(filters);
  assert.equal(total(coverage, "transactions"), 2);
  assert.equal(total(coverage, "responses"), 1);
  assert.deepEqual(responses.map((response) => response.id), ["DEMO-003"]);
});

test("functional-area filters isolate finance, library, and digital service scopes", () => {
  const finance = { ...DEFAULT_CSM_DEMO_FILTERS, functionalArea: "Finance & Auxiliary Services" };
  const library = { ...DEFAULT_CSM_DEMO_FILTERS, functionalArea: "Library & Learning Resources" };
  const ict = { ...DEFAULT_CSM_DEMO_FILTERS, functionalArea: "ICT & Digital Services" };
  assert.equal(total(filterCsmDemoCoverage(finance), "transactions"), 3);
  assert.equal(filterCsmDemoResponses(finance).length, 2);
  assert.equal(total(filterCsmDemoCoverage(library), "transactions"), 2);
  assert.equal(filterCsmDemoResponses(library).length, 1);
  assert.equal(total(filterCsmDemoCoverage(ict), "transactions"), 2);
  assert.equal(filterCsmDemoResponses(ict).length, 2);
});

test("internal population filter remains isolated from external services", () => {
  const filters = { ...DEFAULT_CSM_DEMO_FILTERS, population: "Internal" };
  assert.equal(total(filterCsmDemoCoverage(filters), "transactions"), 2);
  assert.equal(filterCsmDemoResponses(filters).length, 2);
});

test("impossible filter combinations return an empty scope without leaking rows", () => {
  const filters = {
    ...DEFAULT_CSM_DEMO_FILTERS,
    office: "Registrar’s Office",
    serviceRef: "DEMO-SVC-04",
  };
  assert.equal(filterCsmDemoCoverage(filters).length, 0);
  assert.equal(filterCsmDemoResponses(filters).length, 0);
});

test("all coverage and response records reference existing canonical services", () => {
  const known = new Set(CSM_DEMO_SERVICE_REGISTER.map((service) => service.code));
  for (const row of [...csmDemoCoverageRows, ...csmDemoResponses]) {
    assert.ok(known.has(row.serviceRef), row.id + " references an unknown service");
  }
  assert.equal(new Set(csmDemoCoverageRows.map((row) => row.serviceRef)).size, 4);
});

test("service filters use canonical references rather than display-name strings", () => {
  const filters = { ...DEFAULT_CSM_DEMO_FILTERS, serviceRef: "DEMO-SVC-01" };
  assert.deepEqual(filterCsmDemoResponses(filters).map((row) => row.id), ["DEMO-001", "DEMO-002", "DEMO-003"]);
  assert.equal(total(filterCsmDemoCoverage(filters), "transactions"), 5);
});
