import { readFile } from "node:fs/promises";
import { type ProductData, productSchema } from "./product-schema";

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
    isFeatured,
    availableForInquiry,
    discountType,
    discountValue,
    order
  }
`;

export type ProductDocument = Record<string, unknown> & { id: string };

/** A validated product document ready for the Astro content collection. */
export type ProductRecord = ProductData & { id: string };

export interface ProductClient {
	fetch: (query: string) => Promise<unknown>;
}

export interface LoadProductsOptions {
	/** Sanity client used in production builds. */
	client?: ProductClient;
	/** Optional JSON file used by fixture builds and tests instead of Sanity. */
	fixturePath?: string;
}

const isRecord = (value: unknown): value is Record<string, unknown> =>
	typeof value === "object" && value !== null && !Array.isArray(value);

const toDocuments = (value: unknown, source: string): ProductDocument[] => {
	if (!Array.isArray(value)) {
		throw new Error(`Product content from ${source} must be an array.`);
	}

	return value.map((document, index) => {
		if (!isRecord(document)) {
			throw new Error(
				`Product document at index ${index} from ${source} must be an object.`,
			);
		}

		if (typeof document.id !== "string" || document.id.length === 0) {
			throw new Error(
				`Product document at index ${index} from ${source} must include a non-empty string "id".`,
			);
		}

		return document as ProductDocument;
	});
};

/**
 * Reads the manual order field without trusting its type. Documents without a
 * finite order keep their source position after ordered documents.
 */
const readOrder = (document: ProductDocument): number => {
	const order = document.order;
	return typeof order === "number" && Number.isFinite(order)
		? order
		: Number.POSITIVE_INFINITY;
};

/**
 * Re-applies the manual order after Astro's content collection returns entries.
 * Unordered products keep their relative source position at the end.
 */
export const sortProductsByOrder = <
	T extends { data: { order?: number | undefined } },
>(
	products: readonly T[],
): T[] =>
	[...products].sort(
		(a, b) =>
			(a.data.order ?? Number.POSITIVE_INFINITY) -
			(b.data.order ?? Number.POSITIVE_INFINITY),
	);

const formatIssues = (
	issues: { path: PropertyKey[]; message: string }[],
): string =>
	issues
		.map((issue) => {
			const path = issue.path.map(String).join(".");
			return path ? `${path}: ${issue.message}` : issue.message;
		})
		.join("; ");

/**
 * Validates raw documents at the content boundary, applies schema defaults, and
 * enforces unique slugs.
 *
 * Sorting by `order` makes the catalog contract independent of the order in
 * which a client or fixture returns documents. Missing order values keep their
 * relative position at the end.
 */
export const parseProductDocuments = (
	value: unknown,
	source: string,
): ProductRecord[] => {
	const orderedDocuments = toDocuments(value, source)
		.map((document, index) => ({ document, index }))
		.sort(
			(a, b) =>
				readOrder(a.document) - readOrder(b.document) || a.index - b.index,
		);

	const products = orderedDocuments.map(({ document, index }) => {
		const result = productSchema.safeParse(document);

		if (!result.success) {
			throw new Error(
				`Invalid product document at index ${index} from ${source}: ${formatIssues(result.error.issues)}`,
			);
		}

		return { index, product: { id: document.id, ...result.data } };
	});

	const seenSlugs = new Map<string, number>();

	for (const { index, product } of products) {
		const firstIndex = seenSlugs.get(product.slug);

		if (firstIndex !== undefined) {
			throw new Error(
				`Duplicate product slug "${product.slug}" from ${source} at indexes ${firstIndex} and ${index}.`,
			);
		}

		seenSlugs.set(product.slug, index);
	}

	return products.map(({ product }) => product);
};

/**
 * Loads and validates product documents from Sanity or a JSON fixture.
 *
 * Malformed content fails the build with a message that names the source and
 * document index, rather than rendering a broken page or silently overwriting a
 * static route.
 */
export const loadProductDocuments = async ({
	client,
	fixturePath,
}: LoadProductsOptions = {}): Promise<ProductRecord[]> => {
	if (fixturePath) {
		const contents = await readFile(fixturePath, "utf8");
		return parseProductDocuments(JSON.parse(contents), fixturePath);
	}

	if (!client) {
		throw new Error(
			"No Sanity client or product fixture was provided to load products.",
		);
	}

	return parseProductDocuments(await client.fetch(PRODUCTS_QUERY), "Sanity");
};
