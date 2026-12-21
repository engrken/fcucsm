"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  calculateCsmManagementReviewSnapshot,
  type CsmManagementReviewInputs,
} from "@/lib/csm-management-review";
import { CSM_DEMO_IMPROVEMENT_RECORDS } from "@/lib/csm-improvement-demo-data";
import { useDemoServiceRegister } from "./demo-service-register-context";
import {
  validateManagementActionDraft,
  managementActionSourceKey,
  parseSupportingUnits,
  type ManagementAction,
  type ManagementActionDraft,
  type ManagementActionSourceOption,
} from "@/lib/management-action";

interface ManagementReviewDemoProps extends CsmManagementReviewInputs {
  actions: readonly ManagementAction[];
  sourceOptions: readonly ManagementActionSourceOption[];
  onAddAction: (draft: ManagementActionDraft) => void;
}

const initialDecisionDraft: ManagementActionDraft = {
  sourceType: "Management review",
  sourceRef: "MR-2026-DEMO",
  functionalArea: "Institutional Leadership & Governance",
  action: "",
  accountableUnit: "Top Management",
  supportingUnits: ["CSM Administration"],
  dueDate: "",
  priority: "Medium",
};

const agenda = [
  { number: "01", title: "Status of previous review actions", detail: "Review outstanding decisions, effectiveness, and overdue commitments." },
  { number: "02", title: "Changes in context and interested parties", detail: "Confirm internal and external changes, stakeholder requirements, and scope." },
  { number: "03", title: "Customer, learner, beneficiary, and staff satisfaction", detail: "Review satisfaction results, survey coverage, complaints, appeals, and response limitations." },
  { number: "04", title: "Quality objectives and process performance", detail: "Compare approved targets with verified results, service performance, and process measures." },
  { number: "05", title: "Audit results and nonconformities", detail: "Review audit conclusions, corrective actions, recurring issues, and closure evidence." },
  { number: "06", title: "Risks, opportunities, resources, and providers", detail: "Evaluate risk treatment, accessibility, staffing, competence, infrastructure, and external providers." },
  { number: "07", title: "Improvement opportunities", detail: "Prioritize improvements based on evidence, impact, feasibility, and risk." },
  { number: "08", title: "Decisions, owners, and follow-up", detail: "Record decisions, resource needs, accountable owners, target dates, and verification." },
];

export default function ManagementReviewDemo({ actions, sourceOptions, onAddAction, ...props }: ManagementReviewDemoProps) {
  const { services } = useDemoServiceRegister();
  const snapshot = useMemo(() => calculateCsmManagementReviewSnapshot(props), [props]);
  const [reviewTitle, setReviewTitle] = useState("CSM and quality management review");
  const [reviewPeriod, setReviewPeriod] = useState("FY 2026 demonstration period");
  const [meetingDate, setMeetingDate] = useState("2027-03-15");
  const [chair, setChair] = useState("");
  const [participants, setParticipants] = useState("");
  const [minutes, setMinutes] = useState("");
  const [decisionDraft, setDecisionDraft] = useState<ManagementActionDraft>(initialDecisionDraft);
  const [notice, setNotice] = useState("");
  const selectedSourceKey = managementActionSourceKey(decisionDraft);
  function chooseDecisionSource(key: string) {
    const source = sourceOptions.find((item) => managementActionSourceKey(item) === key);
    if (!source) return;
    setDecisionDraft((current) => ({ ...current, sourceType: source.sourceType, sourceRef: source.sourceRef, functionalArea: source.functionalArea, accountableUnit: source.accountableUnit, supportingUnits: [...source.supportingUnits] }));
  }

  const agendaStatus = [
    { title: agenda[0].title, status: "Requires previous approved minutes", note: "No prior review decisions are loaded in this demonstration." },
    { title: agenda[1].title, status: "Management input required", note: "Confirm changes in the adopting organization's context and scope." },
    { title: agenda[2].title, status: "Sample data available", note: snapshot.responseCount + " synthetic responses; " + (snapshot.responseRate === null ? "response rate unavailable" : snapshot.responseRate.toFixed(1) + "% response rate") + "." },
    { title: agenda[3].title, status: "Sample data available", note: snapshot.objectiveCount + " illustrative objectives; " + snapshot.objectivesNeedingAttention + " marked as needing attention." },
    { title: agenda[4].title, status: "Sample data available", note: snapshot.pendingAuditCount + " audit entries not marked closed or completed; " + snapshot.openQualityFindingCount + " quality findings remain open." },
    { title: agenda[5].title, status: "Management input required", note: snapshot.activeRiskCount + " active sample risks; resource and provider adequacy have not been assessed." },
    { title: agenda[6].title, status: "Sample data available", note: snapshot.csmActionsNeedingFollowUp + " CSM improvement actions still require follow-up." },
    { title: agenda[7].title, status: actions.length ? "Actions recorded" : "Awaiting decisions", note: actions.length + " linked actions currently recorded in this browser session." },
  ];

  function addDecision(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateManagementActionDraft(decisionDraft, sourceOptions);
    if (errors.length > 0) {
      setNotice(errors.join(" "));
      return;
    }
    onAddAction({
      ...decisionDraft,
      action: decisionDraft.action.trim(),
      functionalArea: decisionDraft.functionalArea.trim(),
      accountableUnit: decisionDraft.accountableUnit.trim(),
      supportingUnits: decisionDraft.supportingUnits,
      sourceRef: decisionDraft.sourceRef.trim(),
    });
    setDecisionDraft(initialDecisionDraft);
    setNotice("Proposed decision added to the shared action register for follow-up in this browser session.");
  }

  const pendingDecisionCount = actions.filter((item) => item.status !== "Closed" && item.status !== "Deferred").length;

  return (
    <section className="csm-management-review">
      <div className="csm-demo-boundary">
        <strong>MANAGEMENT REVIEW & EVALUATION CENTER</strong>
        <span>Consolidated view of synthetic CSM results, quality objectives, risks, cases, audits, corrective actions, and evidence references. This workspace is not connected to operational institutional records.</span>
      </div>

      <article className="demo-panel csm-mr-meeting-panel">
        <div className="demo-panel-heading">
          <div><h2>Review meeting profile</h2><p>Enter the meeting details before preparing a draft review record.</p></div>
          <button className="demo-button demo-button-primary" type="button" onClick={() => window.print()}>Print / Save review as PDF</button>
        </div>
        <div className="csm-mr-meeting-fields">
          <label><span>Review title</span><input value={reviewTitle} onChange={(event) => setReviewTitle(event.target.value)} maxLength={120} /></label>
          <label><span>Review period</span><input value={reviewPeriod} onChange={(event) => setReviewPeriod(event.target.value)} maxLength={80} /></label>
          <label><span>Meeting date</span><input type="date" value={meetingDate} onChange={(event) => setMeetingDate(event.target.value)} /></label>
          <label><span>Chair / presiding officer</span><input value={chair} onChange={(event) => setChair(event.target.value)} maxLength={120} placeholder="To be assigned" /></label>
          <label className="csm-mr-wide"><span>Participants / functions represented</span><input value={participants} onChange={(event) => setParticipants(event.target.value)} maxLength={300} placeholder="Enter roles or functions; avoid unnecessary personal details in the public demo" /></label>
          <label className="csm-mr-wide"><span>Draft minutes / discussion notes</span><textarea rows={3} value={minutes} onChange={(event) => setMinutes(event.target.value)} maxLength={2000} placeholder="Record discussion points, conclusions, resource needs, and reasons for each decision." /></label>
        </div>
        <p className="demo-note">Meeting details and draft minutes remain in this page&apos;s browser memory. They are cleared when the page is refreshed or closed.</p>
      </article>

      <div className="csm-mr-kpis">
        <article><span>CSM responses</span><strong>{snapshot.responseCount}</strong><small>Of {snapshot.transactionCount} completed transactions</small></article>
        <article><span>Response rate</span><strong>{snapshot.responseRate === null ? "—" : snapshot.responseRate.toFixed(1) + "%"}</strong><small>{snapshot.coverageReconciled ? "Coverage register reconciles" : "Coverage reconciliation required"}</small></article>
        <article><span>SQD0 satisfaction</span><strong>{snapshot.sqd0.percentage === null ? "—" : snapshot.sqd0.percentage.toFixed(1) + "%"}</strong><small>{snapshot.sqd0.interpretation ?? "No valid score"}</small></article>
        <article><span>Combined SQD1–SQD8</span><strong>{snapshot.overallPercentage === null ? "—" : snapshot.overallPercentage.toFixed(1) + "%"}</strong><small>{snapshot.overallInterpretation ?? "No valid score"}</small></article>
        <article><span>Objectives needing attention</span><strong>{snapshot.objectivesNeedingAttention}</strong><small>Of {snapshot.objectiveCount} sample objectives</small></article>
        <article><span>Open complaints / appeals</span><strong>{snapshot.openComplaintAppealCount}</strong><small>Case identities are not included</small></article>
        <article><span>Active risks</span><strong>{snapshot.activeRiskCount}</strong><small>{snapshot.highImpactRiskCount} high-impact sample risks</small></article>
        <article><span>CSM actions needing follow-up</span><strong>{snapshot.csmActionsNeedingFollowUp}</strong><small>{snapshot.csmActionsClosed} marked closed in the sample</small></article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Executive evaluation and management attention</h2><p>Aggregate signals that management should review before deciding actions.</p></div></div>
        <div className="csm-mr-attention-grid">
          <section><span>Highest reportable dimension</span><strong>{snapshot.strongestDimension ? snapshot.strongestDimension.code + " · " + snapshot.strongestDimension.dimension : "Not reportable"}</strong><small>{snapshot.strongestDimension?.percentage === null || !snapshot.strongestDimension ? "Insufficient valid answers" : snapshot.strongestDimension.percentage.toFixed(1) + "% positive"}</small></section>
          <section><span>Priority dimension for review</span><strong>{snapshot.priorityDimension ? snapshot.priorityDimension.code + " · " + snapshot.priorityDimension.dimension : "Not reportable"}</strong><small>{snapshot.priorityDimension?.percentage === null || !snapshot.priorityDimension ? "Insufficient valid answers" : snapshot.priorityDimension.percentage.toFixed(1) + "% positive"}</small></section>
          <section><span>Open quality findings</span><strong>{snapshot.openQualityFindingCount}</strong><small>CAPA / nonconformity demonstration register</small></section>
          <section><span>Pending audit activities</span><strong>{snapshot.pendingAuditCount}</strong><small>Planned or follow-up sample audit items</small></section>
          <section><span>CSM action verification</span><strong>{snapshot.csmActionsForVerification}</strong><small>{snapshot.csmActionsEffectiveWithEvidence} actions both effective and evidenced</small></section>
          <section><span>Evidence references</span><strong>{snapshot.evidenceReferenceCount}</strong><small>Metadata examples only; no actual files attached</small></section>
        </div>
        <p className="demo-note">The strongest and priority dimensions are descriptive signals from the synthetic sample. They do not establish root cause, staff performance, or service compliance. Review item wording, valid sample sizes, and operating context before approving an action.</p>
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Management review inputs</h2><p>Eight review areas with current evidence availability and required management confirmation.</p></div></div>
        <div className="csm-mr-agenda-list">
          {agenda.map((item, index) => (
            <section key={item.number}>
              <span>{item.number}</span>
              <div><strong>{item.title}</strong><p>{item.detail}</p><small>{agendaStatus[index].note}</small></div>
              <em className={agendaStatus[index].status === "Sample data available" ? "is-available" : "is-pending"}>{agendaStatus[index].status}</em>
            </section>
          ))}
        </div>
      </article>

      <div className="qa-content-grid">
        <article className="qa-card">
          <QualityPanelHeadingPlaceholder title="Quality objective results" description="Illustrative objectives; confirm approved targets and data sources." />
          <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Objective</th><th>Target</th><th>Actual</th><th>Status</th></tr></thead><tbody>
            {props.objectives.map((item) => <tr key={item.reference}><td><strong>{item.objective}</strong><small>{item.reference}</small></td><td>{item.target}</td><td>{item.actual}</td><td>{item.status}</td></tr>)}
          </tbody></table></div>
        </article>
        <article className="qa-card">
          <QualityPanelHeadingPlaceholder title="Risk and corrective-action watch" description="Active risks and outstanding quality findings in the demonstration." />
          <div className="csm-mr-watch-list">
            {props.risks.filter((item) => item.status !== "Closed").map((item) => <div key={item.reference}><strong>{item.reference} · {item.kind} · {item.impact}</strong><p>{item.title}</p><small>{item.status}</small></div>)}
            {props.findings.filter((item) => item.status !== "Closed").map((item) => <div key={item.id}><strong>{item.id} · Corrective action</strong><p>{item.finding}</p><small>{item.status}</small></div>)}
          </div>
        </article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>CSM improvement action status</h2><p>Current shared demonstration fixture and effectiveness gate summary.</p></div></div>
        <div className="csm-mr-action-list">
          {CSM_DEMO_IMPROVEMENT_RECORDS.map((item) => <div key={item.id}>
            <span className="csm-improvement-dimension">{item.sqdCode}</span>
            <div><strong>{services.find((service) => service.code === item.serviceRef)?.name ?? item.serviceRef}</strong><p>{item.action}</p><small>{item.owner} · Due {item.dueDate} · {item.effectiveness}</small></div>
            <em>{item.status}</em>
          </div>)}
        </div>
        <p className="demo-note">The current improvement module and this review use the same base fixture. Interactions remain browser-local and are not written to a shared data store.</p>
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Management decisions and follow-up actions</h2><p>Record proposed outputs from this review. Proposed does not mean approved.</p></div><span className="demo-count">{pendingDecisionCount} pending</span></div>
        {notice ? <div className="demo-feedback" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}
        <form className="csm-mr-decision-form" onSubmit={addDecision}>
          <label className="csm-mr-wide"><span>Linked source record</span><select value={selectedSourceKey} onChange={(event) => chooseDecisionSource(event.target.value)} required>{sourceOptions.map((source) => <option key={managementActionSourceKey(source)} value={managementActionSourceKey(source)}>{source.sourceType} · {source.sourceRef} — {source.label}</option>)}</select></label>
          <label><span>Functional area</span><input maxLength={100} required value={decisionDraft.functionalArea} onChange={(event) => setDecisionDraft((current) => ({ ...current, functionalArea: event.target.value }))} /></label>
          <label><span>Accountable organizational unit</span><input maxLength={120} required value={decisionDraft.accountableUnit} onChange={(event) => setDecisionDraft((current) => ({ ...current, accountableUnit: event.target.value }))} /></label>
          <label className="csm-mr-wide"><span>Supporting units · comma-separated</span><input maxLength={360} value={decisionDraft.supportingUnits.join(", ")} onChange={(event) => setDecisionDraft((current) => ({ ...current, supportingUnits: parseSupportingUnits(event.target.value) }))} /></label>
          <label className="csm-mr-wide"><span>Decision / action</span><textarea rows={2} maxLength={700} required value={decisionDraft.action} onChange={(event) => setDecisionDraft((current) => ({ ...current, action: event.target.value }))} placeholder="Describe a clear decision, intended outcome, or action to be proposed." /></label>
          <label><span>Target completion date</span><input type="date" required value={decisionDraft.dueDate} onChange={(event) => setDecisionDraft((current) => ({ ...current, dueDate: event.target.value }))} /></label>
          <label><span>Priority</span><select value={decisionDraft.priority} onChange={(event) => setDecisionDraft((current) => ({ ...current, priority: event.target.value as ManagementActionDraft["priority"] }))}><option>High</option><option>Medium</option><option>Low</option></select></label>
          <button className="demo-button demo-button-primary" type="submit">Add proposed decision</button>
        </form>
        {actions.length ? (
          <div className="csm-mr-decision-list">{actions.map((item) => <section key={item.id}>
            <div><strong>{item.action}</strong><small>{item.id} · {item.sourceType} / {item.sourceRef} · {item.functionalArea} · {item.accountableUnit} · Due {item.dueDate} · {item.priority} priority</small></div>
            <span className={"csm-af-status status-" + item.status.toLowerCase().replaceAll(" ", "-")}>{item.status}</span>
          </section>)}</div>
        ) : <p className="demo-note">No decisions have been entered. The review does not invent approvals or meeting outcomes.</p>}
      </article>

      <article className="demo-panel csm-mr-controls">
        <div className="demo-panel-heading"><div><h2>Evidence readiness and review qualifications</h2><p>Confirm the records needed before treating this as an official management review.</p></div></div>
        <div className="csm-mr-evidence-grid">
          <div><strong>Available in this demo</strong><ul><li>Aggregated synthetic CSM response and coverage records</li><li>Illustrative quality objectives, risks, audits, complaints, and CAPA statuses</li><li>Three synthetic evidence-reference metadata entries</li></ul></div>
          <div><strong>Not yet available / requires approval</strong><ul><li>Approved previous management-review minutes and action follow-up</li><li>Verified institutional quality targets, resource adequacy, and provider evaluations</li><li>Actual audit reports, signed decisions, controlled records, and supporting files</li><li>Authenticated role-based review, approval, and audit trail</li></ul></div>
        </div>
        <p className="demo-note">This is an ISO-aligned management-system support demonstration, not a conformity assessment, certification, or proof of compliance. Management review decisions and approved records require authorized institutional personnel.</p>
      </article>

      <article className="csm-mr-print-only">
        <header><p>CSM PORTAL · CLIENT SATISFACTION MEASUREMENT</p><h1>Management Review Record</h1><strong>DEMONSTRATION DRAFT · NOT AN APPROVED INSTITUTIONAL RECORD</strong></header>
        <section><h2>Meeting profile</h2><p><b>Review:</b> {reviewTitle}</p><p><b>Period:</b> {reviewPeriod}</p><p><b>Date:</b> {meetingDate || "Not entered"}</p><p><b>Chair:</b> {chair || "Not assigned"}</p><p><b>Participants:</b> {participants || "Not entered"}</p></section>
        <section><h2>Executive performance summary</h2><p>{snapshot.responseCount} synthetic CSM responses against {snapshot.transactionCount} completed transactions; response rate {snapshot.responseRate === null ? "not available" : snapshot.responseRate.toFixed(1) + "%"}. SQD0 {snapshot.sqd0.percentage === null ? "not available" : snapshot.sqd0.percentage.toFixed(1) + "%"}. Combined SQD1–SQD8 {snapshot.overallPercentage === null ? "not available" : snapshot.overallPercentage.toFixed(1) + "%"}.</p><p>{snapshot.objectivesNeedingAttention} objectives need attention; {snapshot.openComplaintAppealCount} complaints / appeals remain open; {snapshot.activeRiskCount} active risks; {snapshot.openQualityFindingCount} open quality findings; {snapshot.pendingAuditCount} audits not closed / completed.</p></section>
        <section><h2>Management review agenda inputs</h2><ol>{agenda.map((item,index) => <li key={item.number}><b>{item.title}:</b> {agendaStatus[index].note}</li>)}</ol></section>
        <section><h2>Quality objectives</h2><table><thead><tr><th>Objective</th><th>Target</th><th>Actual</th><th>Status</th></tr></thead><tbody>{props.objectives.map((item) => <tr key={item.reference}><td>{item.objective}</td><td>{item.target}</td><td>{item.actual}</td><td>{item.status}</td></tr>)}</tbody></table></section>
        <section><h2>CSM improvement actions</h2><table><thead><tr><th>Service / dimension</th><th>Action</th><th>Owner</th><th>Status / effectiveness</th></tr></thead><tbody>{CSM_DEMO_IMPROVEMENT_RECORDS.map((item) => <tr key={item.id}><td>{services.find((service) => service.code === item.serviceRef)?.name ?? item.serviceRef} · {item.sqdCode}</td><td>{item.action}</td><td>{item.owner}</td><td>{item.status} · {item.effectiveness}</td></tr>)}</tbody></table></section>
        <section><h2>Decisions and follow-up</h2>{actions.length ? <table><thead><tr><th>Decision / action</th><th>Source</th><th>Functional area</th><th>Accountable unit</th><th>Due</th><th>Status</th></tr></thead><tbody>{actions.map((item) => <tr key={item.id}><td>{item.action}</td><td>{item.sourceType} · {item.sourceRef}</td><td>{item.functionalArea}</td><td>{item.accountableUnit}</td><td>{item.dueDate}</td><td>{item.status}</td></tr>)}</tbody></table> : <p>No decisions have been entered in this draft.</p>}</section>
        <section><h2>Discussion notes</h2><p>{minutes || "No discussion notes have been entered."}</p></section>
        <section><h2>Review and approval</h2><p>Prepared by: CSM Portal demonstration</p><p>Reviewed by: ___________________________</p><p>Approved by: __________________________</p><p>Date: __________________</p></section>
        <footer>CSM Portal · Demonstration only · All dashboard and register entries are synthetic and non-persistent.</footer>
      </article>

      <style jsx global>{`
        .csm-mr-print-only { display: none; }
        @media print {
          @page { size: A4; margin: 13mm; }
          body * { visibility: hidden !important; }
          .csm-mr-print-only, .csm-mr-print-only * { visibility: visible !important; }
          .csm-mr-print-only { display: block !important; position: absolute !important; inset: 0 auto auto 0; width: 100% !important; color: #263b4d !important; background: #fff !important; font: 9pt/1.45 Arial, sans-serif !important; }
          .csm-mr-print-only header { margin-bottom: 16px; padding-bottom: 12px; border-bottom: 2px solid #244d70; }
          .csm-mr-print-only header p { color: #92783e !important; font-size: 8pt; font-weight: 700; letter-spacing: .08em; }
          .csm-mr-print-only h1 { margin: 5px 0; color: #244d70 !important; font: 24pt Georgia, serif; }
          .csm-mr-print-only header strong { color: #806d43 !important; font-size: 7pt; }
          .csm-mr-print-only section { margin: 0 0 14px; break-inside: avoid-page; }
          .csm-mr-print-only h2 { margin: 0 0 7px; padding-bottom: 4px; border-bottom: 1px solid #dce4eb; color: #31546f !important; font: 14pt Georgia, serif; }
          .csm-mr-print-only p, .csm-mr-print-only li { color: #52697d !important; font-size: 8pt; }
          .csm-mr-print-only table { width: 100%; border-collapse: collapse; font-size: 7pt; }
          .csm-mr-print-only th, .csm-mr-print-only td { padding: 5px; border: 1px solid #dfe6ec; text-align: left; vertical-align: top; }
          .csm-mr-print-only th { background: #f1f5f8 !important; color: #345a79 !important; }
          .csm-mr-print-only footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #dce4eb; color: #8494a2 !important; font-size: 7pt; }
        }
      `}</style>
    </section>
  );
}

function QualityPanelHeadingPlaceholder({ title, description }: { title: string; description: string }) {
  return <div className="qa-panel-heading"><div><h2>{title}</h2><p>{description}</p></div></div>;
}
