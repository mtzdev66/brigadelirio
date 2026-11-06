# ADR-0006: Adopt a Risk-Based Testing Strategy

## Status

Accepted

## Context

The Brigadelirios MVP is a statically generated Astro catalog whose only revenue path
is a customer-initiated WhatsApp inquiry. The business rules for that path — quantity,
price display, text encoding, and the seller destination — live in a small amount of
client-side code, while catalog correctness is determined at build time by Sanity
content and the content-collection schema.

At the time of this decision the repository had formatting and linting configured but no
behavioral tests, no test scripts, no type checking script, and no CI workflow. The
`docs/QUALITY.md` expectations for rendering, Sanity data handling, WhatsApp URL
generation, quantity validation, and price formatting were therefore unverified.

The project cannot rely on live services in pull-request checks: Sanity is queried
during the build, Sanity images and Cloudinary assets are remote, and sending a real
WhatsApp message in CI is unacceptable. The site has no backend, so server-side API and
database tests do not apply.

## Decision

Adopt a risk-based testing strategy built on the existing Vitest installation, with
these rules:
1. **Behavior over coverage percentage.** No global coverage gate. Apply high coverage
   targets only to the small, high-risk modules that build the inquiry message,
   format money, validate content, and derive navigation state.
2. **Test the built artifact as well as the source.** Requirements about metadata,
   landmarks, links, and absent secrets are verified against the static output, because
   they cannot be observed in unit tests.
3. **Deterministic, offline PR checks.** Use fixtures and an injectable Sanity client
   seam instead of the live Content Lake. Live read-only contract checks run nightly and
   optionally, never as a merge blocker.
4. **End-to-end tests cover one journey only:** catalog to intercepted `wa.me` URL.
   Playwright never navigates to WhatsApp and never sends a message.
5. **Every defect gets a regression test.** A fix is incomplete without a test that
   failed before it.
6. **Tests are owned by `apps/front-end`.** The root scripts orchestrate; they do not
   absorb workspace-specific test configuration.
7. **Fixture content replaces the unused `products.json`.** Production content is never
   a test fixture.

The detailed layers, coverage matrix, tooling, directory layout, CI gates, and roadmap
are defined in `docs/TESTING.md`. That document is normative for implementation details;
this ADR records the decision and its boundaries.

## Consequences

### Positive

- The order inquiry path, which has no backend safeguard, becomes guarded by fast and
  deterministic tests.
- Content-schema drift and malformed Sanity documents fail before deployment.
- Accessibility, metadata, and base-path regressions are caught in pull requests.
- CI does not require production credentials or network access, so it is stable and safe
  to run on forks.
- Coverage remains a diagnostic instead of an arbitrary target, avoiding tests written
  only to satisfy a number.

### Negative

- The content loader must be refactored to accept an injected client, adding a small
  amount of indirection to the build path.
- Static-output and end-to-end tests add CI time and require a fixture build step.
- Two test runners' worth of configuration (Vitest and Playwright) and several new
  devDependencies must be maintained.
- Some product decisions (optional price, availability, quantity limit, base path) must
  be resolved before their behavior can be asserted, which may delay full coverage.

### Neutral

- Visual regression testing and live Sanity contracts are optional and deferred until
  the core suite is stable.
- Coverage numbers are reported but not enforced globally.

## Alternatives Considered

- **Coverage-threshold-first strategy:** Simple to communicate but encourages tests of
  trivial template code and does not prioritize the inquiry path. Rejected.
- **End-to-end-only testing:** Would exercise the real journey but is slow, flaky with
  remote assets, and gives poor failure localization. Rejected as the primary layer.
- **Live Sanity integration tests in every pull request:** Provides strong contract
  confidence but requires credentials and network, and fails on external outages.
  Rejected in favor of fixtures plus a nightly contract job.
- **Adding a second test runner or Jest:** Unnecessary; Vitest is already installed and
  integrates with the Astro/Vite toolchain.
- **Manual testing only:** The privacy and encoding invariants are easy to regress and
  hard to verify by hand, and the project's definition of done already requires
  automated checks.

## References

- `docs/TESTING.md`
- `docs/QUALITY.md`
- `docs/ARCHITECTURE.md`
- `docs/DOMAIN-MODEL.md`
- `docs/ROADMAP.md`
