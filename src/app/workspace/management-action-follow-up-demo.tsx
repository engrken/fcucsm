"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  MANAGEMENT_ACTION_ORIGINS,
  allowedManagementActionTransitions,
  createManagementAction,
  nextManagementActionId,
  validateManagementActionDraft,
  type ManagementAction,
  type ManagementActionDraft,
  type ManagementActionPriority,
  type ManagementActionStatus,
  type ManagementActionUpdates,
  type ManagementVerificationResult,
} from "@/lib/management-action";

interface ManagementActionFollowUpDemoProps {
  actions: readonly ManagementAction[];
  onAddAction: (draft: ManagementActionDraft) => void;
  onUpdateAction: (id: string, updates: ManagementActionUpdates) => void;
  onTransitionAction: (id: string, next: ManagementActionStatus) => string | null;
}

type ActionFilter = "All" | ManagementActionStatus;

const emptyDraft: ManagementActionDraft = {
  sourceType: "Management review",
  sourceRef: "MR-2026-DEMO",
  action: "",
  owner: "",
  dueDate: "",
  priority: "Medium",
};

const verificationOptions: ManagementVerificationResult[] = [
  "Not assessed",
  "Effective",
  "Not effective",
];

export default function ManagementActionFollowUpDemo({
  actions,
  onAddAction,
  onUpdateAction,
  onTransitionAction,
}: ManagementActionFollowUpDemoProps) {
  const [filter, setFilter] = useState<ActionFilter>("All");
  const [draft, setDraft] = useState<ManagementActionDraft>(emptyDraft);
  const [notice, setNotice] = useState("");

  const visibleActions = useMemo(
    () => filter === "All" ? actions : actions.filter((action) => action.status === filter),
    [actions, filter],
  );

  const counts = useMemo(() => ({
    proposed: actions.filter((action) => action.status === "Proposed").length,
    active: actions.filter((action) => action.status === "Approved" || action.status === "In progress").length,
    verification: actions.filter((action) => action.status === "For verification").length,
    closed: actions.filter((action) => action.status === "Closed").length,
    deferred: actions.filter((action) => action.status === "Deferred").length,
  }), [actions]);

  function updateDraft(field: keyof ManagementActionDraft, value: string) {
    setDraft((current) => ({ ...current, [field]: value }));
  }

  function addAction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateManagementActionDraft(draft);
    if (errors.length > 0) {
      setNotice(errors.join(" "));
      return;
    }
    onAddAction(draft);
    setDraft(emptyDraft);
    setNotice("Proposed action added to the shared browser-session register.");
  }

  function requestTransition(action: ManagementAction, next: ManagementActionStatus) {
    const message = onTransitionAction(action.id, next);
    setNotice(message ?? "Action status updated in the shared browser session.");
  }

  return (
    <section className="csm-action-followup">
      <div className="csm-demo-boundary">
        <strong>MANAGEMENT DECISION & CORRECTIVE ACTION FOLLOW-UP</strong>
        <span>One shared session register for management-review decisions and linked CSM, CAPA, risk, objective, and case references. It contains synthetic data only and is not a live institutional record.</span>
      </div>

      <div className="csm-af-kpis">
        <article><span>Proposed</span><strong>{counts.proposed}</strong><small>Awaiting management approval</small></article>
        <article><span>Approved / in progress</span><strong>{counts.active}</strong><small>Assigned and being implemented</small></article>
        <article><span>For verification</span><strong>{counts.verification}</strong><small>Effectiveness evidence required</small></article>
        <article><span>Closed</span><strong>{counts.closed}</strong><small>Effective result and evidence recorded</small></article>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading">
          <div><h2>Decision and action register</h2><p>Filter the shared register and advance items through the controlled lifecycle.</p></div>
          <label className="demo-filter-label">Status
            <select className="demo-select" value={filter} onChange={(event) => setFilter(event.target.value as ActionFilter)}>
              <option value="All">All statuses</option>
              <option>Proposed</option>
              <option>Approved</option>
              <option>In progress</option>
              <option>For verification</option>
              <option>Closed</option>
              <option>Deferred</option>
            </select>
          </label>
        </div>

        {notice ? <div className="demo-feedback" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}

        <div className="csm-af-list">
          {visibleActions.length === 0 ? <p className="questionnaire-empty-history">No actions match this status filter.</p> : visibleActions.map((action) => {
            const transitions = allowedManagementActionTransitions(action.status);
            const isClosed = action.status === "Closed";
            return (
              <article className="csm-af-card" key={action.id}>
                <div className="csm-af-card-heading">
                  <div><span className="csm-af-id">{action.id}</span><strong>{action.sourceType} · {action.sourceRef}</strong></div>
                  <span className={"csm-af-status status-" + action.status.toLowerCase().replaceAll(" ", "-")}>{action.status}</span>
                </div>
                <p className="csm-af-action">{action.action}</p>
                <div className="csm-af-meta">
                  <label><span>Responsible owner / function</span><input value={action.owner} maxLength={120} disabled={isClosed} onChange={(event) => onUpdateAction(action.id, { owner: event.target.value })} /></label>
                  <label><span>Target completion date</span><input type="date" value={action.dueDate} disabled={isClosed} onChange={(event) => onUpdateAction(action.id, { dueDate: event.target.value })} /></label>
                  <label><span>Priority</span><select value={action.priority} disabled={isClosed} onChange={(event) => onUpdateAction(action.id, { priority: event.target.value as ManagementActionPriority })}><option>High</option><option>Medium</option><option>Low</option></select></label>
                  <label><span>Verification result</span><select value={action.verificationResult} disabled={isClosed} onChange={(event) => onUpdateAction(action.id, { verificationResult: event.target.value as ManagementVerificationResult })}>{verificationOptions.map((value) => <option key={value}>{value}</option>)}</select></label>
                  <label><span>Evidence reference</span><input value={action.evidenceReference} maxLength={120} disabled={isClosed} placeholder="e.g. AUD-2027-04" onChange={(event) => onUpdateAction(action.id, { evidenceReference: event.target.value })} /></label>
                  <label className="csm-af-wide"><span>Verification notes / observed result</span><textarea rows={2} value={action.verificationNotes} maxLength={700} disabled={isClosed} placeholder="Record the verification method, sample or criteria used, and the observed result." onChange={(event) => onUpdateAction(action.id, { verificationNotes: event.target.value })} /></label>
                </div>
                <div className="csm-af-transition">
                  <div><strong>Lifecycle status</strong><small>{action.status === "For verification" ? "Closure requires an effective result, evidence reference, and verification notes." : action.status === "Proposed" ? "A proposed decision is not an approval." : "Only an authorized management decision should approve an action in real operations."}</small></div>
                  <label><span>Next status</span><select aria-label={"Next status for " + action.id} value={action.status} disabled={transitions.length === 0} onChange={(event) => requestTransition(action, event.target.value as ManagementActionStatus)}><option value={action.status}>{action.status}</option>{transitions.map((next) => <option key={next} value={next}>{next}</option>)}</select></label>
                </div>
                {action.status === "For verification" && action.verificationResult === "Not effective" ? <p className="csm-af-gate">Verification was not effective. Return the item to In progress, revise the action, and verify again.</p> : null}
                {action.status === "For verification" && action.verificationResult === "Effective" && (action.evidenceReference.trim().length < 3 || action.verificationNotes.trim().length < 10) ? <p className="csm-af-gate">The result is marked Effective, but closure remains blocked until a verifiable evidence reference and meaningful verification notes are recorded.</p> : null}
              </article>
            );
          })}
        </div>
        <p className="demo-note">Changes remain in memory while the Quality workspace is open. Refreshing or closing the page clears the synthetic register; no database, API, or file storage is used.</p>
      </article>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Record a proposed action</h2><p>Link the action to a source record so follow-up can be traced to the original issue or decision.</p></div></div>
        <form className="csm-af-form" onSubmit={addAction}>
          <label><span>Source category</span><select value={draft.sourceType} onChange={(event) => updateDraft("sourceType", event.target.value as ManagementActionDraft["sourceType"])}>{MANAGEMENT_ACTION_ORIGINS.map((origin) => <option key={origin}>{origin}</option>)}</select></label>
          <label><span>Source reference</span><input value={draft.sourceRef} onChange={(event) => updateDraft("sourceRef", event.target.value)} maxLength={80} required placeholder="e.g. DEMO-NC-01 or DEMO-OBJ-02" /></label>
          <label className="csm-af-wide"><span>Decision / action required</span><textarea rows={2} value={draft.action} onChange={(event) => updateDraft("action", event.target.value)} maxLength={700} required placeholder="Describe the decision, intended outcome, and required action." /></label>
          <label><span>Responsible owner / function</span><input value={draft.owner} onChange={(event) => updateDraft("owner", event.target.value)} maxLength={120} required placeholder="Responsible office or role" /></label>
          <label><span>Target completion date</span><input type="date" value={draft.dueDate} onChange={(event) => updateDraft("dueDate", event.target.value)} required /></label>
          <label><span>Priority</span><select value={draft.priority} onChange={(event) => updateDraft("priority", event.target.value as ManagementActionPriority)}><option>High</option><option>Medium</option><option>Low</option></select></label>
          <button type="submit" className="demo-button demo-button-primary">Add proposed action</button>
        </form>
      </article>

      <div className="csm-af-footer">
        <div><strong>Approval boundary</strong><p>Creating a proposal does not approve it. In a production deployment, approval, assignment, evidence access, and closure must require institution-approved staff roles and a tenant-scoped audit trail.</p></div>
        <div><strong>Linking boundary</strong><p>Source references are cross-links to synthetic demonstration records. They do not modify the source CSM, CAPA, risk, objective, or case item.</p></div>
        <div><strong>Privacy boundary</strong><p>Do not put respondent names, contact details, or sensitive complaint narratives in action titles or public evidence references.</p></div>
      </div>
    </section>
  );
}
