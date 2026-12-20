import Link from "next/link";

import { listPublicServices } from "@/server/repositories/service-catalogue";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "University Services | FCUCSM",
  description: "Browse the published Filamer Christian University service catalogue.",
};

export default async function ServicesPage() {
  let services = null;
  let unavailable = false;

  try {
    services = await listPublicServices();
  } catch {
    unavailable = true;
  }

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
        <p className="eyebrow">SERVICE DIRECTORY</p>
        <h1>University Services</h1>
        <p>
          Explore services that have been published by their responsible
          university units for client satisfaction measurement.
        </p>
      </section>

      {unavailable ? (
        <div className="empty-state" role="status">
          <h2>Catalogue temporarily unavailable</h2>
          <p>Please try again later.</p>
        </div>
      ) : services && services.length > 0 ? (
        <section className="service-grid" aria-label="Published university services">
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
          <span className="empty-state-mark">FCU</span>
          <h2>Service catalogue is being prepared</h2>
          <p>
            The Research Office and responsible university units are organizing
            the service directory. Only approved, published services will appear here.
          </p>
        </div>
      )}

      <footer className="footer">
        <span>FCUCSM · Filamer Christian University</span>
        <span>Only approved public service information is displayed.</span>
      </footer>
    </main>
  );
}
