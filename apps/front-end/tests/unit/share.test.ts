import { describe, expect, it } from "vitest";
import {
	buildFacebookShareUrl,
	buildProductShareUrl,
	buildWhatsAppShareUrl,
	createShareMessage,
	hasNativeShare,
	toOgImageUrl,
} from "../../src/components/services/share";
import { makeProduct } from "../fixtures/products";

describe("buildProductShareUrl", () => {
	it("builds an absolute product page URL from the slug", () => {
		const product = makeProduct({ slug: "brigadeiros-classicos" });

		const url = buildProductShareUrl(product);

		expect(url.startsWith("http")).toBe(true);
		expect(new URL(url).pathname).toBe("/products/brigadeiros-classicos");
	});
});

describe("createShareMessage", () => {
	it("includes product name, short description, and URL", () => {
		const product = makeProduct({
			name: "Brigadeiros clássicos",
			shortDescription: "Os sabores que abraçam: cremosos e delicados.",
			slug: "brigadeiros-classicos",
		});

		const message = createShareMessage({ product });

		expect(message).toContain("Confira este produto da *Brigadelirio*:");
		expect(message).toContain("*Brigadeiros clássicos*");
		expect(message).toContain("Os sabores que abraçam: cremosos e delicados.");
		expect(message).toContain("/products/brigadeiros-classicos");
		expect(message).toMatch(
			/https?:\/\/[^\s]+\/products\/brigadeiros-classicos/,
		);
	});

	it("omits the description line when shortDescription is empty", () => {
		const product = makeProduct({
			name: "Caixa Afeto",
			shortDescription: "",
			slug: "caixa-afeto",
		});

		const message = createShareMessage({ product });

		expect(message).toContain("*Caixa Afeto*");
		expect(message).toContain("/products/caixa-afeto");
		// Empty description should not produce a blank line between name and URL
		expect(message).not.toContain("\n\n\n");
	});

	it("ends with a confirmation disclaimer", () => {
		const product = makeProduct();

		const message = createShareMessage({ product });

		expect(message).toContain(
			"Preço e disponibilidade sujeitos a confirmação.",
		);
	});
});

describe("buildWhatsAppShareUrl", () => {
	it("builds a wa.me URL without a destination number", () => {
		const message = "Olá! Quero saber mais sobre este produto.";
		const url = buildWhatsAppShareUrl(message);

		expect(url).toBe(`https://wa.me/?text=${encodeURIComponent(message)}`);
	});

	it("encodes reserved URL characters", () => {
		const message = "50% de desconto & frete #1";
		const url = buildWhatsAppShareUrl(message);

		expect(new URL(url).searchParams.get("text")).toBe(message);
	});
});

describe("buildFacebookShareUrl", () => {
	it("builds the official Facebook sharer URL with the encoded product URL", () => {
		const productUrl =
			"https://www.brigadelirio.com/products/brigadeiros-classicos";
		const url = buildFacebookShareUrl(productUrl);

		expect(url).toBe(
			`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
				productUrl,
			)}`,
		);
	});

	it("encodes reserved URL characters", () => {
		const productUrl = "https://example.com/products/a b&c";
		const url = buildFacebookShareUrl(productUrl);
		expect(new URL(url).searchParams.get("u")).toBe(productUrl);
	});
});

describe("toOgImageUrl", () => {
	it("returns non-cloudinary URLs unchanged", () => {
		const url =
			"https://cdn.sanity.io/images/fixture/production/abc-1200x900.jpg";
		expect(toOgImageUrl(url)).toBe(url);
	});

	it("applies a 1200x630 cloudinary crop to og:image URLs", () => {
		const url =
			"https://res.cloudinary.com/dogo0tzcm/image/upload/v1793891040/home-hero-image_uxfewa.jpg";
		const result = toOgImageUrl(url);

		expect(result).toContain("w_1200,h_630,c_fill,f_auto,q_auto");
		expect(result).toContain("v1793891040/home-hero-image_uxfewa.jpg");
		expect(new URL(result).href).toBe(result);
	});
});

describe("hasNativeShare", () => {
	it("returns a boolean", () => {
		expect(typeof hasNativeShare()).toBe("boolean");
	});
});
