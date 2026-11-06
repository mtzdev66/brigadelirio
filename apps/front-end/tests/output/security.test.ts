import { readdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";

const dist = resolve("dist");

const readText = async (path: string) => readFile(resolve(dist, path), "utf8");

beforeAll(async () => {
	try {
		await readdir(dist);
	} catch {
		throw new Error(
			"The static output is missing. Run `pnpm build:test` before the output tests.",
		);
	}
});

describe("built output security invariants", () => {
	it("bakes the configured seller number into the order bundle", async () => {
		const astroAssets = await readdir(resolve(dist, "_astro"));
		const scripts = await Promise.all(
			astroAssets
				.filter((file) => file.endsWith(".js"))
				.map((file) => readText(`_astro/${file}`)),
		);

		const orderBundles = scripts.filter((script) => script.includes("wa.me"));

		expect(orderBundles.length).toBeGreaterThan(0);

		// The build inlines only the environment value; the URL is assembled at
		// runtime. Assert the configured number is present and the URL shape is
		// correct rather than a single fully expanded string.
		const hasConfiguredNumber = orderBundles.some((bundle) =>
			bundle.includes("5511999999999"),
		);
		expect(hasConfiguredNumber).toBe(true);

		for (const bundle of orderBundles) {
			expect(bundle).toContain("https://wa.me/${");
		}

		for (const bundle of orderBundles) {
			expect(bundle).not.toContain("wa.me/?text=");
			expect(bundle).not.toContain("wa.me//");
		}
	});

	it("does not expose the private Sanity read token in public pages or the order bundle", async () => {
		const pages = await Promise.all(
			["index.html", "products/index.html"].map((path) => readText(path)),
		);
		const astroAssets = await readdir(resolve(dist, "_astro"));
		const orderBundle = (
			await Promise.all(
				astroAssets
					.filter(
						(file) => file.startsWith("OrderPage") && file.endsWith(".js"),
					)
					.map((file) => readText(`_astro/${file}`)),
			)
		).join("\n");

		for (const content of [...pages, orderBundle]) {
			expect(content).not.toContain("SANITY_API_READ_TOKEN");
		}
	});
});
