# ADR-0008 - Product Sharing

## Status

Accepted

## Context

Customers want to share Brigadelirios products with friends and family. The feature
is added to product detail pages, below the product price, supporting WhatsApp, the
native share sheet (Instagram, Facebook, and other installed apps), and copy link.

Constraints from the MVP:
- The site stays static on GitHub Pages; no SSR, no server endpoints, no backend.
- No secrets or private tokens in client-side code.
- No customer data (names, phones, addresses, recipients) is collected.
- A shared message must make clear that the recipient should contact the business to
  confirm availability and price; sharing is a recommendation, not an order.
- User-controlled values in generated URLs must be `encodeURIComponent`-encoded.

## Decision

- Add a `ProductShare` component, rendered as a plain row of buttons below the product
  price on the product detail page (not a fixed bottom navigation bar and not on
  catalog cards). It exposes five actions: WhatsApp, Facebook, Instagram, Share
  (native), and copy link. WhatsApp is styled as the primary action because it is the
  business's main contact channel.
- WhatsApp sharing opens `https://wa.me/?text=<encoded message>` (no destination
  number), so the customer chooses which contact to message. The message contains the
  product name, short description, and the absolute public product page URL.
- Facebook sharing opens the official sharer URL
  `https://www.facebook.com/sharer/sharer.php?u=<encoded product URL>` in a new tab.
  The product URL is encoded with `encodeURIComponent`.
- Instagram has no official web share URL. The Instagram button opens the native share
  sheet (`navigator.share`) so the customer can pick Instagram when available; when the
  API is unavailable or fails, it falls back to copying the link so it can be pasted
  into a story or post.
- The Share button uses the Web Share API (`navigator.share`), which surfaces
  Instagram, Facebook, and any other installed share target. When the API is
  unavailable or throws (other than user cancellation), it falls back to copying the
  link.
- Copy link writes the absolute product page URL to the clipboard so the pasted value
  works outside the site. The URL is resolved against the configured `site` origin and
  prefixed with `withBase`, respecting the GitHub Pages base path. A brief
  "Copiado!" confirmation is shown after a successful copy.
- Share message/link construction lives in a single tested utility,
  separate from the order inquiry utility (`whatsapp.ts`).
- No business phone number or destination is embedded in a share link.
- Product content in a shared message is treated as indicative; the message prompts
  the recipient to confirm availability and final price with the business.

## Consequences

- **Positive**: Low-risk, purely client-side feature; no new infrastructure, secrets,
  or persisted data. Reuses the existing `withBase` base-path helper and encoding
  patterns already used by the order inquiry flow. Facebook has an official sharer URL,
  so direct sharing to Facebook is reliable on all clients.
- **Neutral**: No change to the Sanity schema, public API, or URL structure.
- **Negative**: Instagram still lacks a simple official web share URL, so direct
  sharing to Instagram depends on `navigator.share` support and platform behavior; copy
  link is the reliable fallback on all clients. Five buttons increase the visual
  footprint of the section, so they are kept compact and mobile-first to avoid
  competing with the primary purchase action.

## Decision Rationale

- WhatsApp `wa.me/?text=` (destination omitted) keeps sharing customer-to-customer
  without embedding the business number, consistent with "no customer data collected."
- Keeping share logic separate from `createOrderMessage`/`createWhatsAppUrl` avoids
  mixing the order-inquiry contract (which requires the seller number) with the
  sharing contract (which does not).
- Static, client-side sharing honors the MVP's no-backend constraint.
- Sharing only from the detail page keeps catalog cards focused on discovery and
  avoids cluttering the listing with repeated actions.
- Building absolute URLs from the configured site origin keeps the shared link usable
  outside the site and produces identical markup during SSR and hydration.

## Alternatives Considered

- **Option 1**: Customer-to-business WhatsApp share (pre-filled `wa.me/<number>`).
  Rejected: sharing a product should let the customer pick their own contact; embedding
  the business number would conflate sharing with ordering and expose the number in
  every share link.
- **Option 2**: Third-party social share SDKs (Facebook/Instagram). Rejected: adds
  dependencies, tracking scripts, and bundle weight for marginal benefit. Facebook uses
  its official platform URL instead of an SDK; Instagram relies on the Web Share API so
  the customer picks Instagram from the device share sheet, keeping the stack static
  and SDK-free.
- **Option 3**: Defer sharing to a future phase. Rejected: the business has requested
  it now, and it fits within MVP constraints with no backend.

## References

- ADR-0004 (Static generation and GitHub Pages) - sharing stays client-side and
  respects the base path.
- ADR-0005 (Deferring Custom Backend) - no backend is introduced for sharing.
- `docs/CONVENTIONS.md` - share message construction in a single tested utility; always
  `encodeURIComponent` user-controlled values.
