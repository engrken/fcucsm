import test from "node:test";
import assert from "node:assert/strict";
import { getDashboardAnalytics, formatPercent, formatRating } from "../src/lib/dashboard-analytics.ts";

test("six-month aggregate reconciles responses, invitations, satisfaction, and rating", () => {
  const result = getDashboardAnalytics("six-months", "all");
  assert.equal(result.totals.responses, 210);
  assert.equal(result.totals.invitations, 292);
  assert.equal(result.totals.satisfiedResponses, 178);
  assert.equal(result.totals.ratingDistribution.reduce((sum, count) => sum + count, 0), 210);
  assert.equal(result.averageRating.toFixed(2), "4.42");
  assert.equal(result.satisfactionRate.toFixed(1), "84.8");
  assert.equal(result.responseRate.toFixed(1), "71.9");
});

test("period filter scopes the monthly trend and aggregated totals", () => {
  const month = getDashboardAnalytics("month", "all");
  const quarter = getDashboardAnalytics("quarter", "all");
  assert.equal(month.totals.responses, 43);
  assert.equal(month.trend.length, 1);
  assert.equal(quarter.totals.responses, 122);
  assert.equal(quarter.trend.length, 3);
  assert.equal(quarter.periodLabel, "October–December 2026");
});

test("service filter returns only the selected service", () => {
  const result = getDashboardAnalytics("six-months", "client-inquiry");
  assert.equal(result.totals.responses, 86);
  assert.equal(result.totals.invitations, 118);
  assert.equal(result.serviceBreakdown.length, 1);
  assert.equal(result.serviceBreakdown[0].name, "Client Inquiry & Assistance");
  assert.equal(result.averageRating.toFixed(2), "4.50");
});

test("service breakdown reconciles with the all-service aggregate", () => {
  const result = getDashboardAnalytics("six-months", "all");
  assert.equal(result.serviceBreakdown.reduce((sum, item) => sum + item.responses, 0), result.totals.responses);
  assert.equal(result.serviceBreakdown.reduce((sum, item) => sum + item.invitations, 0), result.totals.invitations);
});

test("empty analytics return safe zero rates without division errors", () => {
  const result = getDashboardAnalytics("six-months", "all", []);
  assert.equal(result.totals.responses, 0);
  assert.equal(result.averageRating, 0);
  assert.equal(result.responseRate, 0);
  assert.equal(result.satisfactionRate, 0);
  assert.equal(result.trend.length, 0);
});

test("formats rates and ratings consistently", () => {
  assert.equal(formatPercent(71.92), "71.9%");
  assert.equal(formatRating(4.416), "4.42");
});
