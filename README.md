# Brigadelirios

Website for **Brigadelirios**, a home-based artisan sweets business. The project is a
lightweight, mobile-first product catalog where customers browse products and start an
order inquiry through a pre-filled WhatsApp message. The business owner confirms
availability, final price, fulfilment, and Pix payment manually in the conversation.

The MVP is intentionally **not** a full e-commerce platform: there is no custom backend,
no transactional database, and no automatic payment verification.

## Stack

- **Front-end:** [Astro](https://astro.build/) with TypeScript
- **Content management:** [Sanity](https://www.sanity.io/) Studio + Content Lake
- **Hosting:** Cloudflare Pages (static output)
- **Order flow:** pre-filled `wa.me` link, sent explicitly by the customer
- **Monorepo:** pnpm Workspaces with a single root `pnpm-lock.yaml`

## Documentation

- [Product Vision](docs/VISION.md)
- [Roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md)
- [Domain Model](docs/DOMAIN-MODEL.md)
- [Conventions](docs/CONVENTIONS.md)
- [Quality](docs/QUALITY.md)
- [Testing](docs/TESTING.md)
- Architecture Decision Records:
  - [ADR-0001 — Adopt pnpm Workspaces](docs/decisions/ADR-0001-adopt-pnpm-workspaces.md)
  - [ADR-0002 — Use Astro for the frontend](docs/decisions/ADR-0002-use-astro-for-the-frontend.md)
  - [ADR-0003 — Use Sanity as managed content backend](docs/decisions/ADR-0003-use-sanity-as-managed-content-backend.md)
  - [ADR-0004 — Use static generation and Cloudflare Pages](docs/decisions/ADR-0004-use-static-generation-and-cloudflare-pages.md)
  - [ADR-0005 — Defer a custom backend](docs/decisions/ADR-0005-defer-a-custom-backend.md)
  - [ADR-0006 — Adopt a risk-based testing strategy](docs/decisions/ADR-0006-adopt-a-risk-based-testing-strategy.md)

Contributor and AI-agent conventions live in [AGENTS.md](AGENTS.md).

## Status

The repository is in the planning/foundation phase. The application workspaces are not
implemented yet; the documentation defines the intended architecture and scope.

Planned layout:

```text
.
├── apps/
│   └── front-end/          # Astro + TypeScript
├── packages/               # Shared packages, only when genuinely needed
├── docs/
│   ├── VISION.md
│   ├── ROADMAP.md
│   ├── ARCHITECTURE.md
│   ├── DOMAIN-MODEL.md
│   ├── CONVENTIONS.md
│   ├── QUALITY.md
│   └── decisions/
├── package.json
├── pnpm-workspace.yaml
└── pnpm-lock.yaml
```

## Getting started

Once the front-end workspace exists:

```bash
pnpm install
pnpm dev
```

Build and quality checks will be orchestrated from the repository root. See the roadmap
and architecture documents for the current phase and acceptance criteria.

## Scope notes

- Product content is fetched from Sanity at build time, so updates appear only after a
  successful rebuild and deployment.
- Displayed prices and availability may be stale and are always subject to confirmation
  by the business.
- No secrets are ever included in client-side code.
- Customer data, orders, payments, and receipts are not stored by the website.
