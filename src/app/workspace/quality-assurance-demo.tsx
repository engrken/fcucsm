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
import { useDemoServiceRegister } from "./demo-service-register-context";
import {
  createQualityProcess,
  createQualityProvider,
  nextQualityProcessReference,
  nextQualityProviderReference,
  qualityProviderEvaluationError,
  requiresExternalProviderEvaluation,
  validateQualityProcessDraft,
  validateQualityProviderDraft,
  type QualityProcess,
  type QualityProcessDraft,
  type QualityProcessLinkOptions,
  type QualityProvider,
  type QualityProviderDraft,
  type QualityProviderEvaluationStatus,
  type QualityProviderKind,
} from "@/lib/quality-process";
import { CSM_DEMO_QUALITY_PROCESSES, CSM_DEMO_QUALITY_PROVIDERS } from "@/lib/quality-process-demo-data";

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
  { id: "DEMO-C-001", type: "Complaint", topic: "Delayed service response", serviceRef: "DEMO-SVC-01", received: "Dec 12, 2026", due: "Dec 22, 2026", stage: "Investigation", functionalArea: "Administration", accountableUnit: "Registrar’s Office", supportingUnits: ["CSM Administration"] },
  { id: "DEMO-A-002", type: "Appeal", topic: "Request for review of a sample decision", serviceRef: "DEMO-SVC-04", received: "Dec 14, 2026", due: "Dec 24, 2026", stage: "Acknowledged", functionalArea: "ICT & Digital Services", accountableUnit: "Information Technology Office", supportingUnits: ["CSM Administration"] },
  { id: "DEMO-P-003", type: "Compliment", topic: "Helpful library assistance", serviceRef: "DEMO-SVC-03", received: "Dec 16, 2026", due: "—", stage: "Recorded", functionalArea: "Library & Learning Resources", accountableUnit: "Library", supportingUnits: [] },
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
  const { services } = useDemoServiceRegister();
  const [activeTab, setActiveTab] = useState<QualityTab>("overview");
  const [parties, setParties] = useState(initialParties);
  const [processes, setProcesses] = useState<QualityProcess[]>(() => CSM_DEMO_QUALITY_PROCESSES.map((item) => ({ ...item, supportingUnits: [...item.supportingUnits], riskRefs: [...item.riskRefs] })));
  const [providers, setProviders] = useState<QualityProvider[]>(() => CSM_DEMO_QUALITY_PROVIDERS.map((item) => ({ ...item })));
  const [showProcessForm, setShowProcessForm] = useState(false);
  const [processDraft, setProcessDraft] = useState<QualityProcessDraft>(() => ({
    name: "", serviceRef: "", functionalArea: "Administration", accountableUnit: "", supportingUnits: [],
    input: "", output: "", indicator: "", target: "", actual: "Not yet measured",
    reviewFrequency: "Monthly", providerRef: CSM_DEMO_QUALITY_PROVIDERS[0]?.reference ?? "", riskRefs: [], status: "Draft",
  }));
  const [processErrors, setProcessErrors] = useState<string[]>([]);
  const [showProviderForm, setShowProviderForm] = useState(false);
  const [providerDraft, setProviderDraft] = useState<QualityProviderDraft>(() => ({
    name: "", kind: "External provider", scope: "", accountableUnit: "", evaluationStatus: "Not assessed",
    reviewFrequency: "Quarterly", nextReviewDate: "2027-03-31", evidenceReference: "",
  }));
  const [providerErrors, setProviderErrors] = useState<string[]>([]);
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

  const processLinkOptions = useMemo<QualityProcessLinkOptions>(() => ({
    serviceRefs: services.map((service) => service.code),
    providerRefs: providers.map((provider) => provider.reference),
    riskRefs: risks.map((risk) => risk.reference),
  }), [services, providers, risks]);

  function updateProcess(id: number, updates: Partial<QualityProcessDraft>) {
    setProcesses((current) => current.map((item) => item.id === id ? { ...item, ...updates } : item));
  }

  function addProcess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateQualityProcessDraft(processDraft, processLinkOptions);
    setProcessErrors(errors);
    if (errors.length > 0) return;
    const id = Math.max(0, ...processes.map((item) => item.id)) + 1;
    const record = createQualityProcess(processDraft, id, nextQualityProcessReference(processes), processLinkOptions);
    if (!record) {
      setProcessErrors(["The process could not be added. Review its service, provider, risk, and accountability links."]);
      return;
    }
    setProcesses((current) => [...current, record]);
    setProcessDraft({
      name: "", serviceRef: "", functionalArea: "Administration", accountableUnit: "", supportingUnits: [],
      input: "", output: "", indicator: "", target: "", actual: "Not yet measured",
      reviewFrequency: "Monthly", providerRef: providers[0]?.reference ?? "", riskRefs: [], status: "Draft",
    });
    setProcessErrors([]);
    setShowProcessForm(false);
    setNotice("Sample process added and linked in this browser session only.");
  }

  function updateProvider(id: number, updates: Partial<QualityProviderDraft>): boolean {
    const provider = providers.find((item) => item.id === id);
    if (!provider) return false;
    const updated = { ...provider, ...updates };
    const error = qualityProviderEvaluationError(updated, updated.evaluationStatus, updated.evidenceReference, updated.nextReviewDate);
    if (error) {
      setNotice(error);
      return false;
    }
    setProviders((current) => current.map((item) => item.id === id ? updated : item));
    return true;
  }

  function updateProviderEvaluation(id: number, evaluationStatus: QualityProviderEvaluationStatus) {
    if (updateProvider(id, { evaluationStatus })) {
      setNotice("Provider evaluation status changed in this browser session only.");
    }
  }

  function addProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateQualityProviderDraft(providerDraft, providers);
    setProviderErrors(errors);
    if (errors.length > 0) return;
    const id = Math.max(0, ...providers.map((item) => item.id)) + 1;
    const record = createQualityProvider(providerDraft, id, nextQualityProviderReference(providers), providers);
    if (!record) {
      setProviderErrors(["The provider could not be added. Review the provider type, scope, ownership, and evaluation details."]);
      return;
    }
    setProviders((current) => [...current, record]);
    setProviderDraft({
      name: "", kind: "External provider", scope: "", accountableUnit: "", evaluationStatus: "Not assessed",
      reviewFrequency: "Quarterly", nextReviewDate: "2027-03-31", evidenceReference: "",
    });
    setProviderErrors([]);
    setShowProviderForm(false);
    setNotice("Sample provider added in this browser session only.");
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
  function updateCaseService(id: string, serviceRef: string) {
    const service = services.find((item) => item.code === serviceRef);
    setCases((current) => current.map((item) => item.id === id ? {
      ...item,
      serviceRef,
      functionalArea: service?.functionalArea ?? item.functionalArea,
      accountableUnit: service?.unit ?? item.accountableUnit,
    } : item));
    setNotice("Complaint / appeal service link and default accountability updated in this browser session only.");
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
    ...cases.filter((item) => item.type === "Complaint" || item.type === "Appeal").map((item) => {
      const service = services.find((entry) => entry.code === item.serviceRef);
      return { sourceType: "Complaint / appeal" as const, sourceRef: item.id, label: item.type + " · " + item.topic + (service ? " · " + service.name : ""), functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits };
    }),
    ...audits.map((item) => ({ sourceType: "Internal audit" as const, sourceRef: item.id, label: item.process, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...findings.map((item) => ({ sourceType: "CAPA finding" as const, sourceRef: item.id, label: item.finding, functionalArea: item.functionalArea, accountableUnit: item.accountableUnit, supportingUnits: item.supportingUnits })),
    ...CSM_DEMO_IMPROVEMENT_RECORDS.map((item) => {
      const service = services.find((entry) => entry.code === item.serviceRef);
      return {
        sourceType: "CSM improvement" as const,
        sourceRef: "CSM-IMP-" + String(item.id).padStart(3, "0"),
        label: (service?.name ?? item.serviceRef) + " · " + item.sqdCode,
        functionalArea: service?.functionalArea ?? "Administration",
        accountableUnit: service?.unit ?? item.owner,
        supportingUnits: [],
      };
    }),
  ], [objectives, risks, cases, audits, findings, services]);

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
        <div className="qa-process-workspace">
          <div className="qa-process-summary">
            <article><span>Mapped processes</span><strong>{processes.length}</strong><small>Illustrative end-to-end workflows</small></article>
            <article><span>Linked catalogue services</span><strong>{processes.filter((item) => Boolean(item.serviceRef)).length}</strong><small>Existing demonstration service references</small></article>
            <article><span>External / shared providers</span><strong>{providers.filter(requiresExternalProviderEvaluation).length}</strong><small>Require evaluation and review records</small></article>
            <article><span>Processes needing attention</span><strong>{processes.filter((item) => item.status === "Needs attention").length}</strong><small>Sample KPI results below target</small></article>
          </div>

          <article className="qa-card">
            <QualityPanelHeading
              title="Process register and service map"
              description="Each process has an accountable owner, service link, input/output, provider, performance indicator, review cycle, and related risk references."
              trailing={<button type="button" className="qa-button qa-button-primary" onClick={() => { setShowProcessForm((value) => !value); setProcessErrors([]); }}>+ Add sample process</button>}
            />
            {showProcessForm ? (
              <form className="qa-process-form" onSubmit={addProcess}>
                <div className="qa-process-form-heading"><strong>New process record</strong><small>References are generated from this demonstration register.</small></div>
                <label><span>Process name</span><input value={processDraft.name} onChange={(event) => setProcessDraft((current) => ({ ...current, name: event.target.value }))} maxLength={140} required /></label>
                <label><span>Linked service catalogue entry</span><select value={processDraft.serviceRef} onChange={(event) => setProcessDraft((current) => ({ ...current, serviceRef: event.target.value }))}><option value="">Supporting process — no direct service link</option>{services.map((service) => <option key={service.code} value={service.code}>{service.code} · {service.name} ({service.status})</option>)}</select></label>
                <div className="qa-process-form-wide"><AccountabilityEditor value={processDraft} onChange={(updates) => setProcessDraft((current) => ({ ...current, ...updates }))} /></div>
                <label><span>Process input</span><textarea value={processDraft.input} onChange={(event) => setProcessDraft((current) => ({ ...current, input: event.target.value }))} rows={2} maxLength={360} required /></label>
                <label><span>Expected output</span><textarea value={processDraft.output} onChange={(event) => setProcessDraft((current) => ({ ...current, output: event.target.value }))} rows={2} maxLength={360} required /></label>
                <label><span>Performance indicator</span><input value={processDraft.indicator} onChange={(event) => setProcessDraft((current) => ({ ...current, indicator: event.target.value }))} maxLength={140} required /></label>
                <label><span>Target</span><input value={processDraft.target} onChange={(event) => setProcessDraft((current) => ({ ...current, target: event.target.value }))} maxLength={90} required placeholder="e.g. ≥ 90% within 3 working days" /></label>
                <label><span>Latest result (sample)</span><input value={processDraft.actual} onChange={(event) => setProcessDraft((current) => ({ ...current, actual: event.target.value }))} maxLength={90} required /></label>
                <label><span>Review frequency</span><select value={processDraft.reviewFrequency} onChange={(event) => setProcessDraft((current) => ({ ...current, reviewFrequency: event.target.value }))}><option>Monthly</option><option>Quarterly</option><option>Per semester</option><option>Annually</option></select></label>
                <label><span>Responsible provider / delivering unit</span><select value={processDraft.providerRef} onChange={(event) => setProcessDraft((current) => ({ ...current, providerRef: event.target.value }))}>{providers.map((provider) => <option key={provider.reference} value={provider.reference}>{provider.reference} · {provider.name}</option>)}</select></label>
                <label><span>Process status</span><select value={processDraft.status} onChange={(event) => setProcessDraft((current) => ({ ...current, status: event.target.value as QualityProcessDraft["status"] }))}><option>Draft</option><option>On track</option><option>Needs attention</option></select></label>
                <label className="qa-process-form-wide"><span>Related risk / opportunity references · select multiple</span><select multiple size={Math.min(Math.max(risks.length, 3), 5)} value={processDraft.riskRefs} onChange={(event) => setProcessDraft((current) => ({ ...current, riskRefs: Array.from(event.target.selectedOptions, (option) => option.value) }))}>{risks.map((risk) => <option key={risk.reference} value={risk.reference}>{risk.reference} · {risk.title}</option>)}</select></label>
                {processErrors.length > 0 ? <ul className="qa-form-errors" role="alert">{processErrors.map((error) => <li key={error}>{error}</li>)}</ul> : null}
                <div className="qa-process-form-actions"><button type="submit" className="qa-button qa-button-primary">Add process</button><button type="button" className="qa-button" onClick={() => { setShowProcessForm(false); setProcessErrors([]); }}>Cancel</button></div>
              </form>
            ) : null}

            <div className="qa-process-list">
              {processes.map((process) => {
                const service = services.find((item) => item.code === process.serviceRef);
                const provider = providers.find((item) => item.reference === process.providerRef);
                const linkedRisks = process.riskRefs.map((reference) => risks.find((risk) => risk.reference === reference)).filter((risk): risk is (typeof risks)[number] => Boolean(risk));
                return (
                  <article className="qa-process-card" key={process.id}>
                    <header className="qa-process-card-heading">
                      <div><code>{process.reference}</code><h3>{process.name}</h3><small>{service ? service.code + " · " + service.name : "Supporting process — no direct service catalogue entry"}</small></div>
                      <QualityStatus value={process.status} />
                    </header>
                    <div className="qa-process-card-summary">
                      <div><span>Accountable unit</span><strong>{process.accountableUnit}</strong><small>{process.functionalArea}</small></div>
                      <div><span>Provider</span><strong>{provider?.name ?? "Provider reference unavailable"}</strong><small>{provider?.kind ?? "Review the provider link"}</small></div>
                      <div><span>Related risks / opportunities</span><strong>{linkedRisks.length ? linkedRisks.map((risk) => risk.reference).join(", ") : "No linked risk"}</strong><small>{linkedRisks.map((risk) => risk.title).join(" · ") || "No relationship recorded"}</small></div>
                    </div>
                    <div className="qa-process-kpi-grid">
                      <div><span>Performance indicator</span><strong>{process.indicator}</strong></div>
                      <div><span>Target</span><strong>{process.target}</strong></div>
                      <div><span>Latest result · sample</span><strong>{process.actual}</strong></div>
                      <div><span>Review frequency</span><strong>{process.reviewFrequency}</strong></div>
                    </div>
                    <details className="qa-process-edit">
                      <summary>Edit process mapping and accountability</summary>
                      <div className="qa-process-editor-grid">
                        <label><span>Process name</span><input value={process.name} maxLength={140} onChange={(event) => updateProcess(process.id, { name: event.target.value })} /></label>
                        <label><span>Linked service</span><select value={process.serviceRef} onChange={(event) => updateProcess(process.id, { serviceRef: event.target.value })}><option value="">Supporting process — no direct service link</option>{services.map((item) => <option key={item.code} value={item.code}>{item.code} · {item.name}</option>)}</select></label>
                        <label><span>Responsible provider / delivering unit</span><select value={process.providerRef} onChange={(event) => updateProcess(process.id, { providerRef: event.target.value })}>{providers.map((item) => <option key={item.reference} value={item.reference}>{item.reference} · {item.name}</option>)}</select></label>
                        <label><span>Process status</span><select value={process.status} onChange={(event) => updateProcess(process.id, { status: event.target.value as QualityProcessDraft["status"] })}><option>Draft</option><option>On track</option><option>Needs attention</option></select></label>
                        <div className="qa-process-editor-wide"><AccountabilityEditor value={process} onChange={(updates) => updateProcess(process.id, updates)} /></div>
                        <label><span>Process input</span><textarea value={process.input} rows={2} maxLength={360} onChange={(event) => updateProcess(process.id, { input: event.target.value })} /></label>
                        <label><span>Expected output</span><textarea value={process.output} rows={2} maxLength={360} onChange={(event) => updateProcess(process.id, { output: event.target.value })} /></label>
                        <label><span>Performance indicator</span><input value={process.indicator} maxLength={140} onChange={(event) => updateProcess(process.id, { indicator: event.target.value })} /></label>
                        <label><span>Target</span><input value={process.target} maxLength={90} onChange={(event) => updateProcess(process.id, { target: event.target.value })} /></label>
                        <label><span>Latest result · sample</span><input value={process.actual} maxLength={90} onChange={(event) => updateProcess(process.id, { actual: event.target.value })} /></label>
                        <label><span>Review frequency</span><select value={process.reviewFrequency} onChange={(event) => updateProcess(process.id, { reviewFrequency: event.target.value })}><option>Monthly</option><option>Quarterly</option><option>Per semester</option><option>Annually</option></select></label>
                        <label className="qa-process-editor-wide"><span>Related risks / opportunities · select multiple</span><select multiple size={Math.min(Math.max(risks.length, 3), 5)} value={process.riskRefs} onChange={(event) => updateProcess(process.id, { riskRefs: Array.from(event.target.selectedOptions, (option) => option.value) })}>{risks.map((risk) => <option key={risk.reference} value={risk.reference}>{risk.reference} · {risk.title}</option>)}</select></label>
                      </div>
                    </details>
                  </article>
                );
              })}
            </div>
            <p className="qa-footnote">Service, provider, and risk references point to the shared browser-session registers. New services added in the Service Catalogue are immediately available for process mapping and complaint / appeal linking. Questionnaire collection still requires an explicit service binding.</p>
          </article>

          <article className="qa-card">
            <QualityPanelHeading
              title="Provider and externally supplied service register"
              description="Keep the institutional process owner accountable while recording the provider, service scope, evaluation, evidence reference, and next review."
              trailing={<button type="button" className="qa-button qa-button-primary" onClick={() => { setShowProviderForm((value) => !value); setProviderErrors([]); }}>+ Add sample provider</button>}
            />
            {showProviderForm ? (
              <form className="qa-provider-form" onSubmit={addProvider}>
                <div className="qa-process-form-heading"><strong>New provider-register entry</strong><small>Use an organizational unit for internal delivery or a generic supplier label for an external provider.</small></div>
                <label><span>Provider / unit name</span><input value={providerDraft.name} onChange={(event) => setProviderDraft((current) => ({ ...current, name: event.target.value }))} maxLength={120} required /></label>
                <label><span>Provider type</span><select value={providerDraft.kind} onChange={(event) => setProviderDraft((current) => ({ ...current, kind: event.target.value as QualityProviderKind, evaluationStatus: event.target.value === "Internal unit" ? "Internal control" : current.evaluationStatus === "Internal control" ? "Not assessed" : current.evaluationStatus }))}>{["Internal unit", "External provider", "Contracted service", "Shared service"].map((kind) => <option key={kind}>{kind}</option>)}</select></label>
                <label><span>Internal accountable unit</span><input value={providerDraft.accountableUnit} onChange={(event) => setProviderDraft((current) => ({ ...current, accountableUnit: event.target.value }))} maxLength={120} required /></label>
                <label className="qa-process-form-wide"><span>Provider scope / supplied service</span><textarea value={providerDraft.scope} onChange={(event) => setProviderDraft((current) => ({ ...current, scope: event.target.value }))} rows={2} maxLength={360} required /></label>
                {providerDraft.kind !== "Internal unit" ? <>
                  <label><span>Review frequency</span><select value={providerDraft.reviewFrequency} onChange={(event) => setProviderDraft((current) => ({ ...current, reviewFrequency: event.target.value }))}><option>Quarterly</option><option>Monthly</option><option>Per semester</option><option>Annually</option></select></label>
                  <label><span>Next review date</span><input type="date" value={providerDraft.nextReviewDate} onChange={(event) => setProviderDraft((current) => ({ ...current, nextReviewDate: event.target.value }))} /></label>
                  <label className="qa-process-form-wide"><span>Evaluation evidence reference · optional while not assessed</span><input value={providerDraft.evidenceReference} onChange={(event) => setProviderDraft((current) => ({ ...current, evidenceReference: event.target.value }))} maxLength={120} /></label>
                </> : null}
                {providerErrors.length > 0 ? <ul className="qa-form-errors" role="alert">{providerErrors.map((error) => <li key={error}>{error}</li>)}</ul> : null}
                <div className="qa-process-form-actions"><button type="submit" className="qa-button qa-button-primary">Add provider</button><button type="button" className="qa-button" onClick={() => { setShowProviderForm(false); setProviderErrors([]); }}>Cancel</button></div>
              </form>
            ) : null}

            <div className="qa-provider-list">
              {providers.map((provider) => {
                const external = requiresExternalProviderEvaluation(provider);
                const linkedProcessNames = processes.filter((process) => process.providerRef === provider.reference).map((process) => process.name);
                return (
                  <article className="qa-provider-card" key={provider.id}>
                    <header><div><code>{provider.reference}</code><h3>{provider.name}</h3><small>{provider.kind} · {linkedProcessNames.length} linked process(es)</small></div><QualityStatus value={provider.evaluationStatus} /></header>
                    <div className="qa-provider-editor">
                      <label><span>Provider classification</span><select value={provider.kind} onChange={(event) => { const kind = event.target.value as QualityProviderKind; updateProvider(provider.id, { kind, evaluationStatus: kind === "Internal unit" ? "Internal control" : provider.evaluationStatus === "Internal control" ? "Not assessed" : provider.evaluationStatus }); }}><option>Internal unit</option><option>External provider</option><option>Contracted service</option><option>Shared service</option></select></label>
                      <label><span>Internal accountable unit</span><input value={provider.accountableUnit} maxLength={120} onChange={(event) => updateProvider(provider.id, { accountableUnit: event.target.value })} /></label>
                      <label className="qa-provider-wide"><span>Scope / supplied service</span><textarea rows={2} maxLength={360} value={provider.scope} onChange={(event) => updateProvider(provider.id, { scope: event.target.value })} /></label>
                      {external ? <>
                        <label><span>Evaluation status</span><select value={provider.evaluationStatus} onChange={(event) => updateProviderEvaluation(provider.id, event.target.value as QualityProviderEvaluationStatus)}>{["Not assessed", "Acceptable", "Conditionally accepted", "Needs action"].map((status) => <option key={status}>{status}</option>)}</select></label>
                        <label><span>Review frequency</span><select value={provider.reviewFrequency} onChange={(event) => updateProvider(provider.id, { reviewFrequency: event.target.value })}><option>Monthly</option><option>Quarterly</option><option>Per semester</option><option>Annually</option></select></label>
                        <label><span>Next review date</span><input type="date" value={provider.nextReviewDate} onChange={(event) => updateProvider(provider.id, { nextReviewDate: event.target.value })} /></label>
                        <label className="qa-provider-wide"><span>Evaluation evidence reference</span><input value={provider.evidenceReference} maxLength={120} placeholder="Enter an approved evidence reference" onChange={(event) => updateProvider(provider.id, { evidenceReference: event.target.value })} /></label>
                      </> : <p className="qa-provider-internal-note">Internal service unit: monitor through the organization&apos;s process controls, KPI review, and internal audit programme. External-provider approval is not applicable.</p>}
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="qa-footnote">A provider status is only a demonstration control. The portal has no contract repository, vendor due-diligence workflow, SLA monitoring feed, or evidence file storage. “Acceptable” and “Conditionally accepted” require an evidence reference and a scheduled next review.</p>
          </article>

          <div className="qa-content-grid">
            <article className="qa-card"><QualityPanelHeading title="External provider controls" description="Minimum control points for externally supplied products and services." /><ul className="qa-check-list"><li>Define scope, acceptance criteria, service levels, and applicable requirements.</li><li>Evaluate provider capability and risks before approval or renewal.</li><li>Monitor incidents, service-level performance, and recurring failures.</li><li>Retain evaluation decisions and follow-up evidence under approved retention rules.</li></ul></article>
            <article className="qa-card"><QualityPanelHeading title="Educational-service lifecycle" description="Suggested areas for process owners to map." /><ul className="qa-check-list"><li>Understand learner and beneficiary requirements.</li><li>Design and review programmes or service changes.</li><li>Deliver, support, and evaluate services.</li><li>Address nonconforming outputs and improvement needs.</li></ul></article>
          </div>
          <p className="qa-footnote">The sample processes and providers are not the organization&apos;s verified process inventory. Confirm applicable services, accountable units, external providers, performance targets, and approved system scope before operational use.</p>
        </div>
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
            <div className="qa-table-wrap"><table className="qa-table"><thead><tr><th>Demo reference</th><th>Type</th><th>Topic</th><th>Linked catalogue service</th><th>Accountability</th><th>Received</th><th>Target response</th><th>Stage</th></tr></thead><tbody>{cases.map((item) => {
              const service = services.find((entry) => entry.code === item.serviceRef);
              return <tr key={item.id}><td><code>{item.id}</code></td><td>{item.type}</td><td><strong>{item.topic}</strong></td><td><select className="qa-select" value={item.serviceRef} onChange={(event) => updateCaseService(item.id, event.target.value)} aria-label={`Service for ${item.id}`}><option value="">Unlinked service</option>{services.map((entry) => <option key={entry.code} value={entry.code}>{entry.code} · {entry.name}</option>)}</select><small className="qa-cell-note">{service ? service.functionalArea + " · " + service.unit : "No service reference selected"}</small></td><td><AccountabilityEditor value={item} onChange={(updates) => updateCaseAccountability(item.id, updates)} /></td><td>{item.received}</td><td>{item.due}</td><td><select className="qa-select" value={item.stage} onChange={(event) => updateCase(item.id,event.target.value)} aria-label={`Stage for ${item.id}`}><option>Received</option><option>Acknowledged</option><option>Investigation</option><option>Response issued</option><option>Closed</option><option>Appealed</option><option>Recorded</option></select></td></tr>;
            })}</tbody></table></div>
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
