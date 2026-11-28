import { z } from "astro/zod";

const DISCOUNT_TYPES = ["percentage", "value"] as const;

const roundCurrency = (value: number): number =>
	Math.round((value + Number.EPSILON) * 100) / 100;

/**
 * Boundary contract for product documents loaded from Sanity (or fixtures).
 *
 * Keep this in sync with `schemas/product.schema.ts`. Studio validation protects
 * editors; this schema protects the build from malformed API content.
 */
export const productSchema = z
	.object({
		slug: z.string().min(1),
		name: z.string().min(1),
		shortDescription: z.string().min(1),
		description: z.string().min(1),
		price: z.number().positive(),
		image: z.url(),
		imageAlt: z.string().min(1),
		// GROQ returns null (not undefined) for fields that were never set on a
		// document, so every optional/defaulted field must normalize null explicitly.
		flavors: z
			.array(z.string().min(1))
			.nullish()
			.transform((value) => value ?? []),
		badge: z
			.string()
			.nullish()
			.transform((value) => value ?? undefined),
		isFeatured: z
			.boolean()
			.nullish()
			.transform((value) => value ?? false),
		// Carry documents published before availability existed as "available".
		availableForInquiry: z
			.boolean()
			.nullish()
			.transform((value) => value ?? true),
		// null means "no manual position", so treat it like undefined. Mapping it to
		// a number (for example 0) would sort legacy documents before curated ones.
		order: z
			.number()
			.int()
			.nonnegative()
			.nullish()
			.transform((value) => value ?? undefined),
		discountType: z
			.enum(DISCOUNT_TYPES)
			.nullish()
			.transform((value) => value ?? undefined),
		discountValue: z
			.number()
			.nullish()
			.transform((value) => value ?? undefined),
	})
	.superRefine(({ discountType, discountValue, price }, ctx) => {
		if (discountType === undefined && discountValue === undefined) {
			return;
		}

		if (discountType === undefined || discountValue === undefined) {
			ctx.addIssue({
				code: "custom",
				path: ["discountValue"],
				message: "Discount type and value must be provided together.",
			});
			return;
		}

		if (!Number.isFinite(discountValue) || discountValue <= 0) {
			ctx.addIssue({
				code: "custom",
				path: ["discountValue"],
				message: "Discount value must be a positive number.",
			});
			return;
		}

		if (discountType === "percentage") {
			if (discountValue >= 100) {
				ctx.addIssue({
					code: "custom",
					path: ["discountValue"],
					message: "A percentage discount must be less than 100%.",
				});
				return;
			}

			const finalPrice = roundCurrency(price * (1 - discountValue / 100));

			if (finalPrice <= 0) {
				ctx.addIssue({
					code: "custom",
					path: ["discountValue"],
					message: "The discount must leave a positive final price.",
				});
			}

			return;
		}

		if (discountValue >= price) {
			ctx.addIssue({
				code: "custom",
				path: ["discountValue"],
				message: "A fixed discount must be less than the product price.",
			});
		}
	});

export type ProductData = z.infer<typeof productSchema>;
