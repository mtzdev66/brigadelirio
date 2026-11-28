# Domain Model

## 1. Purpose and Modeling Principles

This document defines the minimum business concepts and data needed for the MVP.

The MVP is a product catalog with a WhatsApp-based order inquiry flow, not an order-processing or payment system. Domain concepts that do not need persistent storage are represented as transient frontend state rather than database entities.

Principles:
- Store only data needed to publish and present products.
- Do not create customer, order, payment, inventory, or delivery entities until the product actually needs to persist or manage them.
- Keep editorial catalog data in Sanity.
- Treat an inquiry message as a request for confirmation, not as an accepted order.
- Treat displayed price and availability as potentially stale snapshots.

## 2. Persisted Content Model

### 2.1 Product

A `Product` is an item the business presents in its public catalog.

| Field                 | Required                   | Purpose                                                             |
| --------------------- | -------------------------- | ------------------------------------------------------------------- |
| `name`                | Yes                        | Public product name.                                                |
| `slug`                | Yes                        | Stable, URL-friendly identifier used for product pages.             |
| `description`         | No                         | Short product description.                                          |
| `images`              | Recommended                | One or more product photos managed by Sanity.                       |
| `category`            | No                         | Optional category used to group products.                           |
| `price`               | Depends on business policy | Displayed price, if the business chooses to publish it.             |
| `availableForInquiry` | Yes                        | Whether the product should be presented as available for inquiries. |
| `discountType`        | No                         | Type of discount (e.g. percentage or fixed value).                  |
| `discountValue`       | No                         | The value of the discount.                                          |
| `badge`               | No                         | Optional badge for product status (e.g. "Mais pedido").             |

Sanity provides the document identity and image asset references. Fields should remain minimal; add attributes such as ingredients, allergens, portion size, lead time, or variants only when the business confirms that they are useful and can maintain them accurately.

`availableForInquiry` does not guarantee stock or acceptance of an order. It is editorial information that can become stale between site builds.

### 2.2 Category (Optional)

A `Category` groups products for catalog navigation.

Create a separate Sanity document type only if the business needs to manage category names, descriptions, ordering, or other category-specific metadata independently. Otherwise, a simple category field or reference strategy may be sufficient.

Do not introduce a category entity merely for architectural symmetry.

### 2.3 Business Contact Configuration

The public WhatsApp destination and basic business presentation data must be configured somewhere appropriate for the static site.

For the MVP, this can be a small, version-controlled public configuration value rather than a database entity. The WhatsApp number is public business contact information, not a secret.

Do not store private payment credentials or sensitive financial information in frontend configuration.

## 3. Transient Order Inquiry Model

The site may represent the customer's current selection in frontend state while composing a WhatsApp message. This state is not persisted by the application.

### 3.1 Inquiry Item

An `InquiryItem` represents one selected product in a draft message.

| Field                | Required | Purpose                                                          |
| -------------------- | -------- | ---------------------------------------------------------------- |
| `productId`          | Yes      | Identifies the selected product in the current catalog snapshot. |
| `productName`        | Yes      | Snapshot used to compose a readable message.                     |
| `quantity`           | Yes      | Positive integer selected by the customer.                       |
| `displayedUnitPrice` | No       | The unit price shown by the site, if available.                  |

These values are for message composition only. A client-provided product name or price is not authoritative for order acceptance. The business confirms the final terms in WhatsApp.

### 3.2 Inquiry Draft

An `InquiryDraft` is a temporary composition of one or more inquiry items and optional notes.

| Field   | Required | Purpose                                                                   |
| ------- | -------- | ------------------------------------------------------------------------- |
| `items` | Yes      | One or more selected inquiry items, if multi-item selection is supported. |
| `notes` | No       | Optional customer-provided note included in the message.                  |

The draft does not have a persistent ID, customer account, lifecycle status, or database record in the MVP. The WhatsApp message is generated from the draft, and the customer must explicitly send it.

If the first release supports only one product at a time, do not implement a multi-item draft or cart abstraction yet; use a single selected product and quantity.

## 4. Concepts Deliberately Not Modeled in the MVP

### Customer

No customer profile or customer record is required. The customer identifies themselves through their WhatsApp conversation if needed.

### Order

An inquiry is not a confirmed order. The MVP does not persist an order, assign an order number, or track order status.

### Payment

The website does not create or track a payment entity. Pix instructions and confirmation are handled manually by the business outside the site.

### Inventory

The website does not reserve stock or maintain inventory counts. The availability flag is informational and may be stale.

### Delivery

The website does not calculate delivery fees, manage delivery areas, or schedule fulfilment. Delivery or pickup is agreed in WhatsApp.

### Cart

A persistent cart is not required. A multi-item inquiry draft should exist only if the customer experience needs it; otherwise, keep selection state limited to the current product page.

## 5. Relationships

```mermaid
flowchart TD
    Product[Product in Sanity] -->|Optional grouping| Category[Category]
    Product -->|Selected temporarily| Item[Inquiry Item]
    Item --> Draft[Inquiry Draft in browser memory]
    Draft -->|Generate pre-filled message| WhatsApp[WhatsApp conversation]
    WhatsApp -->|Manual confirmation outside the website| Business[Business owner]
```

`Category` is optional. `Inquiry Item` and `Inquiry Draft` are transient frontend concepts, not persisted Sanity documents or database tables.

## 6. Invariants and Validation Rules

- A published product must have a non-empty name and a valid slug.
- Product slugs must be unique within the published catalog.
- Quantity must be a positive integer.
- If a displayed price is present, it must be a valid non-negative monetary amount; the UI should format it as BRL.
- If no price is published, the inquiry message must not invent one.
- An unavailable product should not be presented as available for inquiries. The business must still confirm availability manually.
- Product names, notes, and other user-controlled text must be URL-encoded when included in a WhatsApp link.
- Any subtotal shown is an estimate based on the current catalog snapshot, not a binding quote.
- The generated message must make it clear that the business needs to confirm availability and final price.
- The application must not imply that sending a WhatsApp message confirms an order or verifies payment.

## 7. Minimal Data Lifecycle

1. The business creates or edits product content in Sanity.
2. A successful Astro build reads published catalog content and generates static pages.
3. A visitor browses the static catalog.
4. The browser temporarily holds the current selection and optional note while composing the message.
5. The visitor opens WhatsApp and explicitly sends the message.
6. The business and customer discuss confirmation and Pix outside the website.
7. The website does not retain the inquiry or payment details.

## 8. Future Evolution

If order persistence becomes necessary, introduce a separate transactional model only after reviewing the requirements. A future backend might define `Order`, `OrderItem`, and payment-related records, but these should not be added to the MVP just in anticipation.

Before implementing persistent orders or payments, define:
- Which system owns the authoritative price at order creation.
- How product availability is checked.
- What makes an order accepted or cancelled.
- Which customer data is necessary and how long it is retained.
- How payment status is verified with a trusted provider.
- How duplicate submissions and provider webhook retries are handled.

Record the resulting architectural choices in ADRs before implementation.

## 9. Domain Model Acceptance Criteria

- The MVP persists only catalog content in Sanity.
- No customer, order, payment, inventory, or delivery database model is introduced.
- The order inquiry is transient frontend state and a customer-sent WhatsApp message.
- Product fields and validation rules are documented.
- The meaning and limitations of displayed price and availability are explicit.
- Optional domain concepts are not promoted to standalone entities without a demonstrated need.
