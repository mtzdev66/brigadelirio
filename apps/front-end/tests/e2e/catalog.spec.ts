import { expect, test } from "@playwright/test";
import { formatBRL } from "../../src/components/utils/currency";
import { catalogProduct, productNames, products } from "./fixtures";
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
				.getByText(normalize(formatBRL(catalogProduct.price))),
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
				normalize(`A partir de ${formatBRL(catalogProduct.price)}`),
			),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: /personalizar pedido/i }),
		).toHaveAttribute("href", `/products/${catalogProduct.slug}/order`);
	});

	test("every product slug renders its detail and order pages", async ({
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

			await gotoHydrated(page, `/products/${product.slug}/order`);

			await expect(
				page.getByRole("heading", { level: 1, name: product.name }),
			).toBeVisible();
			await expect(page.locator('input[name="sabores"]')).toHaveCount(
				product.flavors.length,
			);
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
});
