"use client";

import { useMemo, useState, type FormEvent } from "react";

type RelationshipKind = "supports" | "demonstrates" | "arose-from" | "verifies" | "reviewed-at";

type EvidenceLink = {
  targetId: string;
  type: string;
  label: string;
  relationship: RelationshipKind;
};

type EvidenceRecord = {
  id: string;
  title: string;
  reference: string;
  source: string;
  period: string;
  classification: string;
  note: string;
  links: EvidenceLink[];
};

const linkTargets: EvidenceLink[] = [
  { targetId: "DEMO-RPT-2026-12", type: "Report / satisfaction trend", label: "December 2026 service feedback summary", relationship: "supports" },
  { targetId: "DEMO-SVC-02", type: "Service", label: "Sample records request service", relationship: "supports" },
  { targetId: "DEMO-PROC-01", type: "Process", label: "Feedback and complaints handling process", relationship: "supports" },
  { targetId: "DEMO-OBJ-02", type: "Quality objective", label: "Timely handling of complaints and appeals", relationship: "supports" },
  { targetId: "DEMO-RISK-03", type: "Risk / opportunity", label: "Low response rate may distort comparisons", relationship: "supports" },
  { targetId: "IP-001", type: "Interested party", label: "Learners / students", relationship: "supports" },
  { targetId: "DEMO-C-001", type: "Complaint / appeal", label: "Sample delayed service response complaint", relationship: "supports" },
  { targetId: "DEMO-AUD-01", type: "Internal audit", label: "Feedback and complaints handling audit", relationship: "supports" },
  { targetId: "DEMO-NC-01", type: "Nonconformity / CAPA", label: "Incomplete complaint closure evidence finding", relationship: "supports" },
  { targetId: "DEMO-MR-01", type: "Management review", label: "Sample management review decision", relationship: "supports" },
  { targetId: "QMS-PRO-002", type: "Controlled document", label: "Complaints and appeals procedure", relationship: "supports" },
];

const initialEvidence: EvidenceRecord[] = [
  {
    id: "DEMO-EV-001",
    title: "Aggregated service feedback summary",
    reference: "DEMO-EV-REPORT-001",
    source: "Reports & analytics",
    period: "December 2026",
    classification: "Aggregated / non-identifying",
    note: "Illustrative summary reference only. No individual response or free-text comment is attached.",
    links: [
      linkTargets[0],
      linkTargets[1],
      linkTargets[3],
      linkTargets[4],
      linkTargets[9],
    ],
  },
  {
    id: "DEMO-EV-002",
    title: "Complaint closure checklist review",
    reference: "DEMO-CHK-CC-002",
    source: "Complaints & appeals",
    period: "December 2026",
    classification: "Internal workflow reference",
    note: "Synthetic checklist metadata showing how a case can be traced into a process review and corrective action.",
    links: [
      linkTargets[2],
      linkTargets[6],
      linkTargets[7],
      linkTargets[8],
      linkTargets[10],
    ],
  },
  {
    id: "DEMO-EV-003",
    title: "Feedback-channel accessibility review",
    reference: "DEMO-ACC-003",
    source: "Accessibility review",
    period: "Quarter 4, 2026",
    classification: "Internal workflow reference",
    note: "Example review reference for checking that feedback channels are usable by different stakeholder groups.",
    links: [
      linkTargets[3],
      linkTargets[4],
      linkTargets[5],
      linkTargets[7],
    ],
  },
];

const relationshipOptions: { value: RelationshipKind; label: string }[] = [
  { value: "supports", label: "Supports" },
  { value: "demonstrates", label: "Demonstrates" },
  { value: "arose-from", label: "Arose from" },
  { value: "verifies", label: "Verifies" },
  { value: "reviewed-at", label: "Reviewed at" },
];

const sourceOptions = [
  "Reports & analytics",
  "Complaints & appeals",
  "Internal audit",
  "Service & process review",
  "Accessibility review",
  "Controlled document",
];

const classificationOptions = [
  "Aggregated / non-identifying",
  "Internal workflow reference",
  "Restricted record metadata",
];

export default function QualityEvidenceDemo() {
  const [records, setRecords] = useState(initialEvidence);
  const [title, setTitle] = useState("");
  const [reference, setReference] = useState("");
  const [source, setSource] = useState(sourceOptions[0]);
  const [period, setPeriod] = useState("December 2026");
  const [classification, setClassification] = useState(classificationOptions[0]);
  const [note, setNote] = useState("");
  const [search, setSearch] = useState("");
  const [selectedEvidenceId, setSelectedEvidenceId] = useState(initialEvidence[0].id);
  const [selectedTargetId, setSelectedTargetId] = useState(linkTargets[0].targetId);
  const [selectedRelationship, setSelectedRelationship] = useState<RelationshipKind>("supports");
  const [notice, setNotice] = useState("");

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return records;
    return records.filter((record) =>
      [record.id, record.title, record.reference, record.source, record.period, record.classification]
        .some((value) => value.toLowerCase().includes(query)),
    );
  }, [records, search]);

  const relationshipCount = records.reduce((total, record) => total + record.links.length, 0);
  const multiLinkCount = records.filter((record) => record.links.length > 1).length;

  function addEvidence(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleanTitle = title.trim();
    const cleanReference = reference.trim().toUpperCase();
    if (!cleanTitle || !cleanReference) {
      setNotice("Enter an evidence title and reference before adding the sample record.");
      return;
    }
    if (records.some((record) => record.reference.toLowerCase() === cleanReference.toLowerCase())) {
      setNotice("That evidence reference already exists in this demonstration.");
      return;
    }

    const nextId = "DEMO-EV-" + String(records.length + 1).padStart(3, "0");
    const nextRecord: EvidenceRecord = {
      id: nextId,
      title: cleanTitle,
      reference: cleanReference,
      source,
      period: period.trim() || "Period not specified",
      classification,
      note: note.trim() || "No additional description supplied.",
      links: [],
    };
    setRecords((current) => [...current, nextRecord]);
    setSelectedEvidenceId(nextId);
    setTitle("");
    setReference("");
    setPeriod("December 2026");
    setNote("");
    setNotice("Synthetic evidence reference added in this browser session only.");
  }

  function addRelationship(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const target = linkTargets.find((item) => item.targetId === selectedTargetId);
    if (!target) return;
    setRecords((current) => current.map((record) => {
      if (record.id !== selectedEvidenceId || record.links.some((link) => link.targetId === target.targetId)) {
        return record;
      }
      return { ...record, links: [...record.links, { ...target, relationship: selectedRelationship }] };
    }));
    setNotice("Relationship added if it was not already present. Changes remain in this browser session only.");
  }

  function removeRelationship(evidenceId: string, targetId: string) {
    setRecords((current) => current.map((record) => record.id === evidenceId
      ? { ...record, links: record.links.filter((link) => link.targetId !== targetId) }
      : record));
    setNotice("Demonstration relationship removed in this browser session only.");
  }

  return (
    <div className="qa-evidence-module">
      <div className="qa-stat-grid">
        <article><span>Evidence references</span><strong>{records.length}</strong><small>Metadata examples only</small></article>
        <article><span>Relationships</span><strong>{relationshipCount}</strong><small>Cross-module links</small></article>
        <article><span>Multi-link records</span><strong>{multiLinkCount}</strong><small>One reference, several quality records</small></article>
      </div>

      <div className="qa-content-grid">
        <article className="qa-card">
          <div className="qa-panel-heading">
            <div><h2>Add an evidence reference</h2><p>Create a synthetic reference record. This does not upload or store a file.</p></div>
          </div>
          <form className="qa-evidence-create-form" onSubmit={addEvidence}>
            <label><span>Evidence title</span><input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={100} required placeholder="e.g. Service process review notes" /></label>
            <label><span>Reference code</span><input value={reference} onChange={(event) => setReference(event.target.value)} maxLength={40} required placeholder="e.g. DEMO-REV-004" /></label>
            <label><span>Source module</span><select value={source} onChange={(event) => setSource(event.target.value)}>{sourceOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
            <label><span>Period</span><input value={period} onChange={(event) => setPeriod(event.target.value)} maxLength={40} placeholder="e.g. December 2026" /></label>
            <label><span>Classification</span><select value={classification} onChange={(event) => setClassification(event.target.value)}>{classificationOptions.map((option) => <option key={option} value={option}>{option}</option>)}</select></label>
            <label className="qa-evidence-full"><span>Short description</span><textarea value={note} onChange={(event) => setNote(event.target.value)} maxLength={240} rows={3} placeholder="Describe the type of evidence; do not enter personal or confidential information." /></label>
            <button className="qa-button qa-button-primary" type="submit">Add sample reference</button>
          </form>
        </article>

        <article className="qa-card">
          <div className="qa-panel-heading">
            <div><h2>Link evidence to a quality record</h2><p>A single evidence reference may support several related records.</p></div>
          </div>
          <form className="qa-evidence-link-form" onSubmit={addRelationship}>
            <label><span>Evidence reference</span><select value={selectedEvidenceId} onChange={(event) => setSelectedEvidenceId(event.target.value)}>{records.map((record) => <option key={record.id} value={record.id}>{record.reference} · {record.title}</option>)}</select></label>
            <label><span>Related record</span><select value={selectedTargetId} onChange={(event) => setSelectedTargetId(event.target.value)}>{linkTargets.map((target) => <option key={target.targetId} value={target.targetId}>{target.type} · {target.label}</option>)}</select></label>
            <label><span>Relationship type</span><select value={selectedRelationship} onChange={(event) => setSelectedRelationship(event.target.value as RelationshipKind)}>{relationshipOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
            <button className="qa-button qa-button-primary" type="submit" disabled={records.length === 0}>Link selected records</button>
          </form>
          <p className="qa-footnote">Duplicate links are ignored. Use stable record references, not personal names, student numbers, email addresses, or raw respondent comments.</p>
        </article>
      </div>

      <article className="qa-card">
        <div className="qa-panel-heading qa-evidence-list-heading">
          <div><h2>Evidence register and relationship map</h2><p>Search references and inspect every linked quality record.</p></div>
          <label className="qa-evidence-search"><span>Search</span><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search title, reference, or source" /></label>
        </div>
        <div className="qa-evidence-record-list">
          {filteredRecords.length === 0 ? <div className="qa-evidence-empty">No sample evidence references match this search.</div> : null}
          {filteredRecords.map((record) => (
            <section className="qa-evidence-record" key={record.id}>
              <div className="qa-evidence-record-header">
                <div><code>{record.reference}</code><h3>{record.title}</h3><p>{record.note}</p></div>
                <span className="qa-status">{record.classification}</span>
              </div>
              <div className="qa-evidence-metadata">
                <span><strong>Source</strong>{record.source}</span>
                <span><strong>Period</strong>{record.period}</span>
                <span><strong>Demo ID</strong>{record.id}</span>
              </div>
              <div className="qa-evidence-linked">
                <strong>Linked records ({record.links.length})</strong>
                {record.links.length === 0 ? <p>No relationships yet. Use the link panel above to connect this reference.</p> : null}
                <div className="qa-evidence-link-chips">
                  {record.links.map((link) => (
                    <span className="qa-evidence-link-chip" key={link.targetId}>
                      <span><small>{link.relationship} · {link.type}</small>{link.label}</span>
                      <button type="button" onClick={() => removeRelationship(record.id, link.targetId)} aria-label={"Remove link to " + link.label}>×</button>
                    </span>
                  ))}
                </div>
              </div>
            </section>
          ))}
        </div>
      </article>

      <article className="qa-card">
        <div className="qa-panel-heading"><div><h2>Example end-to-end trace</h2><p>Traceability illustrates how an originating concern can flow into an improvement review decision.</p></div></div>
        <div className="qa-evidence-chain">
          <span>Complaint <strong>DEMO-C-001</strong></span>
          <b>→</b><span>Process <strong>DEMO-PROC-01</strong></span>
          <b>→</b><span>Audit <strong>DEMO-AUD-01</strong></span>
          <b>→</b><span>NC / CAPA <strong>DEMO-NC-01</strong></span>
          <b>→</b><span>Review <strong>DEMO-MR-01</strong></span>
        </div>
        <p className="qa-footnote">This is an illustrative relationship path, not a completed or approved organizational case history. No closure or effectiveness verification is claimed. The production workflow must retain who created or changed each link, when it changed, and the approval or verification history.</p>
      </article>

      <article className="qa-card qa-privacy-card">
        <div className="qa-panel-heading"><div><h2>Evidence handling safeguards</h2><p>Metadata relationships are not a substitute for secure document management.</p></div></div>
        <div className="qa-scope-grid">
          {["Use aggregate or de-identified feedback evidence where possible","Keep complaint identity details in a separately restricted case record","Store actual files only in approved private storage","Apply retention, legal-hold, and authorized disposal rules","Record link creation, changes, approvals, and verification in an audit trail","Check institution, unit, service, and role scope on every protected operation"].map((item) => <span key={item}>{item}</span>)}
        </div>
        <p className="qa-footnote">Demo actions are held in React state and reset on refresh. No file upload, API mutation, database write, or actual institutional evidence is involved.</p>
      </article>
      {notice ? <div className="qa-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}
    </div>
  );
}
