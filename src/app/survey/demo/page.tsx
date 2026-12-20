"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

const questions = [
  "How satisfied are you with the assistance you received?",
  "How would you rate the timeliness of the service?",
  "How satisfied are you with the staff's professionalism?",
];

export default function DemoSurveyPage() {
  const [ratings, setRatings] = useState<Record<number, number>>({});
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function submitSurvey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (questions.some((_, index) => !ratings[index])) return;
    setSubmitted(true);
  }

  return (
    <main className="survey-demo-page">
      <header className="survey-demo-header"><Link className="brand" href="/"><span className="brand-mark">F</span><span className="brand-copy"><strong>FCUCSM</strong><small>FILAMER CHRISTIAN UNIVERSITY</small></span></Link><Link href="/workspace/overview" className="text-link">Workspace demo</Link></header>
      <div className="survey-demo-container">
        <div className="survey-demo-banner"><strong>SAMPLE SURVEY PREVIEW</strong><span>This is a demonstration, not an active university survey.</span></div>
        {submitted ? (
          <section className="survey-success" role="status"><span className="survey-success-mark">✓</span><p className="eyebrow">DEMO COMPLETED</p><h1>Thank you for trying the survey.</h1><p>Your sample answers were processed only in this page session. They were not transmitted to the server or saved as a real response.</p><Link className="primary-action" href="/workspace/overview">Return to workspace <span aria-hidden="true">→</span></Link></section>
        ) : (
          <>
            <section className="survey-heading"><p className="eyebrow">CLIENT SATISFACTION MEASUREMENT</p><h1>Share your service experience</h1><p>Help us demonstrate how a short satisfaction survey could look on a phone or computer.</p><div className="survey-progress"><span>Sample survey</span><span>3 questions · 1–5 rating</span></div></section>
            <form className="survey-form" onSubmit={submitSurvey}>
              <div className="survey-service-note"><span>Service being evaluated</span><strong>Sample Student Inquiry Service</strong></div>
              {questions.map((question, index) => <fieldset className="survey-question" key={question}><legend><span>QUESTION {index + 1} OF {questions.length}</span>{question}</legend><div className="survey-rating-options">{[1,2,3,4,5].map((value) => <label key={value} className={ratings[index] === value ? "selected" : ""}><input type="radio" name={`rating-${index}`} value={value} checked={ratings[index] === value} onChange={() => setRatings((current) => ({ ...current, [index]: value }))} /><strong>{value}</strong><small>{value === 1 ? "Very dissatisfied" : value === 5 ? "Very satisfied" : value === 3 ? "Neutral" : value === 2 ? "Dissatisfied" : "Satisfied"}</small></label>)}</div></fieldset>)}
              <label className="survey-comment-label" htmlFor="demo-comment">Additional comment <span>(optional sample text)</span></label><textarea id="demo-comment" value={comment} onChange={(event) => setComment(event.target.value)} maxLength={500} placeholder="Share an example comment…" rows={4} />
              <button className="primary-action survey-submit" type="submit" disabled={questions.some((_, index) => !ratings[index])}>Submit sample response <span aria-hidden="true">→</span></button>
              <p className="survey-privacy-note">Do not enter personal, sensitive, or confidential information. This preview does not send or store your answers.</p>
            </form>
          </>
        )}
      </div>
      <footer className="survey-footer"><span>FCUCSM · Demonstration only</span><span>Answers are not saved.</span></footer>
    </main>
  );
}
