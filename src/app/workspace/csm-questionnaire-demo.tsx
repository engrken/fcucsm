"use client";

import { useMemo, useState } from "react";
import { useDemoServiceRegister } from "./demo-service-register-context";
import {
  getCsmInstrument,
  nextCsmVersion,
  validateCsmInstrument,
  type CsmChannel,
  type CsmProfile,
  type CsmQuestionnaireVersion,
  type CsmSqdId,
} from "@/lib/csm-model";

export default function CsmQuestionnaireDemo() {
  const { services } = useDemoServiceRegister();
  const [selectedServiceRef, setSelectedServiceRef] = useState("DEMO-SVC-01");
  const [channel, setChannel] = useState<CsmChannel>("on_site");
  const [wording, setWording] = useState<Partial<Record<CsmSqdId, string>>>({});
  const [status, setStatus] = useState<"Draft" | "In review" | "Published">("Draft");
  const [published, setPublished] = useState<CsmQuestionnaireVersion[]>([]);
  const eligibleServices = useMemo(
    () => services.filter((service) => service.status === "Active" && service.questionnaireBinding !== null),
    [services],
  );
  const selectedService = eligibleServices.find((service) => service.code === selectedServiceRef) ?? eligibleServices[0] ?? null;
  const profile: CsmProfile = selectedService?.questionnaireBinding?.profile ?? "institutional_education";
  const allowedChannels = selectedService?.questionnaireBinding?.channels ?? [];
  const activeChannel = allowedChannels.includes(channel) ? channel : allowedChannels[0] ?? channel;
  const instrument = useMemo(() => getCsmInstrument(profile, activeChannel), [profile, activeChannel]);
  const nextVersion = nextCsmVersion(
    published.filter((version) => version.serviceRef === selectedService?.code && version.channel === activeChannel && version.profile === profile).at(-1)?.version ?? null,
  );
  const errors = validateCsmInstrument(profile, activeChannel, wording);
  const isEditable = status === "Draft" && selectedService !== null && profile === "institutional_education";

  function selectService(nextReference: string) {
    const next = eligibleServices.find((service) => service.code === nextReference);
    if (!next?.questionnaireBinding) return;
    setSelectedServiceRef(next.code);
    setChannel(next.questionnaireBinding.channels[0] ?? "on_site");
    setWording({});
    setStatus("Draft");
  }

  function selectChannel(next: CsmChannel) {
    if (!allowedChannels.includes(next)) return;
    setChannel(next);
    setWording({});
    setStatus("Draft");
  }

  function submitForReview() {
    if (status === "Draft" && selectedService && allowedChannels.includes(activeChannel) && errors.length === 0) setStatus("In review");
  }

  function approveVersion() {
    if (status !== "In review" || !selectedService || !allowedChannels.includes(activeChannel) || errors.length > 0) return;
    const snapshot: CsmQuestionnaireVersion = {
      version: nextVersion,
      serviceRef: selectedService.code,
      profile,
      channel: activeChannel,
      wording: Object.fromEntries(instrument.questions.map((question) => [question.id, wording[question.id] ?? question.statement])) as Record<CsmSqdId, string>,
    };
    setPublished((current) => [...current, snapshot]);
    setStatus("Published");
  }

  function createRevision() {
    const latest = published.at(-1);
    if (!latest || status !== "Published") return;
    if (latest.serviceRef && eligibleServices.some((service) => service.code === latest.serviceRef)) setSelectedServiceRef(latest.serviceRef);
    setChannel(latest.channel);
    setWording({ ...latest.wording });
    setStatus("Draft");
  }

  return (
    <section className="csm-questionnaire">
      <div className="csm-demo-boundary">
        <strong>QUESTIONNAIRE GOVERNANCE PREVIEW</strong>
        <span>Approval and version history are simulated in this browser. No real instrument is published or activated.</span>
      </div>

      <div className="demo-content-grid questionnaire-layout">
        <article className="demo-panel demo-panel-wide csm-questionnaire-editor">
          <div className="demo-panel-heading">
            <div>
              <h2>Client Satisfaction Measurement instrument</h2>
              <p>{status === "Published" ? "Published sample version v" + (published.at(-1)?.version ?? "—") : "Draft target v" + nextVersion}</p>
            </div>
            <span className={"status-pill status-" + status.toLowerCase().replaceAll(" ", "-")}>{status}</span>
          </div>

          <div className="csm-instrument-selector">
            <label>
              <span>Service catalogue entry</span>
              <select value={selectedService?.code ?? ""} disabled={status !== "Draft" || eligibleServices.length === 0} onChange={(event) => selectService(event.target.value)}>
                {eligibleServices.length === 0 ? <option value="">No questionnaire-enabled services</option> : null}
                {eligibleServices.map((service) => <option key={service.code} value={service.code}>{service.code} · {service.name} — {service.unit}</option>)}
              </select>
            </label>
            <label>
              <span>Questionnaire profile · set by service binding</span>
              <input value={selectedService?.questionnaireBinding?.profile === "arta_harmonized" ? "ARTA Harmonized CSM reference" : "Institutional CSM — Education"} readOnly />
            </label>
            <label>
              <span>Collection channel</span>
              <select value={activeChannel} disabled={status !== "Draft" || !selectedService} onChange={(event) => selectChannel(event.target.value as CsmChannel)}>
                {allowedChannels.includes("on_site") ? <option value="on_site">On-site / face-to-face</option> : null}
                {allowedChannels.includes("online") ? <option value="online">Online / digital</option> : null}
              </select>
            </label>
          </div>
          {!selectedService ? <p className="csm-lock-note">No active service has an approved questionnaire binding. Configure a trusted service binding before preparing a collection instrument.</p> : null}

          <div className="csm-profile-notice">
            <strong>{instrument.label}</strong>
            <p>{instrument.notice}</p>
            {selectedService?.questionnaireBinding ? <p>Service binding: <strong>{selectedService.code}</strong> · sample configuration {selectedService.questionnaireBinding.sampleVersion} · channel version {selectedService.questionnaireBinding.questionnaireVersionIds[activeChannel] ?? "not configured"}.</p> : null}
          </div>

          <div className="csm-core-summary">
            <div><span>Context questions</span><strong>{instrument.contextTitle}</strong><small>{instrument.contextQuestions.length} questions · not part of SQD score</small></div>
            <div><span>Core instrument</span><strong>9 SQD statements</strong><small>SQD0 reported separately from SQD1–SQD8</small></div>
            <div><span>Response choices</span><strong>1–5 + N/A</strong><small>Multiple selections are invalid</small></div>
          </div>

          <section className="csm-context-preview">
            <div className="csm-section-heading">
              <div><h3>{instrument.contextTitle}</h3><p>{instrument.contextDescription}</p></div>
              <span>Context only</span>
            </div>
            {instrument.contextQuestions.map((question) => (
              <div className="csm-info-preview-row" key={question.id}>
                <strong>{question.code}</strong>
                <div>
                  <b>{question.prompt}</b>
                  <small>{question.choices.map((choice) => choice.label).join(" · ")}</small>
                </div>
              </div>
            ))}
          </section>

          <section className="csm-sqd-editor">
            <div className="csm-section-heading">
              <div><h3>Service Quality Dimensions</h3><p>Keep the SQD mapping stable when localizing the institutional profile.</p></div>
              <span>SQD0–SQD8</span>
            </div>
            {instrument.questions.map((question) => (
              <div className="csm-sqd-editor-row" key={question.id}>
                <div className="csm-sqd-meta"><strong>{question.code}</strong><span>{question.dimension}</span></div>
                <label>
                  <span>Statement wording</span>
                  <textarea
                    rows={2}
                    maxLength={300}
                    value={wording[question.id] ?? question.statement}
                    disabled={!isEditable}
                    onChange={(event) => setWording((current) => ({ ...current, [question.id]: event.target.value }))}
                  />
                </label>
                {question.naNote ? <small className="csm-na-note">{question.naNote}</small> : null}
              </div>
            ))}
          </section>

          {profile === "arta_harmonized" ? (
            <p className="csm-lock-note">The harmonized reference wording is locked in this preview to avoid accidentally presenting a modified instrument as the official questionnaire. Use the institutional profile for approved local wording changes.</p>
          ) : null}
          {status === "In review" ? <p className="csm-lock-note">Editing is locked during the simulated review stage.</p> : null}
          {status === "Published" ? <p className="csm-lock-note">Published versions are read-only. Create a new revision to preserve this snapshot.</p> : null}

          {isEditable ? (
            <div className={errors.length > 0 ? "csm-validation has-errors" : "csm-validation"} role={errors.length > 0 ? "alert" : "status"}>
              {errors.length > 0 ? <><strong>Resolve before review:</strong><ul>{errors.map((error) => <li key={error}>{error}</li>)}</ul></> : <strong>All nine SQD statements pass structural validation.</strong>}
            </div>
          ) : null}

          <div className="csm-questionnaire-actions">
            {status === "Draft" ? <button className="demo-button demo-button-primary" type="button" onClick={submitForReview} disabled={!selectedService || !allowedChannels.includes(activeChannel) || errors.length > 0}>Submit for review</button> : null}
            {status === "In review" ? (
              <>
                <button className="demo-button" type="button" onClick={() => setStatus("Draft")}>Return to draft</button>
                <button className="demo-button demo-button-primary" type="button" onClick={approveVersion}>Approve &amp; publish sample version</button>
              </>
            ) : null}
            {status === "Published" ? <button className="demo-button demo-button-primary" type="button" onClick={createRevision}>Create next draft revision</button> : null}
            <span>Browser-local preview only</span>
          </div>
        </article>

        <aside className="csm-questionnaire-sidebar">
          <article className="demo-panel">
            <div className="demo-panel-heading"><div><h2>Approval path</h2><p>Controlled instrument release</p></div></div>
            <ol className="demo-step-list">
              <li className={status !== "Draft" ? "done" : "current"}><span>1</span><div><strong>Prepare instrument</strong><small>Choose a bound service and an enabled collection channel.</small></div></li>
              <li className={status === "In review" || status === "Published" ? "done" : ""}><span>2</span><div><strong>Review wording</strong><small>Check suitability and scope.</small></div></li>
              <li className={status === "Published" ? "done" : ""}><span>3</span><div><strong>Approve version</strong><small>Preserve a read-only snapshot.</small></div></li>
            </ol>
            <p className="demo-note">Real approvals require authenticated reviewers and server-side records.</p>
          </article>

          <article className="demo-panel">
            <div className="demo-panel-heading"><div><h2>Version history</h2><p>Published snapshots this session</p></div><span className="demo-count">{published.length}</span></div>
            {published.length === 0 ? <p className="questionnaire-empty-history">No published versions in this session.</p> : (
              <div className="questionnaire-version-list">
                {published.slice().reverse().map((version) => (
                  <div className="questionnaire-version-row" key={(version.serviceRef ?? "unlinked") + "-" + version.version + "-" + version.channel}>
                    <div><strong>Version {version.version}</strong><small>{services.find((service) => service.code === version.serviceRef)?.name ?? version.serviceRef ?? "Unlinked sample"} · {version.profile === "arta_harmonized" ? "ARTA reference" : "Education profile"} · {version.channel === "online" ? "Online" : "On-site"}</small></div>
                    <span className="status-pill status-published">Published</span>
                  </div>
                ))}
              </div>
            )}
            <p className="questionnaire-next-version">Next target: <strong>v{nextVersion}</strong></p>
          </article>
        </aside>
      </div>
    </section>
  );
}
