import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import {
	loadProductDocuments,
	PRODUCTS_QUERY,
} from "../../src/content/products-loader";
import { productFixtures } from "../fixtures/products";

const fixturePath = resolve("tests/fixtures/products.fixture.json");

describe("loadProductDocuments", () => {
	it("fetches the documented published-product query from Sanity", async () => {
		const fetch = vi.fn(async () => productFixtures);

		const documents = await loadProductDocuments({ client: { fetch } });

		expect(fetch).toHaveBeenCalledOnce();
		expect(fetch).toHaveBeenCalledWith(PRODUCTS_QUERY);
		expect(PRODUCTS_QUERY).toContain('*[_type == "product"]');
		expect(PRODUCTS_QUERY).toContain("order(order asc)");
		expect(documents).toEqual(productFixtures);
	});

	it("loads documents from a fixture file", async () => {
		const documents = await loadProductDocuments({ fixturePath });

		expect(documents).toHaveLength(productFixtures.length);
		expect(documents[0]).toMatchObject({
			slug: "brigadeiros-classicos",
		});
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
