# ADR-0005: Defer a Custom Backend Until Required

## Status

Accepted

## Context

The MVP lets visitors browse products and contact the business through WhatsApp. The customer must explicitly send the pre-filled message. The business confirms availability, final price, fulfilment details, and Pix payment manually.

There is currently no requirement to store customer accounts, orders, payments, or inventory transactions. Adding a backend now would create extra code and responsibilities without supporting a necessary MVP feature.

## Decision

Do not build a custom backend for the MVP.

Represent an inquiry as a transient frontend action that opens WhatsApp with a URL-encoded message. Do not persist inquiry details or customer information in the website. Treat any displayed price and availability as subject to confirmation by the business.

Revisit this decision only when a concrete requirement cannot be met safely and reasonably by the static frontend, Sanity, and WhatsApp workflow.

## Consequences

### Positive

- Smaller implementation and maintenance burden.
- No application server, customer database, or custom authentication to secure.
- Less customer data is collected and retained.
- The business can validate its order workflow before investing in automation.

### Negative

- The site cannot automatically confirm orders or guarantee inventory.
- The business must handle confirmations and Pix instructions manually.
- No central order history or order-status dashboard is available.
- Features such as automated checkout, persistent carts, customer accounts, or inventory reservation would require a new architectural decision.

## Alternatives Considered

- **Build a Node.js API and database now:** Rejected because the MVP has no essential use case requiring them.
- **Use a third-party e-commerce platform:** Deferred because its checkout and order-management capabilities exceed the current scope.
- **Persist orders in Sanity:** Rejected for the MVP because Sanity is being used for catalog content, not as an order-processing system.
