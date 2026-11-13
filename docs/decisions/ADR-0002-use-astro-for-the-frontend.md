# ADR-0002: Use Astro for the Frontend

## Status

Accepted

## Context

The Brigadelirios website is primarily a product catalog for a small homemade-sweets business. It needs to load quickly, use little client-side JavaScript, present product images and descriptions, and provide a clear way to contact the business through WhatsApp.

The MVP does not require customer accounts, a checkout flow, or personalized pages.

## Decision

Use Astro with TypeScript to implement the public website. Prefer server-rendered-at-build-time pages and small amounts of client-side JavaScript only where interaction requires it.

## Consequences

### Positive

- Static pages are well suited to a catalog and can be hosted on Cloudflare Pages.
- Less client-side JavaScript is needed for the main browsing experience.
- TypeScript supports safer refactoring and clear content types.

### Negative

- Features that require request-time server logic need a different hosting/runtime approach or an external service.
- Interactive features may require additional client-side components.

## Alternatives Considered

- **React SPA:** Provides flexible interactivity but adds client-side rendering and JavaScript that the catalog does not currently need.
- **Next.js:** Capable, but its server-oriented features and deployment requirements are unnecessary for the current static MVP.
- **Plain HTML/CSS/JavaScript:** Viable for a very small site, but less structured as the catalog and content model evolve.
