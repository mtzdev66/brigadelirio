import { z } from "astro/zod";

/**
 * Boundary contract for product documents loaded from Sanity (or fixtures).
 *
 * Keep this in sync with `schemas/product.schema.ts`. Studio validation protects
 * editors; this schema protects the build from malformed API content.
 */
export const productSchema = z.object({
	slug: z.string().min(1),
	name: z.string().min(1),
	shortDescription: z.string().min(1),
	description: z.string().min(1),
	price: z.number().positive(),
	image: z.url(),
	imageAlt: z.string().min(1),
	flavors: z.array(z.string().min(1)).default([]),
	badge: z.string().optional(),
	isFeatured: z.boolean().default(false),
	order: z.number().int().nonnegative().optional(),
});

export type ProductData = z.infer<typeof productSchema>;
