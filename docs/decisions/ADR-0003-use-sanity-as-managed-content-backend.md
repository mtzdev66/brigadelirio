# ADR-0003: Use Sanity as the Managed Content Backend

## Status

Accepted

## Context

The business owners need to create and update products without editing source code. The MVP needs structured product content and image management, but does not need custom business logic, customer accounts, order persistence, or payment processing.

A custom backend would introduce hosting, security, maintenance, and operational work that is not justified by the current requirements.

## Decision

Use Sanity as the managed headless CMS and content backend. Use Sanity Studio to manage product content and the Sanity Content Lake/API to store and retrieve it.

The Astro frontend will query published content during the static build. No custom Node.js API or application database will be created for the MVP.

Use only public, published content in the public site. Do not expose a write token or other secret in client-side code.

## Consequences

### Positive

- The owners can manage product content through a dedicated editing interface.
- No custom content API or database needs to be operated.
- Product data has a structured schema and can be queried by the frontend.
- The architecture can evolve later if custom business logic becomes necessary.

### Negative

- The project depends on an external managed service and its availability, limits, and pricing.
- Static pages do not update immediately when content changes; a new build and deployment are required.
- Content modeling and Sanity configuration become part of the project to maintain.

## Alternatives Considered

- **Custom Node.js backend and database:** Rejected for the MVP because it adds operational complexity without solving a current requirement.
- **Products hardcoded in the frontend repository:** Simple, but every catalog change would require a code change and deployment.
- **Another headless CMS:** Possible, but Sanity is the selected content platform for this project.
