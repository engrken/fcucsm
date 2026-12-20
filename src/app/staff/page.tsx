import Link from "next/link";

import { STAFF_ROLE_DEFINITIONS } from "@/server/access-control/roles";

export const metadata = {
  title: "Staff Workspace | FCUCSM",
  description: "Staff access and role overview for FCU Client Satisfaction Measurement.",
};

export default function StaffWorkspacePage() {
  return (
    <main className="page-shell content-page">
      <header className="content-topbar">
        <Link className="brand" href="/" aria-label="FCUCSM home">
          <span className="brand-mark">F</span>
          <span className="brand-copy">
            <strong>FCUCSM</strong>
            <small>FILAMER CHRISTIAN UNIVERSITY</small>
          </span>
        </Link>
        <Link className="text-link" href="/">Home</Link>
      </header>

      <section className="content-heading">
        <p className="eyebrow">INTERNAL OPERATIONS</p>
        <h1>Staff Workspace</h1>
        <p>
          FCUCSM uses scoped staff roles so each office and service unit can
          manage only the work assigned to it.
        </p>
      </section>

      <section className="access-notice" role="status">
        <strong>Staff sign-in is not enabled yet.</strong>
        <p>
          The role structure is prepared, but no staff accounts or permissions
          have been assigned. Staff administration and operational controls
          remain unavailable until FCU approves the sign-in method.
        </p>
      </section>

      <section className="role-section" aria-labelledby="roles-title">
        <div className="section-heading">
          <div>
            <p className="eyebrow">PROVISIONAL ACCESS MODEL</p>
            <h2 id="roles-title">Staff roles and responsibilities</h2>
          </div>
          <p className="section-note">
            Defaults for the initial FCU implementation; final assignments remain subject to institutional approval.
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
              {"operationalOwner" in role && role.operationalOwner ? (
                <p className="role-owner">Default operating office: {role.operationalOwner}</p>
              ) : null}
            </article>
          ))}
        </div>
      </section>

      <p className="respondent-note">
        Respondents do not need staff accounts. Their survey access will use an approved
        campaign link and will keep respondent identity separate from answers by default.
      </p>

      <footer className="footer">
        <span>FCUCSM · Filamer Christian University</span>
        <span>Staff access is not active.</span>
      </footer>
    </main>
  );
}
