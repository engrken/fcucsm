"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  allowedCsmImprovementTransitions,
  canTransitionCsmImprovement,
  validateCsmImprovementDraft,
  type CsmEffectiveness,
  type CsmImprovementDraft,
  type CsmImprovementRecord,
  type CsmImprovementStatus,
} from "@/lib/csm-improvement";

const initialRecords: CsmImprovementRecord[] = [
  {
    id: 1,
    service: "Request for Academic Records",
    sqdCode: "SQD4",
    finding: "Clients have difficulty locating the requirements before starting the request.",
    rootCause: "The service page uses outdated labels and does not show the current checklist.",
    action: "Rewrite the service page and publish a one-page requirements guide.",
    owner: "Registrar’s Office",
    dueDate: "2027-01-15",
    status: "In progress",
    effectiveness: "Not assessed",
    evidenceReference: "",
  },
  {
    id: 2,
    service: "Assessment and Payment",
    sqdCode: "SQD1",
    finding: "Clients report longer-than-expected waiting time during peak enrollment.",
    rootCause: "Transaction volume is concentrated in a single service counter.",
    action: "Review queue assignment and pilot a separate assessment lane.",
    owner: "Cashier’s Office",
    dueDate: "2027-01-20",
    status: "For verification",
    effectiveness: "Not effective",
    evidenceReference: "DEMO-EVD-02",
  },
  {
    id: 3,
    service: "Library Borrowing and Assistance",
    sqdCode: "SQD3",
    finding: "First-time users are unsure where to complete borrowing steps.",
    rootCause: "Wayfinding signs do not match the current library service layout.",
    action: "Install updated signs and validate the revised service route with users.",
    owner: "Library",
    dueDate: "2027-01-10",
    status: "Closed",
    effectiveness: "Effective",
    evidenceReference: "DEMO-EVD-03",
  },
];

const emptyDraft: CsmImprovementDraft = {
  service: "Request for Academic Records",
  sqdCode: "SQD1",
  finding: "",
  rootCause: "",
  action: "",
  owner: "",
  dueDate: "",
};

const statusOptions: CsmImprovementStatus[] = ["Open", "In progress", "For verification", "Closed"];

export default function CsmImprovementDemo() {
  const [records, setRecords] = useState(initialRecords);
  const [draft, setDraft] = useState<CsmImprovementDraft>(emptyDraft);
  const [filter, setFilter] = useState<"All" | CsmImprovementStatus>("All");
  const [notice, setNotice] = useState("");

  const visibleRecords = useMemo(
    () => filter === "All" ? records : records.filter((record) => record.status === filter),
    [filter, records],
  );
  const counts = useMemo(() => ({
    open: records.filter((record) => record.status === "Open").length,
    inProgress: records.filter((record) => record.status === "In progress").length,
    verification: records.filter((record) => record.status === "For verification").length,
    closed: records.filter((record) => record.status === "Closed").length,
  }), [records]);

  function updateDraft(field: keyof CsmImprovementDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function addAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateCsmImprovementDraft(draft);
    if (errors.length > 0) {
      setNotice(errors.join(" "));
      return;
    }
    const record: CsmImprovementRecord = {
      ...draft,
      id: Math.max(0, ...records.map((item) => item.id)) + 1,
      status: "Open",
      effectiveness: "Not assessed",
      evidenceReference: "",
    };
    setRecords((current) => [...current, record]);
    setDraft(emptyDraft);
    setNotice("Improvement item added in this browser session only.");
  }

  function updateRecord(id: number, updates: Partial<Pick<CsmImprovementRecord, "effectiveness" | "evidenceReference">>) {
    setRecords((current) => current.map((record) => record.id === id ? { ...record, ...updates } : record));
  }

  function changeStatus(record: CsmImprovementRecord, next: CsmImprovementStatus) {
    if (!canTransitionCsmImprovement(record.status, next, record.effectiveness, record.evidenceReference)) {
      setNotice(next === "Closed"
        ? "Closure is blocked. Mark the action effective and add a verifiable evidence reference first."
        : "That status transition is not allowed. Move through the defined action lifecycle.");
      return;
    }
    setRecords((current) => current.map((item) => item.id === record.id ? { ...item, status: next } : item));
    setNotice("Improvement status updated in this browser session only.");
  }

  return (
    <section className="csm-improvements">
      <div className="csm-demo-boundary">
        <strong>CONTINUOUS IMPROVEMENT LOOP</strong>
        <span>Link an SQD finding to its likely cause, planned action, accountable owner, due date, and evidence of effectiveness. All records are synthetic.</span>
      </div>

      <div className="csm-improvement-kpis">
        <article><span>Open</span><strong>{counts.open}</strong><small>Awaiting action</small></article>
        <article><span>In progress</span><strong>{counts.inProgress}</strong><small>Action being implemented</small></article>
        <article><span>For verification</span><strong>{counts.verification}</strong><small>Effectiveness review</small></article>
        <article><span>Closed</span><strong>{counts.closed}</strong><small>Evidence recorded</small></article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading">
          <div><h2>CSM finding and improvement register</h2><p>From measured service gap to verified improvement</p></div>
          <label className="demo-filter-label">Status
            <select className="demo-select" value={filter} onChange={(event) => setFilter(event.target.value as "All" | CsmImprovementStatus)}>
              <option value="All">All</option>{statusOptions.map((status) => <option key={status}>{status}</option>)}
            </select>
          </label>
        </div>
        {notice ? <div className="demo-feedback" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}

        <div className="csm-improvement-list">
          {visibleRecords.length === 0 ? <p className="questionnaire-empty-history">No items match this status filter.</p> : visibleRecords.map((record) => {
            const transitions = allowedCsmImprovementTransitions(record.status);
            return (
              <article className="csm-improvement-card" key={record.id}>
                <div className="csm-improvement-heading">
                  <div><span className="csm-improvement-dimension">{record.sqdCode}</span><strong>{record.service}</strong></div>
                  <span className={"status-pill status-" + record.status.toLowerCase().replaceAll(" ", "-")}>{record.status}</span>
                </div>
                <div className="csm-improvement-grid">
                  <div><span>Observed finding</span><p>{record.finding}</p></div>
                  <div><span>Likely root cause</span><p>{record.rootCause}</p></div>
                  <div><span>Planned action</span><p>{record.action}</p></div>
                  <div><span>Owner / target date</span><p>{record.owner} · {record.dueDate}</p></div>
                </div>
                <div className="csm-improvement-controls">
                  <label><span>Effectiveness</span>
                    <select value={record.effectiveness} onChange={(event) => updateRecord(record.id, { effectiveness: event.target.value as CsmEffectiveness })} disabled={record.status === "Closed"}>
                      <option>Not assessed</option><option>Effective</option><option>Not effective</option>
                    </select>
                  </label>
                  <label><span>Evidence reference</span>
                    <input value={record.evidenceReference} onChange={(event) => updateRecord(record.id, { evidenceReference: event.target.value })} maxLength={100} placeholder="e.g. AUD-2027-04" disabled={record.status === "Closed"} />
                  </label>
                  <label><span>Next status</span>
                    <select value={record.status} onChange={(event) => changeStatus(record, event.target.value as CsmImprovementStatus)} disabled={transitions.length === 0}>
                      <option value={record.status}>{record.status}</option>
                      {transitions.map((next) => <option key={next} value={next}>{next}</option>)}
                    </select>
                  </label>
                </div>
                {record.status === "For verification" ? <p className="csm-improvement-gate">Closure requires an Effective result and an evidence reference. An ineffective result must return to In progress.</p> : null}
              </article>
            );
          })}
        </div>
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Record a new improvement item</h2><p>Capture a finding and define an accountable response</p></div></div>
        <form className="csm-improvement-form" onSubmit={addAction}>
          <label><span>Service</span><select value={draft.service} onChange={(event) => updateDraft("service", event.target.value)}>{["Request for Academic Records","Assessment and Payment","Library Borrowing and Assistance","Internal IT Service Request"].map((service) => <option key={service}>{service}</option>)}</select></label>
          <label><span>Related dimension</span><select value={draft.sqdCode} onChange={(event) => updateDraft("sqdCode", event.target.value)}>{["SQD0","SQD1","SQD2","SQD3","SQD4","SQD5","SQD6","SQD7","SQD8"].map((code) => <option key={code}>{code}</option>)}</select></label>
          <label className="csm-improvement-wide"><span>Observed finding</span><textarea rows={2} maxLength={500} value={draft.finding} onChange={(event) => updateDraft("finding", event.target.value)} placeholder="Describe the measured service gap…" required /></label>
          <label className="csm-improvement-wide"><span>Likely root cause</span><textarea rows={2} maxLength={500} value={draft.rootCause} onChange={(event) => updateDraft("rootCause", event.target.value)} placeholder="Describe the cause that the organization needs to address…" required /></label>
          <label className="csm-improvement-wide"><span>Planned corrective / improvement action</span><textarea rows={2} maxLength={500} value={draft.action} onChange={(event) => updateDraft("action", event.target.value)} placeholder="Describe the action and expected change…" required /></label>
          <label><span>Responsible owner or unit</span><input value={draft.owner} onChange={(event) => updateDraft("owner", event.target.value)} maxLength={120} placeholder="e.g. Registrar’s Office" required /></label>
          <label><span>Target completion date</span><input type="date" value={draft.dueDate} onChange={(event) => updateDraft("dueDate", event.target.value)} required /></label>
          <button className="demo-button demo-button-primary" type="submit">Add improvement item</button>
        </form>
        <p className="demo-note">The register is browser-local. In production, action assignment, evidence attachment, approval, and verification must be restricted to approved staff roles and tenant/service scope.</p>
      </article>
    </section>
  );
}
