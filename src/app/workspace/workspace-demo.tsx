"use client";

import Link from "next/link";
import QualityAssuranceDemo from "./quality-assurance-demo";
import OrganizationSetupDemo from "./organization-setup-demo";
import CsmQuestionnaireDemo from "./csm-questionnaire-demo";
import CsmAdministrationDemo from "./csm-administration-demo";
import CsmReportDemo from "./csm-report-demo";
import CsmImprovementDemo from "./csm-improvement-demo";
import { csmDemoResponses } from "@/lib/csm-demo-data";
import { ORGANIZATION_FUNCTIONAL_AREAS, DEFAULT_ORGANIZATION_FUNCTIONAL_AREA } from "@/lib/organization-setup";
import { useMemo, useState, type FormEvent } from "react";

type SectionKey = "overview" | "services" | "questionnaires" | "administration" | "responses" | "reports" | "improvements" | "quality" | "settings";
type WorkspaceHref = "/workspace" | "/workspace/services" | "/workspace/questionnaires" | "/workspace/administration" | "/workspace/responses" | "/workspace/reports" | "/workspace/improvements" | "/workspace/quality" | "/workspace/settings";
type DemoStatus = "Draft" | "In review" | "Published" | "Active" | "Paused" | "Closed" | "In progress" | "Completed";

const navigation: { key: SectionKey; label: string; short: string; href: WorkspaceHref }[] = [
  { key: "overview", label: "Overview", short: "OV", href: "/workspace" },
  { key: "services", label: "Service catalogue", short: "SV", href: "/workspace/services" },
  { key: "questionnaires", label: "Questionnaires", short: "QU", href: "/workspace/questionnaires" },
  { key: "administration", label: "CSM administration", short: "CS", href: "/workspace/administration" },
  { key: "responses", label: "Feedback responses", short: "FB", href: "/workspace/responses" },
  { key: "reports", label: "Reports & analytics", short: "RA", href: "/workspace/reports" },
  { key: "improvements", label: "Improvement actions", short: "IA", href: "/workspace/improvements" },
  { key: "quality", label: "Quality & ISO", short: "QI", href: "/workspace/quality" },
  { key: "settings", label: "Organization setup", short: "OR", href: "/workspace/settings" },
];

const initialServices = [
  { id: 1, code: "DEMO-SVC-01", name: "Request for Academic Records", functionalArea: "Administration", unit: "Registrar’s Office", category: "Academic records", status: "Active" as DemoStatus },
  { id: 2, code: "DEMO-SVC-02", name: "Assessment and Payment", functionalArea: "Finance & Auxiliary Services", unit: "Cashier’s Office", category: "Financial services", status: "Active" as DemoStatus },
  { id: 3, code: "DEMO-SVC-03", name: "Library Borrowing and Assistance", functionalArea: "Library & Learning Resources", unit: "Library", category: "Learning resources", status: "Active" as DemoStatus },
  { id: 4, code: "DEMO-SVC-04", name: "Internal IT Service Request", functionalArea: "ICT & Digital Services", unit: "Information Technology Office", category: "Internal support", status: "Active" as DemoStatus },
];



function StatusPill({ status }: { status: DemoStatus }) {
  return <span className={`status-pill status-${status.toLowerCase().replaceAll(" ", "-")}`}>{status}</span>;
}

function PageHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="demo-page-heading"><p className="eyebrow">{eyebrow}</p><h1>{title}</h1><p>{description}</p></div>;
}

export default function DemoWorkspace({ section }: { section: string }) {
  const activeSection = navigation.some((item) => item.key === section) ? section as SectionKey : "overview";
  const activeLabel = navigation.find((item) => item.key === activeSection)?.label ?? "Overview";
  const [services, setServices] = useState(initialServices);
  const [serviceName, setServiceName] = useState("");
  const [serviceFunctionalArea, setServiceFunctionalArea] = useState(DEFAULT_ORGANIZATION_FUNCTIONAL_AREA);
  const [serviceUnit, setServiceUnit] = useState("");
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [responseFilter, setResponseFilter] = useState("All");
  const [demoNotice, setDemoNotice] = useState("");

  const filteredResponses = useMemo(
    () => responseFilter === "All" ? csmDemoResponses : csmDemoResponses.filter((response) => typeof response.answers.sqd0 === "number" && String(response.answers.sqd0) === responseFilter),
    [responseFilter],
  );


  function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = serviceName.trim();
    if (!name || serviceUnit.trim().length < 2) {
      setDemoNotice("Enter a service name and an accountable organizational unit.");
      return;
    }
    setServices((current) => [...current, {
      id: Math.max(0, ...current.map((service) => service.id)) + 1,
      code: `DEMO-SVC-${String(current.length + 1).padStart(2, "0")}`,
      name,
      functionalArea: serviceFunctionalArea,
      unit: serviceUnit.trim(),
      category: "Demo entry",
      status: "Draft",
    }]);
    setServiceName("");
    setServiceUnit("");
    setShowServiceForm(false);
    setDemoNotice("Sample service added in this browser session only.");
  }



  const headingBySection: Record<SectionKey, { eyebrow: string; title: string; description: string }> = {
    overview: { eyebrow: "WORKSPACE OVERVIEW", title: "Good day. Welcome to CSM Portal.", description: "A sample dashboard for completed service transactions, client feedback coverage, CSM results, and continuous improvement actions." },
    services: { eyebrow: "ORGANIZATION DIRECTORY", title: "Service catalogue", description: "Explore a sample directory of organizational services and the units responsible for them." },
    questionnaires: { eyebrow: "INSTRUMENT GOVERNANCE", title: "CSM questionnaires", description: "Select the applicable harmonized reference or education-institution profile, review channel wording, and preview controlled version approval." },
    administration: { eyebrow: "POST-SERVICE MEASUREMENT", title: "CSM administration", description: "Monitor measurement periods, completed service transactions, responsible offices, and feedback response coverage." },
    responses: { eyebrow: "CLIENT FEEDBACK", title: "Feedback responses", description: "Review the same eight anonymous synthetic answer records used by reports and analytics. No real client response is displayed or stored." },
    reports: { eyebrow: "QUALITY INSIGHTS", title: "Reports & analytics", description: "Filter reconciled synthetic CSM results by functional area, organizational unit, service, period, population, and collection channel." },
    improvements: { eyebrow: "CONTINUOUS IMPROVEMENT", title: "CSM improvement actions", description: "Connect a measured service-quality finding to root cause, an accountable action, and verified evidence of effectiveness." },
    quality: { eyebrow: "INTEGRATED QUALITY MANAGEMENT", title: "Quality & ISO", description: "Explore how satisfaction evidence links to educational quality, QMS objectives, audits, corrective action, and management review." },
    settings: { eyebrow: "ORGANIZATION CONFIGURATION", title: "Organization setup", description: "Preview the profile, governance, structure, services, and standards decisions a new organization would configure before activation." },
  };

  return (
    <main className="demo-workspace-shell">
      <header className="demo-topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy"><strong>CSM Portal</strong><small>CLIENT SATISFACTION MEASUREMENT</small></span>
        </Link>
        <div className="demo-topbar-right">
          <span className="demo-mode-label"><span /> PUBLIC DEMO MODE</span>
          <Link className="demo-signin-link" href="/login">Staff sign in</Link>
        </div>
      </header>
      <div className="demo-disclaimer">
        <strong>DEMONSTRATION DATA</strong>
        <span>All records and metrics are illustrative. Interactions are temporary and reset when this page is refreshed.</span>
        <Link href="/">Back to landing page</Link>
      </div>
      <div className="demo-layout">
        <aside className="demo-sidebar">
          <div className="demo-sidebar-label">MAIN MENU</div>
          <nav aria-label="Demonstration modules">
            {navigation.map((item) => (
              <Link key={item.key} href={item.href} className={activeSection === item.key ? "demo-nav-link active" : "demo-nav-link"} aria-current={activeSection === item.key ? "page" : undefined}>
                <span className="demo-nav-icon">{item.short}</span><span>{item.label}</span>
              </Link>
            ))}
          </nav>
          <div className="demo-sidebar-bottom">
            <span className="demo-avatar">RO</span>
            <div><strong>CSM Administration</strong><small>Sample workspace</small></div>
          </div>
        </aside>
        <section className="demo-main">
          <div className="demo-breadcrumb">CSM Portal <span>/</span> {activeLabel}</div>
          <PageHeading {...headingBySection[activeSection]} />
          {demoNotice ? <div className="demo-feedback" role="status"><span>{demoNotice}</span><button type="button" onClick={() => setDemoNotice("")} aria-label="Dismiss message">×</button></div> : null}

          {activeSection === "overview" ? (
            <>
              <div className="demo-stat-grid">
                <article className="demo-stat-card"><span>Sample services</span><strong>{services.length}</strong><small>Across sample units</small></article>
                <article className="demo-stat-card"><span>Measurement period</span><strong>FY 2026</strong><small>Sample period · open</small></article>
                <article className="demo-stat-card"><span>Sample CSM responses</span><strong>8</strong><small>Across the sample register</small></article>
                <article className="demo-stat-card"><span>CSM dimensions</span><strong>9</strong><small>SQD0 overall + SQD1–SQD8</small></article>
              </div>
              <div className="demo-content-grid">
                <article className="demo-panel demo-panel-wide">
                  <div className="demo-panel-heading"><div><h2>Feedback collection activity</h2><p>Sample responses after completed transactions</p></div><Link href="/workspace/administration">View CSM administration →</Link></div>
                  <div className="demo-bar-chart" aria-label="Sample monthly responses">
                    {[{label:"Jul",value:1},{label:"Aug",value:2},{label:"Sep",value:1},{label:"Oct",value:1},{label:"Nov",value:2},{label:"Dec",value:1}].map((item) => <div className="demo-bar-item" key={item.label}><span>{item.value}</span><div className="demo-bar-track"><i style={{height:`${item.value * 45}%`}} /></div><small>{item.label}</small></div>)}
                  </div>
                  <p className="demo-chart-caption">Illustrative response counts only. No actual survey responses are represented.</p>
                </article>
                <article className="demo-panel">
                  <div className="demo-panel-heading"><div><h2>Quick access</h2><p>Explore key workflows</p></div></div>
                  <div className="demo-quick-links">
                    <Link href="/workspace/services"><span>SV</span><div><strong>Manage services</strong><small>Directory and service status</small></div><b>→</b></Link>
                    <Link href="/workspace/questionnaires"><span>QU</span><div><strong>Manage CSM instrument</strong><small>Profiles, SQD statements, and versions</small></div><b>→</b></Link>
                    <Link href="/workspace/reports"><span>RA</span><div><strong>View reports</strong><small>Sample trends and indicators</small></div><b>→</b></Link>
                  </div>
                </article>
              </div>
              <article className="demo-panel">
                <div className="demo-panel-heading"><div><h2>Measurement coverage</h2><p>Completed transactions and feedback collection by service</p></div><Link href="/workspace/administration">Open CSM administration →</Link></div>
                <div className="csm-overview-summary"><div><strong>On-site + online</strong><span>Post-service collection channels</span></div><div><strong>Office / service</strong><span>Coverage and reporting levels</span></div><div><strong>Improvement actions</strong><span>Follow-up from measured results</span></div></div>
              </article>
            </>
          ) : null}

          {activeSection === "services" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Service directory</h2><p>{services.length} illustrative entries</p></div><button className="demo-button demo-button-primary" type="button" onClick={() => setShowServiceForm((value) => !value)}>+ Add sample service</button></div>
              {showServiceForm ? <form className="demo-inline-form demo-service-form" onSubmit={addService}>
                <label htmlFor="new-service">Service name</label>
                <input id="new-service" value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Enter a sample service name" maxLength={100} required />
                <label htmlFor="new-service-area">Functional area</label>
                <select id="new-service-area" value={serviceFunctionalArea} onChange={(event) => setServiceFunctionalArea(event.target.value)}>{ORGANIZATION_FUNCTIONAL_AREAS.map((area) => <option key={area}>{area}</option>)}</select>
                <label htmlFor="new-service-unit">Accountable organizational unit</label>
                <input id="new-service-unit" value={serviceUnit} onChange={(event) => setServiceUnit(event.target.value)} placeholder="e.g. College of Engineering" maxLength={100} required />
                <button className="demo-button demo-button-primary" type="submit">Add to demo</button>
              </form> : null}
              <div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Service code</th><th>Service name</th><th>Functional area</th><th>Accountable unit</th><th>Category</th><th>Status</th></tr></thead><tbody>{services.map((service) => <tr key={service.id}><td><code>{service.code}</code></td><td><strong>{service.name}</strong></td><td>{service.functionalArea}</td><td>{service.unit}</td><td>{service.category}</td><td><StatusPill status={service.status} /></td></tr>)}</tbody></table></div>
              <p className="demo-note">Sample service entries are not the organization&apos;s approved service catalogue. Newly added entries exist only in this browser session.</p>
            </article>
          ) : null}

          {activeSection === "questionnaires" ? <CsmQuestionnaireDemo /> : null}

          {activeSection === "administration" ? <CsmAdministrationDemo /> : null}

          {activeSection === "responses" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Anonymous sample CSM responses</h2><p>Eight synthetic records; SQD0 matches the report calculations</p></div><label className="demo-filter-label">SQD0 <select className="demo-select" value={responseFilter} onChange={(event) => setResponseFilter(event.target.value)}><option>All</option><option value="5">5 · Strongly Agree</option><option value="4">4 · Agree</option><option value="3">3 · Neither</option></select></label></div>
              <div className="demo-response-list">{filteredResponses.map((response) => {
                const rating = typeof response.answers.sqd0 === "number" ? response.answers.sqd0 : null;
                const transactionDate = new Date(response.transactionDate + "T00:00:00");
                return (
                  <article className="demo-response-card" key={response.id}>
                    <div className="demo-response-meta"><code>{response.id}</code><span>{response.service}</span><time dateTime={response.transactionDate}>{transactionDate.toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}</time></div>
                    <div className="demo-rating" aria-label={"SQD0 response " + (rating === null ? "not rated" : rating + " out of 5")}>SQD0 <b>{rating === null ? "Not rated" : rating + "/5"}</b></div>
                    <p>{response.functionalArea} · {response.office} · {response.population} client · {response.channel === "online" ? "Online / digital" : "On-site / face-to-face"}</p>
                  </article>
                );
              })}</div>
              <p className="demo-note">Synthetic response details only. The register contains no respondent names, student or employee identifiers, contact details, or free-text comments.</p>
            </article>
          ) : null}

          {activeSection === "reports" ? <CsmReportDemo /> : null}

          {activeSection === "improvements" ? <CsmImprovementDemo /> : null}

          {activeSection === "quality" ? <QualityAssuranceDemo /> : null}

          {activeSection === "settings" ? <OrganizationSetupDemo /> : null}

          <footer className="demo-main-footer"><span>CSM Portal · Public demonstration</span><span><Link href="/privacy">Privacy notice</Link> · <Link href="/terms">Terms of use</Link> · No demo data is persisted</span></footer>
        </section>
      </div>
    </main>
  );
}
