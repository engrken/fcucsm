"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  calculateCsmScores,
  CSM_SCALE,
  getCsmInstrument,
  type CsmAnswer,
  type CsmChannel,
  type CsmResponse,
  type CsmSqdId,
  type CsmScoreSummary,
} from "@/lib/csm-model";
import {
  CSM_DEMO_SERVICE_BINDINGS,
  getCsmDemoServiceBinding,
  getDefaultCsmDemoChannel,
  getCsmDemoQuestionnaireVersionId,
  isCsmDemoChannelAllowed,
} from "@/lib/csm-service-binding";
const clientTypes = {
  arta_harmonized: ["Citizen", "Business", "Government (employee or another agency)"],
  institutional_education: ["Student", "Parent or Guardian", "Alumnus/Alumna", "Faculty or Staff", "Visitor", "Other"],
};

export default function DemoSurveyPage() {
  const [serviceId, setServiceId] = useState<string>(CSM_DEMO_SERVICE_BINDINGS[0].id);
  const currentService = useMemo(() => getCsmDemoServiceBinding(serviceId), [serviceId]);
  const profile = currentService?.profile ?? "institutional_education";
  const [channel, setChannel] = useState<CsmChannel>(CSM_DEMO_SERVICE_BINDINGS[0].channels[0]);
  const instrument = useMemo(() => getCsmInstrument(profile, channel), [profile, channel]);
  const [clientType, setClientType] = useState("");
  const [transactionDate, setTransactionDate] = useState("");
  const [contextAnswers, setContextAnswers] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Partial<Record<CsmSqdId, CsmAnswer>>>({});
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [demoAcknowledged, setDemoAcknowledged] = useState(false);
  const [summary, setSummary] = useState<CsmScoreSummary | null>(null);

  function changeService(nextServiceId: string) {
    const nextService = getCsmDemoServiceBinding(nextServiceId);
    const nextChannel = getDefaultCsmDemoChannel(nextServiceId);
    if (!nextService || !nextChannel) return;
    setServiceId(nextServiceId);
    setChannel(nextChannel);
    setClientType("");
    setContextAnswers({});
    setAnswers({});
  }

  function resetChannel(nextChannel: CsmChannel) {
    if (!isCsmDemoChannelAllowed(serviceId, nextChannel)) return;
    setChannel(nextChannel);
    setAnswers({});
  }

  function updateContext(id: string, value: string) {
    setContextAnswers((current) => {
      if (id === "cc1" && value === "4") return { ...current, cc1: value, cc2: "5", cc3: "4" };
      if (id === "si1" && value === "not-aware") return { ...current, si1: value, si2: "na", si3: "na" };
      return { ...current, [id]: value };
    });
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const complete = instrument.questions.every((question) => {
      const answer = answers[question.id];
      return answer === 1 || answer === 2 || answer === 3 || answer === 4 || answer === 5 || answer === "NA";
    });
    if (!complete) return;
    const response: CsmResponse = answers;
    setSummary(calculateCsmScores([response]));
    setSubmitted(true);
  }

  return (
    <main className="survey-demo-page csm-survey-page">
      <header className="survey-demo-header">
        <Link className="brand" href="/">
          <span className="brand-mark">C</span>
          <span className="brand-copy"><strong>CSM Portal</strong><small>CLIENT SATISFACTION MEASUREMENT</small></span>
        </Link>
        <Link href="/workspace" className="text-link">Workspace demo</Link>
      </header>

      <div className="survey-demo-container">
        <div className="survey-demo-banner">
          <strong>CSM FORM PREVIEW</strong>
          <span>Demonstration only. Responses stay in this browser session and are not sent to the CSM server.</span>
        </div>

        {submitted ? (
          <section className="survey-success csm-survey-success" role="status">
            <span className="survey-success-mark">✓</span>
            <p className="eyebrow">DEMO COMPLETED</p>
            <h1>Thank you for sharing your service experience.</h1>
            <p>Your sample answers were processed in this browser session only.</p>
            {summary ? (
              <div className="csm-demo-score">
                <span>SQD0 · Overall satisfaction</span>
                <strong>{summary.sqd0.percentage === null ? "No valid score" : summary.sqd0.percentage.toFixed(1) + "%"}</strong>
                <small>{summary.sqd0.interpretation ?? "Not rated"}</small>
                <span>SQD1–SQD8 · Combined result</span>
                <strong>{summary.overallPercentage === null ? "No valid score" : summary.overallPercentage.toFixed(1) + "%"}</strong>
                <small>{summary.overallInterpretation ?? "Not rated"} · {summary.overallValid} valid · {summary.overallNotApplicable} N/A · {summary.overallInvalid} invalid</small>
              </div>
            ) : null}
            <Link className="primary-action" href="/workspace">Return to workspace <span aria-hidden="true">→</span></Link>
          </section>
        ) : (
          <>
            <section className="survey-heading">
              <p className="eyebrow">AFTER-SERVICE FEEDBACK</p>
              <h1>Help us improve our services.</h1>
              <p>Share your experience after completing a service transaction. Only a broad client category is optional; identifying details are not needed.</p>
            </section>

            <form className="survey-form csm-survey-form" onSubmit={submit}>
              <section className="csm-survey-setup">
                <div className="csm-demo-boundary">
                  <strong>SERVICE-BOUND QUESTIONNAIRE PREVIEW</strong>
                  <span>The selected service supplies its sample questionnaire profile and version. Only collection channels configured for that service are available. Live use must resolve these values server-side from an approved QR invitation or completed-transaction event.</span>
                </div>
                <div className="csm-service-binding-grid">
                  <div><span>Questionnaire profile</span><strong>{instrument.label}</strong></div>
                  <div><span>Sample questionnaire version</span><strong>{getCsmDemoQuestionnaireVersionId(serviceId, channel) ?? "Unavailable"}</strong></div>
                  <div><span>Responsible office</span><strong>{currentService?.office ?? "Unconfigured"}</strong></div>
                  <div><span>Service configuration</span><strong>Demo mapping · Not a live publication</strong></div>
                </div>
                <label><span>Permitted service channel</span>
                  <select value={channel} onChange={(event) => resetChannel(event.target.value as CsmChannel)}>
                    {currentService?.channels.map((option) => <option key={option} value={option}>{option === "on_site" ? "On-site / face-to-face" : "Online / digital"}</option>)}
                  </select>
                </label>
                <p className="csm-profile-notice">{instrument.notice}</p>
              </section>

              <section className="csm-respondent-section">
                <div className="csm-survey-section-heading">
                  <div><p className="eyebrow">01 · TRANSACTION DETAILS</p><h2>Service information</h2></div>
                  <span>Service and date required</span>
                </div>
                <label className="csm-survey-field"><span>Service availed</span>
                  <select value={serviceId} onChange={(event) => changeService(event.target.value)} required>
                    {CSM_DEMO_SERVICE_BINDINGS.map((option) => <option key={option.id} value={option.id}>{option.code} · {option.serviceName}</option>)}
                  </select>
                </label>
                <label className="csm-survey-field"><span>Date of completed transaction</span>
                  <input type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} required />
                </label>
                <label className="csm-survey-field"><span>Client type <small>(optional)</small></span>
                  <select value={clientType} onChange={(event) => setClientType(event.target.value)}>
                    <option value="">Prefer not to say</option>
                    {clientTypes[profile].map((option) => <option key={option}>{option}</option>)}
                  </select>
                </label>
                <p className="csm-privacy-note">To minimize collection, this preview asks only for an optional broad client category. It does not request sex, age, location, names, student numbers, employee numbers, or contact details.</p>
              </section>

              <section className="csm-respondent-section">
                <div className="csm-survey-section-heading">
                  <div><p className="eyebrow">02 · SERVICE INFORMATION</p><h2>{instrument.contextTitle}</h2></div>
                  <span>Context questions</span>
                </div>
                <p className="csm-information-intro">{instrument.contextDescription}</p>
                {instrument.contextQuestions.map((question) => {
                  const firstAnswer = contextAnswers[question.dependsOn ?? ""];
                  const disabled = Boolean(question.dependsOn && ((question.dependsOn === "cc1" && firstAnswer === "4") || (question.dependsOn === "si1" && firstAnswer === "not-aware")));
                  return (
                    <fieldset className="csm-info-question" key={question.id} disabled={disabled}>
                      <legend><strong>{question.code}</strong> {question.prompt}</legend>
                      <div className="csm-info-options">
                        {question.choices.map((choice, index) => (
                          <label key={choice.value} className={contextAnswers[question.id] === choice.value || (disabled && ((question.id === "cc2" && choice.value === "5") || (question.id === "cc3" && choice.value === "4") || (question.id.startsWith("si") && choice.value === "na"))) ? "selected" : ""}>
                            <input
                              type="radio"
                              name={question.id}
                              value={choice.value}
                              checked={contextAnswers[question.id] === choice.value || (disabled && ((question.id === "cc2" && choice.value === "5") || (question.id === "cc3" && choice.value === "4") || (question.id.startsWith("si") && choice.value === "na")))}
                              onChange={() => updateContext(question.id, choice.value)}
                              required={index === 0 && !disabled}
                            />
                            {choice.label}
                          </label>
                        ))}
                      </div>
                      {disabled ? <small>Set to N/A because the respondent indicated no awareness.</small> : null}
                    </fieldset>
                  );
                })}
              </section>

              <section className="csm-respondent-section">
                <div className="csm-survey-section-heading">
                  <div><p className="eyebrow">03 · SERVICE QUALITY</p><h2>Service Quality Dimensions</h2></div>
                  <span>9 items · 1–5 + N/A</span>
                </div>
                <p className="csm-information-intro">Select one answer for each statement. Choose N/A when the statement does not apply to your transaction.</p>
                {instrument.questions.map((question) => (
                  <fieldset className="csm-sqd-question" key={question.id}>
                    <legend><span>{question.code} · {question.dimension}</span>{question.statement}</legend>
                    {question.naNote ? <small>{question.naNote}</small> : null}
                    <div className="csm-rating-options">
                      {CSM_SCALE.map((option, index) => {
                        const value = String(option.value);
                        const checked = answers[question.id] === option.value;
                        return (
                          <label key={value} className={checked ? "selected" : ""}>
                            <input
                              type="radio"
                              name={question.id}
                              value={value}
                              checked={checked}
                              onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.value as CsmAnswer }))}
                              required={index === 0}
                            />
                            <strong>{value}</strong>
                            <small>{option.label.replace("N/A — ", "")}</small>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </section>

              <section className="csm-respondent-section">
                <div className="csm-survey-section-heading">
                  <div><p className="eyebrow">04 · SUGGESTIONS</p><h2>Help us improve</h2></div>
                  <span>Optional</span>
                </div>
                <label className="survey-comment-label" htmlFor="csm-comment">Suggestions or comments <span>(optional)</span></label>
                <textarea id="csm-comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} rows={4} placeholder="Suggest a service-process improvement. Do not include identifying or sensitive details…" />
                <small className="csm-comment-warning">Do not include names, contact details, student or employee numbers, health information, disciplinary details, or details that could identify another person.</small>
              </section>

              <div className="csm-demo-privacy-alert" role="note">
                <strong>Privacy notice — public demonstration</strong>
                <p>Your selections and answers are processed only in this browser session. The form does not send feedback to a server or save it to the CSM database. Refreshing or closing this page clears the demo state. Do not enter real personal data, student or employee identifiers, health details, or confidential information.</p>
                <Link href="/privacy">Read the full privacy notice</Link>
              </div>
              <label className="csm-demo-ack"><input type="checkbox" checked={demoAcknowledged} onChange={(event) => setDemoAcknowledged(event.target.checked)} required /> <span>I understand this is a public demonstration and will use fictional sample details only. This acknowledgement is not consent for live data processing.</span></label>
              <button className="primary-action survey-submit" type="submit">Submit sample CSM response <span aria-hidden="true">→</span></button>
              <p className="survey-privacy-note">Interactive demonstration only. Your answers are not sent to an institution or stored on a server.</p>
            </form>
          </>
        )}
      </div>

      <footer className="survey-footer"><span>CSM Portal · Client Satisfaction Measurement</span><span><Link href="/privacy">Privacy notice</Link> · <Link href="/terms">Terms of use</Link> · Demonstration only</span></footer>
    </main>
  );
}
