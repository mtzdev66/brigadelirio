# AGENTS.md

Essential guidance for contributors and AI coding agents working on **Brigadelirios**.
Read this file first; follow the linked documents for details.

## Project context

Brigadelirios is a static product catalog for a home-based artisan sweets business.
Customers browse products and start an order inquiry through a pre-filled WhatsApp
message; the business confirms availability, price, fulfilment, and Pix payment manually.
- **Stack:** Astro + TypeScript, Sanity (CMS), Cloudflare Pages (static hosting), WhatsApp.
- **MVP:** no custom backend, transactional database, authentication, or payment
  integration. Do not add one unless an ADR explicitly accepts it.
- **Docs to read before changing architecture:**
  - `docs/VISION.md` — product scope and out-of-scope items
  - `docs/ARCHITECTURE.md` — system boundaries and data flow
  - `docs/DOMAIN-MODEL.md` — persisted vs. transient data
  - `docs/ROADMAP.md` — delivery phases
  - `docs/decisions/` — accepted ADRs

## Non-negotiables

- Keep the site static; do not add SSR or server endpoints for the MVP.
- Never expose secrets or private tokens in client-side code.
- Do not collect customer names, emails, phones, addresses, or receipts.
- A WhatsApp inquiry is a request for confirmation, not a confirmed order.
- Always encode user-controlled values in generated URLs.
- Never commit or push unless explicitly asked.

## Repository layout

```text
apps/front-end/     # Astro + TypeScript application
packages/           # shared code, added only when reused by more than one workspace
docs/               # product, architecture, domain, roadmap, conventions, quality, ADRs
```

Workspace rules:
- pnpm Workspaces, one committed root `pnpm-lock.yaml`.
- Dependencies belong to the workspace that uses them; do not hoist unnecessarily.
- Root scripts orchestrate workspace checks; each workspace owns its own tests.
- Create a shared package only for stable code needed by multiple workspaces.

## Where to find more

- **`docs/CONVENTIONS.md`** — language/tooling rules, naming conventions, TypeScript
  practices, and Astro/front-end practices.
- **`docs/QUALITY.md`** — testing, security/privacy, Git hygiene, and the definition of
  done.
- **`docs/TESTING.md`** — test layers, coverage matrix, fixtures, CI gates, and the
  testing roadmap.
- **`README.md`** — project overview and documentation index.

When a change affects behavior, scope, or domain constraints, update the relevant
document. Record significant architectural decisions as ADRs.

## Git and Commits

- When committing changes, strive for granularity.
- Separate different types of changes into different commits (e.g., documentation updates, feature work, and test changes).
- Use clear, descriptive commit messages.
