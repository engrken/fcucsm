"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import {
  calculateCsmScores,
  CSM_SCALE,
  getCsmInstrument,
  type CsmAnswer,
  type CsmChannel,
  type CsmProfile,
  type CsmResponse,
  type CsmSqdId,
  type CsmScoreSummary,
} from "@/lib/csm-model";

const serviceOptions = [
  "Request for Academic Records",
  "Assessment and Payment",
  "Library Borrowing and Assistance",
  "Internal IT Service Request",
];
const clientTypes = {
  arta_harmonized: ["Citizen", "Business", "Government (employee or another agency)"],
  institutional_education: ["Student", "Parent or Guardian", "Alumnus/Alumna", "Faculty or Staff", "Visitor", "Other"],
};

export default function DemoSurveyPage() {
  const [profile, setProfile] = useState<CsmProfile>("institutional_education");
  const [channel, setChannel] = useState<CsmChannel>("on_site");
  const instrument = useMemo(() => getCsmInstrument(profile, channel), [profile, channel]);
  const [service, setService] = useState(serviceOptions[0]);
  const [clientType, setClientType] = useState("");
  const [transactionDate, setTransactionDate] = useState("");
  const [sex, setSex] = useState("");
  const [age, setAge] = useState("");
  const [region, setRegion] = useState("");
  const [contextAnswers, setContextAnswers] = useState<Record<string, string>>({});
  const [answers, setAnswers] = useState<Partial<Record<CsmSqdId, CsmAnswer>>>({});
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [summary, setSummary] = useState<CsmScoreSummary | null>(null);

  function resetProfile(nextProfile: CsmProfile) {
    setProfile(nextProfile);
    setContextAnswers({});
    setAnswers({});
  }

  function resetChannel(nextChannel: CsmChannel) {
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
          <span>Demonstration only. Responses are not transmitted or stored.</span>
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
              <p>Share your experience after completing a service transaction. Demographic details are optional.</p>
            </section>

            <form className="survey-form csm-survey-form" onSubmit={submit}>
              <section className="csm-survey-setup">
                <div className="csm-demo-boundary">
                  <strong>PREVIEW PROFILE SELECTOR</strong>
                  <span>In production, the organization, service, questionnaire version, and channel will be resolved from an approved service QR code or post-transaction link.</span>
                </div>
                <label><span>Questionnaire profile</span>
                  <select value={profile} onChange={(event) => resetProfile(event.target.value as CsmProfile)}>
                    <option value="institutional_education">Institutional CSM — Education</option>
                    <option value="arta_harmonized">ARTA Harmonized CSM reference</option>
                  </select>
                </label>
                <label><span>Service channel</span>
                  <select value={channel} onChange={(event) => resetChannel(event.target.value as CsmChannel)}>
                    <option value="on_site">On-site / face-to-face</option>
                    <option value="online">Online / digital</option>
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
                  <select value={service} onChange={(event) => setService(event.target.value)} required>
                    {serviceOptions.map((option) => <option key={option}>{option}</option>)}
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
                <div className="csm-demographic-grid">
                  <label className="csm-survey-field"><span>Sex <small>(optional)</small></span>
                    <select value={sex} onChange={(event) => setSex(event.target.value)}>
                      <option value="">Prefer not to say</option><option>Female</option><option>Male</option>
                    </select>
                  </label>
                  <label className="csm-survey-field"><span>Age <small>(optional)</small></span>
                    <input type="number" min="1" max="120" value={age} onChange={(event) => setAge(event.target.value)} placeholder="Age in years" />
                  </label>
                  <label className="csm-survey-field"><span>Region of residence <small>(optional)</small></span>
                    <input value={region} onChange={(event) => setRegion(event.target.value)} maxLength={80} placeholder="e.g. Western Visayas" />
                  </label>
                </div>
                <p className="csm-privacy-note">This public preview does not ask for your name, student number, employee number, or contact details. Leave demographic fields blank if preferred.</p>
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
                <textarea id="csm-comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={1000} rows={4} placeholder="Share a suggestion about the service you received…" />
              </section>

              <button className="primary-action survey-submit" type="submit">Submit sample CSM response <span aria-hidden="true">→</span></button>
              <p className="survey-privacy-note">Interactive demonstration only. Your answers are not sent to an institution or stored on a server.</p>
            </form>
          </>
        )}
      </div>

      <footer className="survey-footer"><span>CSM Portal · Client Satisfaction Measurement</span><span>Demonstration only · No data is persisted</span></footer>
    </main>
  );
}
