import { readFileSync } from "node:fs";
import type { ProductData } from "../../src/content/product-schema";

/**
 * The e2e suite asserts the deterministic fixture catalog, never live Sanity
 * content. Prices and names come from the same JSON used by `build:test`.
 *
 * The file is read directly because Playwright's Node ESM loader rejects JSON
 * module imports without an import attribute.
 */
export const products: ProductData[] = JSON.parse(
	readFileSync(
		new URL("../fixtures/products.fixture.json", import.meta.url),
		"utf8",
	),
);

export const productNames = products.map((product) => product.name);

export const catalogProduct = products[0];
export const productWithoutFlavors = products.find(
	(product) => product.flavors.length === 0,
);
export const discountedProduct = products.find(
	(product) => product.discountType === "percentage",
);
export const fixedDiscountProduct = products.find(
	(product) => product.discountType === "value",
);

if (!catalogProduct) {
	throw new Error("The e2e fixture catalog must not be empty.");
}
