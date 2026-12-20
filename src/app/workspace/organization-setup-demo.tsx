"use client";

import { useMemo, useState, type FormEvent, type ReactNode } from "react";
import {
  normalizeOrganizationCode,
  ORGANIZATION_TIMEZONES,
  ORGANIZATION_FUNCTIONAL_AREAS,
  DEFAULT_ORGANIZATION_FUNCTIONAL_AREA,
  validateOrganizationSetup,
  type OrganizationProfile,
  type OrganizationSector,
  type OrganizationServiceDraft,
  type OrganizationUnitDraft,
  type OrganizationUnitType,
  type StandardApplicability,
} from "@/lib/organization-setup";

const steps = ["Organization profile", "Governance", "Units & services", "Standards", "Review"] as const;
const sectors: Record<OrganizationSector, string> = {
  education: "Education provider",
  "public-sector": "Public sector / government",
  "private-company": "Private company",
  nonprofit: "Nonprofit / association",
  healthcare: "Healthcare provider",
  other: "Other service organization",
};
const unitTypes: Record<OrganizationUnitType, string> = {
  college: "College / School",
  office: "Office",
  department: "Department",
  center: "Center / Institute",
  "service-unit": "Service unit",
  other: "Other",
};
const standardOptions = [
  { id: "ISO 9001:2026", title: "Quality management systems", note: "General quality-management framework; assess applicability against the organization scope." },
  { id: "ISO 9001:2015", title: "Previous quality-management edition", note: "Use as a historical reference where prior certification or audit records exist." },
  { id: "ISO 21001:2025", title: "Educational organizations management systems", note: "Optional education-sector reference. It is not automatically applicable to every organization." },
] as const;

const initialProfile: OrganizationProfile = {
  name: "Demo Organization",
  code: "DEMO",
  sector: "other",
  timezone: "UTC",
  operatingFunction: "CSM Administration",
  privacyContactRole: "",
};
const initialUnits: OrganizationUnitDraft[] = [{ id: 1, name: "CSM Administration", type: "office", functionalArea: DEFAULT_ORGANIZATION_FUNCTIONAL_AREA, parentUnitId: null }];
const initialStandards: Record<string, StandardApplicability> = {
  "ISO 9001:2026": "not-assessed",
  "ISO 9001:2015": "not-assessed",
  "ISO 21001:2025": "not-assessed",
};

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return <label className="org-setup-field"><span>{label}</span>{children}{hint ? <small>{hint}</small> : null}</label>;
}

function Stepper({ current, onSelect }: { current: number; onSelect: (index: number) => void }) {
  return (
    <ol className="org-setup-steps" aria-label="Organization setup steps">
      {steps.map((step, index) => (
        <li key={step}>
          <button
            type="button"
            className={current === index ? "org-setup-step active" : current > index ? "org-setup-step complete" : "org-setup-step"}
            onClick={() => onSelect(index)}
            disabled={current < index}
            aria-current={current === index ? "step" : undefined}
          >
            <span>{current > index ? "✓" : String(index + 1).padStart(2, "0")}</span><strong>{step}</strong>
          </button>
        </li>
      ))}
    </ol>
  );
}

export default function OrganizationSetupDemo() {
  const [step, setStep] = useState(0);
  const [profile, setProfile] = useState<OrganizationProfile>(initialProfile);
  const [units, setUnits] = useState<OrganizationUnitDraft[]>(initialUnits);
  const [services, setServices] = useState<OrganizationServiceDraft[]>([]);
  const [standards, setStandards] = useState<Record<string, StandardApplicability>>(initialStandards);
  const [unitName, setUnitName] = useState("");
  const [unitType, setUnitType] = useState<OrganizationUnitType>("department");
  const [unitFunctionalArea, setUnitFunctionalArea] = useState(DEFAULT_ORGANIZATION_FUNCTIONAL_AREA);
  const [customFunctionalArea, setCustomFunctionalArea] = useState("");
  const [parentUnitId, setParentUnitId] = useState("");
  const [serviceSupportingUnitIds, setServiceSupportingUnitIds] = useState<number[]>([]);
  const [serviceName, setServiceName] = useState("");
  const [serviceCategory, setServiceCategory] = useState("General");
  const [serviceUnitId, setServiceUnitId] = useState("1");
  const [showErrors, setShowErrors] = useState(false);
  const [reviewed, setReviewed] = useState(false);
  const [notice, setNotice] = useState("");

  const validation = useMemo(
    () => validateOrganizationSetup(profile, units, services),
    [profile, units, services],
  );
  const profileErrors = validation.errors.filter((error) =>
    error.startsWith("Enter an organization") || error.startsWith("Organization name") ||
    error.startsWith("Use a 2–24") || error.startsWith("Choose a supported"),
  );
  const structureErrors = validation.errors.filter((error) =>
    error.startsWith("Add at least") || error.startsWith("Every organizational") ||
    error.startsWith("Organizational unit") || error.startsWith("Every sample") ||
    error.startsWith("Every service") || error.startsWith("Service names") ||
    error.startsWith("Every parent") || error.startsWith("Parent and child") ||
    error.startsWith("An organizational unit cannot") || error.startsWith("Organizational unit hierarchy") ||
    error.startsWith("Supporting units") || error.startsWith("Every organizational unit must be assigned") ||
    error.startsWith("Organizational unit identifiers"),
  );
  const currentErrors = step === 0 ? profileErrors : step === 2 ? structureErrors : [];

  function updateProfile<K extends keyof OrganizationProfile>(key: K, value: OrganizationProfile[K]) {
    setProfile((current) => ({ ...current, [key]: value }));
    setReviewed(false);
  }

  function goTo(index: number) {
    setStep(index);
    setShowErrors(false);
    setNotice("");
  }

  function nextStep() {
    setShowErrors(true);
    if (currentErrors.length > 0) return;
    goTo(Math.min(steps.length - 1, step + 1));
    setReviewed(false);
  }

  function addUnit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = unitName.trim();
    if (name.length < 2 || units.some((unit) => unit.name.trim().toLowerCase() === name.toLowerCase())) {
      setNotice("Enter a unique unit name with at least two characters.");
      return;
    }
    const functionalArea = unitFunctionalArea === "__custom__" ? customFunctionalArea.trim() : unitFunctionalArea;
    const parentId = parentUnitId ? Number(parentUnitId) : null;
    if (functionalArea.length < 2 || (parentId !== null && !parentCandidates.some((unit) => unit.id === parentId))) {
      setNotice("Choose a functional area and, when selected, a parent from the same area.");
      return;
    }
    const id = Math.max(0, ...units.map((unit) => unit.id)) + 1;
    setUnits((current) => [...current, { id, name, type: unitType, functionalArea, parentUnitId: parentId }]);
    if (!units.some((unit) => unit.id === Number(serviceUnitId))) setServiceUnitId(String(id));
    setUnitName("");
    setParentUnitId("");
    setCustomFunctionalArea("");
    setNotice("Sample unit added under its functional area in this browser-only setup.");
    setReviewed(false);
  }

  function removeUnit(id: number) {
    if (services.some((service) => service.unitId === id || service.supportingUnitIds.includes(id))) {
      setNotice("Remove or reassign the sample services using this unit first.");
      return;
    }
    if (units.some((unit) => unit.parentUnitId === id)) {
      setNotice("Move or remove child units before removing this parent.");
      return;
    }
    const remaining = units.filter((unit) => unit.id !== id);
    setUnits(remaining);
    if (Number(serviceUnitId) === id) setServiceUnitId(remaining[0] ? String(remaining[0].id) : "");
    setNotice("Sample unit removed from this browser-only setup.");
    setReviewed(false);
  }

  function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = serviceName.trim();
    const ownerId = Number(serviceUnitId);
    if (name.length < 2 || !units.some((unit) => unit.id === ownerId)) {
      setNotice("Enter a service name and select an existing unit.");
      return;
    }
    if (services.some((service) => service.name.trim().toLowerCase() === name.toLowerCase())) {
      setNotice("Service names must be unique in this sample setup.");
      return;
    }
    const id = Math.max(0, ...services.map((service) => service.id)) + 1;
    const supportingUnitIds = [...new Set(serviceSupportingUnitIds)].filter((id) => id !== ownerId && units.some((unit) => unit.id === id));
    setServices((current) => [...current, { id, name, unitId: ownerId, supportingUnitIds, category: serviceCategory, status: "Draft" }]);
    setServiceSupportingUnitIds([]);
    setServiceName("");
    setNotice("Sample service added as a draft in this browser-only setup.");
    setReviewed(false);
  }

  function removeService(id: number) {
    setServices((current) => current.filter((service) => service.id !== id));
    setNotice("Sample service removed from this browser-only setup.");
    setReviewed(false);
  }

  function resetPreview() {
    setStep(0);
    setProfile(initialProfile);
    setUnits(initialUnits);
    setServices([]);
    setStandards(initialStandards);
    setUnitName("");
    setUnitType("department");
    setUnitFunctionalArea(DEFAULT_ORGANIZATION_FUNCTIONAL_AREA);
    setCustomFunctionalArea("");
    setParentUnitId("");
    setServiceSupportingUnitIds([]);
    setServiceName("");
    setServiceCategory("General");
    setServiceUnitId("1");
    setShowErrors(false);
    setReviewed(false);
    setNotice("Demo setup reset. No database records were changed.");
  }

  function markReviewed() {
    if (validation.errors.length > 0) {
      setStep(profileErrors.length > 0 ? 0 : 2);
      setShowErrors(true);
      setNotice("Resolve the setup errors before reviewing this preview.");
      return;
    }
    setReviewed(true);
    setNotice("Demo setup marked reviewed in this browser session only. No tenant was created or updated.");
  }

  const selectedStandards = Object.entries(standards)
    .filter(([, status]) => status === "applicable")
    .map(([id]) => id);
  const unitNameById = new Map(units.map((unit) => [unit.id, unit.name]));
  const selectedFunctionalArea = unitFunctionalArea === "__custom__" ? customFunctionalArea.trim() : unitFunctionalArea;
  const parentCandidates = units.filter((unit) => unit.functionalArea === selectedFunctionalArea);

  return (
    <section className="org-setup-module" aria-labelledby="org-setup-title">
      <div className="org-setup-safety" role="note">
        <span className="org-setup-safety-dot" />
        <div><strong>DEMO CONFIGURATION ONLY</strong><p>This preview does not register an organization, provision a tenant, enable sign-in, or write to the database. Changes reset when the page is refreshed.</p></div>
      </div>

      <div className="org-setup-header">
        <div><p className="eyebrow">TENANT CONFIGURATION PREVIEW</p><h2 id="org-setup-title">Configure an organization</h2><p>Review the information an organization administrator would confirm before operational activation.</p></div>
        <button type="button" className="demo-button" onClick={resetPreview}>Reset preview</button>
      </div>

      <Stepper current={step} onSelect={goTo} />

      {notice ? <div className="org-setup-notice" role="status"><span>{notice}</span><button type="button" onClick={() => setNotice("")} aria-label="Dismiss setup message">×</button></div> : null}
      {showErrors && currentErrors.length > 0 ? <div className="org-setup-errors" role="alert"><strong>Review the following fields:</strong><ul>{currentErrors.map((error) => <li key={error}>{error}</li>)}</ul></div> : null}

      {step === 0 ? (
        <article className="org-setup-card">
          <div className="org-setup-card-heading"><span>01</span><div><h3>Organization profile</h3><p>Set the tenant identity and locale.</p></div></div>
          <div className="org-setup-form-grid">
            <Field label="Organization name"><input value={profile.name} onChange={(event) => updateProfile("name", event.target.value)} maxLength={120} placeholder="Organization name" autoComplete="organization" /></Field>
            <Field label="Organization code" hint="2–24 characters; letters, numbers, hyphens, and underscores."><input value={profile.code} onChange={(event) => updateProfile("code", normalizeOrganizationCode(event.target.value))} maxLength={24} placeholder="ORGANIZATION-CODE" spellCheck={false} /></Field>
            <Field label="Organization sector"><select value={profile.sector} onChange={(event) => updateProfile("sector", event.target.value as OrganizationSector)}>{Object.entries(sectors).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
            <Field label="Organization time zone" hint="Used for campaign dates, due dates, and reports."><select value={profile.timezone} onChange={(event) => updateProfile("timezone", event.target.value)}>{ORGANIZATION_TIMEZONES.map((timezone) => <option key={timezone} value={timezone}>{timezone}</option>)}</select></Field>
          </div>
          <p className="org-setup-hint">Tenant-code uniqueness and the approved time zone must be verified by the server during real onboarding.</p>
        </article>
      ) : null}

      {step === 1 ? (
        <article className="org-setup-card">
          <div className="org-setup-card-heading"><span>02</span><div><h3>Governance ownership</h3><p>Identify the functions responsible for CSM and privacy oversight.</p></div></div>
          <div className="org-setup-form-grid">
            <Field label="CSM operating function" hint="Enter an office, department, or role name, not a staff member's personal details."><input value={profile.operatingFunction} onChange={(event) => updateProfile("operatingFunction", event.target.value)} maxLength={100} placeholder="e.g. Service Quality Office" /></Field>
            <Field label="Privacy contact role" hint="Role or function only. Actual contact details belong in protected settings after approval."><input value={profile.privacyContactRole} onChange={(event) => updateProfile("privacyContactRole", event.target.value)} maxLength={100} placeholder="e.g. Data Protection Officer / Privacy Lead" /></Field>
          </div>
          <div className="org-setup-governance-grid">
            <div><span>Authentication</span><strong>Not enabled</strong><small>Identity-provider selection and approval are still required.</small></div>
            <div><span>Staff assignments</span><strong>Not configured</strong><small>No staff identities or role assignments are created in this preview.</small></div>
            <div><span>Privacy review</span><strong>Approval required</strong><small>Review the data flow, purposes, notices, and retention before live collection.</small></div>
          </div>
          {validation.warnings.length > 0 ? <p className="org-setup-hint">Role ownership can be recorded as a placeholder here; confirm named responsibilities and privacy arrangements before any live use.</p> : null}
        </article>
      ) : null}

      {step === 2 ? (
        <div className="org-setup-stack">
          <article className="org-setup-card">
            <div className="org-setup-card-heading"><span>03A</span><div><h3>Organizational units</h3><p>Build a sample hierarchy before assigning services.</p></div></div>
            <form className="org-setup-inline-form org-setup-unit-form" onSubmit={addUnit}>
              <Field label="Unit name"><input value={unitName} onChange={(event) => setUnitName(event.target.value)} maxLength={100} placeholder="e.g. College of Engineering" required /></Field>
              <Field label="Unit type"><select value={unitType} onChange={(event) => setUnitType(event.target.value as OrganizationUnitType)}>{Object.entries(unitTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></Field>
              <Field label="Functional area"><select value={unitFunctionalArea} onChange={(event) => { setUnitFunctionalArea(event.target.value); setParentUnitId(""); setReviewed(false); }}><option value="__custom__">Other / institution-defined</option>{ORGANIZATION_FUNCTIONAL_AREAS.map((area) => <option key={area} value={area}>{area}</option>)}</select></Field>
              {unitFunctionalArea === "__custom__" ? <Field label="Custom functional area"><input value={customFunctionalArea} onChange={(event) => setCustomFunctionalArea(event.target.value)} maxLength={100} placeholder="Enter the institution’s functional area" required /></Field> : null}
              <Field label="Parent unit" hint="Leave blank for a top-level unit. Parent and child units remain in the same functional area."><select value={parentUnitId} onChange={(event) => setParentUnitId(event.target.value)}><option value="">Top-level / no parent</option>{parentCandidates.map((unit) => <option key={unit.id} value={String(unit.id)}>{unit.name} · {unitTypes[unit.type]}</option>)}</select></Field>
              <button type="submit" className="demo-button demo-button-primary">Add unit</button>
            </form>
            <div className="org-setup-list">
              {units.length === 0 ? <p className="org-setup-empty">No units yet. Add at least one unit to continue.</p> : units.map((unit) => (
                <div className="org-setup-list-row org-setup-unit-row" key={unit.id}><div><strong>{unit.parentUnitId !== null ? "↳ " : ""}{unit.name}</strong><small>{unitTypes[unit.type]} · {unit.functionalArea}{unit.parentUnitId !== null ? " · reports to " + (unitNameById.get(unit.parentUnitId) ?? "Unknown parent") : " · top-level unit"}</small></div><button type="button" onClick={() => removeUnit(unit.id)} disabled={services.some((service) => service.unitId === unit.id || service.supportingUnitIds.includes(unit.id)) || units.some((candidate) => candidate.parentUnitId === unit.id)} aria-label={"Remove " + unit.name}>Remove</button></div>
              ))}
            </div>
          </article>

          <article className="org-setup-card">
            <div className="org-setup-card-heading"><span>03B</span><div><h3>Service catalogue</h3><p>Define draft services and assign each to an owning unit.</p></div></div>
            {units.length > 0 ? (
              <form className="org-setup-inline-form" onSubmit={addService}>
                <Field label="Service name"><input value={serviceName} onChange={(event) => setServiceName(event.target.value)} maxLength={120} placeholder="e.g. Client inquiry and assistance" required /></Field>
                <Field label="Owning unit"><select value={serviceUnitId} onChange={(event) => setServiceUnitId(event.target.value)}>{units.map((unit) => <option key={unit.id} value={String(unit.id)}>{unit.name}</option>)}</select></Field>
                <Field label="Category"><select value={serviceCategory} onChange={(event) => setServiceCategory(event.target.value)}><option>General</option><option>Administrative</option><option>Customer support</option><option>Academic / education</option><option>Digital service</option><option>Facilities</option><option>Research</option><option>Community extension</option><option>Other</option></select></Field>
                <fieldset className="org-setup-supporting-units"><legend>Supporting units (optional)</legend>{units.filter((unit) => unit.id !== Number(serviceUnitId)).map((unit) => <label key={unit.id}><input type="checkbox" checked={serviceSupportingUnitIds.includes(unit.id)} onChange={(event) => setServiceSupportingUnitIds((current) => event.target.checked ? [...current, unit.id] : current.filter((id) => id !== unit.id))} /><span>{unit.name}</span><small>{unit.functionalArea}</small></label>)}{units.length <= 1 ? <small>Add another unit to demonstrate cross-functional service support.</small> : null}</fieldset>
                <button type="submit" className="demo-button demo-button-primary">Add draft service</button>
              </form>
            ) : <p className="org-setup-empty">Add an organizational unit before adding a service.</p>}
            <div className="org-setup-list">
              {services.length === 0 ? <p className="org-setup-empty">No services configured. The public directory stays empty until approved services are published.</p> : services.map((service) => (
                <div className="org-setup-list-row" key={service.id}><div><strong>{service.name}</strong><small>{unitNameById.get(service.unitId) ?? "Unassigned"} · {units.find((unit) => unit.id === service.unitId)?.functionalArea ?? "Unclassified"} · {service.category} · {service.status}{service.supportingUnitIds.length ? " · supported by " + service.supportingUnitIds.map((id) => unitNameById.get(id) ?? "Unknown unit").join(", ") : ""}</small></div><button type="button" onClick={() => removeService(service.id)} aria-label={"Remove " + service.name}>Remove</button></div>
              ))}
            </div>
          </article>
        </div>
      ) : null}

      {step === 3 ? (
        <article className="org-setup-card">
          <div className="org-setup-card-heading"><span>04</span><div><h3>Standards applicability</h3><p>Choose how each framework should be assessed for this organization.</p></div></div>
          <div className="org-setup-standard-list">
            {standardOptions.map((standard) => (
              <div className="org-setup-standard-row" key={standard.id}>
                <div><strong>{standard.id}</strong><span>{standard.title}</span><small>{standard.note}</small></div>
                <label><span>Applicability</span><select value={standards[standard.id]} onChange={(event) => { setStandards((current) => ({ ...current, [standard.id]: event.target.value as StandardApplicability })); setReviewed(false); }} aria-label={"Applicability for " + standard.id}><option value="not-assessed">Not assessed</option><option value="applicable">Applicable</option><option value="not-applicable">Not applicable</option>{standard.id === "ISO 9001:2015" ? <option value="historical-reference">Historical reference</option> : null}</select></label>
              </div>
            ))}
          </div>
          <p className="org-setup-hint">Applicability selections are planning inputs only. They do not establish certification, conformity, certificate validity, or a management-system scope.</p>
        </article>
      ) : null}

      {step === 4 ? (
        <div className="org-setup-stack">
          <article className="org-setup-card">
            <div className="org-setup-review-heading">
              <div><p className="eyebrow">FINAL REVIEW</p><h3>{profile.name || "Unnamed organization"}</h3><p>{profile.code || "No code"} · {sectors[profile.sector]} · {profile.timezone}</p></div>
              <span className={reviewed ? "org-setup-review-status reviewed" : "org-setup-review-status"}>{reviewed ? "Reviewed in demo" : "Preview not reviewed"}</span>
            </div>
            <div className="org-setup-summary-grid">
              <div><span>CSM owner</span><strong>{profile.operatingFunction || "Not designated"}</strong></div>
              <div><span>Privacy contact role</span><strong>{profile.privacyContactRole || "Not designated"}</strong></div>
              <div><span>Organizational units</span><strong>{units.length}</strong></div>
              <div><span>Functional areas represented</span><strong>{new Set(units.map((unit) => unit.functionalArea)).size}</strong></div>
              <div><span>Sample services</span><strong>{services.length}</strong></div>
              <div><span>Standards marked applicable</span><strong>{selectedStandards.length === 0 ? "None" : selectedStandards.join(", ")}</strong></div>
              <div><span>Authentication</span><strong>Disabled</strong></div>
            </div>
          </article>
          <article className="org-setup-card">
            <div className="org-setup-card-heading"><span>05</span><div><h3>Readiness checks</h3><p>Resolve configuration gaps before a real activation review.</p></div></div>
            {validation.errors.length === 0 ? <div className="org-setup-check-row pass"><span>✓</span><div><strong>Required configuration fields are valid</strong><small>Profile, code, time zone, units, and service ownership checks passed.</small></div></div> : <div className="org-setup-errors"><strong>Configuration errors</strong><ul>{validation.errors.map((error) => <li key={error}>{error}</li>)}</ul></div>}
            {validation.warnings.length > 0 ? <div className="org-setup-warning-list"><strong>Items needing organizational review</strong><ul>{validation.warnings.map((warning) => <li key={warning}>{warning}</li>)}</ul></div> : <div className="org-setup-check-row pass"><span>✓</span><div><strong>Basic governance roles have been identified</strong></div></div>}
            <div className="org-setup-check-row pending"><span>!</span><div><strong>Not a production activation</strong><small>Identity provider, final role matrix, privacy approval, private storage, and tenant provisioning remain unavailable.</small></div></div>
          </article>
        </div>
      ) : null}

      <div className="org-setup-footer">
        <span>Step {step + 1} of {steps.length}</span>
        <div><button type="button" className="demo-button" onClick={() => goTo(Math.max(0, step - 1))} disabled={step === 0}>Back</button>
          {step < steps.length - 1 ? <button type="button" className="demo-button demo-button-primary" onClick={nextStep}>Continue</button> : <button type="button" className="demo-button demo-button-primary" onClick={markReviewed} disabled={validation.errors.length > 0}>Mark demo setup reviewed</button>}
        </div>
      </div>
    </section>
  );
}
