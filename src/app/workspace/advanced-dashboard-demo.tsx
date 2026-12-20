"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  formatPercent,
  formatRating,
  getDashboardAnalytics,
  type DashboardServiceFilter,
  type DashboardWindow,
} from "@/lib/dashboard-analytics";

interface DashboardAction {
  id: number;
  title: string;
  owner: string;
  due: string;
  status: string;
}

interface AdvancedDashboardDemoProps {
  activeServices: number;
  activeCampaigns: number;
  actions: DashboardAction[];
}

const windowOptions: { value: DashboardWindow; label: string }[] = [
  { value: "month", label: "Latest month" },
  { value: "quarter", label: "Latest quarter" },
  { value: "six-months", label: "Six-month sample" },
];

const serviceOptions: { value: DashboardServiceFilter; label: string }[] = [
  { value: "all", label: "All sample services" },
  { value: "client-inquiry", label: "Client Inquiry & Assistance" },
  { value: "records-requests", label: "Records & Document Requests" },
];

export default function AdvancedDashboardDemo({
  activeServices,
  activeCampaigns,
  actions,
}: AdvancedDashboardDemoProps) {
  const [window, setWindow] = useState<DashboardWindow>("six-months");
  const [service, setService] = useState<DashboardServiceFilter>("all");
  const [notice, setNotice] = useState("");

  const analytics = useMemo(() => getDashboardAnalytics(window, service), [window, service]);
  const openActions = actions.filter((action) => action.status !== "Completed");
  const maxResponses = Math.max(1, ...analytics.trend.map((point) => point.responses));
  const maxRatingCount = Math.max(1, ...analytics.ratingDistribution.map((item) => item.count));
  const maxServiceResponses = Math.max(1, ...analytics.serviceBreakdown.map((item) => item.responses));

  return (
    <section className="advanced-dashboard" aria-label="Advanced satisfaction dashboard">
      <div className="dashboard-demo-banner">
        <span className="dashboard-demo-indicator" />
        <div><strong>SYNTHETIC ANALYTICS</strong><p>All figures are illustrative and do not represent actual organizational performance or real client feedback.</p></div>
        <span className="dashboard-period-tag">{analytics.periodLabel}</span>
      </div>

      <div className="dashboard-toolbar">
        <div><span className="eyebrow">PERFORMANCE OVERVIEW</span><h2>Service experience at a glance</h2><p>Monitor feedback volume, satisfaction, service comparisons, and follow-up workload.</p></div>
        <div className="dashboard-filters">
          <label><span>Reporting period</span><select value={window} onChange={(event) => setWindow(event.target.value as DashboardWindow)}>{windowOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
          <label><span>Service</span><select value={service} onChange={(event) => setService(event.target.value as DashboardServiceFilter)}>{serviceOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        </div>
      </div>

      <div className="dashboard-kpi-grid">
        <article className="dashboard-kpi"><div><span>Feedback responses</span><b className="dashboard-kpi-icon">FB</b></div><strong>{analytics.totals.responses.toLocaleString()}</strong><small>{analytics.periodLabel} · synthetic count</small></article>
        <article className="dashboard-kpi"><div><span>Average rating</span><b className="dashboard-kpi-icon">★</b></div><strong>{formatRating(analytics.averageRating)} <em>/ 5</em></strong><small>Weighted from sample ratings</small></article>
        <article className="dashboard-kpi"><div><span>Satisfaction rate</span><b className="dashboard-kpi-icon">SAT</b></div><strong>{formatPercent(analytics.satisfactionRate)}</strong><small>Ratings of 4 or 5</small></article>
        <article className="dashboard-kpi"><div><span>Response rate</span><b className="dashboard-kpi-icon">RR</b></div><strong>{formatPercent(analytics.responseRate)}</strong><small>{analytics.totals.responses} of {analytics.totals.invitations} sample invitations</small></article>
        <article className="dashboard-kpi"><div><span>Active services</span><b className="dashboard-kpi-icon">SV</b></div><strong>{activeServices}</strong><small>Current demo service register</small></article>
        <article className="dashboard-kpi"><div><span>Active campaigns</span><b className="dashboard-kpi-icon">CA</b></div><strong>{activeCampaigns}</strong><small>Current demo campaign register</small></article>
      </div>

      <div className="dashboard-main-grid">
        <article className="dashboard-card dashboard-card-wide">
          <div className="dashboard-card-heading"><div><h3>Feedback volume trend</h3><p>Responses by month · {analytics.periodLabel}</p></div><Link href="/workspace/reports">Detailed reports →</Link></div>
          <div className="dashboard-trend-chart" role="img" aria-label={"Sample monthly feedback responses: " + analytics.trend.map((point) => point.label + ", " + point.responses).join("; ")}>
            {analytics.trend.map((point) => (
              <div className="dashboard-trend-column" key={point.key}>
                <strong>{point.responses}</strong>
                <div className="dashboard-trend-track"><i style={{ height: Math.max(4, point.responses / maxResponses * 100) + "%" }} /></div>
                <span>{point.label}</span>
                <small>{formatRating(point.averageRating)} ★</small>
              </div>
            ))}
          </div>
          <div className="dashboard-chart-legend"><span><i /> Response count</span><span>Monthly weighted rating shown below each bar</span></div>
        </article>

        <article className="dashboard-card">
          <div className="dashboard-card-heading"><div><h3>Rating distribution</h3><p>Selected service and period</p></div></div>
          <div className="dashboard-rating-list">
            {[...analytics.ratingDistribution].reverse().map((item) => (
              <div className="dashboard-rating-row" key={item.rating}>
                <strong>{item.rating} <span>★</span></strong>
                <div className="dashboard-rating-track"><i style={{ width: item.count / maxRatingCount * 100 + "%" }} /></div>
                <b>{item.count}</b>
              </div>
            ))}
          </div>
          <p className="dashboard-card-footnote">Satisfaction rate counts ratings of 4–5. Distribution totals match the selected filters.</p>
        </article>
      </div>

      <div className="dashboard-main-grid dashboard-lower-grid">
        <article className="dashboard-card dashboard-card-wide">
          <div className="dashboard-card-heading"><div><h3>Service performance</h3><p>Comparison for the selected reporting period</p></div><Link href="/workspace/services">Service register →</Link></div>
          {analytics.serviceBreakdown.length === 0 ? <p className="dashboard-empty">No sample results match this filter.</p> : (
            <div className="dashboard-service-list">
              {analytics.serviceBreakdown.map((item) => (
                <div className="dashboard-service-row" key={item.id}>
                  <div className="dashboard-service-main"><strong>{item.name}</strong><small>{item.responses} responses · {item.invitations} invitations</small></div>
                  <div className="dashboard-service-bar"><i style={{ width: item.responses / maxServiceResponses * 100 + "%" }} /></div>
                  <div className="dashboard-service-metrics"><strong>{formatRating(item.averageRating)} <small>/ 5</small></strong><span>{formatPercent(item.responseRate)} response</span><span>{formatPercent(item.satisfactionRate)} satisfied</span></div>
                </div>
              ))}
            </div>
          )}
        </article>

        <article className="dashboard-card">
          <div className="dashboard-card-heading"><div><h3>Action follow-up</h3><p>Current illustrative action register</p></div><Link href="/workspace/improvements">Open actions →</Link></div>
          <div className="dashboard-action-summary"><strong>{openActions.length}</strong><span>open actions</span><strong>{actions.filter((action) => action.status === "Completed").length}</strong><span>completed</span></div>
          <div className="dashboard-action-list">
            {openActions.slice(0, 3).map((action) => (
              <div className="dashboard-action-item" key={action.id}><span className="dashboard-action-dot" /><div><strong>{action.title}</strong><small>{action.owner} · Due {action.due}</small></div></div>
            ))}
            {openActions.length === 0 ? <p className="dashboard-empty">No open sample actions.</p> : null}
          </div>
        </article>
      </div>

      <div className="dashboard-insight-grid">
        <article className="dashboard-insight"><span className="dashboard-insight-label">WHAT IS WORKING</span><strong>Helpful staff and clear service steps</strong><p>Illustrative positive themes from the sample aggregate, not extracted from real client comments.</p></article>
        <article className="dashboard-insight"><span className="dashboard-insight-label">IMPROVEMENT OPPORTUNITY</span><strong>Timeliness and status communication</strong><p>Use service-level targets and approved case workflows to investigate recurring concerns.</p></article>
        <article className="dashboard-insight"><span className="dashboard-insight-label">QUALITY TRACEABILITY</span><strong>Connect results to corrective action</strong><p>Preserve released report references and link improvement evidence to reviewed management decisions.</p><Link href="/workspace/quality">Open Quality & ISO →</Link></article>
      </div>

      <div className="dashboard-export-row"><div><strong>Dashboard snapshot</strong><span>Use filters to prepare a sample reporting view. No actual data is exported.</span></div><button type="button" className="demo-button demo-button-primary" onClick={() => setNotice("Dashboard preview prepared locally. No file was generated and no data was exported.")}>Prepare preview</button></div>
      {notice ? <div className="org-setup-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss dashboard message">×</button></div> : null}
    </section>
  );
}
