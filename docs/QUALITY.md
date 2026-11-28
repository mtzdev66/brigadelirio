# Quality

Testing, security, and change-hygiene expectations for the Brigadelirios project.
`AGENTS.md` contains the essentials; read this file before completing work.

## 1. Testing

- Each workspace owns its tests and validation scripts; root scripts orchestrate them.
- Cover at least: product rendering, Sanity data handling, WhatsApp URL/message
  generation, quantity validation, price and discount calculation, and price formatting.
- Tests must not require production credentials or send real WhatsApp messages.
- Use fixtures for Sanity responses rather than hitting the live API in unit tests.
- Before considering work complete, run the relevant format, lint, type-check, test, and
  build commands for the touched workspace and the root orchestration script.

## 2. Security and privacy

- Never commit secrets, tokens, or `.env` files. Use documented environment variables.
- Do not expose private Sanity or deployment tokens in client-side bundles.
- Do not collect customer names, emails, phones, or addresses; no receipt uploads.
- Treat a WhatsApp inquiry as a request for confirmation, not a confirmed order.
- Validate and encode every value embedded in generated URLs.

## 3. Git and change hygiene

- Keep `main` deployable; work on short-lived branches with pull requests and CI checks.
- Make small, focused changes. Do not mix refactoring with behavior changes.
- Do not commit generated build output, dependencies, or local tooling artifacts.
- Write clear commit messages describing the intent of the change.
- Update or add an ADR when a significant architectural decision changes.
- Update the relevant docs when behavior, scope, or domain constraints change.
- Never commit or push unless explicitly asked.

## 4. Definition of done

Work is complete when:
- The change matches the documented scope and domain rules.
- Formatting, linting, type checking, tests, and the production build pass for the
  touched workspace.
- Root orchestration scripts pass.
- No secrets, customer data, or generated artifacts are introduced.
- Relevant documentation or ADRs are updated.
