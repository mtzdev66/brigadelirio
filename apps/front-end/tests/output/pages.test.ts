import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "node-html-parser";
import { beforeAll, describe, expect, it } from "vitest";
import { formatBRL } from "../../src/components/utils/currency";
import { productFixtures } from "../fixtures/products";

const dist = resolve("dist");
const siteOrigin = "https://www.brigadelirio.com";

const readPage = async (path: string) =>
	parse(await readFile(resolve(dist, path), "utf8"));

const normalize = (value: string | undefined): string =>
	(value ?? "")
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const getMeta = (root: ReturnType<typeof parse>, selector: string) =>
	normalize(root.querySelector(selector)?.getAttribute("content") ?? undefined);

const pagePaths = [
	"index.html",
	"products/index.html",
	...productFixtures.flatMap((product) => [
		`products/${product.slug}/index.html`,
		`products/${product.slug}/order/index.html`,
	]),
];

const canonicalFor = (path: string) =>
	`${siteOrigin}/${path.replace(/index\.html$/, "")}`;

beforeAll(async () => {
	try {
		await access(resolve(dist, "index.html"));
	} catch {
		throw new Error(
			"The static output is missing. Run `pnpm build:test` before the output tests.",
		);
	}
});

describe("generated pages", () => {
	it("renders unique, complete metadata on every page", async () => {
		const titles: string[] = [];
		const descriptions: string[] = [];

		for (const path of pagePaths) {
			const root = await readPage(path);
			const title = normalize(root.querySelector("title")?.text);
			const description = getMeta(root, 'meta[name="description"]');
			const canonical = root
				.querySelector('link[rel="canonical"]')
				?.getAttribute("href");

			expect(title, path).not.toBe("");
			expect(description, path).not.toBe("");
			expect(canonical, path).toBe(canonicalFor(path));
			expect(getMeta(root, 'meta[property="og:title"]'), path).toBe(title);
			expect(getMeta(root, 'meta[property="og:description"]'), path).toBe(
				description,
			);
			expect(getMeta(root, 'meta[property="og:url"]'), path).toBe(canonical);

			titles.push(title);
			descriptions.push(description);
		}

		expect(new Set(titles).size).toBe(titles.length);
		expect(new Set(descriptions).size).toBe(descriptions.length);
	});

	it("renders exactly one main landmark per page", async () => {
		for (const path of pagePaths) {
			const root = await readPage(path);
			expect(root.querySelectorAll("main"), path).toHaveLength(1);
		}
	});

	it("lists the catalog in manual order", async () => {
		const root = await readPage("products/index.html");
		const renderedNames = root
			.querySelectorAll("article h3")
			.map((heading) => normalize(heading.text));
		const expectedNames = [...productFixtures]
			.sort(
				(a, b) =>
					(a.order ?? Number.POSITIVE_INFINITY) -
					(b.order ?? Number.POSITIVE_INFINITY),
			)
			.map((product) => normalize(product.name));

		expect(renderedNames).toEqual(expectedNames);
	});

	it("lists every published product with a detail link", async () => {
		const root = await readPage("products/index.html");
		const text = normalize(root.text);

		for (const product of productFixtures) {
			expect(text, product.name).toContain(product.name);
			expect(
				root
					.querySelectorAll("a")
					.map((link) => link.getAttribute("href"))
					.filter(Boolean),
				product.slug,
			).toContain(`/products/${product.slug}`);
		}
	});

	it("formats catalog prices consistently as BRL", async () => {
		const root = await readPage("products/index.html");
		const text = normalize(root.text);

		for (const product of productFixtures) {
			expect(text, product.name).toContain(normalize(formatBRL(product.price)));
		}
	});

	it("renders every product detail and order page", async () => {
		for (const product of productFixtures) {
			const detail = await readPage(`products/${product.slug}/index.html`);
			const order = await readPage(`products/${product.slug}/order/index.html`);

			expect(normalize(detail.querySelector("h1")?.text)).toBe(product.name);
			expect(normalize(order.querySelector("h1")?.text)).toBe(product.name);
			expect(
				order.querySelectorAll('input[type="checkbox"]'),
				product.slug,
			).toHaveLength(product.flavors.length);

			expect(normalize(detail.text)).toContain(
				`A partir de ${normalize(formatBRL(product.price))}`,
			);
			expect(normalize(order.text)).toContain(
				`${normalize(formatBRL(product.price))} por unidade!`,
			);
			expect(
				detail
					.querySelectorAll("a")
					.map((link) => link.getAttribute("href"))
					.filter(Boolean),
			).toContain(`/products/${product.slug}/order`);
		}
	});

	it("renders the order page with one submit action and no second main", async () => {
		const root = await readPage(
			"products/brigadeiros-classicos/order/index.html",
		);

		expect(root.querySelectorAll("main")).toHaveLength(1);
		expect(normalize(root.text)).toContain("Adicionar ao pedido");
	});

	it("keeps the /home redirect pointing at the site root", async () => {
		const root = await readPage("home/index.html");
		const refresh = root
			.querySelectorAll("meta")
			.find((meta) => meta.getAttribute("http-equiv") === "refresh");

		expect(refresh?.getAttribute("content")).toContain("url=/");
	});
});
