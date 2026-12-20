# FCUCSM

**Filamer Christian University Client Satisfaction Measurement**

FCUCSM is a privacy-first platform foundation for configuring university services, publishing versioned satisfaction questionnaires, collecting client feedback, and turning results into documented service-improvement actions.

> **Foundation status:** repository-ready starter. Authentication, database persistence, production survey workflows, and institutional policy configuration are deliberately not enabled yet. Do not collect real respondent data in this foundation build.

## Initial product boundaries

- Launch as a single-institution platform for Filamer Christian University.
- Keep institution and organizational-unit boundaries explicit in the domain model so expansion does not require a redesign.
- Support configurable questionnaires, versions, survey campaigns, service-level reporting, and improvement tracking.
- Keep survey respondent identity separate from survey answers by default.
- Preserve raw responses and the questionnaire version used when a response was submitted.
- Do not assume that FCU must use a government-specific CSM questionnaire. An ARTA-aligned template can be added only if the University confirms that it is applicable and approves the instrument.

## Technology baseline

| Layer | Baseline |
|---|---|
| Web framework | Next.js 16.5.3 App Router |
| UI | React 19.3.1, TypeScript |
| Runtime | Node.js 26.x LTS |
| Hosting | Vercel |
| Source control | GitHub, `main` as the production branch |
| Database | PostgreSQL recommended; provider selection is pending |
| Authentication | Provider and sign-in method pending institutional decision |

The dependency manifest intentionally starts without a lockfile. Generate and commit `package-lock.json` after the project is placed in the intended GitHub repository and dependencies are installed using Node.js 26.x.

## Local setup

1. Install Node.js 26.x LTS and npm.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Run the development server:

   ```bash
   npm run dev
   ```

4. Open `http://localhost:3000`.

5. Run checks before proposing a release:

   ```bash
   npm run typecheck
   npm run lint
   npm run build
   ```

## Health endpoint

`GET /api/health` returns a minimal liveness response. It does not reveal configuration, secrets, database details, or personal information.

## Repository and deployment setup

- The designated source repository is [`engrken/fcucsm`](https://github.com/engrken/fcucsm), using `main` as the production branch.
- The repository was empty when the foundation was prepared. This initial commit establishes the baseline.
- GitHub currently reports the repository visibility as **public**. Confirm that this is intentional; switch it to private if the source is not intended to be public. Regardless of visibility, never commit secrets, environment files, respondent records, survey exports, or production data.
- Vercel has intentionally not been created or connected yet. Create the project only after confirming the correct FCUCSM Vercel team/owner. Do not deploy under a personal team as an assumed substitute for the intended institutional ownership.
- Add branch protection and required checks after the baseline is present.
- Keep secrets in the Vercel environment configuration; never commit `.env*` files other than safe examples.

## Documentation map

- [Product scope](docs/PRODUCT-SCOPE.md)
- [Architecture](ARCHITECTURE.md)
- [Conceptual data model](DATA_MODEL.md)
- [Security baseline](SECURITY.md)
- [Privacy and governance](GOVERNANCE.md)
- [Roadmap](ROADMAP.md)
- [Architecture decisions](docs/decisions/)
- [Release checklist](docs/checklists/RELEASE-CHECKLIST.md)
- [Security review checklist](docs/checklists/SECURITY-REVIEW-CHECKLIST.md)

## Ownership and approval gates

The designated repository currently belongs to the GitHub user account `engrken`, not a confirmed institution-owned GitHub organization. Its current visibility is public. The intended Vercel team has not yet been confirmed and no Vercel project has been created. Infrastructure ownership, database provider, identity provider, questionnaire, retention schedule, and public URL must be confirmed before production data is introduced.
