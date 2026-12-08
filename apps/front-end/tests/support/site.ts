/**
 * Canonical site origin used by the static-output tests.
 *
 * The fixture build sets `PUBLIC_SITE_URL` explicitly, so the value matches the
 * URLs Astro generates during `pnpm build:test`.
 */
export const siteOrigin = (
	process.env.PUBLIC_SITE_URL ?? "https://www.brigadelirio.com"
).replace(/\/$/, "");
