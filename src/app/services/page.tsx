import Link from "next/link";

import { getConfiguredOrganizationScope } from "@/server/tenant/organization-context";
import { listPublicServices } from "@/server/repositories/service-catalogue";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Services | CSM Portal",
  description: "Browse published services provided by this organization.",
};

export default async function ServicesPage() {
  let services = null;
  let unavailable = false;

  try {
    const organization = await getConfiguredOrganizationScope();
    services = await listPublicServices(organization);
  } catch {
    unavailable = true;
  }

  return (
    <main className="page-shell content-page">
      <header className="content-topbar">
        <Link className="brand" href="/" aria-label="CSM Portal home">
          <span className="brand-mark">C</span>
          <span className="brand-copy">
            <strong>CSM Portal</strong>
            <small>CLIENT SATISFACTION MANAGEMENT</small>
          </span>
        </Link>
        <Link className="text-link" href="/">Home</Link>
      </header>

      <section className="content-heading">
        <p className="eyebrow">SERVICE DIRECTORY</p>
        <h1>Services</h1>
        <p>
          Explore services published by responsible teams and service units for client
          satisfaction measurement.
        </p>
      </section>

      {unavailable ? (
        <div className="empty-state" role="status">
          <h2>Catalogue temporarily unavailable</h2>
          <p>Please try again later.</p>
        </div>
      ) : services && services.length > 0 ? (
        <section className="service-grid" aria-label="Published organization services">
          {services.map((service) => (
            <article className="service-card" key={service.code}>
              <p className="eyebrow">{service.organizationalUnit}</p>
              <h2>{service.name}</h2>
              {service.publicDescription ? <p>{service.publicDescription}</p> : null}
              {service.category ? <span className="service-category">{service.category}</span> : null}
            </article>
          ))}
        </section>
      ) : (
        <div className="empty-state">
          <span className="empty-state-mark">CSM</span>
          <h2>Service catalogue is being prepared</h2>
          <p>
            The organization administrator and responsible service owners are preparing
            the service directory. Only approved, published services will appear here.
          </p>
        </div>
      )}

      <footer className="footer">
        <span>CSM Portal · Client Satisfaction & Quality Management</span>
        <span>Only approved public service information is displayed.</span>
      </footer>
    </main>
  );
}
