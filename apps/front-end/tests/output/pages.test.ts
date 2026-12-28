import { access, readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { parse } from "node-html-parser";
import { beforeAll, describe, expect, it } from "vitest";
import { formatBRLString } from "../../src/components/utils/currency";
import { getProductPricing } from "../../src/components/utils/discount";
import { productFixtures } from "../fixtures/products";
import { siteOrigin } from "../support/site";

const dist = resolve("dist");

const readPage = async (path: string) =>
	parse(await readFile(resolve(dist, path), "utf8"));

const normalize = (value: string | undefined): string =>
	(value ?? "")
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const getMeta = (root: ReturnType<typeof parse>, selector: string) =>
	normalize(root.querySelector(selector)?.getAttribute("content") ?? undefined);

const availableProducts = productFixtures.filter(
	(product) => product.availableForInquiry,
);
const unavailableProducts = productFixtures.filter(
	(product) => !product.availableForInquiry,
);

if (availableProducts.length === 0 || unavailableProducts.length === 0) {
	throw new Error(
		"The fixture catalog must include both available and unavailable products.",
	);
}

const pagePaths = [
	"index.html",
	"cart/index.html",
	"products/index.html",
	"404.html",
	...productFixtures.map((product) => `products/${product.slug}/index.html`),
	...availableProducts.map(
		(product) => `products/${product.slug}/order/index.html`,
	),
];

const canonicalFor = (path: string) =>
	`${siteOrigin}/${path.replace(/index\.html$/, "").replace(/\.html$/, "/")}`;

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
			expect(text, product.name).toContain(
				normalize(formatBRLString(product.price)),
			);
		}
	});

	it("shows original, discounted, and discount label on promotional products", async () => {
		const catalog = await readPage("products/index.html");
		const cards = catalog.querySelectorAll("article");
		const discountedProducts = productFixtures.filter(
			(product) =>
				getProductPricing(
					product.price,
					product.discountType,
					product.discountValue,
				).hasDiscount,
		);

		expect(discountedProducts.length).toBeGreaterThan(0);

		for (const product of discountedProducts) {
			const pricing = getProductPricing(
				product.price,
				product.discountType,
				product.discountValue,
			);

			if (
				pricing.finalPrice === null ||
				pricing.originalPrice === null ||
				pricing.discount === null
			) {
				throw new Error(`Expected a complete discount for ${product.slug}.`);
			}

			const card = cards.find(
				(article) =>
					normalize(article.querySelector("h3")?.text) === product.name,
			);
			expect(card, product.slug).toBeDefined();

			const cardText = normalize(card?.text);

			expect(cardText, product.slug).toContain(
				normalize(formatBRLString(pricing.finalPrice)),
			);
			expect(cardText, product.slug).toContain(
				normalize(formatBRLString(pricing.originalPrice)),
			);
			expect(cardText, product.slug).toContain(
				normalize(pricing.discount.label),
			);
			expect(card?.querySelector("del"), product.slug).not.toBeNull();

			const detail = await readPage(`products/${product.slug}/index.html`);
			const detailText = normalize(detail.text);

			expect(detailText, product.slug).toContain(
				normalize(formatBRLString(pricing.finalPrice)),
			);
			expect(detailText, product.slug).toContain("A partir de");
			expect(detailText, product.slug).toContain(
				normalize(formatBRLString(pricing.originalPrice)),
			);
			expect(detailText, product.slug).toContain(
				normalize(pricing.discount.label),
			);
			expect(detail.querySelector("del"), product.slug).not.toBeNull();

			if (!product.availableForInquiry) {
				continue;
			}

			const order = await readPage(`products/${product.slug}/order/index.html`);
			const orderText = normalize(order.text);

			expect(orderText, product.slug).toContain(
				normalize(formatBRLString(pricing.finalPrice)),
			);
			expect(orderText, product.slug).toContain("por unidade!");
			expect(orderText, product.slug).toContain(
				normalize(pricing.discount.label),
			);
			expect(order.querySelector("del"), product.slug).not.toBeNull();
		}
	});

	it("keeps regular pricing only for products without a promotion", async () => {
		const catalog = await readPage("products/index.html");
		const cards = catalog.querySelectorAll("article");

		for (const product of productFixtures) {
			const pricing = getProductPricing(
				product.price,
				product.discountType,
				product.discountValue,
			);

			if (pricing.hasDiscount) {
				continue;
			}

			const card = cards.find(
				(article) =>
					normalize(article.querySelector("h3")?.text) === product.name,
			);

			expect(card, product.slug).toBeDefined();
			expect(card?.querySelector("del"), product.slug).toBeNull();
			expect(normalize(card?.text), product.slug).not.toContain("de desconto");
		}
	});

	it("renders every product detail page and every available order page", async () => {
		for (const product of productFixtures) {
			const detail = await readPage(`products/${product.slug}/index.html`);
			const pricing = getProductPricing(
				product.price,
				product.discountType,
				product.discountValue,
			);
			const finalPrice = pricing.finalPrice ?? product.price;

			expect(normalize(detail.querySelector("h1")?.text)).toBe(product.name);
			const detailText = normalize(detail.text);
			expect(detailText).toContain(normalize(formatBRLString(finalPrice)));
			expect(detailText).toContain("A partir de");

			const detailLinks = detail
				.querySelectorAll("a")
				.map((link) => link.getAttribute("href"))
				.filter(Boolean);

			if (!product.availableForInquiry) {
				expect(detailLinks, product.slug).not.toContain(
					`/products/${product.slug}/order`,
				);
				continue;
			}

			expect(detailLinks, product.slug).toContain(
				`/products/${product.slug}/order`,
			);

			const order = await readPage(`products/${product.slug}/order/index.html`);

			expect(normalize(order.querySelector("h1")?.text)).toBe(product.name);
			expect(
				order.querySelectorAll('input[type="checkbox"]'),
				product.slug,
			).toHaveLength(product.flavors.length);
			expect(normalize(order.text)).toContain(
				normalize(formatBRLString(finalPrice)),
			);
			expect(normalize(order.text)).toContain("por unidade!");
		}
	});

	it("shows each product's availability status on the catalog", async () => {
		const root = await readPage("products/index.html");
		const cards = root.querySelectorAll("article");

		for (const product of productFixtures) {
			const card = cards.find(
				(article) =>
					normalize(article.querySelector("h3")?.text) === product.name,
			);

			expect(card, product.slug).toBeDefined();
			expect(normalize(card?.text), product.slug).toContain(
				product.availableForInquiry ? "Disponível" : "Indisponível",
			);
		}
	});

	it("shows the availability status on every product detail page", async () => {
		for (const product of productFixtures) {
			const detail = await readPage(`products/${product.slug}/index.html`);

			expect(normalize(detail.text), product.slug).toContain(
				product.availableForInquiry ? "Disponível" : "Indisponível",
			);
		}
	});

	it("explains that unavailable products cannot be ordered yet", async () => {
		for (const product of unavailableProducts) {
			const detail = await readPage(`products/${product.slug}/index.html`);

			expect(normalize(detail.text), product.slug).toContain(
				"Este produto está indisponível no momento.",
			);
		}
	});

	it("renders the order page with one submit action and no second main", async () => {
		const root = await readPage(
			"products/brigadeiros-classicos/order/index.html",
		);

		expect(root.querySelectorAll("main")).toHaveLength(1);
		expect(normalize(root.text)).toContain("Adicionar ao carrinho");
	});

	it("renders the cart page with the empty state and a product link", async () => {
		const root = await readPage("cart/index.html");

		expect(root.querySelectorAll("main")).toHaveLength(1);
		expect(normalize(root.querySelector("h1")?.text)).toBe(
			"Seu carrinho está vazio",
		);
		expect(
			root
				.querySelectorAll("a")
				.map((link) => link.getAttribute("href"))
				.filter(Boolean),
		).toContain("/products");
	});

	it("keeps the /home redirect pointing at the site root", async () => {
		const root = await readPage("home/index.html");
		const refresh = root
			.querySelectorAll("meta")
			.find((meta) => meta.getAttribute("http-equiv") === "refresh");

		expect(refresh?.getAttribute("content")).toContain("url=/");
	});

	it("renders BreadcrumbList schema on every page", async () => {
		for (const path of pagePaths) {
			const root = await readPage(path);
			const breadcrumbScripts = root.querySelectorAll(
				'script[type="application/ld+json"]',
			);
			const hasBreadcrumb = Array.from(breadcrumbScripts).some((script) => {
				try {
					const data = JSON.parse(script.textContent ?? "");
					return data["@type"] === "BreadcrumbList";
				} catch {
					return false;
				}
			});

			expect(hasBreadcrumb, path).toBe(true);
		}
	});

	it("uses dynamic product names (not raw slugs) in breadcrumb schema", async () => {
		for (const product of productFixtures) {
			const detail = await readPage(`products/${product.slug}/index.html`);
			const scripts = detail.querySelectorAll(
				'script[type="application/ld+json"]',
			);
			const breadcrumb = Array.from(scripts).find((script) => {
				try {
					const data = JSON.parse(script.textContent ?? "");
					return data["@type"] === "BreadcrumbList";
				} catch {
					return false;
				}
			});

			expect(breadcrumb, product.slug).toBeDefined();
			const breadcrumbData = JSON.parse(breadcrumb?.textContent ?? "{}");
			const items = breadcrumbData.itemListElement ?? [];
			const productItem = items.find(
				(item: { name: string }) => item.name === product.name,
			);

			expect(productItem, product.slug).toBeDefined();
			// Should not be the raw slug
			expect(productItem?.name, product.slug).not.toBe(product.slug);
		}
	});

	it("includes Fazer Pedido step in breadcrumb on order pages", async () => {
		for (const product of availableProducts) {
			const order = await readPage(`products/${product.slug}/order/index.html`);
			const scripts = order.querySelectorAll(
				'script[type="application/ld+json"]',
			);
			const breadcrumb = Array.from(scripts).find((script) => {
				try {
					const data = JSON.parse(script.textContent ?? "");
					return data["@type"] === "BreadcrumbList";
				} catch {
					return false;
				}
			});

			expect(breadcrumb, product.slug).toBeDefined();
			const breadcrumbData = JSON.parse(breadcrumb?.textContent ?? "{}");
			const items = breadcrumbData.itemListElement ?? [];
			const names = items.map((item: { name: string }) => item.name);

			expect(names, product.slug).toContain("Fazer Pedido");
		}
	});
});
