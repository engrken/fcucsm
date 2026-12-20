"use client";

import { useMemo, useState, type FormEvent } from "react";
import QualityEvidenceDemo from "./quality-evidence-demo";
import ManagementReviewDemo from "./management-review-demo";
import ManagementActionFollowUpDemo from "./management-action-follow-up-demo";
import {
  createManagementAction,
  nextManagementActionId,
  transitionManagementAction as applyManagementActionTransition,
  validateManagementActionDraft,
  parseSupportingUnits,
  type ManagementAction,
  type ManagementActionAccountability,
  type ManagementActionDraft,
  type ManagementActionSourceOption,
  type ManagementActionStatus,
  type ManagementActionUpdates,
} from "@/lib/management-action";
import { CSM_DEMO_MANAGEMENT_ACTIONS } from "@/lib/management-action-demo-data";
import { CSM_DEMO_IMPROVEMENT_RECORDS } from "@/lib/csm-improvement-demo-data";
import { ORGANIZATION_FUNCTIONAL_AREAS } from "@/lib/organization-setup";

type QualityTab =
  | "overview"
  | "standards"
  | "stakeholders"
  | "processes"
  | "objectives"
  | "risks"
  | "complaints"
  | "audits"
  | "capa"
  | "reviews"
  | "actions"
  | "documents"
  | "evidence";

type ItemStatus = "On track" | "Needs attention" | "In progress" | "Open" | "Under review" | "Closed" | "Draft" | "Approved" | "Overdue";

const tabs: { id: QualityTab; label: string; short: string }[] = [
  { id: "overview", label: "Overview", short: "OV" },
  { id: "standards", label: "Standards register", short: "ISO" },
  { id: "stakeholders", label: "Interested parties", short: "IP" },
  { id: "processes", label: "Processes & providers", short: "PR" },
  { id: "objectives", label: "Quality objectives", short: "QO" },
  { id: "risks", label: "Risks & opportunities", short: "RO" },
  { id: "complaints", label: "Complaints & appeals", short: "CA" },
  { id: "audits", label: "Internal audits", short: "AU" },
  { id: "capa", label: "Nonconformity & CAPA", short: "NC" },
  { id: "reviews", label: "Management review", short: "MR" },
  { id: "actions", label: "Action follow-up", short: "AF" },
  { id: "documents", label: "Controlled documents", short: "DC" },
  { id: "evidence", label: "Evidence traceability", short: "EV" },
];

const initialParties = [
  { id: 1, reference: "IP-001", group: "Customers / clients", needs: "Accessible learning and support services, clear information, fair processes, timely responses", channel: "Surveys, complaints, consultations", priority: "High" },
  { id: 2, reference: "IP-002", group: "Other beneficiaries", needs: "Consistent educational services and transparent service standards", channel: "Feedback forms, service reviews", priority: "High" },
  { id: 3, reference: "IP-003", group: "Service personnel", needs: "Responsive academic support, clear procedures, appropriate resources", channel: "Staff pulse surveys, meetings", priority: "High" },
  { id: 4, reference: "IP-004", group: "Administrative personnel", needs: "Clear workflows, training, tools, and cross-unit coordination", channel: "Staff surveys, process reviews", priority: "Medium" },
  { id: 5, reference: "IP-005", group: "Community / family contacts", needs: "Accessible service information, appropriate communication, and clear support pathways", channel: "Approved feedback channels", priority: "Medium" },
  { id: 6, reference: "IP-006", group: "Partners and customers", needs: "Relevant educational outcomes and responsive engagement", channel: "Follow-up surveys, consultations", priority: "Medium" },
  { id: 7, reference: "IP-007", group: "Partners and authorities", needs: "Reliable coordination, applicable requirements, timely reporting", channel: "Formal correspondence, reviews", priority: "High" },
];

const initialProcesses = [
  { id: 1, reference: "DEMO-PROC-02", name: "Client inquiry and assistance", owner: "Sample client services team", input: "Inquiry / request", output: "Resolved inquiry / referral", measure: "First-response time", provider: "Internal" },
  { id: 2, reference: "DEMO-PROC-03", name: "Records request", owner: "Sample administration team", input: "Verified request", output: "Released record / status update", measure: "Turnaround time", provider: "Internal" },
  { id: 3, reference: "DEMO-PROC-04", name: "Learning platform support", owner: "Sample digital services team", input: "Support ticket", output: "Resolved issue / escalation", measure: "Resolution rate", provider: "External platform + internal owner" },
  { id: 4, reference: "DEMO-PROC-05", name: "Facilities and accessibility support", owner: "Sample facilities team", input: "Facility request", output: "Safe and accessible service", measure: "Resolution and accessibility feedback", provider: "Internal / contracted services" },
  { id: 5, reference: "DEMO-PROC-01", name: "Feedback and complaints handling process", owner: "Sample CSM coordination function", input: "Survey feedback / complaint / appeal", output: "Acknowledged case, response, and improvement referral", measure: "Acknowledgement and resolution time", provider: "Internal" },
];

const initialObjectives = [
  { id: 1, reference: "DEMO-OBJ-01", objective: "Improve client satisfaction with support services", measure: "Average satisfaction score", target: "≥ 4.50 / 5", actual: "4.42 / 5", functionalArea: "Student Affairs & Services", accountableUnit: "Client Services Office", supportingUnits: ["ICT Office"], status: "Needs attention" as ItemStatus },
  { id: 2, reference: "DEMO-OBJ-02", objective: "Improve timely handling of complaints and appeals", measure: "Cases handled within approved service time", target: "≥ 90%", actual: "88%", functionalArea: "Administration", accountableUnit: "CSM Administration", supportingUnits: ["Registrar’s Office"], status: "Needs attention" as ItemStatus },
  { id: 3, reference: "DEMO-OBJ-03", objective: "Complete agreed corrective actions effectively", measure: "Actions closed after effectiveness check", target: "≥ 90%", actual: "75%", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Quality Assurance Office", supportingUnits: ["Process owners"], status: "In progress" as ItemStatus },
  { id: 4, reference: "DEMO-OBJ-04", objective: "Improve accessibility of feedback channels", measure: "Channels with accessibility review", target: "3 channels", actual: "2 channels", functionalArea: "ICT & Digital Services", accountableUnit: "ICT Office", supportingUnits: ["Quality Assurance Office", "Student Affairs Office"], status: "In progress" as ItemStatus },
];

const initialRisks = [
  { id: 1, reference: "DEMO-RISK-01", kind: "Risk", title: "Respondent identity exposed through free-text feedback", impact: "High", treatment: "Separate identity from answers; redact personal details; restrict case access", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Data Protection and Privacy Office", supportingUnits: ["ICT Office", "CSM Administration"], status: "Under review" as ItemStatus },
  { id: 2, reference: "DEMO-RISK-02", kind: "Risk", title: "Feedback results under-represent users with access barriers", impact: "High", treatment: "Offer accessible formats and assisted / alternative channels", functionalArea: "Student Affairs & Services", accountableUnit: "Student Affairs Office", supportingUnits: ["Facilities Office", "ICT Office"], status: "In progress" as ItemStatus },
  { id: 3, reference: "DEMO-RISK-03", kind: "Risk", title: "Low response rate creates misleading comparisons", impact: "Medium", treatment: "Show response counts, coverage, period, and suppression warnings", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "CSM Administration", supportingUnits: ["Service owners"], status: "Open" as ItemStatus },
  { id: 4, reference: "DEMO-RISK-04", kind: "Opportunity", title: "Use QR and service-link feedback at the point of service", impact: "Medium", treatment: "Pilot optional, accessible feedback invitations", functionalArea: "ICT & Digital Services", accountableUnit: "ICT Office", supportingUnits: ["CSM Administration"], status: "In progress" as ItemStatus },
];

const initialCases = [
  { id: "DEMO-C-001", type: "Complaint", topic: "Delayed service response", service: "Sample records request", received: "Dec 12, 2026", due: "Dec 22, 2026", stage: "Investigation", functionalArea: "Administration", accountableUnit: "Registrar’s Office", supportingUnits: ["CSM Administration"] },
  { id: "DEMO-A-002", type: "Appeal", topic: "Request for review of a sample decision", service: "Sample customer support", received: "Dec 14, 2026", due: "Dec 24, 2026", stage: "Acknowledged", functionalArea: "Student Affairs & Services", accountableUnit: "Student Affairs Office", supportingUnits: ["CSM Administration"] },
  { id: "DEMO-P-003", type: "Compliment", topic: "Helpful assistance", service: "Sample client inquiry", received: "Dec 16, 2026", due: "—", stage: "Recorded", functionalArea: "Administration", accountableUnit: "Client Services Office", supportingUnits: [] },
];

const initialAudits = [
  { id: "DEMO-AUD-01", process: "Feedback and complaints handling", criteria: "Approved internal procedure; applicable ISO requirements", date: "Jan 12, 2027", auditor: "Sample internal auditor", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Internal Audit Office", supportingUnits: ["CSM Administration", "Registrar’s Office"], status: "Planned" },
  { id: "DEMO-AUD-02", process: "Service catalogue and service standards", criteria: "Documented process and service commitments", date: "Jan 19, 2027", auditor: "Sample internal auditor", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Internal Audit Office", supportingUnits: ["Service catalogue owners"], status: "Planned" },
  { id: "DEMO-AUD-03", process: "Corrective-action effectiveness", criteria: "Corrective-action procedure and records", date: "Feb 02, 2027", auditor: "Sample follow-up auditor", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Internal Audit Office", supportingUnits: ["Quality Assurance Office", "Process owners"], status: "Follow-up" },
];

const initialFindings = [
  { id: "DEMO-NC-01", source: "Sample internal audit", finding: "Closure evidence is incomplete in a sample complaint record.", cause: "Cause analysis not yet completed", action: "Revise closure checklist and coach process personnel", effectiveness: "Pending sample check", functionalArea: "Administration", accountableUnit: "Registrar’s Office", supportingUnits: ["Quality Assurance Office"], status: "In progress" as ItemStatus },
  { id: "DEMO-NC-02", source: "Sample process review", finding: "A sample service standard has no recorded review date.", cause: "Review ownership was not assigned", action: "Assign document owner and review cycle", effectiveness: "Not yet verified", functionalArea: "Quality Assurance & Institutional Planning", accountableUnit: "Quality Assurance Office", supportingUnits: ["Document control function"], status: "Open" as ItemStatus },
];

const documents = [
  { code: "QMS-POL-001", title: "Quality policy", version: "Sample v1.0", owner: "Institutional leadership", review: "Upon institutional review", state: "Approval required" },
  { code: "EOMS-MAP-001", title: "Educational services process map", version: "Sample v0.2", owner: "Quality management function", review: "Annual / change-based", state: "Draft example" },
  { code: "CSM-MET-001", title: "Client satisfaction measurement methodology", version: "Sample v0.1", owner: "Quality Management Lead (sample)", review: "Before first live campaign", state: "Draft example" },
  { code: "QMS-PRO-002", title: "Complaints and appeals procedure", version: "Sample v0.1", owner: "Designated process owner", review: "Before operational use", state: "Draft example" },
  { code: "QMS-AUD-001", title: "Internal audit programme", version: "Sample v0.1", owner: "Internal audit function", review: "Annual planning cycle", state: "Draft example" },
  { code: "QMS-MR-001", title: "Management review record", version: "Sample template", owner: "Top management", review: "Each review meeting", state: "Template example" },
];

const crosswalk = [
  { area: "Organizational context and interested parties", educational: "4.1–4.3", quality: "4.1–4.3", system: "Institutional context, scope, stakeholder register" },
  { area: "Process approach and system interactions", educational: "4.4", quality: "4.4", system: "Process register, owners, inputs, outputs, KPIs" },
  { area: "Leadership and responsibilities", educational: "5.1–5.3", quality: "5.1–5.3", system: "Quality governance, policy, accountability" },
  { area: "Risks, opportunities, and objectives", educational: "6.1–6.2", quality: "6.1–6.2", system: "Risk register and measurable quality objectives" },
  { area: "Competence, communication, and records", educational: "7.2–7.5", quality: "7.2–7.5", system: "Training evidence, communications, document control" },
  { area: "Educational / service operations", educational: "8.1–8.7", quality: "8.1–8.7", system: "Service catalogue, requirements, provider controls" },
  { area: "Satisfaction, monitoring, and measurement", educational: "9.1.1–9.1.2", quality: "9.1.1–9.1.2", system: "Learner, beneficiary, staff satisfaction and KPIs" },
  { area: "Internal audit and management review", educational: "9.2–9.3", quality: "9.2–9.3", system: "Audit programme, findings, management review" },
  { area: "Nonconformity, corrective action, improvement", educational: "10.2–10.3", quality: "10.2–10.3", system: "NC register, root cause, CAPA, effectiveness" },
];

function QualityStatus({ value }: { value: string }) {
  const className = value.toLowerCase().replaceAll(/[^a-z0-9]+/g, "-");
  return <span className={`qa-status qa-status-${className}`}>{value}</span>;
}

function QualityPanelHeading({ title, description, trailing }: { title: string; description: string; trailing?: React.ReactNode }) {
  return <div className="qa-panel-heading"><div><h2>{title}</h2><p>{description}</p></div>{trailing}</div>;
}

function AccountabilityEditor({ value, onChange }: {
  value: ManagementActionAccountability;
  onChange: (updates: Partial<ManagementActionAccountability>) => void;
}) {
  const isStandardArea = ORGANIZATION_FUNCTIONAL_AREAS.some((area) => area === value.functionalArea);
  return <div className="qa-accountability-editor">
    <label><span>Functional area</span><select value={value.functionalArea} onChange={(event) => onChange({ functionalArea: event.target.value })}>
      {!isStandardArea ? <option value={value.functionalArea}>{value.functionalArea}</option> : null}
      {ORGANIZATION_FUNCTIONAL_AREAS.map((area) => <option key={area}>{area}</option>)}
    </select></label>
    <label><span>Accountable unit</span><input value={value.accountableUnit} maxLength={120} onChange={(event) => onChange({ accountableUnit: event.target.value })} /></label>
    <label><span>Supporting units · comma-separated</span><input value={value.supportingUnits.join(", ")} maxLength={360} onChange={(event) => onChange({ supportingUnits: parseSupportingUnits(event.target.value) })} /></label>
  </div>;
}

export default function QualityAssuranceDemo() {
  const [activeTab, setActiveTab] = useState<QualityTab>("overview");
  const [parties, setParties] = useState(initialParties);
  const [partyName, setPartyName] = useState("");
  const [partyNeed, setPartyNeed] = useState("");
  const [showPartyForm, setShowPartyForm] = useState(false);
  const [objectives, setObjectives] = useState(initialObjectives);
  const [risks, setRisks] = useState(initialRisks);
  const [riskTitle, setRiskTitle] = useState("");
  const [showRiskForm, setShowRiskForm] = useState(false);
  const [cases, setCases] = useState(initialCases);
  const [audits, setAudits] = useState(initialAudits);
  const [findings, setFindings] = useState(initialFindings);
  const [managementActions, setManagementActions] = useState<ManagementAction[]>(() => CSM_DEMO_MANAGEMENT_ACTIONS.map((item) => ({ ...item })));
  const [notice, setNotice] = useState("");

  function addParty(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const group = partyName.trim();
    const needs = partyNeed.trim();
    if (!group || !needs) return;
    const id = Math.max(0, ...parties.map((party) => party.id)) + 1;
    setParties((current) => [...current, {
      id,
      reference: `IP-${String(id).padStart(3, "0")}`,
      group,
      needs,
      channel: "To be confirmed",
      priority: "To assess",
    }]);
    setPartyName("");
    setPartyNeed("");
    setShowPartyForm(false);
    setNotice("Illustrative interested party added in this browser session only.");
  }

  function addRisk(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const title = riskTitle.trim();
    if (!title) return;
    const id = Math.max(0, ...risks.map((risk) => risk.id)) + 1;
    setRisks((current) => [...current, {
      id,
      reference: `DEMO-RISK-${String(id).padStart(2, "0")}`,
      kind: "Risk",
      title,
      impact: "To assess",
      treatment: "Treatment to be defined by the responsible process owner",
      functionalArea: "Quality Assurance & Institutional Planning",
      accountableUnit: "CSM Administration",
      supportingUnits: [],
      status: "Open" as ItemStatus,
    }]);
    setRiskTitle("");
    setShowRiskForm(false);
    setNotice("Illustrative risk entry added in this browser session only.");
  }

  function updateObjective(id: number, status: ItemStatus) {
    setObjectives((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    setNotice("Objective status changed in this browser session only.");
  }
  function updateObjectiveAccountability(id: number, updates: Partial<ManagementActionAccountability>) {
    setObjectives((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }

  function updateRisk(id: number, status: ItemStatus) {
    setRisks((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    setNotice("Risk status changed in this browser session only.");
  }
  function updateRiskAccountability(id: number, updates: Partial<ManagementActionAccountability>) {
    setRisks((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }

  function updateCase(id: string, stage: string) {
    setCases((current) => current.map((item) => item.id === id ? { ...item, stage } : item));
    setNotice("Case stage changed in this browser session only.");
  }
  function updateCaseAccountability(id: string, updates: Partial<ManagementActionAccountability>) {
    setCases((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }
  function updateAuditAccountability(id: string, updates: Partial<ManagementActionAccountability>) {
    setAudits((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }

  function updateFinding(id: string, status: ItemStatus) {
    setFindings((current) => current.map((item) => item.id === id ? { ...item, status } : item));
    setNotice("Corrective-action status changed in this browser session only.");
  }
  function updateFindingAccountability(id: string, updates: Partial<ManagementActionAccountability>) {
    setFindings((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }

  const sourceOptions = useMemo<ManagementActionSourceOption[]>(() => [
    { sourceType: "Management review", sourceRef: "MR-2026-DEMO", label: "CSM and quality management review", functionalArea: "Institutional Leadership & Governance", accountableUnit: "Top Management", supportingUnits: ["CSM Administration"] },
    ...objectives.map((item) => ({ sourceType: "Quality objective" as const, sourceRef: item.reference, label: item.objective, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...risks.map((item) => ({ sourceType: "Risk" as const, sourceRef: item.reference, label: item.title, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...cases.filter((item) => item.type === "Complaint" || item.type === "Appeal").map((item) => ({ sourceType: "Complaint / appeal" as const, sourceRef: item.id, label: item.type + " · " + item.topic, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...audits.map((item) => ({ sourceType: "Internal audit" as const, sourceRef: item.id, label: item.process, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...findings.map((item) => ({ sourceType: "CAPA finding" as const, sourceRef: item.id, label: item.finding, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...CSM_DEMO_IMPROVEMENT_RECORDS.map((item) => ({
      sourceType: "CSM improvement" as const,
      sourceRef: "CSM-IMP-" + String(item.id).padStart(3, "0"),
      label: item.service + " · " + item.sqdCode,
      functionalArea: item.service === "Library Borrowing and Assistance" ? "Library & Learning Resources" : item.service === "Assessment and Payment" ? "Finance & Auxiliary Services" : "Administration",
      accountableUnit: item.owner,
      supportingUnits: [],
    })),
  ], [objectives, risks, cases, audits, findings]);

  function addManagementAction(draft: ManagementActionDraft) {
    if (validateManagementActionDraft(draft, sourceOptions).length > 0) return;
    const action = createManagementAction(draft, nextManagementActionId(managementActions), sourceOptions);
    if (action) setManagementActions((current) => [...current, action]);
  }

  function updateManagementAction(id: string, updates: ManagementActionUpdates) {
    setManagementActions((current) => current.map((item) =>
      item.id === id && item.status !== "Closed" ? { ...item, ...updates } : item,
    ));
  }

  function transitionManagementAction(id: string, next: ManagementActionStatus): string | null {
    const action = managementActions.find((item) => item.id === id);
    if (!action) return "The selected action could not be found.";
    const result = applyManagementActionTransition(action, next);
    if (!result.ok) return result.message;
    setManagementActions((current) => current.map((item) => item.id === id ? result.action : item));
    return null;
  }

  return (
    <section className="qa-module">
      <div className="qa-safety-banner">
        <span className="qa-demo-dot" />
        <div><strong>ISO-ALIGNED DEMONSTRATION — NOT A CERTIFICATION RECORD</strong><p>All entries are synthetic examples. The school must validate its certificate scope, applicable requirements, processes, targets, and evidence before operational use.</p></div>
      </div>

      <div className="qa-tab-strip" role="tablist" aria-label="Quality and ISO demonstration sections">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            className={activeTab === tab.id ? "qa-tab active" : "qa-tab"}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.short}</span>{tab.label}
          </button>
        ))}
      </div>

      {notice ? <div className="qa-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}

      {activeTab === "overview" ? (
        <>
          <div className="qa-stat-grid">
            <article><span>Standards editions tracked</span><strong>3</strong><small>Current and transition references</small></article>
            <article><span>Interested-party groups</span><strong>{parties.length}</strong><small>Sample stakeholder register</small></article>
            <article><span>Quality objectives</span><strong>{objectives.length}</strong><small>Illustrative measures</small></article>
            <article><span>Open quality issues</span><strong>{findings.filter((item) => item.status !== "Closed").length + cases.filter((item) => item.stage !== "Closed").length}</strong><small>Sample cases and findings</small></article>
          </div>
          <div className="qa-content-grid">
            <article className="qa-card qa-card-wide">
              <QualityPanelHeading title="Integrated management-system view" description="One feedback and improvement cycle supporting EOMS and QMS processes." />
              <div className="qa-pdca">
                <div><b>PLAN</b><strong>Context · needs · risks · objectives</strong><small>Set service and educational quality direction.</small></div>
                <div><b>DO</b><strong>Processes · surveys · case handling</strong><small>Deliver and monitor educational services.</small></div>
                <div><b>CHECK</b><strong>KPIs · satisfaction · audits · review</strong><small>Evaluate performance and evidence.</small></div>
                <div><b>ACT</b><strong>Corrections · CAPA · improvement</strong><small>Address causes and verify effectiveness.</small></div>
              </div>
            </article>
            <article className="qa-card">
              <QualityPanelHeading title="Feedback populations" description="Do not limit satisfaction measurement to students alone." />
              <div className="qa-population-list">
                <div><span>L</span><strong>Customers / clients</strong><small>Learning and support experience</small></div>
                <div><span>B</span><strong>Other beneficiaries</strong><small>Those receiving or affected by education services</small></div>
                <div><span>S</span><strong>Staff</strong><small>Teaching and non-teaching personnel</small></div>
              </div>
              <p className="qa-footnote">ISO 21001:2025 calls for monitoring satisfaction of learners, other beneficiaries, and staff; methods should reflect the education-provider context.</p>
            </article>
          </div>
          <div className="qa-content-grid">
            <article className="qa-card qa-card-wide">
              <QualityPanelHeading title="Standards and transition watch" description="Use the applicable edition, not a single timeless checklist." trailing={<button type="button" className="qa-text-button" onClick={() => setActiveTab("standards")}>Open register →</button>} />
              <div className="qa-standard-mini-grid">
                <div><span className="qa-edition">ISO 21001:2025</span><QualityStatus value="Current edition" /><p>Educational Organization Management System</p></div>
                <div><span className="qa-edition">ISO 9001:2015</span><QualityStatus value="Transition reference" /><p>Existing edition reference stated for the institution</p></div>
                <div><span className="qa-edition">ISO 9001:2026</span><QualityStatus value="Current edition" /><p>QMS transition planning target</p></div>
              </div>
            </article>
            <article className="qa-card">
              <QualityPanelHeading title="Key evidence links" description="Follow findings through to decisions and actions." />
              <ul className="qa-link-list">
                <li>Feedback and complaints → process owner</li>
                <li>Performance trends → quality objectives</li>
                <li>Audit findings → corrective actions</li>
                <li>Risk treatment → management review</li>
                <li>Actions → effectiveness verification</li>
              </ul>
            </article>
          </div>
          <article className="qa-card">
            <QualityPanelHeading title="Recommended CSM scope" description="The platform should measure the whole service experience, not only the final rating." />
            <div className="qa-scope-grid">
              {["Academic and learning support", "Student-facing administrative services", "Digital and library services", "Facilities and accessibility", "Research and extension support", "Staff and internal support services"].map((item) => <span key={item}>{item}</span>)}
            </div>
            <p className="qa-footnote">These are suggested service categories for discovery only. They are not an approved organization service inventory or management-system scope.</p>
          </article>
        </>
      ) : null}

      {activeTab === "standards" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Standards edition register" description="Record the edition, organization certificate metadata, scope, certification body, audit cycle, and transition status after verification." />
            <div className="qa-standard-detail-grid">
              <div className="qa-standard-detail"><div className="qa-standard-detail-top"><span className="qa-edition">ISO 21001:2025</span><QualityStatus value="Current edition" /></div><h3>Educational organizations management systems</h3><p>Edition 2 · Published July 2025. This edition is an optional reference for educational organizations; assess its applicability to the organization&apos;s scope.</p><dl><div><dt>Organization certificate number</dt><dd>Not loaded</dd></div><div><dt>Certification body / scope</dt><dd>Awaiting verified certificate details</dd></div><div><dt>Evidence register</dt><dd>Not yet configured</dd></div></dl></div>
              <div className="qa-standard-detail"><div className="qa-standard-detail-top"><span className="qa-edition">ISO 9001:2015</span><QualityStatus value="Transition reference" /></div><h3>Quality management systems</h3><p>Previous edition, now withdrawn and superseded by ISO 9001:2026. Keep historical audit and certification records.</p><dl><div><dt>Existing certificate</dt><dd>Organization-reported; details not loaded</dd></div><div><dt>Transition deadline</dt><dd>30 September 2029</dd></div><div><dt>Certification body plan</dt><dd>To be confirmed with the certification body</dd></div></dl></div>
              <div className="qa-standard-detail"><div className="qa-standard-detail-top"><span className="qa-edition">ISO 9001:2026</span><QualityStatus value="Current edition" /></div><h3>Quality management systems</h3><p>Edition 6 · Published September 2026. Maintain the existing QMS and assess targeted updates for transition.</p><dl><div><dt>Transition assessment</dt><dd>Not started in this demo</dd></div><div><dt>Quality culture and ethics</dt><dd>Review leadership and staff awareness evidence</dd></div><div><dt>Risk and opportunity treatment</dt><dd>Review and update registers</dd></div></dl></div>
            </div>
            <p className="qa-footnote">The 2015 withdrawal does not by itself establish that an existing certificate has expired. Confirm the certificate validity, scope, and transition timetable with the issuing certification body. No certificate number, validity date, or accredited body has been invented here.</p>
          </article>
          <article className="qa-card">
            <QualityPanelHeading title="Illustrative clause-family crosswalk" description="A planning aid only. It is not a clause-by-clause conformity checklist or substitute for licensed copies of each standard." />
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Management-system focus</th><th>ISO 21001:2025</th><th>ISO 9001:2015 reference</th><th>ISO 9001:2026</th><th>CSM Portal support</th></tr></thead><tbody>{crosswalk.map((item) => <tr key={item.area}><td><strong>{item.area}</strong></td><td>{item.educational}</td><td>{item.quality}</td><td>{item.quality}</td><td>{item.system}</td></tr>)}</tbody></table></div>
          </article>
        </>
      ) : null}

      {activeTab === "stakeholders" ? (
        <article className="qa-card">
          <QualityPanelHeading title="Interested parties and needs register" description="Record relevant groups, their needs and expectations, how the institution monitors them, and when the needs are reviewed." trailing={<button type="button" className="qa-button qa-button-primary" onClick={() => setShowPartyForm((value) => !value)}>+ Add sample group</button>} />
          {showPartyForm ? <form className="qa-inline-form" onSubmit={addParty}><label htmlFor="qa-party-name">Group name</label><input id="qa-party-name" value={partyName} onChange={(event) => setPartyName(event.target.value)} maxLength={90} required placeholder="Example: Industry partners" /><label htmlFor="qa-party-needs">Needs / expectations</label><input id="qa-party-needs" value={partyNeed} onChange={(event) => setPartyNeed(event.target.value)} maxLength={220} required placeholder="Describe the needs to evaluate" /><button type="submit" className="qa-button qa-button-primary">Add to demo</button></form> : null}
          <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Interested party</th><th>Example needs / expectations</th><th>Monitoring method</th><th>Priority</th></tr></thead><tbody>{parties.map((party) => <tr key={party.id}><td>{party.reference ? <code>{party.reference}</code> : null}<strong>{party.group}</strong></td><td>{party.needs}</td><td>{party.channel}</td><td>{party.priority}</td></tr>)}</tbody></table></div>
          <p className="qa-footnote">Identify only groups relevant to the organization&apos;s approved scope and context. Do not treat this example list as a final stakeholder analysis.</p>
        </article>
      ) : null}

      {activeTab === "processes" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Educational and service process register" description="Connect the service catalogue to process ownership, inputs, outputs, measures, and interfaces." />
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Process / service</th><th>Owner (sample)</th><th>Input</th><th>Expected output</th><th>Performance measure</th><th>Provider model</th></tr></thead><tbody>{initialProcesses.map((process) => <tr key={process.id}><td><code>{process.reference}</code><strong>{process.name}</strong></td><td>{process.owner}</td><td>{process.input}</td><td>{process.output}</td><td>{process.measure}</td><td>{process.provider}</td></tr>)}</tbody></table></div>
          </article>
          <div className="qa-content-grid">
            <article className="qa-card"><QualityPanelHeading title="External provider controls" description="Evaluate externally provided products and services that affect educational or support service conformity." /><ul className="qa-check-list"><li>Define service requirements and acceptance criteria.</li><li>Assess provider capability and performance.</li><li>Monitor service-level issues and recurring failures.</li><li>Retain evaluation and follow-up evidence.</li></ul></article>
            <article className="qa-card"><QualityPanelHeading title="Educational-service lifecycle" description="Suggested areas for process owners to map." /><ul className="qa-check-list"><li>Understand learner and beneficiary requirements.</li><li>Design and review programmes or service changes.</li><li>Deliver, support, and evaluate services.</li><li>Address nonconforming outputs and improvement needs.</li></ul></article>
          </div>
          <p className="qa-footnote">The sample processes and providers are not the organization&apos;s verified process inventory. Confirm which academic, administrative, digital, and outsourced services fall within the approved system scope.</p>
        </>
      ) : null}

      {activeTab === "objectives" ? (
        <article className="qa-card">
          <QualityPanelHeading title="Quality objectives and performance measures" description="Each objective needs a target, measure, owner, review frequency, result, and action when performance is off target." />
          <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Objective</th><th>Measure</th><th>Illustrative target</th><th>Illustrative actual</th><th>Accountability</th><th>Demo status</th></tr></thead><tbody>{objectives.map((item) => <tr key={item.id}><td><code>{item.reference}</code><strong>{item.objective}</strong></td><td>{item.measure}</td><td>{item.target}</td><td>{item.actual}</td><td><AccountabilityEditor value={item} onChange={(updates) => updateObjectiveAccountability(item.id, updates)} /></td><td><select className="qa-select" value={item.status} onChange={(event) => updateObjective(item.id, event.target.value as ItemStatus)} aria-label={`Status for ${item.objective}`}><option>On track</option><option>Needs attention</option><option>In progress</option><option>Open</option><option>Closed</option></select></td></tr>)}</tbody></table></div>
          <p className="qa-footnote">All thresholds and actual values are invented for interface testing. The organization must approve measurable objectives, data sources, denominators, owners, review frequency, and reporting thresholds.</p>
        </article>
      ) : null}

      {activeTab === "risks" ? (
        <article className="qa-card">
          <QualityPanelHeading title="Risk and opportunity register" description="Capture causes, potential effects, existing controls, treatment, ownership, and periodic reassessment." trailing={<button type="button" className="qa-button qa-button-primary" onClick={() => setShowRiskForm((value) => !value)}>+ Add sample risk</button>} />
          {showRiskForm ? <form className="qa-inline-form" onSubmit={addRisk}><label htmlFor="qa-risk-title">Risk / opportunity statement</label><input id="qa-risk-title" value={riskTitle} onChange={(event) => setRiskTitle(event.target.value)} maxLength={160} placeholder="Describe a sample risk or opportunity" required /><button type="submit" className="qa-button qa-button-primary">Add to demo</button></form> : null}
          <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Type</th><th>Risk / opportunity</th><th>Impact</th><th>Example treatment / control</th><th>Accountability</th><th>Status</th></tr></thead><tbody>{risks.map((risk) => <tr key={risk.id}><td><QualityStatus value={risk.kind} /></td><td>{risk.reference ? <code>{risk.reference}</code> : null}<strong>{risk.title}</strong></td><td>{risk.impact}</td><td>{risk.treatment}</td><td><AccountabilityEditor value={risk} onChange={(updates) => updateRiskAccountability(risk.id, updates)} /></td><td><select className="qa-select" value={risk.status} onChange={(event) => updateRisk(risk.id, event.target.value as ItemStatus)} aria-label={`Status for ${risk.title}`}><option>Open</option><option>Under review</option><option>In progress</option><option>On track</option><option>Closed</option></select></td></tr>)}</tbody></table></div>
          <p className="qa-footnote">Use the institution-approved risk evaluation method. A simple severity label is not a complete risk analysis or proof that a risk has been treated.</p>
        </article>
      ) : null}

      {activeTab === "complaints" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Complaints, appeals, compliments, and suggestions" description="A survey rating is not a substitute for a traceable complaint or appeal handling process." />
            <div className="qa-case-flow">{["Received","Acknowledged","Assigned","Investigated","Response issued","Closed / appealed"].map((item,index) => <div key={item}><span>{index+1}</span><strong>{item}</strong></div>)}</div>
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Demo reference</th><th>Type</th><th>Topic</th><th>Service</th><th>Accountability</th><th>Received</th><th>Target response</th><th>Stage</th></tr></thead><tbody>{cases.map((item) => <tr key={item.id}><td><code>{item.id}</code></td><td>{item.type}</td><td><strong>{item.topic}</strong></td><td>{item.service}</td><td><AccountabilityEditor value={item} onChange={(updates) => updateCaseAccountability(item.id, updates)} /></td><td>{item.received}</td><td>{item.due}</td><td><select className="qa-select" value={item.stage} onChange={(event) => updateCase(item.id,event.target.value)} aria-label={`Stage for ${item.id}`}><option>Received</option><option>Acknowledged</option><option>Investigation</option><option>Response issued</option><option>Closed</option><option>Appealed</option><option>Recorded</option></select></td></tr>)}</tbody></table></div>
          </article>
          <div className="qa-content-grid">
            <article className="qa-card"><QualityPanelHeading title="Required workflow design" description="Recommended operational fields to approve." /><ul className="qa-check-list"><li>Unique case reference and date received.</li><li>Complaint, appeal, compliment, or suggestion classification.</li><li>Service, responsible unit, urgency, and impact.</li><li>Acknowledgement, investigation, response, escalation, and appeal history.</li><li>Resolution, closure rationale, and effectiveness / satisfaction follow-up.</li></ul></article>
            <article className="qa-card qa-privacy-card"><QualityPanelHeading title="Confidentiality boundary" description="Separate case identities from anonymous satisfaction analytics." /><p>Store only the minimum contact details needed for case handling in a restricted case record. Do not join complaint identity to anonymous survey answers or expose complainant details in public reports.</p><p>Access, retention, disclosure, and appeal rules require approval by the institution and its data protection function.</p></article>
          </div>
        </>
      ) : null}

      {activeTab === "audits" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Internal audit programme" description="Schedule independent, risk-informed audits and track criteria, scope, evidence references, findings, and follow-up." />
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Audit reference</th><th>Process / scope</th><th>Criteria (summary)</th><th>Planned date</th><th>Assigned auditor (sample)</th><th>Accountability</th><th>Status</th></tr></thead><tbody>{audits.map((item) => <tr key={item.id}><td><code>{item.id}</code></td><td><strong>{item.process}</strong></td><td>{item.criteria}</td><td>{item.date}</td><td>{item.auditor}</td><td><AccountabilityEditor value={item} onChange={(updates) => updateAuditAccountability(item.id, updates)} /></td><td><QualityStatus value={item.status} /></td></tr>)}</tbody></table></div>
          </article>
          <article className="qa-card"><QualityPanelHeading title="Audit record should retain" description="Evidence references need to be traceable, protected, and appropriate to the audit scope." /><div className="qa-scope-grid">{["Audit objectives and scope","Applicable criteria and version","Auditor competence and impartiality","Sampling approach and audit trail","Objective evidence references","Findings and conclusions","Corrective-action follow-up","Audit report approval"].map((item) => <span key={item}>{item}</span>)}</div></article>
          <p className="qa-footnote">Auditors must be competent and the audit process must preserve impartiality. The public demo contains no actual audit evidence or certification-body findings.</p>
        </>
      ) : null}

      {activeTab === "capa" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Nonconformity and corrective-action register" description="Capture the issue, correction or containment, root cause, planned action, implementation evidence, and effectiveness verification." />
            <div className="qa-capa-steps">{["Identify","Contain / correct","Analyse root cause","Implement action","Verify effectiveness","Close / learn"].map((item,index) => <div key={item}><span>{index+1}</span><strong>{item}</strong></div>)}</div>
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Reference</th><th>Source and finding</th><th>Root cause</th><th>Corrective action</th><th>Accountability</th><th>Effectiveness evidence</th><th>Status</th></tr></thead><tbody>{findings.map((item) => <tr key={item.id}><td><code>{item.id}</code></td><td><strong>{item.source}</strong><p className="qa-cell-note">{item.finding}</p></td><td>{item.cause}</td><td>{item.action}</td><td><AccountabilityEditor value={item} onChange={(updates) => updateFindingAccountability(item.id, updates)} /></td><td>{item.effectiveness}</td><td><select className="qa-select" value={item.status} onChange={(event) => updateFinding(item.id,event.target.value as ItemStatus)} aria-label={`Corrective action status for ${item.id}`}><option>Open</option><option>In progress</option><option>Needs attention</option><option>Closed</option></select></td></tr>)}</tbody></table></div>
          </article>
          <div className="qa-content-grid">
            <article className="qa-card"><QualityPanelHeading title="Root-cause tools" description="The system should support structured analysis without prescribing one tool for every case." /><div className="qa-scope-grid">{["Five Whys","Fishbone / cause-and-effect","Process mapping","Pareto analysis","Failure mode review","Trend and recurrence analysis"].map((item) => <span key={item}>{item}</span>)}</div></article>
            <article className="qa-card"><QualityPanelHeading title="Effectiveness gate" description="Do not close a corrective action merely because a task was marked complete." /><ul className="qa-check-list"><li>Implementation evidence is attached or referenced.</li><li>Effectiveness criteria are defined before verification.</li><li>Evidence shows the cause was addressed.</li><li>Recurrence is monitored for an approved period.</li><li>Authorized reviewer records the closure decision.</li></ul></article>
          </div>
        </>
      ) : null}

      {activeTab === "reviews" ? (
        <ManagementReviewDemo
          objectives={objectives}
          risks={risks}
          cases={cases}
          audits={audits}
          findings={findings}
          actions={managementActions}
          sourceOptions={sourceOptions}
          onAddAction={addManagementAction}
        />
      ) : null}

      {activeTab === "actions" ? (
        <ManagementActionFollowUpDemo
          actions={managementActions}
          sourceOptions={sourceOptions}
          onAddAction={addManagementAction}
          onUpdateAction={updateManagementAction}
          onTransitionAction={transitionManagementAction}
        />
      ) : null}

      {activeTab === "documents" ? (
        <>
          <article className="qa-card">
            <QualityPanelHeading title="Documented information register" description="Control policies, procedures, methods, forms, service standards, audit records, and management-review evidence." />
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Document reference</th><th>Title</th><th>Version</th><th>Owner</th><th>Review timing</th><th>Sample state</th></tr></thead><tbody>{documents.map((item) => <tr key={item.code}><td><code>{item.code}</code></td><td><strong>{item.title}</strong></td><td>{item.version}</td><td>{item.owner}</td><td>{item.review}</td><td><QualityStatus value={item.state} /></td></tr>)}</tbody></table></div>
          </article>
          <article className="qa-card"><QualityPanelHeading title="Document and record controls to implement" description="The live system should apply these controls after authentication and document governance approval." /><div className="qa-scope-grid">{["Approval before issue","Version and change history","Current version at point of use","Access and distribution control","External document identification","Retention and disposition rules","Record integrity and retrieval","Protected evidence references"].map((item) => <span key={item}>{item}</span>)}</div></article>
          <p className="qa-footnote">No actual organization quality document has been uploaded. These are example document references and workflow fields only.</p>
        </>
      ) : null}

      {activeTab === "evidence" ? <QualityEvidenceDemo /> : null}

      <div className="qa-footer-note">CSM Portal quality module · Demonstration only · Sample records are not approved institutional evidence.</div>
    </section>
  );
}
