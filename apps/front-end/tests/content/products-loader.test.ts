import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
	loadProductDocuments,
	PRODUCTS_QUERY,
	parseProductDocuments,
} from "../../src/content/products-loader";
import { productFixtures } from "../fixtures/products";

const fixturePath = resolve("tests/fixtures/products.fixture.json");

const fixtureDocument = (overrides: Record<string, unknown> = {}) => ({
	...productFixtures[0],
	...overrides,
});

describe("parseProductDocuments", () => {
	it("validates documents and applies schema defaults", () => {
		const [product] = parseProductDocuments(
			[
				fixtureDocument({
					id: "without-defaults",
					flavors: undefined,
					isFeatured: undefined,
					availableForInquiry: undefined,
					badge: undefined,
				}),
			],
			"test",
		);

		expect(product).toMatchObject({
			id: "without-defaults",
			slug: "brigadeiros-classicos",
			flavors: [],
			isFeatured: false,
			availableForInquiry: true,
		});
		expect(product?.badge).toBeUndefined();
	});

	it("sorts by manual order and keeps unordered documents last", () => {
		const products = parseProductDocuments(
			[
				fixtureDocument({ id: "third", slug: "third", order: 3 }),
				fixtureDocument({ id: "first", slug: "first", order: 1 }),
				fixtureDocument({ id: "second", slug: "second", order: 2 }),
				fixtureDocument({ id: "unset", slug: "unset", order: undefined }),
			],
			"test",
		);

		expect(products.map((product) => product.slug)).toEqual([
			"first",
			"second",
			"third",
			"unset",
		]);
	});

	it("keeps source order when no order values are present", () => {
		const products = parseProductDocuments(
			[
				fixtureDocument({ id: "b", slug: "b", order: undefined }),
				fixtureDocument({ id: "a", slug: "a", order: undefined }),
			],
			"test",
		);

		expect(products.map((product) => product.slug)).toEqual(["b", "a"]);
	});

	it("keeps documents whose GROQ order is null last", () => {
		const products = parseProductDocuments(
			[
				fixtureDocument({ id: "unset", slug: "unset", order: null }),
				fixtureDocument({ id: "third", slug: "third", order: 3 }),
				fixtureDocument({ id: "first", slug: "first", order: 1 }),
			],
			"test",
		);

		expect(products.map((product) => product.slug)).toEqual([
			"first",
			"third",
			"unset",
		]);
	});

	it("accepts a legacy GROQ document with null optional fields", () => {
		const [product] = parseProductDocuments(
			[
				fixtureDocument({
					id: "legacy",
					slug: "legacy",
					flavors: null,
					badge: null,
					isFeatured: null,
					availableForInquiry: null,
					discountType: null,
					discountValue: null,
					order: null,
				}),
			],
			"test",
		);

		expect(product).toMatchObject({
			id: "legacy",
			slug: "legacy",
			flavors: [],
			isFeatured: false,
			availableForInquiry: true,
		});
		expect(product?.badge).toBeUndefined();
		expect(product?.discountType).toBeUndefined();
		expect(product?.discountValue).toBeUndefined();
		expect(product?.order).toBeUndefined();
	});

	it("accepts an empty dataset", () => {
		expect(parseProductDocuments([], "test")).toEqual([]);
	});

	it("rejects malformed documents with the source and index", () => {
		expect(() =>
			parseProductDocuments(
				[fixtureDocument({ id: "invalid", slug: "" })],
				"Sanity",
			),
		).toThrow(
			/Invalid product document at index 0 from Sanity: slug: Too small/i,
		);
	});

	it("rejects duplicate slugs instead of overwriting a static route", () => {
		expect(() =>
			parseProductDocuments(
				[
					fixtureDocument({ id: "first", slug: "same" }),
					fixtureDocument({ id: "second", slug: "same" }),
				],
				"test",
			),
		).toThrow(/Duplicate product slug "same" from test/);
	});

	it("rejects documents without an id", () => {
		expect(() => parseProductDocuments([{ slug: "no-id" }], "test")).toThrow(
			/non-empty string "id"/,
		);
	});
});

describe("loadProductDocuments", () => {
	it("fetches the documented published-product query from Sanity", async () => {
		const fetch = vi.fn(async () => productFixtures);

		const documents = await loadProductDocuments({ client: { fetch } });

		expect(fetch).toHaveBeenCalledOnce();
		expect(fetch).toHaveBeenCalledWith(PRODUCTS_QUERY);
		expect(PRODUCTS_QUERY).toContain('*[_type == "product"]');
		expect(PRODUCTS_QUERY).toContain("order(order asc)");
		expect(PRODUCTS_QUERY).toContain('"id": slug.current');
		expect(PRODUCTS_QUERY).toContain("availableForInquiry");
		expect(PRODUCTS_QUERY).toContain("discountType");
		expect(PRODUCTS_QUERY).toContain("discountValue");
		expect(documents.map((document) => document.slug)).toEqual(
			productFixtures.map((product) => product.slug),
		);
	});

	it("loads and validates documents from a fixture file", async () => {
		const documents = await loadProductDocuments({ fixturePath });

		expect(documents).toHaveLength(productFixtures.length);
		expect(documents[0]).toMatchObject({
			slug: "brigadeiros-classicos",
			flavors: productFixtures[0]?.flavors,
		});
	});

	it("returns an empty catalog for an empty Sanity response", async () => {
		const fetch = vi.fn(async () => []);

		await expect(loadProductDocuments({ client: { fetch } })).resolves.toEqual(
			[],
		);
	});

	it("rejects a non-array Sanity response", async () => {
		const fetch = vi.fn(async () => ({ results: [] }));

		await expect(loadProductDocuments({ client: { fetch } })).rejects.toThrow(
			/must be an array/i,
		);
	});

	it("rejects non-object documents", async () => {
		const fetch = vi.fn(async () => ["not-a-document"]);

		await expect(loadProductDocuments({ client: { fetch } })).rejects.toThrow(
			/must be an object/i,
		);
	});

	it("rejects a fixture that is not an array", async () => {
		await expect(
			loadProductDocuments({
				fixturePath: resolve("tests/fixtures/not-an-array.json"),
			}),
		).rejects.toThrow();
	});

	it("fails clearly when no source is configured", async () => {
		await expect(loadProductDocuments()).rejects.toThrow(
			/No Sanity client or product fixture/i,
		);
	});
});
