"use client";

import { useMemo, useState, type FormEvent } from "react";
import { calculateCsmResponseRate } from "@/lib/csm-model";
import { csmDemoCoverageRows } from "@/lib/csm-demo-data";
import { useDemoServiceRegister } from "./demo-service-register-context";

type ServiceCoverage = {
  id: number;
  functionalArea: string;
  office: string;
  serviceRef: string;
  population: "External" | "Internal";
  transactions: number;
  responses: number;
};

const initialCoverage: ServiceCoverage[] = csmDemoCoverageRows.reduce<ServiceCoverage[]>((groups, row) => {
  const existing = groups.find((item) => item.serviceRef === row.serviceRef && item.population === row.population);
  if (existing) {
    existing.transactions += row.transactions;
    existing.responses += row.responses;
    return groups;
  }
  groups.push({
    id: groups.length + 1,
    functionalArea: row.functionalArea,
    office: row.office,
    serviceRef: row.serviceRef,
    population: row.population,
    transactions: row.transactions,
    responses: row.responses,
  });
  return groups;
}, []);

export default function CsmAdministrationDemo() {
  const { services } = useDemoServiceRegister();
  const activeServices = services.filter((service) => service.status === "Active");
  const [rows, setRows] = useState(initialCoverage);
  const [periodName, setPeriodName] = useState("FY 2026 Client Satisfaction Measurement");
  const [startDate, setStartDate] = useState("2026-01-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [closed, setClosed] = useState(false);
  const [serviceRef, setServiceRef] = useState("DEMO-SVC-01");
  const selectedService = activeServices.find((service) => service.code === serviceRef) ?? activeServices[0] ?? null;
  const [population, setPopulation] = useState<"External" | "Internal">("External");
  const [transactions, setTransactions] = useState("0");
  const [responses, setResponses] = useState("0");
  const [notice, setNotice] = useState("");

  const totals = useMemo(() => rows.reduce((sum, row) => ({
    transactions: sum.transactions + row.transactions,
    responses: sum.responses + row.responses,
  }), { transactions: 0, responses: 0 }), [rows]);
  const responseRate = calculateCsmResponseRate(totals.transactions, totals.responses);
  const dateRangeValid = Boolean(startDate && endDate && startDate <= endDate);

  function addCoverage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const transactionCount = Number(transactions);
    const responseCount = Number(responses);
    if (closed || !dateRangeValid || !selectedService ||
      !Number.isSafeInteger(transactionCount) || !Number.isSafeInteger(responseCount) ||
      transactionCount < 0 || responseCount < 0 || responseCount > transactionCount) {
      setNotice("Select an active service, check the period dates and counts. Responses cannot exceed completed transactions.");
      return;
    }
    setRows((current) => [...current, {
      id: Math.max(0, ...current.map((row) => row.id)) + 1,
      functionalArea: selectedService.functionalArea,
      office: selectedService.unit,
      serviceRef: selectedService.code,
      population,
      transactions: transactionCount,
      responses: responseCount,
    }]);
    setTransactions("0");
    setResponses("0");
    setNotice("Sample service coverage was added in this browser session only.");
  }

  return (
    <section className="csm-admin">
      <div className="csm-demo-boundary">
        <strong>CSM MEASUREMENT REGISTER</strong>
        <span>Coverage is measured from completed service transactions. Feedback is offered after service completion, not as promotional outreach.</span>
      </div>

      <article className="demo-panel csm-period-card">
        <div className="csm-period-heading">
          <div>
            <p className="eyebrow">INSTITUTIONAL MEASUREMENT PERIOD</p>
            <label className="csm-period-name"><span>Period name</span><input value={periodName} maxLength={100} onChange={(event) => setPeriodName(event.target.value)} disabled={closed} /></label>
          </div>
          <label className="csm-period-status"><span>Period status</span><select value={closed ? "Closed" : "Open"} onChange={(event) => setClosed(event.target.value === "Closed")}><option>Open</option><option>Closed</option></select></label>
        </div>
        <div className="csm-period-dates">
          <label><span>Start date</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} disabled={closed} /></label>
          <label><span>End date</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} disabled={closed} /></label>
          {!dateRangeValid ? <p role="alert">End date must not precede the start date.</p> : null}
        </div>
        <div className="csm-kpi-grid">
          <div><span>Completed transactions</span><strong>{totals.transactions.toLocaleString()}</strong><small>Service activity denominator</small></div>
          <div><span>CSM responses received</span><strong>{totals.responses.toLocaleString()}</strong><small>Sample feedback records</small></div>
          <div><span>Response rate</span><strong>{responseRate === null ? "—" : responseRate.toFixed(1) + "%"}</strong><small>Responses ÷ transactions</small></div>
          <div><span>Transactions without feedback</span><strong>{Math.max(0, totals.transactions - totals.responses).toLocaleString()}</strong><small>Coverage gap for review</small></div>
        </div>
      </article>

      <div className="csm-admin-layout">
        <article className="demo-panel">
          <div className="demo-panel-heading"><div><h2>Completed service transactions</h2><p>Coverage by responsible office and service</p></div><span className="demo-count">{rows.length} services</span></div>
          <div className="demo-table-wrap">
            <table className="demo-table csm-coverage-table">
              <thead><tr><th>Functional area</th><th>Accountable office / service</th><th>Population</th><th>Transactions</th><th>Responses</th><th>Response rate</th></tr></thead>
              <tbody>{rows.map((row) => {
                const rate = calculateCsmResponseRate(row.transactions, row.responses);
                return <tr key={row.id}>
                  <td>{row.functionalArea}</td>
                  <td><strong>{row.office}</strong><small>{services.find((service) => service.code === row.serviceRef)?.name ?? row.serviceRef}</small></td>
                  <td>{row.population}</td>
                  <td>{row.transactions.toLocaleString()}</td>
                  <td>{row.responses.toLocaleString()}</td>
                  <td><strong>{rate === null ? "—" : rate.toFixed(1) + "%"}</strong></td>
                </tr>;
              })}</tbody>
            </table>
          </div>
          <p className="demo-note">Demonstration data only. Production totals must be sourced from and reconciled with an approved service register or system.</p>
        </article>
        <aside className="demo-panel">
          <div className="demo-panel-heading"><div><h2>Collection methods</h2><p>Available after service completion</p></div></div>
          <div className="csm-method-list">
            <div><strong>On-site paper form or kiosk</strong><p>Offer a voluntary form after the client receives the service.</p></div>
            <div><strong>Service-point QR code</strong><p>Display a QR code linked to the approved service instrument.</p></div>
            <div><strong>Online post-transaction feedback</strong><p>Present the feedback view after a digital transaction completes.</p></div>
          </div>
          <div className="csm-operating-rule"><strong>Collection principle</strong><p>Do not invite feedback before the client has experienced the service. Do not make service completion conditional on a positive rating.</p></div>
        </aside>
      </div>

      <article className="demo-panel">
        <div className="demo-panel-heading"><div><h2>Add service coverage</h2><p>Enter completed service transactions and received responses</p></div><span className={"status-pill " + (closed ? "status-closed" : "status-active")}>{closed ? "Closed" : "Open"}</span></div>
        {notice ? <div className="demo-feedback" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss message">×</button></div> : null}
        <form className="csm-coverage-form" onSubmit={addCoverage}>
          <label className="csm-coverage-form-wide"><span>Service catalogue entry</span><select value={selectedService?.code ?? ""} onChange={(event) => setServiceRef(event.target.value)} required disabled={closed || activeServices.length === 0}>{activeServices.map((service) => <option key={service.code} value={service.code}>{service.code} · {service.name}</option>)}</select><small>{selectedService ? selectedService.functionalArea + " · " + selectedService.unit : "Add or activate a service in the Service Catalogue first."}</small></label>
          <label><span>Client population</span><select value={population} onChange={(event) => setPopulation(event.target.value as "External" | "Internal")} disabled={closed}><option value="External">External</option><option value="Internal">Internal</option></select></label>
          <label><span>Completed transactions</span><input type="number" min="0" step="1" value={transactions} onChange={(event) => setTransactions(event.target.value)} required disabled={closed} /></label>
          <label><span>Feedback responses</span><input type="number" min="0" step="1" value={responses} onChange={(event) => setResponses(event.target.value)} required disabled={closed} /></label>
          <button className="demo-button demo-button-primary" type="submit" disabled={closed || !dateRangeValid}>Add sample coverage</button>
        </form>
        {!closed && activeServices.length === 0 ? <p className="demo-note">No active services are available. Add or activate a service in the Service Catalogue first.</p> : null}
        {closed ? <p className="demo-note">The measurement period is closed. Its sample service coverage is read-only.</p> : null}
      </article>
    </section>
  );
}
