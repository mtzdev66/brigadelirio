# Product Vision

## 1. Overview

The Brigadelirios website is a lightweight, mobile-first product catalog for a home-based artisan sweets business. It helps customers discover available products, view photos and descriptions, and submit an order inquiry through WhatsApp.

The website is not a full e-commerce platform in the MVP. The business owner remains responsible for confirming product availability, final pricing, delivery or pickup details, and Pix payment instructions directly with the customer.

## 2. Problem Statement

The business creates sweets and recipes over time and frequently takes new product photos. Maintaining a static website by editing application code for every product or photo change would create unnecessary work and make content updates dependent on a developer.

Customers also need a simple way to understand the available products and contact the business with a clear, structured order request.

## 3. Vision

Provide an attractive, fast, accessible, and easy-to-maintain online catalog that allows the business owner to manage product content independently and lets customers initiate an order through WhatsApp with the relevant product details pre-filled.

## 4. Target Users

### Primary user: Business owner

Needs to:
- Add, edit, publish, and unpublish products without changing application code.
- Upload and update product photos.
- Maintain product names, descriptions, prices, categories, and availability information.
- Receive clear order inquiries through WhatsApp.

### Secondary user: Customer

Needs to:
- Browse the catalog on mobile and desktop.
- Understand product descriptions and indicative prices.
- Identify products that are currently available for inquiry.
- Prepare an order inquiry with product selections and quantities.
- Contact the business through WhatsApp to confirm the order.

## 5. Product Principles

- **Content independence:** Routine catalog updates must not require code changes.
- **Mobile-first:** The catalog and order inquiry flow must work well on small screens.
- **Low operational overhead:** Prefer managed services and static hosting over custom infrastructure.
- **Clear expectations:** A WhatsApp inquiry is not a confirmed order, and a displayed price is not a payment confirmation.
- **Performance:** Prefer static generation and optimized images where practical.
- **Incremental architecture:** Keep the MVP small while allowing a custom back-end to be introduced if future requirements justify it.
- **Accessibility:** Use semantic HTML, keyboard-accessible controls, readable contrast, and meaningful image alternatives.

## 6. MVP Scope

The MVP includes:
- A responsive home page introducing the business.
- A product catalog populated from Sanity.
- Product information such as name, slug, description, photos, category, displayed price, optional promotional discount, and availability.
- Product detail pages, if they improve product discovery without adding disproportionate complexity.
- An in-memory multi-product cart with per-item quantities, independent personalization, and a review page, plus a WhatsApp order inquiry flow that pre-fills a single message with all selected products, quantities, applied discounts, and item/order notes.
- Clear messaging that availability, final totals, delivery or pickup, and payment are confirmed by the business over WhatsApp.
- A Sanity Studio content-management experience for the business owner.
- Static deployment to GitHub Pages.
- Automated checks for formatting/linting, type checking, tests, and production build.
- Project documentation and Architecture Decision Records (ADRs).

## 7. Out of Scope for the MVP

The MVP will not include:
- A custom back-end or custom order-management API.
- A transactional database for orders.
- Customer accounts or authentication on the public website.
- A shopping cart persisted across devices, sessions, refreshes, or tabs (the MVP cart lives only in browser memory for the current tab and is lost on refresh or tab close).
- Online checkout or automatic Pix charge generation.
- Automatic payment verification, payment webhooks, or refunds.
- Inventory reservation or real-time stock guarantees.
- Automated delivery-fee calculation or delivery logistics.
- Native mobile applications.
- Customer reviews, loyalty points, coupons, or advanced analytics.
- A guarantee that Sanity content changes appear instantly on the deployed static site.

These items may be reconsidered based on actual business needs and usage.

## 8. Assumptions and Constraints

- The business owner can access Sanity Studio and is comfortable with a short onboarding session.
- Sanity is the source of truth for published catalog content.
- The public website is statically generated and hosted on GitHub Pages.
- Content changes reach the public website after a successful rebuild and deployment, potentially triggered by a webhook if supported by the chosen workflow.
- The customer must explicitly send the pre-filled WhatsApp message; opening WhatsApp does not submit an order automatically.
- The business owner confirms availability, final price, delivery or pickup details, and Pix instructions manually.
- Pix payment is confirmed by the business owner through their payment account; screenshots or customer claims alone are not treated as authoritative proof of receipt.
- Prices, discounts, and availability displayed on a static site can become stale. The order flow must ask the business to confirm them.
- The project uses pnpm Workspaces with one root `pnpm-lock.yaml`.
- Each workspace owns its relevant tests and validation scripts. Root scripts orchestrate those workspace scripts.
- TypeScript and Node.js are the default language/runtime choices for tooling and any future back-end, but a back-end is not part of the MVP.
- GitHub Pages serves static assets and does not provide a runtime for server-side rendering or private server-side secrets.

## 9. Success Criteria

The MVP is considered successful when:
1. The business owner can create and update product content in Sanity without modifying application code.
2. Published products appear on the deployed website after the configured build and deployment workflow completes.
3. Customers can browse the catalog on common mobile and desktop viewport sizes.
4. A customer can select a product and quantity and open WhatsApp with a correctly encoded, readable order inquiry.
5. The message clearly requests confirmation rather than implying that an order or payment has already been accepted.
6. The website does not expose private API tokens or other secrets in client-side code.
7. The production build succeeds and the static output works under the configured GitHub Pages base path.
8. Automated quality checks and workspace tests pass in CI.
9. Documentation explains local setup, content editing, deployment, and the current limitations of the order flow.

## 10. Risks and Mitigations

| Risk                                                   | Mitigation                                                                                        |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| Product information becomes stale between builds       | Display confirmation messaging; configure a rebuild workflow where practical.                     |
| Images are too large or slow to load                   | Use Sanity image transformations, responsive sizes, and appropriate formats.                      |
| WhatsApp messages contain malformed text or characters | Use `encodeURIComponent` and test accents, line breaks, quantities, and punctuation.              |
| Static front-end exposes a secret token                | Use only public/read-only credentials in browser code; keep private tokens out of client bundles. |
| Scope expands into a full e-commerce system            | Keep payment automation, order persistence, and inventory management explicitly out of MVP scope. |
| Business owner finds the CMS difficult                 | Keep schemas simple and provide a short content-editing guide.                                    |

## 11. Future Evolution

Possible future increments, subject to validated needs, include:
- A custom back-end for order creation and order status tracking.
- Persistent cart and order records.
- Integration with a payment provider for Pix charges and payment status notifications.
- Availability and inventory rules.
- Delivery fee and pickup scheduling support.
- Analytics and conversion measurement with appropriate privacy considerations.

Any significant architectural addition should be evaluated through an ADR before implementation.
