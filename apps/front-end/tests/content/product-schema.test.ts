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

	it("defaults availableForInquiry to true for new products", () => {
		const parsed = productSchema.parse({
			...validProduct,
			availableForInquiry: undefined,
		});

		expect(parsed.availableForInquiry).toBe(true);
	});

	it("preserves an unavailable product", () => {
		const parsed = productSchema.parse({
			...validProduct,
			availableForInquiry: false,
		});

		expect(parsed.availableForInquiry).toBe(false);
	});

	it("treats discount fields as optional", () => {
		const parsed = productSchema.parse({
			...validProduct,
			discountType: null,
			discountValue: null,
		});

		expect(parsed.discountType).toBeUndefined();
		expect(parsed.discountValue).toBeUndefined();
	});

	it("accepts a percentage discount", () => {
		const parsed = productSchema.parse({
			...validProduct,
			discountType: "percentage",
			discountValue: 20,
		});

		expect(parsed.discountType).toBe("percentage");
		expect(parsed.discountValue).toBe(20);
	});

	it("accepts a fixed-value discount", () => {
		const parsed = productSchema.parse({
			...validProduct,
			discountType: "value",
			discountValue: 10,
		});

		expect(parsed.discountType).toBe("value");
		expect(parsed.discountValue).toBe(10);
	});

	it("rejects a non-boolean availability", () => {
		expect(
			productSchema.safeParse({
				...validProduct,
				availableForInquiry: "true",
			}).success,
		).toBe(false);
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

	it("normalizes null optional fields returned by GROQ", () => {
		const parsed = productSchema.parse({
			...validProduct,
			flavors: null,
			badge: null,
			isFeatured: null,
			availableForInquiry: null,
			order: null,
		});

		expect(parsed.flavors).toEqual([]);
		expect(parsed.badge).toBeUndefined();
		expect(parsed.isFeatured).toBe(false);
		expect(parsed.availableForInquiry).toBe(true);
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
		["a discount value without a type", { discountValue: 10 }],
		["a discount type without a value", { discountType: "percentage" }],
		["a zero percentage discount", { discountType: "percentage", discountValue: 0 }],
		["a negative discount", { discountType: "percentage", discountValue: -5 }],
		[
			"a 100% discount",
			{ discountType: "percentage", discountValue: 100 },
		],
		[
			"a percentage discount above 100%",
			{ discountType: "percentage", discountValue: 150 },
		],
		[
			"a fixed discount equal to the price",
			{ discountType: "value", discountValue: 36 },
		],
		[
			"a fixed discount above the price",
			{ discountType: "value", discountValue: 50 },
		],
		[
			"a discount that rounds the price to zero",
			{ price: 0.01, discountType: "percentage", discountValue: 99.9 },
		],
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
