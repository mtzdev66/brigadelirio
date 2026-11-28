# ADR-0007 - Discount Pricing Policy

## Status

Accepted

## Context

The product catalog allows discounts (percentage and fixed value) to be applied to product prices. These discounts must be validated at both the schema level and runtime to ensure:
- Invalid discounts (e.g., percentage >= 100, fixed discount >= price) are rejected during product creation.
- The system gracefully handles invalid discount values by defaulting to no discount, preventing build failures or broken UI.
- Discount calculations are consistent across the catalog display, order form, and WhatsApp message generation.

## Decision

- The `productSchema` now includes `discountType` (enum: "percentage" | "value") and `discountValue` (number) fields.
- A `superRefine` validator in `productSchema` validates that:
  - `discountType` and `discountValue` are provided together.
  - `discountValue` is positive.
  - For percentage discounts, `discountValue` < 100.
  - For fixed discounts, `discountValue` < `price`.
- The `getProductPricing` utility in `utils/discount.ts` implements the discount logic with graceful degradation:
  - If `discountType` or `discountValue` are missing/invalid, it returns the no-discount case.
  - Invalid discount values (e.g., percentage >= 100, negative, or discount >= price) are treated as no discount.
- The `PriceDisplay` component uses `getProductPricing` to render original price, discount label (if any), and final price.
- The WhatsApp message generation uses `getProductPricing` to include discount details in the order message.

## Consequences

- **Positive**: The system is more robust against invalid CMS data. The business owner can safely edit products without breaking the site.
- **Neutral**: No change to the public API or URL structure.
- **Negative**: Slightly increased complexity in the discount handling logic, but centralized in one utility file for maintainability.

## Decision Rationale

- The MVP requires a way to represent promotional products, and discounts are a natural extension of the product model.
- Centralizing discount validation and calculation in `getProductPricing` ensures consistency between the UI and WhatsApp messaging.
- The schema-level validation prevents invalid data from entering the build pipeline, maintaining site stability.

## Alternatives Considered

- **Option 1**: Allow invalid discounts and let the UI handle them. This would risk broken pages or incorrect pricing in the WhatsApp message.
- **Option 2**: Validate discounts only in the UI layer. This would allow invalid data to reach the build process and cause runtime errors.
- **Option 3**: Remove discount support entirely. This contradicts the business requirement for promotional products and discounts.

## References

- ADR-0006 (Testing Strategy) - Ensures discount logic is covered by unit and integration tests.
- ADR-0005 (Deferring Custom Backend) - Confirms that discount logic must be handled client-side for now.

---
