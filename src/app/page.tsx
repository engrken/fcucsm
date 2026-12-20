import Link from "next/link";

const modules = [
  { number: "01", title: "Service catalogue", description: "Organize university services and their responsible units." },
  { number: "02", title: "Questionnaire governance", description: "Build, review, approve, and version satisfaction questionnaires." },
  { number: "03", title: "Feedback and insights", description: "Collect responses and review properly scoped aggregate results." },
  { number: "04", title: "Service improvement", description: "Turn findings into assigned actions and measurable follow-through." },
];

export default function Home() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="FCUCSM home">
          <span className="brand-mark">F</span>
          <span className="brand-copy"><strong>FCUCSM</strong><small>FILAMER CHRISTIAN UNIVERSITY</small></span>
        </Link>
        <nav className="topbar-actions" aria-label="Main navigation">
          <Link href="/services">Services</Link>
          <Link href="/staff">Staff workspace</Link>
          <span className="environment-label">FOUNDATION BUILD</span>
        </nav>
      </header>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">LISTEN · MEASURE · IMPROVE</p>
          <h1 id="hero-title">Client Satisfaction Measurement</h1>
          <p className="hero-description">
            A centralized platform for understanding client experiences across university services
            and turning feedback into meaningful service improvements.
          </p>
          <div className="hero-meta"><span className="status-dot" /><span>Institution and service structure prepared</span></div>
        </div>
        <div className="hero-aside" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <div className="center-emblem"><span>FCU</span><small>CSM</small></div>
        </div>
      </section>

      <section className="modules" aria-labelledby="modules-title">
        <div className="section-heading">
          <div><p className="eyebrow">PLATFORM BLUEPRINT</p><h2 id="modules-title">A connected feedback cycle</h2></div>
          <p className="section-note">Planned core modules for the initial institutional release.</p>
        </div>
        <div className="module-grid">
          {modules.map((module) => (
            <article className="module-card" key={module.number}>
              <span className="module-number">{module.number}</span>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
            </article>
          ))}
        </div>
      </section>
      <footer className="footer"><span>FCUCSM · Filamer Christian University</span><span>Initial foundation · v0.1.0</span></footer>
    </main>
  );
}
