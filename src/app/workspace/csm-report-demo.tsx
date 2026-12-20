"use client";

import { useMemo, useState } from "react";
import {
  calculateCsmResponseRate,
  calculateCsmScores,
  getCsmInstrument,
  type CsmSqdId,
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
const offices = uniqueSorted(csmDemoCoverageRows.map((row) => row.office));
const services = uniqueSorted(csmDemoCoverageRows.map((row) => row.service));

function channelLabel(channel: string) {
  return channel === "online" ? "Online / digital" : "On-site / face-to-face";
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
      response.office === row.office &&
      response.service === row.service &&
      response.population === row.population &&
      response.channel === row.channel,
    ).length;
    return count >= CSM_MINIMUM_REPORT_GROUP_SIZE;
  });
}

export default function CsmReportDemo() {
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
        <div className="demo-panel-heading"><div><h2>Report scope</h2><p>Filter the same synthetic records used by the feedback register and administration preview.</p></div><button className="demo-button" type="button" onClick={() => setFilters({ ...DEFAULT_CSM_DEMO_FILTERS })}>Reset filters</button></div>
        <div className="csm-report-filters">
          <label><span>Measurement period</span><select value={filters.period} onChange={(event) => updateFilter("period", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All periods</option>{periods.map((period) => <option key={period}>{period}</option>)}</select></label>
          <label><span>Responsible office</span><select value={filters.office} onChange={(event) => updateFilter("office", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All offices</option>{offices.map((office) => <option key={office}>{office}</option>)}</select></label>
          <label><span>Service</span><select value={filters.service} onChange={(event) => updateFilter("service", event.target.value)}><option value={ALL_CSM_DEMO_FILTER}>All services</option>{services.map((service) => <option key={service}>{service}</option>)}</select></label>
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
          <small>{scores.sqd0.positive} positive · {scores.sqd0.valid} valid · {scores.sqd0.notApplicable} N/A · {scores.sqd0.invalid} invalid</small>
        </article>
        <article className="demo-panel csm-report-highlight">
          <div className="demo-panel-heading"><div><h2>SQD1–SQD8 · Combined</h2><p>Pooled positive responses ÷ valid answers</p></div></div>
          <strong>{scores.overallPercentage === null ? "—" : scores.overallPercentage.toFixed(1) + "%"}</strong>
          <span>{scores.overallInterpretation ?? "No valid score"}</span>
          <small>{scores.overallPositive} positive · {scores.overallValid} valid · {scores.overallNotApplicable} N/A · {scores.overallInvalid} invalid · {scores.overallUnanswered} unanswered</small>
        </article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Service coverage in current scope</h2><p>Completed transactions and actual sample responses by office, service, and channel</p></div><span className="demo-count">{coverage.length} rows</span></div>
        {coverage.length ? (
          coverageBreakdownAvailable ? (
          <div className="demo-table-wrap">
            <table className="demo-table csm-report-coverage-table">
              <thead><tr><th>Office / service</th><th>Population</th><th>Channel</th><th>Transactions</th><th>Responses</th><th>Response rate</th></tr></thead>
              <tbody>{coverage.map((row) => {
                const matchingResponses = responses.filter((response) => response.period === row.period && response.office === row.office && response.service === row.service && response.population === row.population && response.channel === row.channel).length;
                const rate = calculateCsmResponseRate(row.transactions, matchingResponses);
                return <tr key={row.id}>
                  <td><strong>{row.office}</strong><small>{row.service}</small></td>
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
              Service-level figures are withheld because at least one office, service, population, or channel group has fewer than {CSM_MINIMUM_REPORT_GROUP_SIZE} responses. The entire breakdown is hidden to prevent small-group and complementary disclosure. Broaden the filters or report when every displayed group meets the minimum.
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
            const excludedLabel = excluded > 0 && excluded < CSM_MINIMUM_REPORT_GROUP_SIZE ? "Withheld (<" + CSM_MINIMUM_REPORT_GROUP_SIZE + ")" : excluded.toLocaleString();
            const positiveLabel = item.positive > 0 && item.positive < CSM_MINIMUM_REPORT_GROUP_SIZE ? "Positive count withheld" : item.positive + "/" + item.valid + " positive";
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
          <li>ARTA MC 2023-05 reference bands: Poor below 60%; Fair 60–79.9%; Satisfactory 80–94.9%; Outstanding 95–100%.</li>
        </ul>
      </article>
      </>
      )}
    </section>
  );
}
