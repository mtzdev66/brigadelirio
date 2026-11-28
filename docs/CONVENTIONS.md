# Conventions

Coding, naming, and front-end conventions for the Brigadelirios project. `AGENTS.md`
contains the essentials; read this file before implementing code.

## 1. Language and tooling

- TypeScript everywhere, `strict` mode enabled. Never use `any`; prefer `unknown` plus
  narrowing, generics, or explicit types. Avoid non-null assertions (`!`) unless proven
  safe by surrounding logic.
- Target modern Node.js LTS for tooling and Astro's supported runtime.
- Follow the configured formatter/linter rather than hand-formatting. Do not disable
  lint rules inline without a comment explaining why.
- Keep client-side JavaScript minimal; prefer Astro components and add framework
  islands only where interaction requires them.
- Prefer `const`, immutable data, and pure functions. Avoid classes unless a clear
  domain need exists.

## 2. Naming conventions

- **Files and directories:** `kebab-case` for non-component modules, hooks, services,
  schemas, and configs (`whatsapp-url.ts`, `use-active-nav.ts`, `product.schema.ts`).
- **Components:** `PascalCase` for both the file and the identifier in `.astro` and
  `.tsx` files (`ProductCard.astro`, `OrderPage.tsx`).
- **TypeScript variables and functions:** `camelCase`.
- **Types, interfaces, enums, and components:** `PascalCase`. Prefer `interface` for
  object shapes and `type` for unions/aliases.
- **Constants:** `UPPER_SNAKE_CASE` only for fixed module-level values; use `camelCase`
  for derived values, refs, and values computed inside functions or components
  (`imageSrcSet`, not `IMAGE_SRC_SET`).
- **Booleans:** prefix with `is`, `has`, `can`, or `should` (`isAvailable`).
- **Functions:** verbs describing intent (`buildWhatsAppUrl`, `formatPrice`).
- **Sanity document types:** `camelCase`; field names `camelCase`; schema files
  `*.schema.ts`.
- **Astro props:** typed with an `interface Props`; components named after their file.
- **CSS classes:** `kebab-case`, scoped by default; follow the project's utility or
  component style once established.
- **Environment variables:** `UPPER_SNAKE_CASE`; public/browser-exposed values must use
  the framework's public prefix. Never commit secret values.

## 3. TypeScript practices

- Enable and respect `strict`, `noUncheckedIndexedAccess`, and
  `noImplicitOverride` where the workspace supports them.
- Model domain values explicitly (e.g. `Product`, `InquiryItem`, `InquiryDraft`).
  Do not pass loosely-typed objects across boundaries.
- Validate external data (Sanity responses, URL params, user input) at the boundary
  before trusting it. Never assume API shapes.
- Use discriminated unions and exhaustive switches for variants instead of optional
  flags.
- Avoid type assertions (`as`) unless necessary at an integration boundary; narrow with
  type guards instead.
- Export public APIs explicitly; avoid wildcard barrel exports that hide dependencies.
- Handle async errors explicitly; do not leave floating promises.

## 4. Astro and front-end practices

- Prefer static generation. Do not add SSR or server endpoints for the MVP.
- Keep components small and focused; extract reusable presentation into components.
- Use semantic HTML, keyboard-accessible controls, readable contrast, and meaningful
  `alt` text.
- Respect the Cloudflare Pages base path: use Astro's asset/URL helpers and never hardcode
  root-relative paths.
- Optimize images via Sanity transformations and appropriate dimensions/formats.
- Provide sensible empty and error states; never expose raw API errors or secrets.
- Keep WhatsApp message construction in a single tested utility. Always
  `encodeURIComponent` user-controlled values (names, notes, accents, line breaks).
- Displayed prices and discounts are indicative BRL values, not binding quotes. The generated message must ask the business to confirm availability and final price.
- Discounts and prices must be computed by the shared `getProductPricing` utility; do not duplicate logic across components or pages.
