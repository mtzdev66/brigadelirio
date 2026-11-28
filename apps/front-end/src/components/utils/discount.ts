import { formatBRLString } from "./currency";

export type DiscountType = "percentage" | "value";

export interface DiscountInfo {
	/** Human-readable discount amount, e.g. "20% de desconto" or "R$ 10,00 de desconto". */
	label: string;
	/** How much the customer saves per unit, in BRL. */
	amount: number;
}

export interface PricingInfo {
	/** Regular price, or null when the product is "sob consulta". */
	originalPrice: number | null;
	/** Price the customer pays, or null when the price is not available. */
	finalPrice: number | null;
	hasDiscount: boolean;
	discount: DiscountInfo | null;
}

const isPositiveFiniteNumber = (
	value: number | null | undefined,
): value is number =>
	typeof value === "number" && Number.isFinite(value) && value > 0;

const roundCurrency = (value: number): number =>
	Math.round((value + Number.EPSILON) * 100) / 100;

const PERCENTAGE_FORMATTER = new Intl.NumberFormat("pt-BR", {
	maximumFractionDigits: 2,
});

/**
 * Resolves the regular, discounted, and display prices for a product.
 *
 * Discounts are optional. Invalid persisted values (non-positive discounts,
 * discounts that would make the product free, or a discount without a type) are
 * treated as no discount so a malformed document never breaks a page. The
 * content schema and Studio validation reject those values before they reach
 * production.
 */
export const getProductPricing = (
	price: number | null | undefined,
	discountType?: DiscountType | null,
	discountValue?: number | null,
): PricingInfo => {
	const originalPrice = isPositiveFiniteNumber(price) ? price : null;
	const noDiscount: PricingInfo = {
		originalPrice,
		finalPrice: originalPrice,
		hasDiscount: false,
		discount: null,
	};

	if (
		originalPrice === null ||
		!isPositiveFiniteNumber(discountValue) ||
		!discountType
	) {
		return noDiscount;
	}

	if (discountType === "percentage") {
		if (discountValue >= 100) {
			return noDiscount;
		}

		const finalPrice = roundCurrency(originalPrice * (1 - discountValue / 100));

		if (finalPrice <= 0) {
			return noDiscount;
		}

		return {
			originalPrice,
			finalPrice,
			hasDiscount: true,
			discount: {
				amount: roundCurrency(originalPrice - finalPrice),
				label: `${PERCENTAGE_FORMATTER.format(discountValue)}% de desconto`,
			},
		};
	}

	if (discountType === "value") {
		if (discountValue >= originalPrice) {
			return noDiscount;
		}

		const finalPrice = roundCurrency(originalPrice - discountValue);

		if (finalPrice <= 0) {
			return noDiscount;
		}

		return {
			originalPrice,
			finalPrice,
			hasDiscount: true,
			discount: {
				amount: roundCurrency(discountValue),
				label: `${formatBRLString(discountValue)} de desconto`,
			},
		};
	}

	return noDiscount;
};
