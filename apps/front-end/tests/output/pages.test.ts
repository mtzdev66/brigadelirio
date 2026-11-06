import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "node-html-parser";
import { beforeAll, describe, expect, it } from "vitest";
import { productFixtures } from "../fixtures/products";

const dist = resolve("dist");

const readPage = async (path: string) =>
	parse(await readFile(resolve(dist, path), "utf8"));

const normalize = (value: string | undefined): string =>
	(value ?? "")
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const pagePaths = [
	"index.html",
	"products/index.html",
	"products/brigadeiros-classicos/index.html",
	"products/brigadeiros-classicos/order/index.html",
] as const;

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
	it("renders a unique, descriptive title on every page", async () => {
		const titles = await Promise.all(
			pagePaths.map(async (path) => {
				const root = await readPage(path);
				return normalize(root.querySelector("title")?.text);
			}),
		);

		expect(titles).toEqual([
			"Brigadelirios | Brigadeiros artesanais",
			"Produtos | Brigadelirios",
			"Brigadeiros clássicos | Brigadelirios",
			"Pedido: Brigadeiros clássicos | Brigadelirios",
		]);
		expect(new Set(titles).size).toBe(titles.length);
	});

	it("renders exactly one main landmark per page", async () => {
		for (const path of pagePaths) {
			const root = await readPage(path);
			expect(root.querySelectorAll("main"), path).toHaveLength(1);
		}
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

		expect(text).toContain("R$ 36,00");
		expect(text).toContain("R$ 55,50");
		expect(text).toContain("R$ 12,90");
		expect(text).not.toMatch(/R\$\s36(?!,)/);
	});

	it("renders the product detail content and order link", async () => {
		const root = await readPage("products/brigadeiros-classicos/index.html");
		const text = normalize(root.text);

		expect(normalize(root.querySelector("h1")?.text)).toBe(
			"Brigadeiros clássicos",
		);
		expect(text).toContain("A partir de R$ 36,00");
		expect(text).toContain("Chocolate ao leite");
		expect(
			root
				.querySelectorAll("a")
				.map((link) => link.getAttribute("href"))
				.filter(Boolean),
		).toContain("/products/brigadeiros-classicos/order");
	});

	it("still builds a detail page for a product without flavors", async () => {
		const root = await readPage("products/docinhos-para-festa/index.html");

		expect(normalize(root.querySelector("h1")?.text)).toBe(
			"Docinhos para festa",
		);
	});

	it("renders the order page with one submit action and no second main", async () => {
		const root = await readPage(
			"products/brigadeiros-classicos/order/index.html",
		);
		const checkboxes = root.querySelectorAll('input[type="checkbox"]');

		expect(checkboxes).toHaveLength(4);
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
