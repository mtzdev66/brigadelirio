import { expect, test } from "@playwright/test";
import { formatBRLString } from "../../src/components/utils/currency";
import { getProductPricing } from "../../src/components/utils/discount";
import {
	catalogProduct,
	discountedProduct,
	fixedDiscountProduct,
	productNames,
	products,
} from "./fixtures";
import { gotoHydrated } from "./helpers";

const normalize = (value: string): string =>
	value
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

test.describe("Catalog and product rendering", () => {
	test("home shows only the first three catalog products as featured", async ({
		page,
	}) => {
		await gotoHydrated(page, "/");

		await expect(
			page.getByRole("heading", { name: /pequenos doces/i }),
		).toBeVisible();
		await expect(page.locator("#featured article h3")).toHaveText(
			productNames.slice(0, 3),
		);
		await expect(
			page.getByRole("link", { name: /ver todos os produtos/i }),
		).toBeVisible();
	});

	test("catalog lists every product in manual order", async ({ page }) => {
		await gotoHydrated(page, "/products");

		await expect(
			page.getByRole("heading", { name: "Doces para todos os delírios" }),
		).toBeVisible();
		await expect(page.locator("article h3")).toHaveText(productNames);

		for (const product of products) {
			await expect(
				page.getByRole("link", {
					name: `Ver detalhes de ${product.name}`,
					exact: true,
				}),
			).toHaveAttribute("href", `/products/${product.slug}`);
		}
	});

	test("catalog and product detail show the same formatted price", async ({
		page,
	}) => {
		await gotoHydrated(page, "/products");

		await expect(
			page
				.locator("article", { hasText: catalogProduct.name })
				.getByText(normalize(formatBRLString(catalogProduct.price))),
		).toBeVisible();

		await page
			.getByRole("link", {
				name: new RegExp(`Ver detalhes de ${catalogProduct.name}`),
			})
			.click();

		await expect(page).toHaveURL(
			new RegExp(`/products/${catalogProduct.slug}$`),
		);
		await expect(
			page.getByRole("heading", { level: 1, name: catalogProduct.name }),
		).toBeVisible();
		await expect(
			page.getByText(
				normalize(`A partir de ${formatBRLString(catalogProduct.price)}`),
			),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: /personalizar pedido/i }),
		).toHaveAttribute("href", `/products/${catalogProduct.slug}/order`);
	});

	test("every product slug renders its detail page and available products render an order page", async ({
		page,
	}) => {
		for (const product of products) {
			await gotoHydrated(page, `/products/${product.slug}`);

			await expect(
				page.getByRole("heading", { level: 1, name: product.name }),
			).toBeVisible();
			await expect(
				page.getByRole("heading", { name: "Sabores disponíveis" }),
			).toBeVisible();

			for (const flavor of product.flavors) {
				await expect(page.getByText(flavor, { exact: true })).toBeVisible();
			}

			if (!product.availableForInquiry) {
				await expect(
					page.getByRole("link", { name: /personalizar pedido/i }),
				).toHaveCount(0);
				await expect(
					page.getByText(/este produto está indisponível no momento/i),
				).toBeVisible();
				continue;
			}

			await gotoHydrated(page, `/products/${product.slug}/order`);

			await expect(
				page.getByRole("heading", { level: 1, name: product.name }),
			).toBeVisible();
			await expect(page.locator('input[name="sabores"]')).toHaveCount(
				product.flavors.length,
			);
		}
	});

	test("catalog and detail pages show each product's availability status", async ({
		page,
	}) => {
		await gotoHydrated(page, "/products");

		for (const product of products) {
			const label = product.availableForInquiry ? "Disponível" : "Indisponível";
			const card = page.locator("article").filter({
				has: page.locator(`a[href$="/${product.slug}"]`),
			});
			await expect(card.getByText(label, { exact: true })).toBeVisible();
		}

		for (const product of products) {
			const label = product.availableForInquiry ? "Disponível" : "Indisponível";

			await gotoHydrated(page, `/products/${product.slug}`);

			await expect(page.getByText(label, { exact: true })).toBeVisible();
		}
	});

	test("product detail keeps optional badges optional", async ({ page }) => {
		const productWithBadge = products.find((product) => product.badge);

		await gotoHydrated(page, `/products/${catalogProduct.slug}`);

		if (productWithBadge) {
			await expect(
				page.getByText(productWithBadge.badge as string, { exact: true }),
			).toBeVisible();
		}

		const productWithoutBadge = products.find((product) => !product.badge);
		if (productWithoutBadge) {
			await gotoHydrated(page, `/products/${productWithoutBadge.slug}`);
			await expect(
				page.getByText(catalogProduct.badge as string, { exact: true }),
			).toHaveCount(0);
		}
	});

	test("promotional products show original, discounted, and discount label", async ({
		page,
	}) => {
		const promotionalProducts = [
			discountedProduct,
			fixedDiscountProduct,
		].filter((product): product is NonNullable<typeof discountedProduct> =>
			Boolean(product),
		);

		expect(promotionalProducts.length).toBeGreaterThan(0);

		for (const product of promotionalProducts) {
			const pricing = getProductPricing(
				product.price,
				product.discountType,
				product.discountValue,
			);

			if (
				!pricing.hasDiscount ||
				pricing.discount === null ||
				pricing.finalPrice === null ||
				pricing.originalPrice === null
			) {
				throw new Error(`Expected a complete discount for ${product.slug}.`);
			}

			await gotoHydrated(page, "/products");

			const card = page.locator("article", { hasText: product.name });

			await expect(card).toContainText(
				normalize(formatBRLString(pricing.finalPrice)),
			);
			await expect(card.locator("del")).toContainText(
				normalize(formatBRLString(pricing.originalPrice)),
			);
			await expect(card.getByText(pricing.discount.label)).toBeVisible();

			await gotoHydrated(page, `/products/${product.slug}`);

			await expect(page.locator("del")).toContainText(
				normalize(formatBRLString(pricing.originalPrice)),
			);
			await expect(page.getByText(pricing.discount.label)).toBeVisible();
			await expect(
				page.getByText(normalize(formatBRLString(pricing.finalPrice))),
			).toBeVisible();
		}
	});

	test("products without promotions keep the regular price only", async ({
		page,
	}) => {
		await gotoHydrated(page, `/products/${catalogProduct.slug}`);

		await expect(page.locator("del")).toHaveCount(0);
		await expect(page.getByText(/de desconto/)).toHaveCount(0);
	});
});
