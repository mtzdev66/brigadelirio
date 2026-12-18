# Testing Strategy

Automated testing approach for the Brigadelirios MVP. Read this before adding tests,
changing the order flow, or modifying the content pipeline.

Companion documents:
- `AGENTS.md` — repository non-negotiables.
- `docs/QUALITY.md` — definition of done, security, and Git hygiene.
- `docs/decisions/ADR-0006-adopt-a-risk-based-testing-strategy.md` — the decision this
  document implements.

Last audited: 2026-11-06.

## 1. Purpose and scope

The site has one revenue-critical path: a customer finds a product, personalizes it, and
opens WhatsApp with a correctly encoded inquiry. Everything else supports that path or
publishes content for it.

This strategy protects:
1. **The order inquiry path** — message content, quantity handling, price formatting,
   URL encoding, and the seller destination.
2. **Content → static output integrity** — Sanity documents become correct, complete,
   buildable pages.
3. **Privacy and security invariants** — no customer data persisted, no secrets in the
   bundle, no unsafe URL construction.
4. **Accessibility and navigation** — the site must remain usable by keyboard and screen
   reader users across the catalog journey.
5. **Deployment correctness** — links, assets, metadata, and redirects work in the
   deployed static output.

### Out of scope

Do not write automated tests for behavior the MVP does not have and does not intend to
have: order persistence, inventory reservation, Pix verification, payment webhooks,
customer accounts, delivery fees, or WhatsApp delivery status. A WhatsApp inquiry is a
request for confirmation, not a confirmed order; no test may imply otherwise.

## 2. Current state (audit baseline)

At the time of this audit the repository had **no behavioral tests, no test scripts, and
no CI workflow**. `vitest` and `biome` are declared at the root, but Vitest is never
invoked. There is no `typecheck` script and `@astrojs/check` is not installed.

Verified facts that shape the strategy:

| Area                         | Evidence                                                                    | Consequence for testing                                                           |
| ---------------------------- | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Static Astro build           | `apps/front-end/astro.config.mjs`                                           | Most verification can target built HTML; no server tests are meaningful           |
| Build-time Sanity loader     | `apps/front-end/src/content.config.ts`                                      | CI must not depend on the live API; the loader needs an injectable fixture seam   |
| Order flow is client-side    | `src/components/services/whatsapp.ts`, `src/components/order/OrderPage.tsx` | The highest-risk logic is small, pure functions — cheap to test exhaustively      |
| Studio compiled into `dist/` | `dist/admin`, `dist/_astro` (~23 MB)                                        | Output scans must ignore Studio chunks for size budgets but not for secret checks |
| No CI directory              | no `.github/`                                                               | Phase 0 of the roadmap must add the workflow, not just the tests                  |

### Observed defects and gaps to lock down

These were found during the audit. Each should get a failing test before a fix.
1. **Empty WhatsApp destination in the built artifact.** The order page bundle contains
   `https://wa.me/${"".replace(/\D/g, "")}?text=...`, although the seller number existed
   in `apps/front-end/.env` before that build. Likely cause: Astro exposes only
   `PUBLIC_`-prefixed variables to client code, while the code reads
   `VITE_BRIGADELIRIO_WHATSAPP_NUMBER` (`whatsapp.ts:36-40`). A build-time env
   validation is required; a unit test alone would miss this.
2. `createWhatsAppUrl` does not reject an empty or malformed seller number
   (`whatsapp.ts:36-41`).
3. All pages share one `<title>` and one meta description
   (`layouts/BaseLayout.astro:7-23`; pages never pass props).
4. Product, catalog, and order pages render two `<main>` landmarks because
   `BaseLayout.astro:55` wraps the slot and the pages render their own `<main>`.
5. Price display is inconsistent: `ProductCard.tsx:68` renders `R$ {price}`,
   `products/[slug]/index.astro:48` renders `A partir de R$ {price}`, while
   `OrderPage.tsx` uses `formatBRL`. `Intl` output contains a non-breaking space.
6. Quantity has no upper bound (`OrderPage.tsx:142,158`) and
   `createOrderMessage` accepts `NaN` (`whatsapp.ts:17`).
7. `formatBRL(NaN)` returns `"R$ NaN"` and the content schema accepts any number,
   including negative values (`content.config.ts`, `product.schema.ts:38`).
8. The home "featured" section renders `products.slice(0, 3)` and ignores the
   `isFeatured` field (`pages/index.astro:129`).
9. There are no empty, error, or 404 states.
10. Twelve hardcoded root-relative URLs (`href="/..."`, `/favicon.svg`) conflict with
    the documented GitHub Pages base-path requirement.
11. `apps/front-end/.gitignore:17` contains `!.env`, so the app's `.env` is not ignored
    and appears as untracked in `git status`.
12. The catalog currently contains no `<main>`-level empty state and the loader has no
    error handling or retry.

Item 1 must be re-verified with a fresh build; do not assume the cause. The test is the
built artifact assertion, not the hypothesis.

## 3. Principles

1. **Behavior over coverage percentage.** No global coverage gate. Coverage is a
   diagnostic for finding untested risk, not a target.
2. **Test the business consequence.** Every test name should state what breaks for the
   customer or business if it fails, for example
   `createWhatsAppUrl rejects an empty seller number instead of producing wa.me//`.
3. **Deterministic and offline.** PR CI must not call Sanity, Cloudinary, Google Fonts,
   or WhatsApp. Live-service checks are nightly and opt-in.
4. **Fixtures are the source of truth.** The unused `src/content/products.json` must not
   be treated as production data; the test fixture catalog replaces it.
5. **Test the seam, not the framework.** Do not re-test Astro routing, React rendering,
   Tailwind, or Sanity itself. Test the project's decisions at those boundaries.
6. **Every defect gets a regression test.** A bug fix without a test that failed before
   the fix is incomplete.
7. **Static output is a first-class test target.** Many documentation-backed requirements
   (titles, one `<main>`, links, no secrets) are only observable in `dist/`.

### Coverage policy

| Module                                                                   | Target                                     | Rationale                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------ | ------------------------------------------------------------------ |
| `src/components/services/whatsapp.ts`                                    | 100% branches                              | Sole construction of the customer-facing inquiry and URL           |
| `src/components/utils/currency.ts`                                       | 100% branches                              | Displayed money must never be malformed                            |
| Product loader mapping and schema (`content.config.ts` after extraction) | 100% branches                              | Build correctness and content trust boundary                       |
| `src/components/header/nav.ts`                                           | High (logic branches)                      | Active-section and scroll behavior is stateful and easy to regress |
| `src/components/order/OrderPage.tsx`                                     | Critical branches                          | Flavor validation, quantity floor, subtotal, submit navigation     |
| Astro pages and presentational components                                | Assert rendered content, not line coverage | Line coverage of templates is not meaningful here                  |

Do not add thresholds that make the suite fail on legitimate template refactors. Do add
thresholds for the four modules above once their tests exist.

## 4. Test layers

| Layer               | What it verifies                                                                                                                            | Tooling                                    | CI frequency                     |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | -------------------------------- |
| L1 Unit             | Pure functions: message text, URL encoding, quantity, currency, nav derivation, scroll behavior                                             | Vitest                                     | Every PR                         |
| L2 Component        | Order form state and validation, header menu and ARIA state, footer/back-to-top, product card rendering                                     | Vitest + Testing Library + jsdom           | Every PR                         |
| L3 Content pipeline | GROQ response → mapped product → Zod schema; malformed documents; ordering; duplicate slugs; empty dataset                                  | Vitest with an injected fake Sanity client | Every PR                         |
| L4 Static output    | Built HTML: per-page metadata, exactly one `<main>`, product content, links, `/home` redirect, asset presence, no secrets, no empty `wa.me` | Vitest + an HTML parser over `dist/`       | Every PR after build             |
| L5 End-to-end       | Home → catalog → detail → order → intercepted `wa.me` URL, desktop and mobile viewport                                                      | Playwright against `astro preview`         | Every PR (smoke), full on `main` |
| L6 Non-functional   | axe scans, keyboard-only journey, reduced motion, base-path smoke, bundle and secret scans                                                  | Playwright + axe-core + scripts            | PR smoke, nightly full           |
| L7 Live contract    | Read-only Sanity dataset shapes and image reachability                                                                                      | Vitest with `SANITY_E2E=1`                 | Nightly only                     |

No test layer may send a real WhatsApp message. Playwright must intercept `wa.me` and
assert the URL instead of navigating.

## 5. Test data and fixtures

### Fixture catalog (minimum)

| Fixture                                                                            | Purpose                                                                                       |
| ---------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Normal product, accented name and description, multiple flavors                    | Baseline rendering and message composition                                                    |
| Product whose name contains quotes, `&`, `+`, `%`, `#`, an emoji, and a line break | URL and message encoding robustness                                                           |
| Product with no flavors                                                            | The order form is currently unsubmittable; this must be an explicit decision, not an accident |
| Product with no `order` value                                                      | Pins catalog ordering behavior                                                                |
| Duplicate slug                                                                     | The build must fail clearly instead of overwriting a static path                              |
| Empty dataset                                                                      | Catalog and home empty state                                                                  |
| Malformed document (blank name, missing image, negative price)                     | Boundary validation must reject it before rendering                                           |
| Long notes (multiline, punctuation, accents)                                       | Message length and encoding behavior                                                          |

Add fixtures as new edge cases are discovered. Fixtures live in
`apps/front-end/tests/fixtures/` and are typed with the same `Product` type used in
production code so that schema drift breaks the tests.

### Fixture seam

`src/content/products-loader.ts` accepts either a Sanity client or a fixture file and
returns validated products. It rejects malformed documents with the source and index,
sorts by the manual `order` field, preserves source order for unordered documents, and
fails on duplicate slugs before Astro can overwrite a static route. Tests and fixture
builds use this seam; production keeps the real client.

### Determinism rules

- Freeze time with `vi.setSystemTime` for the footer year.
- Fix the locale when asserting `Intl` output; assert normalized whitespace because the
  BRL formatter uses a non-breaking space.
- Never assert live product counts, live image URLs, or live Sanity content.
- Intercept or block external hosts in Playwright.
- Do not depend on animation timing; assert final state and ARIA attributes.

## 6. Coverage matrix

Legend: **U** unit, **C** component, **P** content pipeline/contract, **O** static output,
**E** end-to-end, **A** accessibility, **S** security.

| Feature / behavior                                                                     | U   | C   | P   | O   | E   | A   | S   | Priority      |
| -------------------------------------------------------------------------------------- | --- | --- | --- | --- | --- | --- | --- | ------------- |
| Message body: header, item, flavors, quantity, unit price, subtotal, notes, disclaimer | ●   |     |     |     |     |     |     | P0            |
| Quantity normalization: 0, negative, fractional, NaN, large value                      | ●   |     |     |     |     |     |     | P0            |
| Notes trimming, multiline preservation, accents and punctuation                        | ●   |     |     |     |     |     |     | P0            |
| URL encoding and seller-number validation (including empty env)                        | ●   |     |     |     |     |     | ●   | P0            |
| BRL formatting: zero, integer, decimals, thousands, NaN, negative                      | ●   |     |     |     |     |     |     | P0            |
| Loader: mapping, defaults, ordering, empty dataset, Sanity failure                     |     |     | ●   |     |     |     |     | P0            |
| Boundary validation: missing fields, negative price, blank or duplicate slug           |     |     | ●   |     |     |     |     | P0            |
| Every product slug produces a page with correct content                                |     |     |     | ●   | ●   |     |     | P0            |
| Flavor required error, `role="alert"`, error clears on selection                       |     | ●   |     |     | ●   | ●   |     | P0            |
| Quantity floor, increment, live output, subtotal updates                               |     | ●   |     |     | ●   | ●   |     | P0            |
| Submit opens WhatsApp with the expected URL and issues no network request              |     | ●   |     |     | ●   |     | ●   | P0            |
| Unique title and description on every page                                             |     |     |     | ●   |     |     |     | P1            |
| Exactly one `<main>` per page                                                          |     |     |     | ●   |     | ●   |     | P1            |
| Catalog renders all products; empty state with no products                             |     |     |     | ●   | ●   |     |     | P1            |
| Featured section matches its documented rule                                           |     |     |     | ●   | ●   |     |     | P1            |
| Product detail optional badge, flavors, CTA target                                     |     |     |     | ●   | ●   |     |     | P1            |
| Availability defaults to true, persists the toggle, and renders the status badge       | ●   | ●   | ●   | ●   | ●   | ●   |     | P1            |
| Unavailable products keep their detail page but expose no order CTA or order page      |     |     |     | ●   | ●   |     |     | P1            |
| Price display consistent across card, detail, and order page                           |     | ●   |     | ●   | ●   |     |     | P1            |
| Header mobile toggle, `aria-expanded`, `aria-current`, close on navigation             |     | ●   |     |     | ●   | ●   |     | P1            |
| Keyboard-only journey and visible focus                                                |     |     |     |     | ●   | ●   |     | P1            |
| axe: no serious or critical findings on the four main pages                            |     |     |     |     | ●   | ●   |     | P1            |
| No storage, cookies, or outbound requests that retain customer data                    |     | ●   |     | ●   | ●   |     | ●   | P1            |
| No secrets, tokens, or source maps in `dist/`                                          |     |     |     | ●   |     |     | ●   | P1            |
| Root-relative links respect the configured base path                                   |     |     |     | ●   | ●   |     |     | P1            |
| Build fails clearly on Sanity timeout, 5xx, or malformed content                       |     |     | ●   | ●   |     |     |     | P1            |
| Scroll utilities: reduced motion, bottom-of-page, non-home route                       | ●   | ●   |     |     | ●   |     |     | P2            |
| Footer year with frozen clock; back-to-top visibility and click                        |     | ●   |     |     | ●   | ●   |     | P2            |
| `/home` redirect to `/`                                                                |     |     |     | ●   | ●   |     |     | P2            |
| Studio schema rules: required, max lengths, positive price, badge list, alt text       |     |     | ●   |     |     |     |     | P2            |
| Sanity live contract and image reachability                                            |     |     | ●   |     |     |     |     | P3 (nightly)  |
| Visual regression on home, product, and order pages                                    |     |     |     |     | ●   |     |     | P3 (optional) |

"Category" is documented but not implemented. Do not add tests for it until the product
decision is recorded (see section 12). "Availability" is implemented through the
`availableForInquiry` editorial flag; see the coverage row below and section 12.

## 7. Tooling

Vitest is the only test runner. It lives in `apps/front-end` because that workspace owns
the tests, the Astro build, and the React components they exercise. The root package only
orchestrates scripts; it does not depend on Vitest or Astro.

| Purpose                       | Package                                                                              | Placement                           | Status                                             |
| ----------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------- | -------------------------------------------------- |
| Runner                        | `vitest`                                                                             | `apps/front-end` devDependencies    | Installed                                          |
| DOM environment               | `jsdom`                                                                              | `apps/front-end` devDependencies    | Installed                                          |
| Component tests               | `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom` | `apps/front-end` devDependencies    | Installed; used from Phase 1 onward                |
| Type checking                 | `@astrojs/check`, `typescript` (as direct dependencies)                              | `apps/front-end` devDependencies    | Installed; TypeScript pinned below 7               |
| HTML assertions               | `node-html-parser`                                                                   | `apps/front-end` devDependencies    | Installed                                          |
| Coverage                      | `@vitest/coverage-v8`                                                                | `apps/front-end` devDependencies    | Not installed; add after the risk map              |
| End-to-end                    | `@playwright/test`                                                                   | `apps/front-end` devDependencies    | Installed; Chromium desktop, mobile, and base path |
| Accessibility                 | `@axe-core/playwright`                                                               | `apps/front-end` devDependencies    | Installed; runs in the e2e suite                   |
| Optional network interception | `msw`                                                                                | only if a fake client is not enough | Not needed yet                                     |

`typescript` must stay on a version accepted by `@astrojs/check` (currently `^6`, not
`7.x`) so `astro check` keeps working. Dependencies belong to the workspace that uses
them. Do not hoist test tooling into the root unless it is genuinely shared, and do not
add a second lockfile.

## 8. Directory structure

Implemented through Phase 2:

```text
apps/front-end/
├── src/
│   ├── content/
│   │   ├── product-schema.ts         # Zod boundary schema
│   │   └── products-loader.ts        # query + fixture seam, injectable client
│   ├── utils/
│   │   └── paths.ts                  # base-path helper
│   └── content.config.ts             # wires the loader into Astro collections
├── tests/
│   ├── setup.ts
│   ├── fixtures/
│   │   ├── products.fixture.json     # catalog used by fixture builds and tests
│   │   ├── products.empty.json       # empty-catalog fixture build
│   │   ├── products.ts               # typed fixture helpers
│   │   └── not-an-array.json
│   ├── unit/
│   │   ├── cart.test.ts              # cart reducer and line-item identity
│   │   ├── whatsapp-message.test.ts
│   │   ├── whatsapp-url.test.ts
│   │   ├── currency.test.ts
│   │   ├── paths.test.ts
│   │   └── validate-env.test.ts
│   ├── component/
│   │   ├── cart-review.test.tsx      # cart review, totals, checkout, empty state
│   │   └── order-page.test.tsx       # DOM journey and add-to-cart behavior
│   ├── content/
│   │   ├── products-loader.test.ts
│   │   └── product-schema.test.ts
│   ├── output/
│   │   ├── pages.test.ts
│   │   ├── base-path.test.ts
│   │   ├── empty.test.ts
│   │   └── security.test.ts
│   ├── e2e/
│   │   ├── helpers.ts                # offline routing and WhatsApp interception
│   │   ├── fixtures.ts               # e2e view of the fixture catalog
│   │   ├── catalog.spec.ts
│   │   ├── order-flow.spec.ts
│   │   ├── navigation.spec.ts
│   │   └── accessibility.spec.ts
│   └── e2e-base/
│       └── base-path.spec.ts         # GitHub Pages project-path smoke
├── scripts/
│   ├── env-validation.mjs            # shared build-env rules
│   ├── validate-env.mjs              # production build env gate
│   └── build-fixture.mjs             # deterministic fixture build
├── vitest.config.ts
├── playwright.config.ts              # desktop + mobile Chromium against preview
└── playwright.base.config.ts         # `/brigadelirio/` deployment smoke

.github/workflows/
└── ci.yml
```

Planned for later phases:

```text
apps/front-end/
├── tests/
│   ├── unit/nav.test.ts
│   ├── unit/quantity.test.ts
│   ├── component/
│   │   ├── product-card.test.tsx
│   │   ├── header.test.tsx
│   │   └── footer.test.tsx
│   └── content/sanity-schema.test.ts

.github/workflows/
└── nightly.yml
```

Tests are owned by `apps/front-end`. Root scripts only orchestrate. Keep the
`!**/test/**` exclusion in `pnpm-workspace.yaml` in mind; name the directory `tests/`
and keep it out of workspace resolution deliberately.

Fixture images use realistic Sanity asset IDs (`<hash>-1200x900.jpg`) because
`@sanity/image-url` derives the asset reference from the trailing filename. Arbitrary
descriptive filenames with hyphens break the build.

## 9. CI gates

Every pull request runs (`pnpm verify` is the local equivalent):
1. `pnpm lint:ci` — `biome ci .`, non-mutating lint and format check.
2. `pnpm typecheck` — `astro check`.
3. `pnpm test:unit` — L1, L2, and L3 (`tests/unit`, `tests/component`,
   `tests/content`).
4. `pnpm build:test` — `astro build` with fixture content and a fixed seller number.
5. `pnpm build:test:empty` and `pnpm build:test:base` — empty-catalog and
   `/brigadelirio/` outputs for the corresponding output and e2e checks.
6. `pnpm test:output` — L4 assertions over `dist/`, `dist-empty/`, and `dist-base/`.
7. `pnpm test:e2e` — Playwright smoke in Chromium desktop and mobile: catalog,
   order inquiry with intercepted `wa.me`, keyboard navigation, reduced motion,
   empty/one `<main>` landmarks, and axe serious/critical checks.
8. `pnpm test:e2e:base` — the same preview shape under `/brigadelirio/` for GitHub
   Pages project sites.
9. Secrets and artifact scan — no `.env` contents, no tokens, no source maps, no empty
   `wa.me` destination, no `undefined` or `null` in rendered text (extend the current
   output security test as the artifact surface grows).

Nightly and pre-release runs:
1. Full Chromium, Firefox, and WebKit matrix.
2. axe on home, catalog, product detail, and order page.
3. Read-only Sanity contract test against a dedicated dataset.
4. Link crawl of the deployed preview.
5. Optional visual snapshots.

Rules:
- A red critical-path test blocks merge; it is never skipped to unblock deployment.
- Do not let tests mutate source files. The current root `check` script uses `--write`
  and must not be the gate.
- `pnpm ci` resolves to pnpm's built-in clean-install command, not a project script.
  Use `pnpm lint:ci` for the non-mutating Biome gate.
- Tests that require network or credentials are labelled and excluded by default.
- The order flow test asserts the exact URL and never triggers a real message.

## 10. Implementation roadmap

### Phase 0 — Harness and regression tests

Status: **complete**. The harness, fixture seam, regression tests, scripts, and CI
workflow are in place; `pnpm verify` passes locally.
- Added `vitest.config.ts`, `tests/setup.ts`, fixture catalog, and `test` / `test:unit` /
  `test:output` / `typecheck` / `build:test` scripts; added `ci.yml`.
- Added regression tests for the defects in section 2: empty seller number, metadata,
  duplicate `<main>`, price inconsistency, root-relative URLs.
- Delivered the injectable loader seam early (listed under Phase 1) so fixture builds and
  content tests can run without network access.
- Exit criteria met: `pnpm verify` runs lint, format check, type check, unit tests, a
  fixture build, and output tests locally and in CI.

### Phase 1 — Critical path

Status: **complete**. The loader validates and orders content, build-time environment
checks are testable and shared by both build scripts, and the order form is covered at
the DOM level.
- The product loader accepts an injectable client, validates documents and defaults,
  sorts by `order`, handles an empty dataset, and rejects malformed documents and
  duplicate slugs. Tests cover each case.
- `env-validation.mjs` validates the seller number and Sanity settings; both production
  and fixture builds fail before Astro starts when the configuration is invalid.
- `OrderPage` accepts an injected navigation function so tests assert the exact WhatsApp
  URL without triggering a browser navigation. Tests cover flavor validation, the
  quantity floor, subtotal updates, notes trimming, URL encoding, and the no-flavors
  case.
- Exit criteria met: a fixture build produces a valid, correctly encoded inquiry URL.

### Phase 2 — Rendering, output, accessibility

Status: **complete**. Static output, empty-state, base-path, and security checks run in
Vitest; Playwright covers the critical journey in desktop and mobile Chromium and the
GitHub Pages base path.
- Added `playwright.config.ts` with desktop and mobile Chromium projects. The web
  server builds the fixture catalog before previewing, so a stale `dist/` cannot make
  the suite pass against the wrong content.
- Added `tests/e2e/` for catalog rendering, price consistency, the order inquiry,
  flavor validation, quantity behavior, keyboard navigation, mobile menu ARIA state,
  reduced motion, `/home`, and the footer year.
- Added axe scans for home, catalog, product detail, and order pages. The suite fails
  on serious or critical findings and also asserts exactly one `<main>` per page.
- External hosts (Sanity CDN, Cloudinary, Google Fonts, and `wa.me`) are intercepted;
  no test can send a real message or depend on the network.
- Added `playwright.base.config.ts` and `tests/e2e-base/` to smoke the `/brigadelirio/`
  project-site path end to end.
- `catalog.spec.ts` exposed a real ordering defect: the Zod schema stripped `order`,
  so Astro's collection returned products alphabetically. The schema now preserves
  `order` and the page-level helper re-applies the manual order.
- Contrast tokens were darkened where axe found serious WCAG AA failures.
- Exit criteria met: `pnpm test:e2e` and `pnpm test:e2e:base` pass offline against the
  fixture build, and axe reports no serious or critical findings.

### Phase 3 — Contract and resilience

- Test Studio schema rules and the live read-only Sanity contract nightly.
- Add build-failure tests for Sanity timeouts and 5xx responses.
- Add optional visual regression, link crawl, and performance budgets.
- Exit criteria: CMS drift and build regressions are detected before deployment.

## 11. Risks and limitations

| Risk                                     | Impact                                              | Mitigation                                                        |
| ---------------------------------------- | --------------------------------------------------- | ----------------------------------------------------------------- |
| The WhatsApp defect may be environmental | A local test can pass while deployment stays broken | Assert the built artifact; fail the build on a missing number     |
| Build-time Sanity coupling               | CI would need live credentials and network          | Inject a fixture client; keep live checks nightly and read-only   |
| Live content changes                     | Assertions on counts or names become brittle        | Use fixtures; assert behavior, not specific production content    |
| `window.location` assignment             | Hard to observe in jsdom                            | Extract and inject a navigation function                          |
| `Intl` locale and NBSP differences       | Flaky string comparisons                            | Normalize whitespace; share the formatter with expectations       |
| Time-dependent output                    | Flaky footer-year test                              | Freeze system time                                                |
| External images and fonts                | E2E flakiness and privacy concerns                  | Block or stub external hosts; assert URLs syntactically           |
| Astro and React upgrades                 | Test churn                                          | Prefer rendered DOM and built HTML over internals                 |
| Studio bundle in `dist/`                 | Large artifacts, noisy scans                        | Exclude Studio chunks from size budgets; keep secret scans global |
| Documentation and implementation drift   | Tests encode the wrong contract                     | Resolve section 12 before writing assertions for those areas      |
| No duplicate-slug enforcement            | Colliding static paths                              | Contract test plus explicit build failure                         |

## 12. Open questions

These require a product or architecture decision before precise assertions can be
written. Record the answer in the relevant document.
1. **Price policy.** The domain model says the displayed price is optional, while the
   Sanity schema requires a positive number and the UI contains unreachable
   "Sob consulta" branches. Should the price be optional, or should those branches be
   removed?
2. **Availability.** Resolved: `availableForInquiry` is a required editorial boolean
   with a default of `true` for new and legacy documents. The loader projects it, the
   catalog and detail pages show an availability badge, and unavailable products keep
   their detail page but expose no order CTA or generated order page.
3. **Featured products.** Should `#featured` honor `isFeatured`, or is "first three by
   manual order" the intended behavior?
4. **Quantity limit.** Resolved: 100 units per line item, enforced in the reducer,
   product order page, cart item controls, and message generation. The increment
   button disables at the limit and the order page explains the cap.
5. **Deployment target.** Custom domain (current configuration) or GitHub Pages project
   subpath? This determines whether base-path coverage is mandatory.
6. **Products without flavors.** Resolved: the flavor fieldset is hidden when a
   product defines no flavors, and the product can be added to the cart and ordered
   as-is. The message omits the flavors line.
7. **Empty and error states.** Should an empty catalog render an empty state, and should
   a Sanity outage fail the build or publish a degraded page?
8. **Metadata.** What title and description pattern should product and order pages use?
9. **Notes limit.** Resolved: per-item notes are capped at 200 characters and
   order-level notes at 300 characters, with live character counters in the UI and
   defensive truncation in message generation.
10. **Studio in production.** Is shipping `/admin` in the public static output intended?
11. **Button copy.** Resolved: the product order page action is "Adicionar ao
    carrinho" and adds the configured item to the in-memory cart; the combined order
    is reviewed and finalized on `/cart` ("Finalizar pedido").

## 13. Maintenance

- Update this document when a new feature alters the coverage matrix, when a new test
  layer is introduced, or when an open question is resolved.
- Keep the audit baseline in section 2 historical; add new findings under the relevant
  phase rather than rewriting history.
- Review coverage reports quarterly as a risk map. Remove tests that only assert
  framework behavior, and add tests where defects escape.

## 13. Coverage Matrix Additions for Discounts and Pricing

Recent changes added a centralized discount and pricing system, covered by tests
in the existing layers:

| Feature / behavior                                  | U   | C   | P   | O   | E   | A   | S   | Priority |
| --------------------------------------------------- | --- | --- | --- | --- | --- | --- | --- | -------- |
| `getProductPricing`: percentage and fixed discounts | ●   |     |     |     |     |     |     | P0       |
| `getProductPricing`: invalid/missing discounts      | ●   |     |     |     |     |     |     | P0       |
| UI: original price, discount label, final price     | ●   | ●   |     |     |     |     |     | P0       |
| UI: no discount, price only                         | ●   | ●   |     |     |     |     |     | P0       |
| WhatsApp: discount details and subtotal calculation | ●   |     |     |     |     |     |     | P0       |

## 14. Coverage Matrix Additions for the In-Memory Cart

| Feature / behavior                                           | U   | C   | P   | O   | E   | A   | S   | Priority |
| ------------------------------------------------------------ | --- | --- | --- | --- | --- | --- | --- | -------- |
| Cart reducer: add, merge by product/flavors/notes, remove    | ●   |     |     |     |     |     |     | P0       |
| Cart reducer: quantity update and minimum clamp              | ●   |     |     |     |     |     |     | P0       |
| Cart reducer: separate lines for different flavors/notes     | ●   |     |     |     |     |     |     | P0       |
| Order page adds item and shows confirmation instead of wa.me |     | ●   |     |     | ●   |     |     | P0       |
| Cart review: empty state, totals, quantity, remove           |     | ●   |     |     |     |     |     | P0       |
| Cart review: checkout URL, order notes, clears cart          |     | ●   |     |     |     |     |     | P0       |
| Cart checkout failure keeps cart and announces error         |     | ●   |     |     |     |     |     | P1       |
| Multi-item WhatsApp message: items, discounts, total, notes  | ●   |     |     |     | ●   |     |     | P0       |
| Single-item cart message preserves original item details     | ●   |     |     |     |     |     |     | P1       |
| Multi-product in-app journey survives client-side navigation |     |     |     | ●   | ●   |     |     | P0       |
| Cart page rendered under the base path                       |     |     |     | ●   | ●   |     |     | P0       |
| Cart state never written to storage/cookies                  |     |     |     |     | ●   |     |     | P0       |
| Quantity capped at 100 in reducer, UI, and message           | ●   | ●   |     |     |     |     |     | P1       |
| Item/order notes capped at 200/300 with counters             | ●   | ●   |     |     |     |     |     | P1       |

## 15. Maintenance
