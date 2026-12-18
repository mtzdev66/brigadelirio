import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "node-html-parser";
import { beforeAll, describe, expect, it } from "vitest";
import { siteOrigin } from "../support/site";

const dist = resolve("dist-base");
const base = "/brigadelirio/";

const readPage = async (path: string) =>
	parse(await readFile(resolve(dist, path), "utf8"));

const normalize = (value: string | undefined): string =>
	(value ?? "").replace(/\s+/g, " ").trim();

const pagePaths = [
	"index.html",
	"cart/index.html",
	"products/index.html",
	"products/brigadeiros-classicos/index.html",
	"products/brigadeiros-classicos/order/index.html",
];

beforeAll(async () => {
	try {
		await access(resolve(dist, "index.html"));
	} catch {
		throw new Error(
			"The base-path static output is missing. Run `pnpm build:test:base` before the output tests.",
		);
	}
});

describe("base-path build", () => {
	it("prefixes every internal URL with the configured base path", async () => {
		for (const path of pagePaths) {
			const root = await readPage(path);
			const values = [
				...root
					.querySelectorAll("a[href]")
					.map((link) => link.getAttribute("href")),
				...root
					.querySelectorAll("link[href]")
					.map((link) => link.getAttribute("href")),
				...root
					.querySelectorAll("img[src]")
					.map((image) => image.getAttribute("src")),
				...root
					.querySelectorAll("script[src]")
					.map((script) => script.getAttribute("src")),
			].filter((value): value is string => Boolean(value));

			for (const value of values) {
				if (!value.startsWith("/") || value.startsWith("//")) continue;

				expect(value.startsWith(base), `${path}: ${value}`).toBe(true);
			}
		}
	});

	it("emits canonical and Open Graph URLs inside the base path", async () => {
		const root = await readPage("products/index.html");
		const canonical = root
			.querySelector('link[rel="canonical"]')
			?.getAttribute("href");
		const ogUrl = root
			.querySelector('meta[property="og:url"]')
			?.getAttribute("content");

		expect(canonical).toBe(`${siteOrigin}/brigadelirio/products/`);
		expect(ogUrl).toBe(canonical);
	});

	it("keeps every referenced local asset inside the build", async () => {
		const root = await readPage("index.html");
		const assetUrls = [
			...root
				.querySelectorAll("link[href]")
				.map((link) => link.getAttribute("href")),
			...root
				.querySelectorAll("script[src]")
				.map((script) => script.getAttribute("src")),
		].filter(
			(value): value is string =>
				typeof value === "string" &&
				value.startsWith(base) &&
				value.includes("_astro/"),
		);

		expect(assetUrls.length).toBeGreaterThan(0);

		for (const assetUrl of assetUrls) {
			const relativePath = assetUrl.slice(base.length);
			await expect(
				access(resolve(dist, relativePath)),
				assetUrl,
			).resolves.toBeUndefined();
		}
	});

	it("sends the /home redirect to the base root", async () => {
		const root = await readPage("home/index.html");
		const refresh = root
			.querySelectorAll("meta")
			.find((meta) => meta.getAttribute("http-equiv") === "refresh");

		expect(normalize(refresh?.getAttribute("content"))).toContain(
			`url=${base}`,
		);
	});
});
