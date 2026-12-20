"use client";

import {
  calculateCsmScores,
  getCsmInstrument,
  type CsmResponse,
  type CsmSqdId,
} from "@/lib/csm-model";

const responses: CsmResponse[] = [
  { sqd0: 5, sqd1: 5, sqd2: 4, sqd3: 4, sqd4: 4, sqd5: 4, sqd6: 5, sqd7: 5, sqd8: 4 },
  { sqd0: 4, sqd1: 4, sqd2: 4, sqd3: 3, sqd4: 4, sqd5: "NA", sqd6: 5, sqd7: 4, sqd8: 4 },
  { sqd0: 4, sqd1: 3, sqd2: 4, sqd3: 4, sqd4: 4, sqd5: 3, sqd6: 4, sqd7: 4, sqd8: 5 },
  { sqd0: 3, sqd1: 4, sqd2: 4, sqd3: 4, sqd4: 3, sqd5: 4, sqd6: 4, sqd7: 5, sqd8: 4 },
  { sqd0: 5, sqd1: 5, sqd2: 5, sqd3: 4, sqd4: 4, sqd5: "NA", sqd6: 5, sqd7: 5, sqd8: 5 },
  { sqd0: 4, sqd1: 4, sqd2: 3, sqd3: 3, sqd4: 4, sqd5: 3, sqd6: 4, sqd7: 4, sqd8: 3 },
  { sqd0: 4, sqd1: 4, sqd2: 4, sqd3: 4, sqd4: 3, sqd5: 4, sqd6: 4, sqd7: 4, sqd8: 4 },
  { sqd0: 5, sqd1: 5, sqd2: 4, sqd3: 5, sqd4: 5, sqd5: 4, sqd6: 5, sqd7: 5, sqd8: 5 },
];

const completedTransactions = 12;
const scores = calculateCsmScores(responses);
const dimensions = getCsmInstrument("institutional_education", "on_site").questions.filter((question) => question.id !== "sqd0");

export default function CsmReportDemo() {
  return (
    <section className="csm-report">
      <div className="csm-demo-boundary">
        <strong>CSM REPORT PREVIEW</strong>
        <span>Eight synthetic responses. SQD0 is separate; the combined result pools valid SQD1–SQD8 responses. No actual institutional results are shown.</span>
      </div>

      <div className="csm-report-kpis">
        <article><span>Completed transactions</span><strong>{completedTransactions}</strong><small>Sample measurement period</small></article>
        <article><span>CSM responses</span><strong>{scores.responseCount}</strong><small>Synthetic records only</small></article>
        <article><span>Response rate</span><strong>{(scores.responseCount / completedTransactions * 100).toFixed(1)}%</strong><small>Responses ÷ completed transactions</small></article>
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
          <small>{scores.overallPositive} positive · {scores.overallValid} valid · {scores.overallNotApplicable} N/A · {scores.overallInvalid} invalid</small>
        </article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Service Quality Dimension results</h2><p>Positive-response percentage by dimension</p></div><span className="demo-count">8 dimensions</span></div>
        <div className="csm-dimension-list">
          {dimensions.map((question) => {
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
      </article>

      <article className="demo-panel csm-report-method">
        <div className="demo-panel-heading"><div><h2>Method and interpretation</h2><p>Applied to this sample only</p></div></div>
        <ul>
          <li>Agree and Strongly Agree count as positive responses.</li>
          <li>Each SQD percentage uses valid numeric responses for that item.</li>
          <li>The combined overall result pools SQD1–SQD8 positive responses and valid answers; it is not the average of the eight dimension percentages.</li>
          <li>N/A is excluded. Multiple marks are invalid. Unanswered items are reported separately.</li>
          <li>ARTA MC 2023-05 reference bands: Poor below 60%; Fair 60–79.9%; Satisfactory 80–94.9%; Outstanding 95–100%.</li>
        </ul>
      </article>
    </section>
  );
}
