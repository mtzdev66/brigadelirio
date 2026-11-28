import { describe, expect, it } from "vitest";
import { formatBRLString } from "../../src/components/utils/currency";
import { getProductPricing } from "../../src/components/utils/discount";

describe("getProductPricing", () => {
	it("keeps the regular price when no discount is configured", () => {
		const pricing = getProductPricing(36);

		expect(pricing).toEqual({
			originalPrice: 36,
			finalPrice: 36,
			hasDiscount: false,
			discount: null,
		});
	});

	it("returns no price for missing or invalid prices", () => {
		expect(getProductPricing(null).originalPrice).toBeNull();
		expect(getProductPricing(undefined).finalPrice).toBeNull();
		expect(getProductPricing(Number.NaN).hasDiscount).toBe(false);
		expect(getProductPricing(0).originalPrice).toBeNull();
		expect(getProductPricing(-10).originalPrice).toBeNull();
	});

	it("applies a percentage discount", () => {
		const pricing = getProductPricing(40, "percentage", 20);

		expect(pricing).toMatchObject({
			originalPrice: 40,
			finalPrice: 32,
			hasDiscount: true,
		});
		expect(pricing.discount).toEqual({
			label: "20% de desconto",
			amount: 8,
		});
	});

	it("applies a fixed-value discount", () => {
		const pricing = getProductPricing(40, "value", 15);

		expect(pricing).toMatchObject({
			originalPrice: 40,
			finalPrice: 25,
			hasDiscount: true,
		});
		expect(pricing.discount).toEqual({
			label: `${formatBRLString(15)} de desconto`,
			amount: 15,
		});
	});

	it("rounds the final price and saved amount to cents", () => {
		const pricing = getProductPricing(55.5, "percentage", 15);

		expect(pricing.finalPrice).toBe(47.18);
		expect(pricing.discount?.amount).toBe(8.32);
	});

	it("keeps the regular price when the discount configuration is incomplete", () => {
		expect(getProductPricing(40, undefined, 10).hasDiscount).toBe(false);
		expect(getProductPricing(40, "percentage", undefined).hasDiscount).toBe(
			false,
		);
	});

	it.each([
		["a percentage of 100%", 40, "percentage" as const, 100],
		["a percentage above 100%", 40, "percentage" as const, 150],
		["a zero percentage", 40, "percentage" as const, 0],
		["a negative percentage", 40, "percentage" as const, -5],
		["a fixed value equal to the price", 40, "value" as const, 40],
		["a fixed value above the price", 40, "value" as const, 50],
		["a zero fixed value", 40, "value" as const, 0],
		["a non-finite fixed value", 40, "value" as const, Number.NaN],
	])(
		"ignores %s so the product keeps its regular price",
		(_label, price, type, value) => {
			const pricing = getProductPricing(price, type, value);

			expect(pricing.hasDiscount).toBe(false);
			expect(pricing.finalPrice).toBe(price);
			expect(pricing.discount).toBeNull();
		},
	);

	it("ignores a percentage that rounds the final price down to zero", () => {
		const pricing = getProductPricing(0.01, "percentage", 99.9);

		expect(pricing.hasDiscount).toBe(false);
		expect(pricing.finalPrice).toBe(0.01);
	});
});
