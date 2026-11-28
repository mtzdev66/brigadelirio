# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial repository structure and documentation
- Testing strategy documentation (`docs/TESTING.md`) and ADR-0006
- Vitest harness, fixture catalog, unit/component/content/output tests, and CI workflow
- Injectable product loader with schema validation, manual ordering, and duplicate-slug
  detection
- Build-environment validation shared by production and fixture builds
- DOM-level order form tests covering validation, quantities, and the exact WhatsApp URL
- Playwright end-to-end suite for desktop and mobile Chromium, with offline routing
  and intercepted WhatsApp navigation
- axe accessibility scans for the home, catalog, product, and order pages
- Base-path Playwright smoke suite for the `/brigadelirio/` deployment shape
- Front-end workspace with Astro + TypeScript
- Sanity CMS integration for product catalog
- Static site generation for Cloudflare Pages deployment
- WhatsApp order inquiry flow
- Mobile-first responsive design
- Static discoverability files: generated sitemap via `@astrojs/sitemap`, plus manual
  `robots.txt`, `llms.txt`, `ai.txt`, and `.well-known/security.txt`
- Discount and pricing system: added `discountType` and `discountValue` fields to the product schema (`schemas/product.schema.ts`), Zod boundary validation (`content/product-schema.ts`), and centralized `getProductPricing` utility (`utils/discount.ts`).
- `PriceDisplay` component (`components/PriceDisplay.tsx`) for rendering original price, discount label, and final price across catalog, detail, and order pages.
- `FormattedPrice` component (`components/order/FormattedPrice.tsx`) updated to use shared formatting logic.
- WhatsApp message generation updated to include discount details and calculated subtotals (`services/whatsapp.ts`).
- New test coverage for pricing logic, discount validation, and promotional product rendering (unit, output, and e2e).
- Added `availability.ts` utility with badge class names and availability labels.
- `ProductSchema` component (`components/ProductSchema.tsx`) to inline-schema validation.

### Changed

- Updated product card (`components/ProductCard.tsx`) to use `PriceDisplay` for consistent price rendering.
- Updated product detail page (`pages/products/[slug]/index.astro`) to use `PriceDisplay`.
- Updated order page (`components/order/OrderPage.tsx`) to use centralized pricing for subtotal and final price calculations.
- Updated loader (`content/products-loader.ts`) to normalize nullish values and enforce unique slugs.
- Schema now strips `discountType` and `discountValue` as undefined when absent, applying defaults.

### Fixed

- Graceful degradation: invalid discount data defaults to no discount, preventing broken pages or build failures.
- Proper NBSP handling in normalize helpers across output and e2e tests.
- Correct order-page assertions for discount label containment.

### Changed

- WhatsApp seller number moved to `PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER` so Astro
  exposes it to client code
- Production builds now validate required environment variables
- Internal links and public assets respect the configured base path
- Order-form flavor selection now follows the chosen quantity: quantity one replaces
  the current flavor, and lowering the quantity trims extra selections

### Deprecated

- N/A

### Removed

- N/A

### Fixed

- WhatsApp inquiries could produce an empty `wa.me` destination
- Order and product pages rendered duplicate `<main>` landmarks
- Pages shared generic metadata instead of per-page titles and descriptions
- Catalog prices rendered raw instead of formatted BRL
- Manual product `order` was stripped by the content schema, so catalog pages rendered
  alphabetically instead of in the documented order
- Text colors that failed WCAG AA contrast on the home, catalog, and product pages
- Malformed product content now fails the build with the source and document index
- Duplicate product slugs could silently overwrite a static route
- `apps/front-end/.env` was not ignored by Git
- Root `ci` script name collided with pnpm's built-in command (now `lint:ci`)

### Security

- N/A

## [1.0.0] - 2026-11-05

### Added

- Initial project setup with pnpm workspaces
- Documentation: VISION, ROADMAP, ARCHITECTURE, DOMAIN-MODEL, CONVENTIONS, QUALITY
- Architecture Decision Records (ADR-0001 through ADR-0005)
- Astro frontend with content collections for products
- Sanity schema definitions for products
- Components: Header, Footer, ProductCard, OrderPage, PageHeading
- WhatsApp integration for order inquiries
- Global styling with CSS custom properties
- Biome configuration for formatting and linting
- TypeScript configuration for the workspace
