import { defineCollection } from "astro:content";
import { z } from "astro/zod";
import { sanityClient } from "./utils/sanity-client";

const productsCollection = defineCollection({
	loader: async () => {
		const productDocuments = await sanityClient.fetch(`
      *[_type == "product"] | order(order asc) {
        "id": slug.current,
        "slug": slug.current,
        name,
        shortDescription,
        description,
        price,
        "image": image.asset->url,
        "imageAlt": image.alt,
        flavors,
        badge,
        isFeatured
      }
    `);

		// opcional: URL otimizada via image-url
		return productDocuments;
	},
	schema: z.object({
		slug: z.string(),
		name: z.string(),
		shortDescription: z.string(),
		description: z.string(),
		price: z.number(),
		image: z.url(),
		imageAlt: z.string(),
		flavors: z.array(z.string()).default([]),
		badge: z.string().optional(),
		isFeatured: z.boolean().default(false),
	}),
});

export const collections = { products: productsCollection };
