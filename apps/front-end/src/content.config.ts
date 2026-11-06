import { defineCollection } from "astro:content";
import { productSchema } from "./content/product-schema";
import { loadProductDocuments } from "./content/products-loader";
import { sanityClient } from "./utils/sanity-client";

const productsCollection = defineCollection({
	loader: () =>
		loadProductDocuments({
			client: sanityClient,
			fixturePath: process.env.PRODUCTS_FIXTURE_FILE,
		}),
	schema: productSchema,
});

export const collections = { products: productsCollection };
