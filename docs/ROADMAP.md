# Product Roadmap

## 1. Purpose

This roadmap defines an incremental path from project setup to a usable public catalog with WhatsApp-based order inquiries. It prioritizes validating the business workflow before introducing custom back-end infrastructure.

The roadmap describes intended outcomes, not fixed calendar dates. Work may be reordered when implementation findings or business feedback justify it.

## 2. Delivery Principles

- Ship a small, usable increment at each phase.
- Keep the public website static and deployable on GitHub Pages for the MVP.
- Use Sanity as the catalog content source.
- Do not implement a custom back-end unless a requirement cannot be handled safely and reasonably by the selected managed services and static front-end.
- Keep each workspace responsible for its own relevant tests and validation commands.
- Use root pnpm scripts to orchestrate workspace tasks.
- Record meaningful technical decisions in ADRs.
- Keep `main` in a deployable state and use short-lived branches with pull requests and CI checks.

## 3. Phase 0 — Product and Technical Foundations

### Deliverables

- [x] Confirm business name (Brigadelirios).
- [ ] Confirm branding, contact details, WhatsApp number, and initial product categories.
- [ ] Confirm whether prices are displayed publicly and how availability is represented.
- [ ] Define the initial product content schema.
- [ ] Create the monorepo using pnpm Workspaces.
- [ ] Add one root `pnpm-lock.yaml` and commit it.
- [ ] Create `apps/front-end` for Astro.
- [ ] Reserve `apps/back-end` for a future backend without requiring it to exist as a runnable application in the MVP.
- [ ] Add shared packages only when there is a concrete reuse need.
- [ ] Establish formatting/linting, type checking, testing, and build scripts.
- [ ] Add CI checks for pull requests.
- [ ] Create and review ADRs for workspace management, front-end framework, CMS, deployment, and the back-end boundary.

### Acceptance Criteria

- The repository installs dependencies using the root package manager configuration.
- `pnpm-workspace.yaml` declares the intended workspace locations.
- There is exactly one committed root `pnpm-lock.yaml`; workspace packages do not maintain separate lockfiles.
- Root scripts can invoke applicable checks for each existing workspace.
- CI runs the agreed quality checks on pull requests.
- The README links to the project vision, roadmap, architecture, development, testing, domain model, and ADRs.
- No unused back-end infrastructure or database is provisioned.

## 4. Phase 1 — Catalog and CMS

### Deliverables

- [ ] Configure a Sanity project and Studio.
- [ ] Define product fields: name, slug, description, images, category, displayed price, and availability.
- [ ] Add validation for required fields and valid slugs.
- [ ] Decide how categories are represented and managed.
- [ ] Configure image transformations and responsive image delivery.
- [ ] Build the home page and catalog listing in Astro.
- [ ] Build product detail pages if included in the agreed UX.
- [ ] Add empty, loading, and error states where applicable.
- [ ] Add meaningful alternative text for product images.
- [ ] Document how the business owner creates, edits, publishes, and unpublishes products.

### Acceptance Criteria

- A content editor can create and update a product in Sanity without changing source code.
- Published products appear in the catalog after the site is rebuilt and deployed.
- Unpublished products are not exposed in the public catalog after a successful rebuild.
- Product names, descriptions, prices, categories, and images are displayed consistently with the published content.
- Missing optional content does not break page rendering.
- Images use appropriate dimensions and formats for the rendered layout.
- Catalog pages work on mobile and desktop viewports.
- The front-end does not contain a private Sanity token.

## 5. Phase 2 — WhatsApp Order Inquiry

### Deliverables

- [x] Add an order inquiry action to product cards and/or product detail pages.
- [x] Let customers select a quantity.
- [x] Include product name, quantity, and displayed unit price in the message.
- [x] Support multi-product selection through an in-memory cart with per-item personalization and review page, including each selected item and the estimated subtotal.
- [x] Include applied promotional discounts (percentage or fixed value) and calculated subtotals in the inquiry message.
- [x] Support optional per-item and order-level customer notes.
- [x] Encode the WhatsApp message safely for a `wa.me` URL.
- [x] Include a clear statement that availability and final price must be confirmed by the business.
- [x] Document manual confirmation of delivery/pickup details and Pix payment.

### Acceptance Criteria

- Activating the order action opens WhatsApp with a readable, correctly encoded pre-filled message.
- The customer must explicitly send the message in WhatsApp.
- Product names containing accents, punctuation, and line breaks do not corrupt the generated URL or message.
- Quantities are validated as positive integers within a reasonable UI limit.
- Any displayed subtotal is calculated from the selected product data and is labelled as indicative.
- Promotional discounts (percentage or fixed value) are correctly reflected in the unit price and subtotal shown in the message.
- The message does not claim that an order is confirmed or that payment has been made.
- The business confirms product availability, final pricing, fulfilment details, and Pix instructions manually.

## 6. Phase 3 — Deployment and Operational Readiness

### Deliverables

- [x] Configure the Astro site for the correct GitHub Pages URL and base path.
- [x] Configure the build and deployment workflow.
- [x] Verify the production build and generated static output.
- [ ] Configure a Sanity-triggered rebuild if practical and supported by the selected GitHub Actions workflow.
- [x] Add a deployment troubleshooting guide.
- [ ] Review accessibility, metadata, social sharing previews, and basic SEO.
- [ ] Test the site on mobile and desktop.
- [ ] Verify that no secrets are committed or included in generated client assets.

### Acceptance Criteria

- A successful CI workflow builds and deploys the static website to the intended GitHub Pages URL.
- Internal links and assets work under the configured base path.
- The website can be deployed without a running Node.js application server.
- A documented procedure exists to rebuild and redeploy after CMS changes.
- If automatic rebuilds are configured, a published content change triggers the workflow and the updated content appears after deployment succeeds.
- Basic metadata, page titles, descriptions, and image alternatives are present.
- The deployed site passes the agreed automated checks.

## 7. Phase 4 — Validation and Feedback

### Deliverables

- [ ] Walk the business owner through editing and publishing products.
- [ ] Run a complete test order inquiry on a mobile device.
- [ ] Verify the receiving WhatsApp number and message format.
- [ ] Collect feedback on product discovery, content editing, and order handling.
- [ ] Prioritize changes based on observed friction rather than speculative features.

### Acceptance Criteria

- The business owner can publish a new product without developer assistance after onboarding.
- A test customer can find a product and prepare an order inquiry without help.
- The business owner can identify the selected products and quantities from the received message.
- Known limitations, including manual availability and payment confirmation, are understood by the business owner.
- Follow-up work is captured as prioritized issues or roadmap items.

## 8. Future Phases — Only If Validated

Potential future work:
- [ ] Custom back-end for order creation and management.
- [ ] Persistent order records and order status tracking.
- [ ] Payment-provider integration for Pix charges and payment notifications.
- [ ] Inventory and availability management.
- [ ] Delivery fees, delivery areas, and pickup scheduling.
- [ ] Customer accounts or order history, if there is a demonstrated need.
- [ ] Analytics and conversion tracking with appropriate privacy controls.

### Entry Criteria

A future feature should be considered when the current manual process causes a measurable problem, such as lost orders, frequent pricing mistakes, excessive administrative work, or demand for automated payment confirmation.

### Acceptance Criteria

Before a future phase begins:
- The business problem and expected benefit are documented.
- Security, privacy, operational cost, and maintenance impact are considered.
- Required data ownership and system boundaries are defined.
- Relevant ADRs are proposed and reviewed.
- Tests and migration/deployment requirements are identified.

## 9. Testing Strategy Across Phases

- Each workspace owns tests and validation scripts for its own code.
- The root orchestrates available workspace checks through pnpm scripts.
- front-end tests cover rendering, product data handling, URL generation, and order message content.
- Schema/query logic should be tested at the boundary where it is implemented.
- CI must run formatting/linting, type checking, tests, and production builds applicable to the changed workspaces.
- Integration and end-to-end tests should cover the critical journey: catalog → product selection → WhatsApp URL/message generation.
- No test should require a real payment or send a real WhatsApp message as part of routine CI.
- Tests must not depend on private production credentials; use fixtures or dedicated test configuration where appropriate.

## 10. Release Checklist

Before the first public release:
- [ ] All MVP acceptance criteria are met.
- [ ] Product content and contact information are verified by the business owner.
- [ ] The WhatsApp number is correct.
- [ ] Price and availability confirmation wording is visible.
- [ ] The manual Pix confirmation process is understood.
- [ ] Mobile layout and keyboard navigation have been checked.
- [ ] Images are optimized.
- [ ] CI checks pass.
- [ ] GitHub Pages base path and links are verified.
- [ ] No private keys or tokens are exposed.
- [ ] Content editing and deployment instructions are available.
