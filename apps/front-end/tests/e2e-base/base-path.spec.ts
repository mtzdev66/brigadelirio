import { expect, test } from "@playwright/test";
import { catalogProduct } from "../e2e/fixtures";
import { gotoHydrated, interceptWhatsApp } from "../e2e/helpers";

const BASE = "/brigadelirio";

test.describe("GitHub Pages base path", () => {
	test("serves the home page and keeps internal links inside the base", async ({
		page,
	}) => {
		await gotoHydrated(page, `${BASE}/`);

		await expect(
			page.getByRole("heading", { name: /pequenos doces/i }),
		).toBeVisible();

		const internalLinks = await page
			.locator('a[href^="/"]')
			.evaluateAll((links) => links.map((link) => link.getAttribute("href")));

		expect(internalLinks.length).toBeGreaterThan(0);
		for (const href of internalLinks) {
			expect(href?.startsWith(`${BASE}/`), href ?? "").toBe(true);
		}
	});

	test("/home redirects to the base root, not the domain root", async ({
		page,
	}) => {
		await gotoHydrated(page, `${BASE}/home`);

		await expect(page).toHaveURL(new RegExp(`${BASE}/$`));
		await expect(
			page.getByRole("heading", { name: /pequenos doces/i }),
		).toBeVisible();
	});

	test("catalog → detail → order journey works under the base path", async ({
		page,
	}) => {
		await gotoHydrated(page, `${BASE}/products`);

		await expect(
			page.getByRole("heading", { name: "Doces para todos os delírios" }),
		).toBeVisible();

		await page
			.getByRole("link", { name: `Ver detalhes de ${catalogProduct.name}` })
			.click();
		await expect(page).toHaveURL(
			new RegExp(`${BASE}/products/${catalogProduct.slug}$`),
		);

		await page.getByRole("link", { name: /personalizar pedido/i }).click();
		await expect(page).toHaveURL(
			new RegExp(`${BASE}/products/${catalogProduct.slug}/order$`),
		);
		// The order form is a client island; wait for hydration before interacting.
		await page.waitForLoadState("networkidle");

		const inquiry = await interceptWhatsApp(page);
		await page.getByRole("checkbox", { name: "Beijinho" }).click();
		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

		await page.getByRole("button", { name: /Carrinho \(1\)/ }).click();
		await expect(
			page.getByRole("heading", { name: "Seu carrinho" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { level: 3, name: catalogProduct.name }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { name: "Seu carrinho está vazio" }),
		).toHaveCount(0);

		await page.getByRole("button", { name: "Finalizar pedido" }).click();

		await expect.poll(() => inquiry.url).toBeTruthy();
		expect(inquiry.url).toContain("https://wa.me/5511999999999");
	});
});
