"use client";

import Link from "next/link";
import QualityAssuranceDemo from "./quality-assurance-demo";
import OrganizationSetupDemo from "./organization-setup-demo";
import { useMemo, useState, type FormEvent } from "react";
import { moveQuestion, nextQuestionnaireVersion, validateQuestionnaire, type QuestionnaireQuestion, type QuestionnaireVersion } from "@/lib/questionnaire-builder";

type SectionKey = "overview" | "services" | "questionnaires" | "campaigns" | "responses" | "reports" | "improvements" | "quality" | "settings";
type WorkspaceHref = "/workspace" | "/workspace/services" | "/workspace/questionnaires" | "/workspace/campaigns" | "/workspace/responses" | "/workspace/reports" | "/workspace/improvements" | "/workspace/quality" | "/workspace/settings";
type DemoStatus = "Draft" | "In review" | "Published" | "Active" | "Paused" | "Closed" | "In progress" | "Completed";

const navigation: { key: SectionKey; label: string; short: string; href: WorkspaceHref }[] = [
  { key: "overview", label: "Overview", short: "OV", href: "/workspace" },
  { key: "services", label: "Service catalogue", short: "SV", href: "/workspace/services" },
  { key: "questionnaires", label: "Questionnaires", short: "QU", href: "/workspace/questionnaires" },
  { key: "campaigns", label: "Campaigns", short: "CA", href: "/workspace/campaigns" },
  { key: "responses", label: "Feedback responses", short: "FB", href: "/workspace/responses" },
  { key: "reports", label: "Reports & analytics", short: "RA", href: "/workspace/reports" },
  { key: "improvements", label: "Improvement actions", short: "IA", href: "/workspace/improvements" },
  { key: "quality", label: "Quality & ISO", short: "QI", href: "/workspace/quality" },
  { key: "settings", label: "Organization setup", short: "OR", href: "/workspace/settings" },
];

const initialServices = [
  { id: 1, code: "DEMO-SVC-01", name: "Sample Student Inquiry Service", unit: "Sample Student Services Unit", category: "Student support", status: "Active" as DemoStatus },
  { id: 2, code: "DEMO-SVC-02", name: "Sample Records Request", unit: "Sample Administrative Office", category: "Administrative", status: "Active" as DemoStatus },
  { id: 3, code: "DEMO-SVC-03", name: "Sample Laboratory Assistance", unit: "Sample Academic Service Unit", category: "Academic support", status: "Draft" as DemoStatus },
];

const initialQuestions = [
  "How satisfied are you with the assistance you received?",
  "How would you rate the timeliness of the service?",
  "How satisfied are you with the staff's professionalism?",
  "How easy was it to complete your transaction?",
];

const initialCampaigns = [
  { id: 1, name: "Sample Student Services Feedback", service: "Sample Student Inquiry Service", period: "Jul–Dec 2026", responses: 86, status: "Active" as DemoStatus },
  { id: 2, name: "Sample Records Service Review", service: "Sample Records Request", period: "Jul–Dec 2026", responses: 124, status: "Closed" as DemoStatus },
  { id: 3, name: "Sample Laboratory Service Pilot", service: "Sample Laboratory Assistance", period: "Jan 5–31, 2027", responses: 0, status: "Draft" as DemoStatus },
];

const sampleResponses = [
  { id: "DEMO-001", service: "Student Inquiry Service", date: "Dec 18, 2026", rating: 5, comment: "Sample comment: the process was clear and helpful." },
  { id: "DEMO-002", service: "Records Request", date: "Dec 18, 2026", rating: 4, comment: "Sample comment: staff were helpful; processing could be faster." },
  { id: "DEMO-003", service: "Student Inquiry Service", date: "Dec 17, 2026", rating: 5, comment: "Sample comment: instructions were easy to follow." },
  { id: "DEMO-004", service: "Laboratory Assistance", date: "Dec 16, 2026", rating: 3, comment: "Sample comment: some steps needed additional clarification." },
  { id: "DEMO-005", service: "Records Request", date: "Dec 15, 2026", rating: 4, comment: "Sample comment: overall experience was satisfactory." },
];

const initialActions = [
  { id: 1, title: "Clarify service instructions", owner: "Sample Student Services Unit", due: "Jan 15, 2027", status: "In progress" as DemoStatus },
  { id: 2, title: "Review processing time", owner: "Sample Administrative Office", due: "Jan 20, 2027", status: "Draft" as DemoStatus },
  { id: 3, title: "Prepare staff service guide", owner: "Sample Academic Service Unit", due: "Dec 10, 2026", status: "Completed" as DemoStatus },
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
  const [showServiceForm, setShowServiceForm] = useState(false);
  const [questions, setQuestions] = useState<QuestionnaireQuestion[]>(initialQuestions.map((prompt, index) => ({ id: index + 1, prompt, type: "rating", required: true })));
  const [questionText, setQuestionText] = useState("");
  const [questionType, setQuestionType] = useState<QuestionnaireQuestion["type"]>("rating");
  const [questionnaireStatus, setQuestionnaireStatus] = useState<"Draft" | "In review" | "Published">("Draft");
  const [publishedVersions, setPublishedVersions] = useState<QuestionnaireVersion[]>([]);
  const [campaigns, setCampaigns] = useState(initialCampaigns);
  const [actions, setActions] = useState(initialActions);
  const [newCampaignName, setNewCampaignName] = useState("");
  const [showCampaignForm, setShowCampaignForm] = useState(false);
  const [responseFilter, setResponseFilter] = useState("All");
  const [demoNotice, setDemoNotice] = useState("");

  const filteredResponses = useMemo(
    () => responseFilter === "All" ? sampleResponses : sampleResponses.filter((response) => String(response.rating) === responseFilter),
    [responseFilter],
  );
  const latestPublishedVersion = publishedVersions[publishedVersions.length - 1] ?? null;
  const proposedQuestionnaireVersion = nextQuestionnaireVersion(latestPublishedVersion?.version ?? null);
  const questionnaireErrors = validateQuestionnaire(questions);
  const isQuestionnaireEditable = questionnaireStatus === "Draft";

  function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = serviceName.trim();
    if (!name) return;
    setServices((current) => [...current, {
      id: Math.max(0, ...current.map((service) => service.id)) + 1,
      code: `DEMO-SVC-${String(current.length + 1).padStart(2, "0")}`,
      name,
      unit: "Sample Demonstration Unit",
      category: "Demo entry",
      status: "Draft",
    }]);
    setServiceName("");
    setShowServiceForm(false);
    setDemoNotice("Sample service added in this browser session only.");
  }

  function addQuestion(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const prompt = questionText.trim();
    if (!prompt || !isQuestionnaireEditable) return;
    setQuestions((current) => [
      ...current,
      {
        id: Math.max(0, ...current.map((question) => question.id)) + 1,
        prompt,
        type: questionType,
        required: true,
      },
    ]);
    setQuestionText("");
    setDemoNotice("Sample question added in this browser session only.");
  }

  function updateQuestion(id: number, updates: Partial<Pick<QuestionnaireQuestion, "prompt" | "type" | "required">>) {
    setQuestions((current) => current.map((question) => question.id === id ? { ...question, ...updates } : question));
  }

  function moveQuestionOrder(id: number, direction: -1 | 1) {
    setQuestions((current) => moveQuestion(current, id, direction));
  }

  function removeQuestion(id: number) {
    setQuestions((current) => current.filter((question) => question.id !== id));
  }

  function requestQuestionnaireReview() {
    const errors = validateQuestionnaire(questions);
    if (errors.length > 0 || questionnaireStatus !== "Draft") {
      setDemoNotice("Resolve the questionnaire validation items before requesting review.");
      return;
    }
    setQuestionnaireStatus("In review");
    setDemoNotice("The sample instrument has been sent to the simulated review stage.");
  }

  function returnQuestionnaireToDraft() {
    if (questionnaireStatus !== "In review") return;
    setQuestionnaireStatus("Draft");
    setDemoNotice("The sample instrument was returned to draft for editing.");
  }

  function publishQuestionnaire() {
    if (questionnaireStatus !== "In review" || validateQuestionnaire(questions).length > 0) return;
    const snapshot: QuestionnaireVersion = {
      version: proposedQuestionnaireVersion,
      questions: questions.map((question) => ({ ...question })),
    };
    setPublishedVersions((current) => [...current, snapshot]);
    setQuestionnaireStatus("Published");
    setDemoNotice("Sample questionnaire v" + snapshot.version + " was published and locked in this browser session.");
  }

  function createQuestionnaireRevision() {
    if (questionnaireStatus !== "Published" || !latestPublishedVersion) return;
    setQuestions(latestPublishedVersion.questions.map((question) => ({ ...question })));
    setQuestionnaireStatus("Draft");
    setDemoNotice("A new draft revision was created from the latest published snapshot.");
  }

  function addCampaign(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newCampaignName.trim();
    if (!name) return;
    setCampaigns((current) => [...current, {
      id: Math.max(0, ...current.map((campaign) => campaign.id)) + 1,
      name,
      service: "Sample Student Inquiry Service",
      period: "Demo period — not scheduled",
      responses: 0,
      status: "Draft",
    }]);
    setNewCampaignName("");
    setShowCampaignForm(false);
    setDemoNotice("Draft campaign created in this browser session only.");
  }

  function updateCampaign(id: number, status: DemoStatus) {
    setCampaigns((current) => current.map((campaign) => campaign.id === id ? { ...campaign, status } : campaign));
    setDemoNotice("Campaign status changed in this browser session only.");
  }

  function updateAction(id: number, status: DemoStatus) {
    setActions((current) => current.map((action) => action.id === id ? { ...action, status } : action));
    setDemoNotice("Improvement action updated in this browser session only.");
  }

  const headingBySection: Record<SectionKey, { eyebrow: string; title: string; description: string }> = {
    overview: { eyebrow: "WORKSPACE OVERVIEW", title: "Good day. Welcome to CSM Portal.", description: "A sample operational dashboard showing how client satisfaction activities can be monitored across services, campaigns, and improvement actions." },
    services: { eyebrow: "ORGANIZATION DIRECTORY", title: "Service catalogue", description: "Explore a sample directory of organizational services and the units responsible for them." },
    questionnaires: { eyebrow: "INSTRUMENT DESIGN", title: "Questionnaire builder", description: "Review and edit a sample satisfaction questionnaire. Published instruments will be versioned and locked after approval in the operational release." },
    campaigns: { eyebrow: "FEEDBACK DISTRIBUTION", title: "Survey campaigns", description: "Explore campaign setup and lifecycle controls using sample records." },
    responses: { eyebrow: "CLIENT FEEDBACK", title: "Feedback responses", description: "Review synthetic, anonymous feedback records. No real client response is displayed or stored." },
    reports: { eyebrow: "QUALITY INSIGHTS", title: "Reports & analytics", description: "Explore sample indicators and a reporting layout. Values on this page are illustrative only." },
    improvements: { eyebrow: "CONTINUOUS IMPROVEMENT", title: "Improvement actions", description: "Track sample corrective and improvement actions from findings to completion." },
    quality: { eyebrow: "INTEGRATED QUALITY MANAGEMENT", title: "Quality & ISO", description: "Explore how satisfaction evidence links to educational quality, QMS objectives, audits, corrective action, and management review." },
    settings: { eyebrow: "ORGANIZATION CONFIGURATION", title: "Organization setup", description: "Preview the profile, governance, structure, services, and standards decisions a new organization would configure before activation." },
  };

  return (
    <main className="demo-workspace-shell">
      <header className="demo-topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy"><strong>CSM Portal</strong><small>CLIENT SATISFACTION MANAGEMENT</small></span>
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
                <article className="demo-stat-card"><span>Active campaigns</span><strong>{campaigns.filter((campaign) => campaign.status === "Active").length}</strong><small>Illustrative campaigns</small></article>
                <article className="demo-stat-card"><span>Sample responses</span><strong>210</strong><small>Across demo campaigns</small></article>
                <article className="demo-stat-card"><span>Average satisfaction</span><strong>4.42 <em>/ 5</em></strong><small>Illustrative score</small></article>
              </div>
              <div className="demo-content-grid">
                <article className="demo-panel demo-panel-wide">
                  <div className="demo-panel-heading"><div><h2>Campaign activity</h2><p>Sample response volume</p></div><Link href="/workspace/campaigns">View campaigns →</Link></div>
                  <div className="demo-bar-chart" aria-label="Sample monthly responses">
                    {[{label:"Jul",value:42},{label:"Aug",value:58},{label:"Sep",value:49},{label:"Oct",value:76},{label:"Nov",value:91},{label:"Dec",value:86}].map((item) => <div className="demo-bar-item" key={item.label}><span>{item.value}</span><div className="demo-bar-track"><i style={{height:`${item.value}%`}} /></div><small>{item.label}</small></div>)}
                  </div>
                  <p className="demo-chart-caption">Illustrative response counts only. No actual survey responses are represented.</p>
                </article>
                <article className="demo-panel">
                  <div className="demo-panel-heading"><div><h2>Quick access</h2><p>Explore key workflows</p></div></div>
                  <div className="demo-quick-links">
                    <Link href="/workspace/services"><span>SV</span><div><strong>Manage services</strong><small>Directory and service status</small></div><b>→</b></Link>
                    <Link href="/workspace/questionnaires"><span>QU</span><div><strong>Build questionnaire</strong><small>Questions and rating scales</small></div><b>→</b></Link>
                    <Link href="/workspace/reports"><span>RA</span><div><strong>View reports</strong><small>Sample trends and indicators</small></div><b>→</b></Link>
                  </div>
                </article>
              </div>
              <article className="demo-panel">
                <div className="demo-panel-heading"><div><h2>Recent campaigns</h2><p>Example campaign register</p></div><Link href="/workspace/campaigns">Open register →</Link></div>
                <div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Campaign</th><th>Service</th><th>Responses</th><th>Status</th></tr></thead><tbody>{campaigns.slice(0,3).map((campaign) => <tr key={campaign.id}><td><strong>{campaign.name}</strong></td><td>{campaign.service}</td><td>{campaign.responses}</td><td><StatusPill status={campaign.status} /></td></tr>)}</tbody></table></div>
              </article>
            </>
          ) : null}

          {activeSection === "services" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Service directory</h2><p>{services.length} illustrative entries</p></div><button className="demo-button demo-button-primary" type="button" onClick={() => setShowServiceForm((value) => !value)}>+ Add sample service</button></div>
              {showServiceForm ? <form className="demo-inline-form" onSubmit={addService}><label htmlFor="new-service">Service name</label><input id="new-service" value={serviceName} onChange={(event) => setServiceName(event.target.value)} placeholder="Enter a sample service name" maxLength={100} required /><button className="demo-button demo-button-primary" type="submit">Add to demo</button></form> : null}
              <div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Service code</th><th>Service name</th><th>Responsible unit</th><th>Category</th><th>Status</th></tr></thead><tbody>{services.map((service) => <tr key={service.id}><td><code>{service.code}</code></td><td><strong>{service.name}</strong></td><td>{service.unit}</td><td>{service.category}</td><td><StatusPill status={service.status} /></td></tr>)}</tbody></table></div>
              <p className="demo-note">Sample service entries are not the organization&apos;s approved service catalogue. Newly added entries exist only in this browser session.</p>
            </article>
          ) : null}

          {activeSection === "questionnaires" ? (
            <section className="questionnaire-builder">
              <div className="questionnaire-demo-note" role="note">
                <strong>DEMO WORKFLOW ONLY</strong>
                <span>Review and approval controls are simulated. No staff member is notified, no invitation is sent, and no real instrument is published.</span>
              </div>
              <div className="demo-content-grid questionnaire-layout">
                <article className="demo-panel demo-panel-wide questionnaire-editor-panel">
                  <div className="demo-panel-heading">
                    <div>
                      <h2>Sample service satisfaction questionnaire</h2>
                      <p>{questionnaireStatus === "Published" ? "Published version v" + (latestPublishedVersion?.version ?? "—") : "Draft prepared for version v" + proposedQuestionnaireVersion}</p>
                    </div>
                    <StatusPill status={questionnaireStatus} />
                  </div>
                  <div className="questionnaire-meta-grid">
                    <div><span>Instrument code</span><strong>DEMO-CSAT-001</strong></div>
                    <div><span>Rating scale</span><strong>5-point satisfaction</strong></div>
                    <div><span>Language</span><strong>English · Sample</strong></div>
                  </div>
                  {questionnaireStatus === "In review" ? <div className="questionnaire-state-note">Editing is locked while this sample instrument is under review. Return it to draft to make changes.</div> : null}
                  {questionnaireStatus === "Published" ? <div className="questionnaire-state-note">This published snapshot is read-only. Create a new draft revision to make changes without altering the published version.</div> : null}
                  <div className="questionnaire-question-list">
                    {questions.map((question, index) => (
                      <article className="questionnaire-question-card" key={question.id}>
                        <div className="questionnaire-question-heading">
                          <span className="questionnaire-number">Q{String(index + 1).padStart(2, "0")}</span>
                          <div className="questionnaire-question-kind">
                            <strong>{question.type === "rating" ? "5-point rating" : question.type === "single_choice" ? "Single choice" : "Text response"}</strong>
                            <small>{question.required ? "Required response" : "Optional response"}</small>
                          </div>
                          <div className="questionnaire-order-controls">
                            <button type="button" aria-label={"Move question " + (index + 1) + " up"} onClick={() => moveQuestionOrder(question.id, -1)} disabled={!isQuestionnaireEditable || index === 0}>↑</button>
                            <button type="button" aria-label={"Move question " + (index + 1) + " down"} onClick={() => moveQuestionOrder(question.id, 1)} disabled={!isQuestionnaireEditable || index === questions.length - 1}>↓</button>
                            <button type="button" aria-label={"Remove question " + (index + 1)} onClick={() => removeQuestion(question.id)} disabled={!isQuestionnaireEditable}>×</button>
                          </div>
                        </div>
                        <label className="questionnaire-prompt-field">
                          <span>Question wording</span>
                          <textarea value={question.prompt} onChange={(event) => updateQuestion(question.id, { prompt: event.target.value })} maxLength={240} rows={2} disabled={!isQuestionnaireEditable} />
                        </label>
                        <div className="questionnaire-question-options">
                          <label>
                            <span>Answer type</span>
                            <select value={question.type} onChange={(event) => updateQuestion(question.id, { type: event.target.value as QuestionnaireQuestion["type"] })} disabled={!isQuestionnaireEditable}>
                              <option value="rating">5-point satisfaction rating</option>
                              <option value="single_choice">Single choice</option>
                              <option value="text">Open text response</option>
                            </select>
                          </label>
                          <label className="questionnaire-required-toggle">
                            <input type="checkbox" checked={question.required} onChange={(event) => updateQuestion(question.id, { required: event.target.checked })} disabled={!isQuestionnaireEditable} />
                            <span>Required</span>
                          </label>
                        </div>
                        {question.type === "rating" ? <div className="questionnaire-answer-preview"><span>1 · Very dissatisfied</span><span>2</span><span>3 · Neutral</span><span>4</span><span>5 · Very satisfied</span></div> : null}
                        {question.type === "single_choice" ? <div className="questionnaire-choice-preview"><span>Sample choices:</span><b>Yes</b><b>No</b><b>Not applicable</b></div> : null}
                        {question.type === "text" ? <div className="questionnaire-text-preview">Respondent will see an open text field.</div> : null}
                      </article>
                    ))}
                  </div>
                  {isQuestionnaireEditable ? (
                    <>
                      <form className="questionnaire-add-form" onSubmit={addQuestion}>
                        <label className="questionnaire-new-prompt">
                          <span>Add a question</span>
                          <input value={questionText} onChange={(event) => setQuestionText(event.target.value)} placeholder="Write a clear, neutral question" maxLength={240} required />
                        </label>
                        <label className="questionnaire-new-type">
                          <span>Answer type</span>
                          <select value={questionType} onChange={(event) => setQuestionType(event.target.value as QuestionnaireQuestion["type"])}>
                            <option value="rating">5-point rating</option>
                            <option value="single_choice">Single choice</option>
                            <option value="text">Text response</option>
                          </select>
                        </label>
                        <button className="demo-button demo-button-primary" type="submit" disabled={questions.length >= 30}>Add question</button>
                      </form>
                      <div className={questionnaireErrors.length > 0 ? "questionnaire-validation has-errors" : "questionnaire-validation"} role={questionnaireErrors.length > 0 ? "alert" : "status"}>
                        {questionnaireErrors.length > 0 ? (
                          <>
                            <strong>Review before submission</strong>
                            <ul>{questionnaireErrors.map((error) => <li key={error}>{error}</li>)}</ul>
                          </>
                        ) : <strong>All {questions.length} questions pass the current demo validation checks.</strong>}
                      </div>
                    </>
                  ) : null}
                  <div className="questionnaire-action-bar">
                    {questionnaireStatus === "Draft" ? <button className="demo-button demo-button-primary" type="button" onClick={requestQuestionnaireReview} disabled={questionnaireErrors.length > 0}>Submit for review</button> : null}
                    {questionnaireStatus === "In review" ? (
                      <>
                        <button className="demo-button" type="button" onClick={returnQuestionnaireToDraft}>Return to draft</button>
                        <button className="demo-button demo-button-primary" type="button" onClick={publishQuestionnaire}>Approve &amp; publish sample version</button>
                      </>
                    ) : null}
                    {questionnaireStatus === "Published" ? <button className="demo-button demo-button-primary" type="button" onClick={createQuestionnaireRevision}>Create next draft revision</button> : null}
                    <span>Changes stay in this browser session.</span>
                  </div>
                </article>
                <div className="questionnaire-side-column">
                  <article className="demo-panel">
                    <div className="demo-panel-heading"><div><h2>Builder workflow</h2><p>Draft, review, and controlled release</p></div></div>
                    <ol className="demo-step-list">
                      <li className={questionnaireStatus !== "Draft" ? "done" : "current"}><span>1</span><div><strong>Draft instrument</strong><small>Prepare and validate questions.</small></div></li>
                      <li className={questionnaireStatus === "In review" || questionnaireStatus === "Published" ? "done" : ""}><span>2</span><div><strong>Review content</strong><small>Check relevance, clarity, and accessibility.</small></div></li>
                      <li className={questionnaireStatus === "Published" ? "done" : ""}><span>3</span><div><strong>Approve and publish</strong><small>Store a read-only version snapshot.</small></div></li>
                    </ol>
                    <p className="demo-note">A real release must use authenticated reviewers and server-side approval controls.</p>
                  </article>
                  <article className="demo-panel">
                    <div className="demo-panel-heading"><div><h2>Version history</h2><p>Published snapshots in this session</p></div><span className="demo-count">{publishedVersions.length}</span></div>
                    {publishedVersions.length === 0 ? <p className="questionnaire-empty-history">No versions have been published in this demo session.</p> : (
                      <div className="questionnaire-version-list">
                        {publishedVersions.slice().reverse().map((version) => (
                          <div className="questionnaire-version-row" key={version.version}>
                            <div><strong>Version {version.version}</strong><small>{version.questions.length} questions · Immutable snapshot</small></div>
                            <StatusPill status="Published" />
                          </div>
                        ))}
                      </div>
                    )}
                    {questionnaireStatus !== "Published" ? <p className="questionnaire-next-version">Current draft target: <strong>v{proposedQuestionnaireVersion}</strong></p> : null}
                  </article>
                </div>
              </div>
            </section>
          ) : null}

          {activeSection === "campaigns" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Campaign register</h2><p>Sample lifecycle and distribution status</p></div><button className="demo-button demo-button-primary" type="button" onClick={() => setShowCampaignForm((value) => !value)}>+ New demo campaign</button></div>
              {showCampaignForm ? <form className="demo-inline-form" onSubmit={addCampaign}><label htmlFor="new-campaign">Campaign name</label><input id="new-campaign" value={newCampaignName} onChange={(event) => setNewCampaignName(event.target.value)} placeholder="Enter a sample campaign name" maxLength={100} required /><button className="demo-button demo-button-primary" type="submit">Create draft</button></form> : null}
              <div className="demo-table-wrap"><table className="demo-table"><thead><tr><th>Campaign</th><th>Service</th><th>Period</th><th>Responses</th><th>Status</th><th>Demo action</th></tr></thead><tbody>{campaigns.map((campaign) => <tr key={campaign.id}><td><strong>{campaign.name}</strong></td><td>{campaign.service}</td><td>{campaign.period}</td><td>{campaign.responses}</td><td><StatusPill status={campaign.status} /></td><td><select className="demo-select" value={campaign.status} aria-label={`Status for ${campaign.name}`} onChange={(event) => updateCampaign(campaign.id, event.target.value as DemoStatus)}><option>Draft</option><option>Active</option><option>Paused</option><option>Closed</option></select></td></tr>)}</tbody></table></div>
              <p className="demo-note">Campaign changes are local previews. No survey links, invitations, notifications, or real campaign distributions are generated.</p>
            </article>
          ) : null}

          {activeSection === "responses" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Anonymous sample feedback</h2><p>Five fictional records for interface evaluation</p></div><label className="demo-filter-label">Rating <select className="demo-select" value={responseFilter} onChange={(event) => setResponseFilter(event.target.value)}><option>All</option><option value="5">5 stars</option><option value="4">4 stars</option><option value="3">3 stars</option></select></label></div>
              <div className="demo-response-list">{filteredResponses.map((response) => <article className="demo-response-card" key={response.id}><div className="demo-response-meta"><code>{response.id}</code><span>{response.service}</span><time>{response.date}</time></div><div className="demo-rating" aria-label={`${response.rating} out of 5`}>{"★".repeat(response.rating)}{"☆".repeat(5-response.rating)} <b>{response.rating}/5</b></div><p>{response.comment}</p></article>)}</div>
              <p className="demo-note">Synthetic comments only. Real respondent names, identifiers, contact details, and raw response data are not used in this public preview.</p>
            </article>
          ) : null}

          {activeSection === "reports" ? (
            <>
              <div className="demo-stat-grid"><article className="demo-stat-card"><span>Sample responses</span><strong>210</strong><small>Illustrative dataset</small></article><article className="demo-stat-card"><span>Average rating</span><strong>4.42 <em>/ 5</em></strong><small>Weighted score not applied</small></article><article className="demo-stat-card"><span>Sample response rate</span><strong>72%</strong><small>Example only</small></article><article className="demo-stat-card"><span>Reporting period</span><strong className="stat-text">Dec 2026</strong><small>Demo period</small></article></div>
              <div className="demo-content-grid"><article className="demo-panel demo-panel-wide"><div className="demo-panel-heading"><div><h2>Sample satisfaction trend</h2><p>Illustrative average rating by month</p><small>Report reference: <code>DEMO-RPT-2026-12</code></small></div></div><div className="demo-line-chart">{[{month:"Jul",score:4.54},{month:"Aug",score:4.50},{month:"Sep",score:4.50},{month:"Oct",score:4.42},{month:"Nov",score:4.28},{month:"Dec",score:4.40}].map((point) => <div key={point.month} className="demo-trend-item"><strong>{point.score.toFixed(2)}</strong><div><i style={{height:`${point.score/5*100}%`}} /></div><small>{point.month}</small></div>)}</div></article><article className="demo-panel"><div className="demo-panel-heading"><div><h2>Report safeguards</h2><p>Example report metadata</p></div></div><ul className="demo-safeguard-list"><li>Instrument version: DEMO v0.1</li><li>Period: July–December 2026</li><li>Population: Synthetic only</li><li>Minimum group size: 5 (example)</li><li>Identity in answers: Not included</li></ul></article></div>
              <div className="demo-export-row"><div><strong>Sample report preview</strong><span>Uses only illustrative values shown on this page.</span></div><button className="demo-button demo-button-primary" type="button" onClick={() => setDemoNotice("Sample report preview is ready for interface review. No real data was exported.")}>Prepare report preview</button></div>
            </>
          ) : null}

          {activeSection === "improvements" ? (
            <article className="demo-panel">
              <div className="demo-panel-heading"><div><h2>Improvement action tracker</h2><p>Illustrative actions linked to sample feedback trends</p></div><span className="demo-count">{actions.length} sample actions</span></div>
              <div className="demo-action-list">{actions.map((action) => <article className="demo-action-card" key={action.id}><div className="demo-action-main"><span className="demo-action-icon">IA</span><div><h3>{action.title}</h3><p>{action.owner}</p><small>Target date: {action.due}</small></div></div><div className="demo-action-control"><StatusPill status={action.status} /><select className="demo-select" aria-label={`Update ${action.title}`} value={action.status} onChange={(event) => updateAction(action.id, event.target.value as DemoStatus)}><option>Draft</option><option>In progress</option><option>Completed</option></select></div></article>)}</div>
              <p className="demo-note">No actual unit or employee is assigned in this demonstration. In production, assignment and follow-up will be protected by approved staff roles.</p>
            </article>
          ) : null}

          {activeSection === "quality" ? <QualityAssuranceDemo /> : null}

          {activeSection === "settings" ? <OrganizationSetupDemo /> : null}

          <footer className="demo-main-footer"><span>CSM Portal · Public demonstration</span><span>Demonstration only · No data is persisted</span></footer>
        </section>
      </div>
    </main>
  );
}
