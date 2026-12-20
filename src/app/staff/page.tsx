import Link from "next/link";

import { STAFF_ROLE_DEFINITIONS } from "@/server/access-control/roles";

export const metadata = {
  title: "Staff Workspace | CSM Portal",
  description: "Staff access and role overview for the Client Satisfaction Measurement Portal.",
};

export default function StaffWorkspacePage() {
  return (
    <main className="page-shell content-page">
      <header className="content-topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy">
            <strong>CSM Portal</strong>
            <small>CLIENT SATISFACTION MEASUREMENT</small>
          </span>
        </Link>
        <Link className="text-link" href="/">Home</Link>
      </header>

      <section className="content-heading">
        <p className="eyebrow">INTERNAL OPERATIONS</p>
        <h1>Staff Workspace</h1>
        <p>
          CSM Portal uses scoped staff roles so each team and service unit can
          manage only the work assigned to it.
        </p>
      </section>

      <section className="access-notice" role="status">
        <strong>Staff sign-in is not enabled yet.</strong>
        <p>
          The role structure is prepared, but no staff accounts or permissions
          have been assigned. Staff administration and operational controls
          remain unavailable until an organization administrator approves the sign-in method.
        </p>
      </section>

      <section className="role-section" aria-labelledby="roles-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PROVISIONAL ACCESS MODEL</p>
            <h2 id="roles-title">Staff roles and responsibilities</h2>
          </div>
          <p className="section-note">
            Generic starting roles only; each organization must approve its own assignments and access scopes.
          </p>
        </div>
        <div className="role-grid">
          {STAFF_ROLE_DEFINITIONS.map((role) => (
            <article className="role-card" key={role.code}>
              <div className="role-card-header">
                <span className="role-code">{role.code}</span>
                <span className="role-scope">{role.defaultScope} scope</span>
              </div>
              <h3>{role.label}</h3>
              <p>{role.description}</p>
            </article>
          ))}
        </div>
      </section>

      <p className="respondent-note">
        Respondents do not need staff accounts. Their survey access will use an approved
        service-specific QR code or post-transaction link and will keep respondent identity separate from answers by default.
      </p>

      <footer className="footer">
        <span>CSM Portal · Client Satisfaction Measurement</span>
        <span>Staff access is not active.</span>
      </footer>
    </main>
  );
}
