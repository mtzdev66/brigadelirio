import { describe, expect, it } from "vitest";
import {
	type ProductData,
	productSchema,
} from "../../src/content/product-schema";
import { productFixtures } from "../fixtures/products";

const [validProduct] = productFixtures;

if (!validProduct) {
	throw new Error("The product fixture catalog must not be empty.");
}

describe("productSchema", () => {
	it("accepts every fixture product", () => {
		for (const product of productFixtures) {
			expect(productSchema.safeParse(product).success).toBe(true);
		}
	});

	it("defaults flavors to an empty array", () => {
		const parsed = productSchema.parse({
			...validProduct,
			flavors: undefined,
		});

		expect(parsed.flavors).toEqual([]);
	});

	it("defaults isFeatured to false", () => {
		const parsed = productSchema.parse({
			...validProduct,
			isFeatured: undefined,
		});

		expect(parsed.isFeatured).toBe(false);
	});

	it("treats badge as optional", () => {
		const parsed = productSchema.parse({
			...validProduct,
			badge: undefined,
		});

		expect(parsed.badge).toBeUndefined();
	});

	it("preserves the manual order instead of stripping it", () => {
		const parsed = productSchema.parse({ ...validProduct, order: 7 });

		expect(parsed.order).toBe(7);
	});

	it("treats the manual order as optional", () => {
		const parsed = productSchema.parse({
			...validProduct,
			order: undefined,
		});

		expect(parsed.order).toBeUndefined();
	});

	it.each<[string, Partial<ProductData>]>([
		["a blank name", { name: "" }],
		["a blank slug", { slug: "" }],
		["a blank short description", { shortDescription: "" }],
		["a blank description", { description: "" }],
		["a blank image alt", { imageAlt: "" }],
		["a non-positive price", { price: 0 }],
		["a negative price", { price: -1 }],
		["a non-URL image", { image: "not-a-url" }],
		["an empty flavor", { flavors: [""] }],
		["a negative order", { order: -1 }],
		["a fractional order", { order: 1.5 }],
	])("rejects %s", (_label, override) => {
		expect(
			productSchema.safeParse({ ...validProduct, ...override }).success,
		).toBe(false);
	});

	it("rejects a missing required field", () => {
		expect(
			productSchema.safeParse({ ...validProduct, price: undefined }).success,
		).toBe(false);
	});
});
