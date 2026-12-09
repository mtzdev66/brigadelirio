import type { Product } from "../../../types";
import { withBase } from "../../utils/paths";

export interface ShareMessageParams {
	product: Product;
}

/**
 * Canonical site origin. Astro injects `SITE` from `astro.config`, which reads
 * `PUBLIC_SITE_URL`. The localhost fallback keeps the URL absolute in test
 * environments that do not load the Astro config (e.g. Vitest).
 */
const siteOrigin =
	import.meta.env.SITE ??
	import.meta.env.PUBLIC_SITE_URL ??
	"http://localhost:4321";

/**
 * Builds the canonical, absolute product page URL for sharing.
 *
 * The Web Share API and the clipboard both need a full `https://...` URL, not
 * a root-relative path. The BASED path is resolved against the configured
 * site origin so the result is identical during SSR and after hydration.
 */
export const buildProductShareUrl = (product: Product): string => {
	const path = withBase(`/products/${product.data.slug}`);
	return new URL(path, siteOrigin).href;
};

/**
 * Builds a plain-text share message with product name, short description,
 * and product page URL. No price is included because displayed prices are
 * indicative and may be stale; the recipient must confirm with the business.
 *
 * WhatsApp-style markdown (`*bold*`) is kept so the message renders nicely
 * on WhatsApp, while remaining readable as plain text on other channels.
 */
export const createShareMessage = ({ product }: ShareMessageParams): string => {
	const { name, shortDescription } = product.data;
	const productUrl = buildProductShareUrl(product);

	const lines = ["Confira este produto da *Brigadelirio*:", "", `*${name}*`];

	if (shortDescription && shortDescription.trim().length > 0) {
		lines.push("", shortDescription.trim());
	}

	lines.push(
		"",
		productUrl,
		"",
		"Preço e disponibilidade sujeitos a confirmação.",
	);

	return lines.join("\n");
};

/**
 * Builds a customer-to-customer WhatsApp share URL (no destination number),
 * so the customer chooses which contact to message.
 */
export const buildWhatsAppShareUrl = (message: string): string => {
	return `https://wa.me/?text=${encodeURIComponent(message)}`;
};

/**
 * Builds the official Facebook sharer URL for an absolute product page URL.
 *
 * The product URL is encoded so special characters and the base path do not
 * break the share dialog. No access token or app ID is required.
 */
export const buildFacebookShareUrl = (productUrl: string): string => {
	return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
		productUrl,
	)}`;
};

/**
 * Prepares a product image URL for use as an Open Graph / Twitter image.
 *
 * Cloudinary URLs (used by Sanity in production) get a 1200×630 fill crop
 * (1.91:1) so link previews render with the recommended aspect ratio. Other
 * URLs are returned unchanged, still absolute and publicly accessible.
 */
export const toOgImageUrl = (imageUrl: string): string => {
	try {
		const url = new URL(imageUrl);
		if (!url.hostname.includes("cloudinary.com")) {
			return imageUrl;
		}

		const uploadMarker = "/image/upload/";
		const idx = url.pathname.indexOf(uploadMarker);
		if (idx === -1) {
			return imageUrl;
		}

		const before = url.pathname.slice(0, idx + uploadMarker.length);
		const after = url.pathname.slice(idx + uploadMarker.length);
		url.pathname = `${before}w_1200,h_630,c_fill,f_auto,q_auto/${after}`;
		return url.href;
	} catch {
		return imageUrl;
	}
};

/**
 * Returns true when the browser supports the Web Share API.
 */
export const hasNativeShare = (): boolean =>
	typeof navigator !== "undefined" && typeof navigator.share === "function";
