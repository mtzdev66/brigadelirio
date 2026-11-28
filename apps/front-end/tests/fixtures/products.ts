import type { ProductData } from "../../src/content/product-schema";
import type { Product } from "../../types";
import fixtureDocuments from "./products.fixture.json";

export const productFixtures = fixtureDocuments as unknown as ProductData[];

export const makeProduct = (overrides: Partial<ProductData> = {}): Product => {
	const firstProduct = productFixtures[0];
	if (!firstProduct) {
		throw new Error("The product fixture catalog must not be empty.");
	}

	const data: ProductData = { ...firstProduct, ...overrides };

	return {
		id: data.slug,
		collection: "products",
		data,
	} as unknown as Product;
};
