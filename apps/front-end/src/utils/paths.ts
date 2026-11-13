/**
 * Prefixes a site-root path with Astro's configured base path.
 *
 * Static hosting platforms such as Cloudflare Pages serve project sites from a
 * subpath, so hardcoded root-relative URLs break in production. Always use this
 * helper for internal links and public assets.
 */
export const withBase = (path: string): string => {
	if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("//")) {
		return path;
	}

	const base = import.meta.env.BASE_URL || "/";
	const normalizedBase = base.endsWith("/") ? base : `${base}/`;
	const normalizedPath = path.replace(/^\/+/, "");

	return `${normalizedBase}${normalizedPath}`;
};
