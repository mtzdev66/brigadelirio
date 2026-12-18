# ADR-0009 - In-Memory Multi-Product Cart

## Status

Accepted

## Context

Customers need to combine several products, with independent quantities and
personalization, into a single WhatsApp inquiry instead of sending one message per
product. The feature must fit the MVP constraints:
- The site stays static on GitHub Pages; no SSR, server endpoints, database, or
  custom backend.
- No customer data is collected. In particular, the cart must not be stored in
  `localStorage`, `sessionStorage`, or IndexedDB.
- Prices and discounts are never trusted from client state; they come from the
  catalog snapshot built into the site.
- The existing single-product inquiry message and confirmation wording must stay
  consistent.
- The application still works under the configured GitHub Pages base path.

A cart shared across Astro pages cannot use React Context alone: each React island
is an independent root, and Astro's default navigation performs a full document
load, which would reset module state between the product page and `/cart`.

## Decision

- Represent the cart as a **module-level in-memory store** (`CartContext.tsx`)
  containing `CartItem` records. There is deliberately no `localStorage`,
  `sessionStorage`, IndexedDB, cookie, or URL persistence. The cart is lost on a
  full reload or when the tab closes.
- Use Astro's `<ClientRouter />` in `BaseLayout.astro` for client-side navigation
  between internal pages. This keeps the same JavaScript module instance alive, so
  the in-memory cart survives catalog → product → order → `/cart` transitions
  within the tab.
- Read the store through a `useCart` hook built on `useSyncExternalStore`. The
  server snapshot is always the empty cart, matching the static HTML; React then
  switches to the live client snapshot after hydration. This avoids hydration
  mismatches when navigating to a page whose static HTML shows an empty cart while
  the in-memory store already has items.
- Keep the reducer pure and unit-tested. Line-item identity is
  `productId + sorted flavors + normalized notes`:
  - Same product, flavors, and notes merge by adding quantities.
  - Same product with different flavors or notes remains a separate line item so
    per-item personalization is preserved.
- Store only references and customization in the cart (`productId`,
  `productName`, `quantity`, `flavors`, optional `notes`). Prices and discounts are
  re-derived at render and message-generation time from the catalog snapshot
  passed to `/cart` and `createOrderMessageForCart`.
- `/cart` renders an empty state with a base-path-aware link back to the catalog,
  lets the customer change quantities or remove items, accepts optional
  order-level notes, and builds the multi-item message through
  `createOrderMessageForCart` plus the existing encoded `wa.me` URL builder.
- On successful checkout the cart is cleared and the browser navigates to WhatsApp.
  If the seller number is missing or invalid, the URL is not built, the cart is
  preserved, and a user-facing error is shown.
- Quantity is a positive integer clamped to 1–100 units per line item in the
  reducer, UI controls, and message generation. Per-item notes are capped at 200
  characters and order-level notes at 300 characters (enforced in the UI and
  defensively when building the message) to keep WhatsApp URLs within practical
  limits.

## Consequences

- **Positive**: The cart works across every product page with no backend, no
  customer storage, and no privacy footprint. Pricing stays authoritative to the
  build snapshot. Existing single-product message content is preserved line by line.
- **Neutral**: Internal navigation now uses Astro's client router. Pages continue
  to be statically generated; no SSR or server endpoint is added.
- **Negative**: Refreshing `/cart` or closing the tab empties the cart. This is a
  deliberate product trade-off accepted for the MVP. The cart is also limited to a
  single tab.

## Alternatives Considered

- **React Context inside a provider island**: Rejected because Astro islands do
  not share React context, and a provider wrapping the whole page caused `useCart`
  to run outside the provider during SSR.
- **`localStorage` / `sessionStorage` / IndexedDB**: Rejected explicitly by the
  product owner to avoid persisting customer selections.
- **Encoding the cart in the URL or query string**: Rejected because it leaks
  selections into shared/history URLs and complicates static routing.
- **Keeping full page loads with no cross-page cart**: Rejected because selecting
  multiple products requires navigating between product pages and reviewing the
  combined order on `/cart`.
