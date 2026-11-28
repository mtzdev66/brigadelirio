import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import { productFixtures } from "../fixtures/products";

const dist = resolve("dist");
const siteOrigin = "https://www.brigadelirio.com";

const readText = async (path: string) => readFile(resolve(dist, path), "utf8");

beforeAll(async () => {
	try {
		await access(resolve(dist, "index.html"));
	} catch {
		throw new Error(
			"The static output is missing. Run `pnpm build:test` before the output tests.",
		);
	}
});

describe("generated site files", () => {
	it("publishes robots.txt with the sitemap and admin restrictions", async () => {
		const robots = await readText("robots.txt");

		expect(robots).toContain("Disallow: /admin/");
		expect(robots).toContain(`Sitemap: ${siteOrigin}/sitemap-index.xml`);
		expect(robots).toMatch(/User-agent: GPTBot\n(?:.*\n)*?Disallow: \/$/m);
		expect(robots).toMatch(/User-agent: OAI-SearchBot\n(?:.*\n)*?Allow: \/$/m);
	});

	it("publishes AI usage guidance", async () => {
		const [llms, ai] = await Promise.all([
			readText("llms.txt"),
			readText("ai.txt"),
		]);

		expect(llms).toContain("# Brigadelirios");
		expect(llms).toContain(`${siteOrigin}/products/`);
		expect(llms).toContain(
			"AI model training and dataset crawling are not permitted.",
		);

		expect(ai).toContain(`Site: ${siteOrigin}`);
		expect(ai).toContain(
			"AI model training and dataset crawling are disallowed.",
		);
		expect(ai).toContain("Disallow: /admin/");
	});

	it("publishes a valid security.txt contact with a future expiry", async () => {
		const security = await readText(".well-known/security.txt");
		const expires = security.match(/^Expires: (.+)$/m)?.[1];

		expect(security).toMatch(/^Contact: mailto:\S+@\S+$/m);
		expect(security).toContain(`${siteOrigin}/.well-known/security.txt`);
		expect(expires).toBeDefined();
		expect(new Date(expires ?? "").getTime()).toBeGreaterThan(Date.now());
	});

	it("generates a sitemap with public pages and without the admin studio", async () => {
		const index = await readText("sitemap-index.xml");
		const sitemapUrl = index.match(/<loc>([^<]+)<\/loc>/)?.[1];

		expect(sitemapUrl).toBe(`${siteOrigin}/sitemap-0.xml`);

		const sitemap = await readText("sitemap-0.xml");
		const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
			(match) => match[1],
		);

		expect(urls).toEqual(
			expect.arrayContaining([
				`${siteOrigin}/`,
				`${siteOrigin}/products/`,
				...productFixtures.map(
					(product) => `${siteOrigin}/products/${product.slug}/`,
				),
				...productFixtures
					.filter((product) => product.availableForInquiry)
					.map((product) => `${siteOrigin}/products/${product.slug}/order/`),
			]),
		);

		for (const product of productFixtures.filter(
			(item) => !item.availableForInquiry,
		)) {
			expect(urls, product.slug).not.toContain(
				`${siteOrigin}/products/${product.slug}/order/`,
			);
		}

		expect(urls.some((url) => url.includes("/admin"))).toBe(false);
		expect(urls.some((url) => url.includes("/home"))).toBe(false);
	});
});
