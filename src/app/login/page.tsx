import Link from "next/link";

export const metadata = {
  title: "Staff Sign In | CSM Portal",
  description: "Preview of the CSM Portal staff sign-in page.",
};

export default function LoginPage() {
  return (
    <main className="page-shell auth-page">
      <header className="content-topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy"><strong>CSM Portal</strong><small>CLIENT SATISFACTION MEASUREMENT</small></span>
        </Link>
        <Link className="text-link" href="/workspace">Explore demo</Link>
      </header>

      <div className="auth-layout">
        <section className="auth-intro">
          <p className="eyebrow">STAFF ACCESS</p>
          <h1>Welcome to the CSM Portal workspace.</h1>
          <p>Once institutional approval is completed, authorized personnel will use this page to access the CSM administration workspace.</p>
          <div className="auth-benefits">
            <div><span>01</span><p>Centralized service and questionnaire management</p></div>
            <div><span>02</span><p>Measurement-period oversight and service feedback insights</p></div>
            <div><span>03</span><p>Role-based access for assigned offices and units</p></div>
          </div>
        </section>
        <section className="auth-card" aria-labelledby="signin-title">
          <span className="auth-lock" aria-hidden="true">F</span>
          <p className="eyebrow">ADMINISTRATIVE WORKSPACE</p>
          <h2 id="signin-title">Staff sign in</h2>
          <p className="auth-muted">The sign-in interface is prepared, but authentication is not active yet.</p>
          <div className="access-notice auth-notice" role="status">
            <strong>Awaiting administrator approval</strong>
            <p>Staff identity provider, approved roles, and access assignments must be confirmed before sign-in is enabled.</p>
          </div>
          <form className="auth-form">
            <label htmlFor="staff-email">Work email</label>
            <input id="staff-email" type="email" placeholder="name@example.com" disabled autoComplete="off" />
            <label htmlFor="staff-password">Password</label>
            <input id="staff-password" type="password" placeholder="Sign-in is not active" disabled autoComplete="off" />
            <button className="primary-action auth-submit" type="button" disabled>Sign in — not yet available</button>
          </form>
          <p className="auth-footnote">Do not enter or send credentials or personal information on this demonstration page. No credentials are collected or stored.</p>
          <p className="auth-footnote"><Link href="/privacy">Privacy notice</Link> · <Link href="/terms">Terms of use</Link></p>
          <Link className="auth-demo-link" href="/workspace">Continue exploring the public demo <span aria-hidden="true">→</span></Link>
        </section>
      </div>
      <footer className="footer"><span>CSM Portal · Client Satisfaction Measurement</span><span><Link href="/privacy">Privacy notice</Link> · <Link href="/terms">Terms of use</Link> · Authentication pending approval.</span></footer>
    </main>
  );
}
