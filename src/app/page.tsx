import Link from "next/link";

const modules = [
  { number: "01", title: "Service catalogue", description: "Explore sample services and see how units can organize their service directory.", href: "/workspace/services" },
  { number: "02", title: "CSM questionnaire", description: "Review the harmonized or education-institution CSM profile and its SQD statements.", href: "/workspace/questionnaires" },
  { number: "03", title: "CSM administration", description: "Monitor measurement periods, completed service transactions, and feedback coverage.", href: "/workspace/administration" },
  { number: "04", title: "Feedback and reports", description: "Review synthetic responses, sample analytics, and service-improvement actions.", href: "/workspace/responses" },
] as const;

export default function Home() {
  return (
    <main className="page-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy"><strong>CSM Portal</strong><small>CLIENT SATISFACTION MEASUREMENT</small></span>
        </Link>
        <nav className="topbar-actions" aria-label="Main navigation">
          <Link href="/workspace">Explore system</Link>
          <Link href="/services">Public services</Link>
          <Link href="/login">Staff sign in</Link>
          <span className="environment-label">PUBLIC DEMO</span>
        </nav>
      </header>

      <section className="demo-banner" role="status">
        <span className="demo-banner-dot" />
        <div><strong>Public demonstration mode</strong><span>Explore the system using illustrative sample records. Demo changes are not saved.</span></div>
      </section>

      <section className="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">LISTEN · MEASURE · IMPROVE</p>
          <h1 id="hero-title">Client Satisfaction Measurement System</h1>
          <p className="hero-description">
            An institutional system for measuring satisfaction after completed services, reporting by office and service, and tracking service improvements.
          </p>
          <div className="hero-meta"><span className="status-dot" /><span>System preview is open for evaluation</span></div>
          <div className="hero-actions">
            <Link className="primary-action" href="/workspace">Explore the system <span aria-hidden="true">→</span></Link>
            <Link className="secondary-action" href="/login">Staff sign-in preview</Link>
          </div>
        </div>
        <div className="hero-aside" aria-hidden="true">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" /><div className="orbit orbit-three" />
          <div className="center-emblem"><span>CSM</span><small>PORTAL</small></div>
        </div>
      </section>

      <section className="modules" aria-labelledby="modules-title">
        <div className="section-heading">
          <div><p className="eyebrow">EXPLORE THE PLATFORM</p><h2 id="modules-title">A connected feedback cycle</h2></div>
          <p className="section-note">Open each module to explore its current demonstration workflow.</p>
        </div>
        <div className="module-grid">
          {modules.map((module) => (
            <Link className="module-card module-card-link" href={module.href} key={module.number}>
              <span className="module-number">{module.number}</span>
              <h3>{module.title}</h3>
              <p>{module.description}</p>
              <span className="module-open">Open module <span aria-hidden="true">↗</span></span>
            </Link>
          ))}
        </div>
      </section>
      <section className="home-bottom-cta">
        <div><p className="eyebrow">RESPONDENT EXPERIENCE</p><h2>Preview the CSM feedback form</h2><p>Try a post-transaction CSM form without sending a real response.</p></div>
        <Link className="primary-action" href="/survey/demo">Open survey preview <span aria-hidden="true">→</span></Link>
      </section>
      <footer className="footer"><span>CSM Portal · Client Satisfaction Measurement</span><span><Link href="/privacy">Privacy notice</Link> · <Link href="/terms">Terms of use</Link> · Public demonstration · v0.3.0-demo</span></footer>
    </main>
  );
}
