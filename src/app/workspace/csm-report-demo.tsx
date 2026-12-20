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
        ) : <p className="demo-note">No service coverage matches the selected filters.</p>}
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Service Quality Dimension results</h2><p>Positive-response percentage by dimension for the filtered response set</p></div><span className="demo-count">8 dimensions</span></div>
        <div className="csm-dimension-list">
          {dimensions.filter((question) => question.id !== "sqd0").map((question) => {
            const result = scores.dimensions[question.id as Exclude<CsmSqdId, "sqd0">];
            return (
              <div className="csm-dimension-row" key={question.id}>
                <div className="csm-dimension-label"><strong>{question.code}</strong><span>{question.dimension}</span></div>
                <div className="csm-dimension-track" role="img" aria-label={question.code + " positive responses " + (result.percentage === null ? "not available" : result.percentage.toFixed(1) + " percent")}><i style={{ width: (result.percentage ?? 0) + "%" }} /></div>
                <div className="csm-dimension-result"><strong>{result.percentage === null ? "—" : result.percentage.toFixed(1) + "%"}</strong><small>{result.positive}/{result.valid} positive</small></div>
                <small className="csm-dimension-na">{result.notApplicable} N/A · {result.invalid} invalid · {result.unanswered} unanswered</small>
              </div>
            );
          })}
        </div>
        {!responses.length ? <p className="demo-note">No response records match this scope. Dimension scores are unavailable.</p> : null}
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
