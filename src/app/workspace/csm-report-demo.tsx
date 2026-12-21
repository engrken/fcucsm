"use client";

import { useMemo, useState } from "react";
import { useDemoServiceRegister } from "./demo-service-register-context";
import {
  calculateCsmResponseRate,
  calculateCsmScores,
  getCsmInstrument,
  interpretCsmPercentage,
} from "@/lib/csm-model";
import { shouldSuppressCsmReport, CSM_MINIMUM_REPORT_GROUP_SIZE } from "@/lib/csm-privacy";
import {
  ALL_CSM_DEMO_FILTER,
  csmDemoCoverageRows,
  DEFAULT_CSM_DEMO_FILTERS,
  filterCsmDemoCoverage,
  filterCsmDemoResponses,
  type CsmDemoFilters,
} from "@/lib/csm-demo-data";

const uniqueSorted = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));
const periods = uniqueSorted(csmDemoCoverageRows.map((row) => row.period));
const functionalAreas = uniqueSorted(csmDemoCoverageRows.map((row) => row.functionalArea));
const offices = uniqueSorted(csmDemoCoverageRows.map((row) => row.office));
const serviceRefs = uniqueSorted(csmDemoCoverageRows.map((row) => row.serviceRef));

function channelLabel(channel: string) {
  return channel === "online" ? "Online / digital" : "On-site / face-to-face";
}

function protectedCount(value: number): string {
  return value < CSM_MINIMUM_REPORT_GROUP_SIZE ? "Withheld" : value.toLocaleString();
}

function filterDescription(value: string, allLabel: string): string {
  return value === ALL_CSM_DEMO_FILTER ? allLabel : value;
}


type CsmReportAnswerState = 1 | 2 | 3 | 4 | 5 | "NA" | "INVALID" | "UNANSWERED";
type CsmReportQuestion = ReturnType<typeof getCsmInstrument>["questions"][number];
type CsmReportResponse = ReturnType<typeof filterCsmDemoResponses>[number];

function classifyReportAnswer(value: unknown): CsmReportAnswerState {
  if (value === null || value === undefined || value === "") return "UNANSWERED";
  if (Array.isArray(value)) {
    if (value.length === 0) return "UNANSWERED";
    if (value.length > 1) return "INVALID";
    return classifyReportAnswer(value[0]);
  }
  if (value === "NA") return "NA";
  if (value === 1 || value === 2 || value === 3 || value === 4 || value === 5) return value;
  return "INVALID";
}

function calculateItemAnalysis(responses: readonly CsmReportResponse[], questions: readonly CsmReportQuestion[]) {
  return questions.map((question) => {
    let valid = 0;
    let positive = 0;
    let notApplicable = 0;
    let invalid = 0;
    let unanswered = 0;

    for (const response of responses) {
      const answer = classifyReportAnswer(response.answers[question.id]);
      if (answer === "NA") notApplicable += 1;
      else if (answer === "INVALID") invalid += 1;
      else if (answer === "UNANSWERED") unanswered += 1;
      else {
        valid += 1;
        if (answer === 4 || answer === 5) positive += 1;
      }
    }

    return {
      question,
      valid,
      positive,
      notApplicable,
      invalid,
      unanswered,
      percentage: valid > 0 ? (positive / valid) * 100 : null,
    };
  });
}

/**
 * Hide the whole service table if any row would expose a small response group.
 * Whole-table suppression also prevents complementary disclosure by subtracting
 * visible rows from an otherwise visible overall total.
 */
function canDisplayCoverageBreakdown(
  coverageRows: ReturnType<typeof filterCsmDemoCoverage>,
  responseRows: readonly CsmReportResponse[],
): boolean {
  if (!coverageRows.length) return false;
  return coverageRows.every((row) => {
    const count = responseRows.filter((response) =>
      response.period === row.period &&
      response.functionalArea === row.functionalArea &&
      response.office === row.office &&
      response.serviceRef === row.serviceRef &&
      response.population === row.population &&
      response.channel === row.channel,
    ).length;
    return count >= CSM_MINIMUM_REPORT_GROUP_SIZE;
  });
}

export default function CsmReportDemo() {
  const { services } = useDemoServiceRegister();
  const [filters, setFilters] = useState<CsmDemoFilters>(() => ({ ...DEFAULT_CSM_DEMO_FILTERS }));
  const coverage = useMemo(() => filterCsmDemoCoverage(filters), [filters]);
  const responses = useMemo(() => filterCsmDemoResponses(filters), [filters]);
  const suppressed = shouldSuppressCsmReport(responses.length);
  const scores = useMemo(() => calculateCsmScores(responses.map((response) => response.answers)), [responses]);
  const totals = useMemo(() => coverage.reduce((sum, row) => ({
    transactions: sum.transactions + row.transactions,
    reportedResponses: sum.reportedResponses + row.responses,
  }), { transactions: 0, reportedResponses: 0 }), [coverage]);
  const responseRate = calculateCsmResponseRate(totals.transactions, responses.length);
  const responseMismatch = totals.reportedResponses !== responses.length;
  const dimensions = getCsmInstrument("institutional_education", "on_site").questions;
  const itemAnalysis = useMemo(() => calculateItemAnalysis(responses, dimensions), [responses, dimensions]);
  const coverageBreakdownAvailable = useMemo(
    () => canDisplayCoverageBreakdown(coverage, responses),
    [coverage, responses],
  );
  const reportableDimensions = itemAnalysis
    .filter((item) => item.question.id !== "sqd0" && item.valid >= CSM_MINIMUM_REPORT_GROUP_SIZE && item.percentage !== null)
    .slice()
    .sort((a, b) => (b.percentage ?? -1) - (a.percentage ?? -1));
  const strongestDimension = reportableDimensions[0] ?? null;
  const lowestDimension = reportableDimensions.at(-1) ?? null;
  const reportScope = [
    ["Period", filterDescription(filters.period, "All available periods")],
    ["Functional area", filterDescription(filters.functionalArea, "All functional areas")],
    ["Accountable unit", filterDescription(filters.office, "All organizational units")],
    ["Service", filters.serviceRef === ALL_CSM_DEMO_FILTER ? "All services" : services.find((service) => service.code === filters.serviceRef)?.name ?? filters.serviceRef],
    ["Client population", filterDescription(filters.population, "All populations")],
    ["Collection channel", filterDescription(filters.channel, "All channels")],
  ] as const;

  function updateFilter(key: keyof CsmDemoFilters, value: string) {
    setFilters((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="csm-report">
      <div className="csm-demo-boundary">
        <strong>CSM REPORT PREVIEW</strong>
        <span>Eight synthetic responses in the base dataset, linked to the service-coverage register. Filters update the answer set and its matching completed-transaction denominator together.</span>
      </div>

      <article className="demo-panel csm-report-filter-panel">
        <div className="demo-panel-heading">
          <div><h2>Report scope</h2><p>Filter the same synthetic records used by the feedback register and administration preview.</p></div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            <button className="demo-button" type="button" onClick={() => setFilters({ ...DEFAULT_CSM_DEMO_FILTERS })}>Reset filters</button>
            <button className="demo-button demo-button-primary" type="button" onClick={() => window.print()} disabled={suppressed || responses.length === 0}>Print / Save as PDF</button>
          </div>
        </div>
        <div className="csm-report-filters">
          <label><span>Measurement period</span><select value={filters.period} onChange={(event) => updateFilter("period", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All periods</option>{periods.map((period) => <option key={period}>{period}</option>)}</select></label>
          <label><span>Functional area</span><select value={filters.functionalArea} onChange={(event) => updateFilter("functionalArea", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All functional areas</option>{functionalAreas.map((area) => <option key={area}>{area}</option>)}</select></label>
          <label><span>Accountable organizational unit</span><select value={filters.office} onChange={(event) => updateFilter("office", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All offices</option>{offices.map((office) => <option key={office}>{office}</option>)}</select></label>
          <label><span>Service</span><select value={filters.serviceRef} onChange={(event) => updateFilter("serviceRef", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All services</option>{serviceRefs.map((serviceRef) => { const service = services.find((item) => item.code === serviceRef); return <option key={serviceRef} value={serviceRef}>{service?.name ?? serviceRef}</option>; })}</select></label>
          <label><span>Client population</span><select value={filters.population} onChange={(event) => updateFilter("population", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All populations</option><option value="External">External</option><option value="Internal">Internal</option></select></label>
          <label><span>Collection channel</span><select value={filters.channel} onChange={(event) => updateFilter("channel", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All channels</option><option value="on_site">On-site / face-to-face</option><option value="online">Online / digital</option></select></label>
        </div>
        <p className="csm-report-scope-note">{suppressed ? `Results hidden: the selected group is below the ${CSM_MINIMUM_REPORT_GROUP_SIZE}-response privacy threshold.` : responses.length ? `Current scope: ${responses.length} response records across ${coverage.length} matching service/channel coverage rows.` : "No response records match the selected scope."}</p>
      </article>

      {responseMismatch && !suppressed ? <p className="csm-report-mismatch" role="alert">The coverage register reports {totals.reportedResponses} responses, but {responses.length} matching response records are available. The response rate below uses the actual filtered response records; reconcile the source totals before operational reporting.</p> : null}

      {suppressed ? (
        <article className="demo-panel csm-report-privacy-suppression" role="status">
          <strong>Aggregate results withheld to protect respondent privacy</strong>
          <p>This filter produces fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} response records. Satisfaction scores, response counts, and service-level breakdowns are hidden for this small group. Broaden the reporting scope or use an institution-approved threshold before operational reporting.</p>
        </article>
      ) : (
      <>
      <div className="csm-report-kpis">
        <article><span>Completed transactions</span><strong>{totals.transactions.toLocaleString()}</strong><small>Filtered service-coverage denominator</small></article>
        <article><span>CSM responses</span><strong>{responses.length.toLocaleString()}</strong><small>{totals.reportedResponses.toLocaleString()} reported in coverage register</small></article>
        <article><span>Response rate</span><strong>{responseRate === null ? "—" : responseRate.toFixed(1) + "%"}</strong><small>Filtered responses ÷ completed transactions</small></article>
        <article><span>Combined SQD1–SQD8</span><strong>{scores.overallPercentage === null ? "—" : scores.overallPercentage.toFixed(1) + "%"}</strong><small>{scores.overallInterpretation ?? "No valid score"}</small></article>
      </div>

      <div className="csm-report-highlight-grid">
        <article className="demo-panel csm-report-highlight">
          <div className="demo-panel-heading"><div><h2>SQD0 · Overall satisfaction</h2><p>Reported independently</p></div></div>
          <strong>{scores.sqd0.percentage === null ? "—" : scores.sqd0.percentage.toFixed(1) + "%"}</strong>
          <span>{scores.sqd0.interpretation ?? "No valid score"}</span>
          <small>{protectedCount(scores.sqd0.positive)} positive · {protectedCount(scores.sqd0.valid)} valid · {protectedCount(scores.sqd0.notApplicable)} N/A · {protectedCount(scores.sqd0.invalid)} invalid</small>
        </article>
        <article className="demo-panel csm-report-highlight">
          <div className="demo-panel-heading"><div><h2>SQD1–SQD8 · Combined</h2><p>Pooled positive responses ÷ valid answers</p></div></div>
          <strong>{scores.overallPercentage === null ? "—" : scores.overallPercentage.toFixed(1) + "%"}</strong>
          <span>{scores.overallInterpretation ?? "No valid score"}</span>
          <small>{protectedCount(scores.overallPositive)} positive · {protectedCount(scores.overallValid)} valid · {protectedCount(scores.overallNotApplicable)} N/A · {protectedCount(scores.overallInvalid)} invalid · {protectedCount(scores.overallUnanswered)} unanswered</small>
        </article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Service coverage in current scope</h2><p>Completed transactions and actual sample responses by office, service, and channel</p></div><span className="demo-count">{coverage.length} rows</span></div>
        {coverage.length ? (
          coverageBreakdownAvailable ? (
          <div className="demo-table-wrap">
            <table className="demo-table csm-report-coverage-table">
              <thead><tr><th>Functional area</th><th>Accountable unit</th><th>Service</th><th>Population</th><th>Channel</th><th>Transactions</th><th>Responses</th><th>Response rate</th></tr></thead>
              <tbody>{coverage.map((row) => {
                const matchingResponses = responses.filter((response) => response.period === row.period && response.functionalArea === row.functionalArea && response.office === row.office && response.serviceRef === row.serviceRef && response.population === row.population && response.channel === row.channel).length;
                const rate = calculateCsmResponseRate(row.transactions, matchingResponses);
                return <tr key={row.id}>
                  <td>{row.functionalArea}</td>
                  <td>{row.office}</td>
                  <td>{services.find((service) => service.code === row.serviceRef)?.name ?? row.serviceRef}</td>
                  <td>{row.population}</td>
                  <td>{channelLabel(row.channel)}</td>
                  <td>{row.transactions.toLocaleString()}</td>
                  <td>{matchingResponses.toLocaleString()}</td>
                  <td><strong>{rate === null ? "—" : rate.toFixed(1) + "%"}</strong></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          ) : (
            <p className="demo-note">
              Service-level figures are withheld because at least one functional-area, organizational-unit, service, population, or channel group has fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} responses. The entire breakdown is hidden to prevent small-group and complementary disclosure. Broaden the filters or report when every displayed group meets the minimum.
            </p>
          )
        ) : <p className="demo-note">No service coverage matches the selected filters.</p>}
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading">
          <div><h2>Executive evaluation infographic</h2><p>Question-level results for SQD0–SQD8, based on the same filtered response records</p></div>
          <span className="demo-count">9 items</span>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 9, marginBottom: 14 }}>
          <div style={{ padding: 13, border: "1px solid #e5eaf0", borderRadius: 8, background: "#fafbfc" }}>
            <small style={{ display: "block", color: "#8795a3", fontSize: 8 }}>Highest reported dimension</small>
            <strong style={{ display: "block", marginTop: 5, color: "#244d70", fontSize: 17 }}>{strongestDimension ? strongestDimension.question.code : "—"}</strong>
            <span style={{ color: "#71869a", fontSize: 9 }}>{strongestDimension?.percentage === null || !strongestDimension ? "Not reportable in this scope" : strongestDimension.percentage.toFixed(1) + "% positive"}</span>
          </div>
          <div style={{ padding: 13, border: "1px solid #e5eaf0", borderRadius: 8, background: "#fafbfc" }}>
            <small style={{ display: "block", color: "#8795a3", fontSize: 8 }}>Lowest reported dimension</small>
            <strong style={{ display: "block", marginTop: 5, color: "#244d70", fontSize: 17 }}>{lowestDimension ? lowestDimension.question.code : "—"}</strong>
            <span style={{ color: "#71869a", fontSize: 9 }}>{lowestDimension?.percentage === null || !lowestDimension ? "Not reportable in this scope" : lowestDimension.percentage.toFixed(1) + "% positive"}</span>
          </div>
          <div style={{ padding: 13, border: "1px solid #e5eaf0", borderRadius: 8, background: "#fafbfc" }}>
            <small style={{ display: "block", color: "#8795a3", fontSize: 8 }}>Items meeting report threshold</small>
            <strong style={{ display: "block", marginTop: 5, color: "#244d70", fontSize: 17 }}>{itemAnalysis.filter((item) => item.valid >= CSM_MINIMUM_REPORT_GROUP_SIZE).length}/9</strong>
            <span style={{ color: "#71869a", fontSize: 9 }}>At least {CSM_MINIMUM_REPORT_GROUP_SIZE} valid answers per item</span>
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(245px, 1fr))", gap: 10 }}>
          {itemAnalysis.map((item) => {
            const reportable = item.valid >= CSM_MINIMUM_REPORT_GROUP_SIZE && item.percentage !== null;
            const excluded = item.notApplicable + item.invalid + item.unanswered;
            const excludedLabel = excluded < CSM_MINIMUM_REPORT_GROUP_SIZE ? "Withheld" : excluded.toLocaleString();
            const positiveLabel = item.positive < CSM_MINIMUM_REPORT_GROUP_SIZE ? "Positive count withheld" : item.positive + "/" + item.valid + " positive";
            return (
              <section key={item.question.id} style={{ minWidth: 0, display: "grid", gap: 8, padding: 12, border: "1px solid #e8edf2", borderRadius: 8, background: "#fff" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                  <strong style={{ color: "#92783e", fontSize: 9 }}>{item.question.code}</strong>
                  <span style={{ color: "#8795a3", fontSize: 8 }}>{item.question.dimension}</span>
                </div>
                <p style={{ minHeight: 52, margin: 0, color: "#536c83", fontSize: 9, lineHeight: 1.55 }}>{item.question.statement}</p>
                {reportable ? (
                  <>
                    <div role="img" aria-label={item.question.code + " positive response rate " + item.percentage?.toFixed(1) + " percent"} style={{ height: 9, overflow: "hidden", borderRadius: 99, background: "#eff3f6" }}>
                      <i style={{ display: "block", width: (item.percentage ?? 0) + "%", height: "100%", borderRadius: 99, background: "#6f8c9d" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
                      <strong style={{ color: "#244d70", fontSize: 16, fontVariantNumeric: "tabular-nums" }}>{item.percentage?.toFixed(1)}%</strong>
                      <small style={{ color: "#8795a3", fontSize: 8, textAlign: "right" }}>{positiveLabel}</small>
                    </div>
                    <small style={{ color: "#98a4af", fontSize: 8 }}>Valid: {item.valid} · Excluded: {excludedLabel}</small>
                  </>
                ) : (
                  <p style={{ margin: 0, padding: 9, borderRadius: 6, background: "#fbf8ef", color: "#806d43", fontSize: 8, lineHeight: 1.5 }}>
                    Result withheld: fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} valid answers for this item.
                  </p>
                )}
              </section>
            );
          })}
        </div>
        <p className="demo-note" style={{ marginTop: 12 }}>
          Positive responses are Agree and Strongly Agree. Each item uses its valid numeric answers as the denominator; N/A, invalid multi-marks, and unanswered items are excluded. Small item counts are withheld. The highest and lowest results are descriptive signals, not causal findings. This infographic uses synthetic demonstration data only.
        </p>
      </article>

      <article className="demo-panel csm-report-method">
        <div className="demo-panel-heading"><div><h2>Method and interpretation</h2><p>Applied to the filtered synthetic sample only</p></div></div>
        <ul>
          <li>Agree and Strongly Agree count as positive responses.</li>
          <li>Each SQD percentage uses valid numeric responses for that item.</li>
          <li>The combined overall result pools SQD1–SQD8 positive responses and valid answers; it is not the average of the eight dimension percentages.</li>
          <li>N/A is excluded. Multiple marks are invalid. Unanswered items are reported separately.</li>
          <li>Response rates use the matching channel-level completed-transaction denominator and actual response records.</li>
          <li>Results for groups below {CSM_MINIMUM_REPORT_GROUP_SIZE} responses are suppressed by this demonstration privacy safeguard. The threshold is configurable and requires institutional approval before live use.</li>
          <li>The demonstration scoring engine currently uses these interpretation bands: Poor below 60%; Fair 60–79.9%; Satisfactory 80–94.9%; Outstanding 95–100%. Confirm the adopting organization’s approved interpretation policy before operational reporting.</li>
        </ul>
      </article>

      {!suppressed ? (
        <article className="csm-report-print-only" aria-hidden="true">
          <header className="csm-print-header">
            <p className="csm-print-brand">CSM PORTAL · CLIENT SATISFACTION MEASUREMENT</p>
            <h1>CSM Evaluation Report</h1>
            <p className="csm-print-subtitle">Executive evaluation and service quality results</p>
            <div className="csm-print-status">SYNTHETIC DEMONSTRATION REPORT · NOT FOR OFFICIAL OR OPERATIONAL USE</div>
          </header>

          <section className="csm-print-section">
            <h2>1. Report profile and scope</h2>
            <div className="csm-print-meta-grid">
              <div><span>Organization</span><strong>Demo Organization</strong></div>
              <div><span>Measurement period</span><strong>{filterDescription(filters.period, "All available periods")}</strong></div>
              <div><span>Report type</span><strong>Client satisfaction evaluation</strong></div>
              <div><span>Instrument</span><strong>Institutional CSM — Education</strong></div>
            </div>
            <table className="csm-print-scope-table">
              <tbody>{reportScope.map(([label, value]) => <tr key={label}><th>{label}</th><td>{value}</td></tr>)}</tbody>
            </table>
          </section>

          <section className="csm-print-section">
            <h2>2. Executive summary</h2>
            <p>
              This evaluation summarizes {responses.length.toLocaleString()} synthetic feedback records for the selected reporting scope. The matching coverage register contains {totals.transactions.toLocaleString()} completed transactions.
              {responseRate === null ? " A response rate is not available because the filtered coverage denominator is zero or inconsistent." : ` The calculated feedback response rate is ${responseRate.toFixed(1)}%.`}
              {scores.overallPercentage === null ? " A combined SQD1–SQD8 score is not available for this scope." : ` The pooled SQD1–SQD8 positive-response result is ${scores.overallPercentage.toFixed(1)}% (${scores.overallInterpretation ?? "unclassified"} under the current demonstration bands).`}
            </p>
            <div className="csm-print-kpis">
              <div><span>Completed transactions</span><strong>{totals.transactions.toLocaleString()}</strong></div>
              <div><span>Feedback responses</span><strong>{responses.length.toLocaleString()}</strong></div>
              <div><span>Response rate</span><strong>{responseRate === null ? "—" : responseRate.toFixed(1) + "%"}</strong></div>
              <div><span>Combined SQD1–SQD8</span><strong>{scores.overallPercentage === null ? "—" : scores.overallPercentage.toFixed(1) + "%"}</strong></div>
            </div>
          </section>

          <section className="csm-print-section">
            <h2>3. Overall satisfaction and service quality dimensions</h2>
            <table className="csm-print-table">
              <thead><tr><th>Code</th><th>Dimension</th><th>Positive response rate</th><th>Valid answers</th><th>Interpretation</th></tr></thead>
              <tbody>
                {itemAnalysis.map((item) => {
                  const reportable = item.valid >= CSM_MINIMUM_REPORT_GROUP_SIZE && item.percentage !== null;
                  return (
                    <tr key={item.question.id}>
                      <td>{item.question.code}</td>
                      <td>{item.question.dimension}</td>
                      <td>{reportable ? item.percentage?.toFixed(1) + "%" : "Withheld"}</td>
                      <td>{reportable ? item.valid.toLocaleString() : "Withheld"}</td>
                      <td>{reportable ? interpretCsmPercentage(item.percentage) ?? "—" : "Below privacy threshold"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <p className="csm-print-note">SQD0 is reported separately. SQD1–SQD8 are calculated individually; the combined result pools positive answers and valid answers across those eight dimensions. Per-item results are withheld when fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} valid answers are available.</p>
          </section>

          <section className="csm-print-section">
            <h2>4. Service coverage and response participation</h2>
            {coverageBreakdownAvailable ? (
              <table className="csm-print-table">
                <thead><tr><th>Functional area</th><th>Accountable unit</th><th>Service</th><th>Population</th><th>Channel</th><th>Transactions</th><th>Responses</th><th>Rate</th></tr></thead>
                <tbody>{coverage.map((row) => {
                  const count = responses.filter((response) =>
                    response.period === row.period &&
                    response.functionalArea === row.functionalArea &&
                    response.office === row.office &&
                    response.serviceRef === row.serviceRef &&
                    response.population === row.population &&
                    response.channel === row.channel,
                  ).length;
                  const rate = calculateCsmResponseRate(row.transactions, count);
                  return <tr key={row.id}>
                    <td>{row.functionalArea}</td><td>{row.office}</td><td>{services.find((service) => service.code === row.serviceRef)?.name ?? row.serviceRef}</td><td>{row.population}</td>
                    <td>{channelLabel(row.channel)}</td><td>{row.transactions}</td><td>{count}</td>
                    <td>{rate === null ? "—" : rate.toFixed(1) + "%"}</td>
                  </tr>;
                })}</tbody>
              </table>
            ) : (
              <p>Service-level figures are withheld because at least one displayed subgroup has fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} responses. The full breakdown is omitted to reduce direct and complementary disclosure.</p>
            )}
          </section>

          <section className="csm-print-section">
            <h2>5. Evaluation findings and management considerations</h2>
            {strongestDimension && lowestDimension ? (
              <ul>
                <li>The strongest reportable dimension in this filtered sample is {strongestDimension.question.code} — {strongestDimension.question.dimension} ({strongestDimension.percentage?.toFixed(1)}% positive).</li>
                <li>The lowest reportable dimension in this filtered sample is {lowestDimension.question.code} — {lowestDimension.question.dimension} ({lowestDimension.percentage?.toFixed(1)}% positive).</li>
                <li>Management should review the underlying service process, client-facing instructions, and available evidence before determining the cause of any lower-rated dimension.</li>
              </ul>
            ) : (
              <p>There are not enough reportable item-level results in the selected scope to identify relative strengths or improvement priorities. Broaden the reporting period or collect more responses before drawing dimension-level conclusions.</p>
            )}
            <p>These are descriptive results from synthetic records. They do not establish causation, staff performance, regulatory compliance, or service effectiveness outside the selected demonstration dataset.</p>
          </section>

          <section className="csm-print-section">
            <h2>6. Methodology, limitations, and privacy</h2>
            <ul>
              <li>Positive responses are Agree (4) and Strongly Agree (5); each dimension percentage uses its valid numeric responses as the denominator.</li>
              <li>N/A is excluded from valid answers. Multiple marks are invalid. Unanswered answers are tracked separately.</li>
              <li>The response rate is actual filtered response records divided by the matching completed-transaction denominator. Coverage totals must be reconciled before operational use.</li>
              <li>Small groups below {CSM_MINIMUM_REPORT_GROUP_SIZE} responses are suppressed. This is a configurable demonstration safeguard, not a legal threshold; the adopting organization must approve its disclosure-control policy.</li>
              <li>Current interpretation bands are Poor below 60%, Fair 60–79.9%, Satisfactory 80–94.9%, and Outstanding 95–100%. Confirm the governing instrument and approved policy before use.</li>
              <li>This portal currently uses synthetic, non-persistent sample data. It is not connected to live response collection or institutional records.</li>
            </ul>
          </section>

          <section className="csm-print-section">
            <h2>7. Review and approval</h2>
            <div className="csm-print-signatures">
              <div><span>Prepared by</span><strong>CSM Portal demonstration</strong></div>
              <div><span>Reviewed by</span><strong>________________________________</strong></div>
              <div><span>Approved by</span><strong>________________________________</strong></div>
              <div><span>Date</span><strong>________________________________</strong></div>
            </div>
          </section>
          <footer className="csm-print-footer">CSM Portal · Client Satisfaction Measurement · Demonstration report only</footer>
        </article>
      ) : null}
<style jsx global>{`
.csm-report-print-only { display: none; }
@media print {
  @page { size: A4; margin: 13mm; }
  html, body { background: #fff !important; }
  body * { visibility: hidden !important; }
  .csm-report-print-only, .csm-report-print-only * { visibility: visible !important; }
  .csm-report-print-only { display: block !important; position: absolute !important; left: 0 !important; top: 0 !important; width: 100% !important; margin: 0 !important; padding: 0 !important; color: #263b4d !important; background: #fff !important; font: 10pt/1.5 Arial, sans-serif !important; }
  .csm-print-header { margin-bottom: 20px; padding-bottom: 14px; border-bottom: 2px solid #244d70; }
  .csm-print-brand { margin: 0 0 7px; color: #92783e !important; font-size: 8pt; font-weight: 700; letter-spacing: .1em; }
  .csm-print-header h1 { margin: 0; color: #244d70 !important; font: 24pt Georgia, serif; }
  .csm-print-subtitle { margin: 5px 0 10px; color: #71869a !important; font-size: 11pt; }
  .csm-print-status { display: inline-block; padding: 5px 8px; border: 1px solid #e0d4b5; color: #806d43 !important; font-size: 7pt; font-weight: 700; }
  .csm-print-section { margin: 0 0 16px; break-inside: avoid-page; }
  .csm-print-section h2 { margin: 0 0 8px; padding-bottom: 5px; border-bottom: 1px solid #dce4eb; color: #31546f !important; font: 15pt Georgia, serif; }
  .csm-print-section p, .csm-print-section li { color: #52697d !important; font-size: 8.5pt; line-height: 1.5; }
  .csm-print-section ul { margin: 6px 0; padding-left: 18px; }
  .csm-print-meta-grid, .csm-print-kpis, .csm-print-signatures { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; margin: 8px 0; }
  .csm-print-meta-grid > div, .csm-print-kpis > div, .csm-print-signatures > div { display: grid; gap: 3px; padding: 8px; border: 1px solid #e1e7ec; break-inside: avoid; }
  .csm-print-meta-grid span, .csm-print-kpis span, .csm-print-signatures span { color: #7c8e9e !important; font-size: 7pt; }
  .csm-print-meta-grid strong, .csm-print-signatures strong { color: #345a79 !important; font-size: 8pt; }
  .csm-print-kpis strong { color: #244d70 !important; font-size: 17pt; }
  .csm-print-scope-table, .csm-print-table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 7.5pt; }
  .csm-print-scope-table th, .csm-print-scope-table td, .csm-print-table th, .csm-print-table td { padding: 6px; border: 1px solid #dfe6ec; text-align: left; vertical-align: top; }
  .csm-print-scope-table th, .csm-print-table th { background: #f1f5f8 !important; color: #345a79 !important; font-weight: 700; }
  .csm-print-note { color: #7c8e9e !important; font-size: 7.5pt !important; }
  .csm-print-footer { margin-top: 20px; padding-top: 8px; border-top: 1px solid #dce4eb; color: #8494a2 !important; font-size: 7pt; }
  tr, td, th { break-inside: avoid; }
}
`}</style>
      </>
      )}
    </section>
  );
}
