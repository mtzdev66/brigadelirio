# ADR-0004: Use Static Generation and Cloudflare Pages

## Status

Accepted

## Context

The MVP is a public product catalog. Product details do not need to be fetched from a custom server for each visitor request. Keeping hosting and operations simple is a priority.

Astro can fetch Sanity content during a build and generate static HTML files. Cloudflare Pages can serve the generated site, but it does not run a custom Node.js server.

## Decision

Use Astro static output and publish the generated site to Cloudflare Pages through a GitHub Actions workflow.

Fetch published Sanity content at build time. Changes made in Sanity become visible on the public site after the next successful build and deployment. Start with a manual or repository-triggered deployment; add a Sanity webhook to trigger rebuilds only if the publishing workflow warrants it.

## Consequences

### Positive

- No application server needs to run in production.
- Static output is suitable for a small catalog and can be served efficiently.
- Deployment can be automated through version-controlled GitHub Actions workflows.

### Negative

- Content changes are not reflected until a new build and deployment complete.
- Runtime features such as custom API routes and server-side checkout cannot run on Cloudflare Pages.
- The Astro base path and asset paths must be configured correctly if the site is published under a repository subpath.

## Alternatives Considered

- **Server-side rendering on a Node.js host:** Rejected for the MVP because request-time rendering is not currently required.
- **A managed hosting platform with server functions:** Could support future server-side features, but would add capabilities that are not needed yet.
- **Manual static file uploads:** Rejected in favor of repeatable CI/CD deployment.

## Implementation

Deployments use Wrangler's direct upload from GitHub Actions. Wrangler configuration
lives in the repository-root `wrangler.jsonc`, which points at the Astro build output
in `apps/front-end/dist`. The deploy workflow runs only after the CI workflow succeeds
on `main`, so the commit that was validated is the commit that is published.

Local production and preview deployments can be run with `pnpm run deploy:pages` and
`pnpm run deploy:pages:preview`. See [DEPLOYMENT.md](../DEPLOYMENT.md) for setup,
secrets, rollback, and troubleshooting.
