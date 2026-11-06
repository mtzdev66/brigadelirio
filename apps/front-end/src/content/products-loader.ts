import { readFile } from "node:fs/promises";

/**
 * GROQ query for the public catalog. Published documents only; drafts are not
 * requested and the client uses the public dataset without a token.
 */
export const PRODUCTS_QUERY = `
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
`;

export type ProductDocument = Record<string, unknown> & { id: string };

export interface ProductClient {
	fetch: (query: string) => Promise<unknown>;
}

export interface LoadProductsOptions {
	/** Sanity client used in production builds. */
	client?: ProductClient;
	/** Optional JSON file used by fixture builds and tests instead of Sanity. */
	fixturePath?: string;
}

const isDocument = (value: unknown): value is ProductDocument =>
	typeof value === "object" &&
	value !== null &&
	!Array.isArray(value) &&
	typeof (value as { id?: unknown }).id === "string";

const toDocuments = (value: unknown, source: string): ProductDocument[] => {
	if (!Array.isArray(value)) {
		throw new Error(`Product content from ${source} must be an array.`);
	}
	return value.map((document, index) => {
		if (!isDocument(document)) {
			throw new Error(
				`Product document at index ${index} from ${source} must be an object.`,
			);
		}
		return document;
	});
};

/**
 * Loads raw product documents from Sanity or a JSON fixture.
 *
 * Mapping and validation are intentionally left to the content-collection
 * schema so that malformed content fails the build with a Zod error.
 */
export const loadProductDocuments = async ({
	client,
	fixturePath,
}: LoadProductsOptions = {}): Promise<ProductDocument[]> => {
	if (fixturePath) {
		const contents = await readFile(fixturePath, "utf8");
		return toDocuments(JSON.parse(contents), fixturePath);
	}

	if (!client) {
		throw new Error(
			"No Sanity client or product fixture was provided to load products.",
		);
	}

	return toDocuments(await client.fetch(PRODUCTS_QUERY), "Sanity");
};
