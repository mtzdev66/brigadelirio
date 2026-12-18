import { expect, type Page, test } from "@playwright/test";
import { formatBRLString } from "../../src/components/utils/currency";
import { catalogProduct, products, productWithoutFlavors } from "./fixtures";
import {
	expectNoCustomerStorage,
	expectNoPageErrors,
	gotoHydrated,
	interceptWhatsApp,
} from "./helpers";

const normalize = (value: string): string =>
	value
		.replace(/\u00a0/g, " ")
		.replace(/\s+/g, " ")
		.trim();

const orderPath = `/products/${catalogProduct.slug}/order`;
const secondProduct = products.find(
	(product) =>
		product.slug !== catalogProduct.slug &&
		product.availableForInquiry &&
		product.flavors.length > 0,
);

if (!secondProduct) {
	throw new Error("The fixture catalog needs a second orderable product.");
}

const openMobileMenuIfNeeded = async (page: Page) => {
	const menuButton = page.getByRole("button", { name: "Abrir menu" });

	if (await menuButton.isVisible()) {
		await menuButton.click();
	}
};

const clickHeaderLink = async (page: Page, name: RegExp) => {
	await openMobileMenuIfNeeded(page);
	await page.getByRole("link", { name }).first().click();
};

test.describe("Order inquiry flow", () => {
	test("requires a flavor and clears the error once one is selected", async ({
		page,
	}) => {
		await gotoHydrated(page, orderPath);

		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

		const alert = page.getByRole("alert");
		await expect(alert).toHaveText(
			"Escolha pelo menos um sabor para continuar.",
		);
		await expect(page).toHaveURL(new RegExp(`${orderPath}$`));

		await page.getByRole("checkbox", { name: "Beijinho" }).click();
		await expect(alert).toHaveCount(0);
	});

	test("keeps the quantity at one and updates the subtotal live", async ({
		page,
	}) => {
		await gotoHydrated(page, orderPath);

		const output = page.locator("output");
		await expect(output).toHaveText("1");
		await expect(
			page.getByRole("button", { name: "Diminuir quantidade" }),
		).toBeDisabled();

		await page.getByRole("button", { name: "Aumentar quantidade" }).click();
		await expect(output).toHaveText("2");
		await expect(
			page.getByRole("button", { name: "Diminuir quantidade" }),
		).toBeEnabled();

		await expect(
			page.getByText(normalize(formatBRLString(catalogProduct.price * 2)), {
				exact: true,
			}),
		).toBeVisible();

		await page.getByRole("button", { name: "Diminuir quantidade" }).click();
		await expect(output).toHaveText("1");
		await expect(
			page.getByRole("button", { name: "Diminuir quantidade" }),
		).toBeDisabled();
	});

	test("adds multiple products and opens WhatsApp with the exact encoded inquiry", async ({
		page,
	}) => {
		const pageErrors = expectNoPageErrors(page);
		const inquiry = await interceptWhatsApp(page);

		await gotoHydrated(page, orderPath);

		await page.getByRole("checkbox", { name: "Beijinho" }).click();
		await page.getByRole("button", { name: "Aumentar quantidade" }).click();
		await page.getByRole("checkbox", { name: "Cajuzinho" }).click();
		await page
			.getByLabel(/observações/i)
			.fill("Sem granulado, por favor.\nEmbalar para presente.");

		await expectNoCustomerStorage(page);

		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();
		await expect(page.getByText("Item adicionado ao carrinho!")).toBeVisible();

		const cartLink = page.getByRole("button", { name: /Carrinho \(2\)/ });
		await expect(cartLink.first()).toBeVisible();

		// Navigate to a second product through in-app links so the in-memory
		// cart survives the client-side transitions.
		await clickHeaderLink(page, /Produtos/);
		await expect(page).toHaveURL(/\/products$/);
		await page
			.getByRole("link", {
				name: `Ver detalhes de ${secondProduct.name}`,
				exact: true,
			})
			.click();
		await expect(page).toHaveURL(
			new RegExp(`/products/${secondProduct.slug}$`),
		);
		await page.getByRole("link", { name: /personalizar pedido/i }).click();
		await expect(page).toHaveURL(
			new RegExp(`/products/${secondProduct.slug}/order$`),
		);

		await page
			.getByRole("checkbox", { name: secondProduct.flavors[0] })
			.click();
		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

		await page.getByRole("button", { name: /Carrinho \(3\)/ }).click();
		await expect(
			page.getByRole("heading", { name: "Seu carrinho" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { level: 3, name: catalogProduct.name }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { level: 3, name: secondProduct.name }),
		).toBeVisible();

		await page
			.getByLabel(/observações para todo o pedido/i)
			.fill("Entregar à tarde.");
		await expectNoCustomerStorage(page);

		await page.getByRole("button", { name: "Finalizar pedido" }).click();

		await expect.poll(() => inquiry.url).toBeTruthy();

		const submittedUrl = inquiry.url;
		if (!submittedUrl) {
			throw new Error("The WhatsApp inquiry URL was not captured.");
		}

		const url = new URL(submittedUrl);
		expect(url.origin).toBe("https://wa.me");
		expect(url.pathname).toBe("/5511999999999");
		expect(url.searchParams.get("text")).toBe(
			[
				"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
				"",
				"*Itens do pedido*",
				`*${catalogProduct.name}*`,
				"   Sabores: Beijinho, Cajuzinho",
				"   Quantidade: 2",
				`   Valor unitário: ${formatBRLString(catalogProduct.price)}`,
				`   Subtotal: ${formatBRLString(catalogProduct.price * 2)}`,
				"   Observações: Sem granulado, por favor.\nEmbalar para presente.",
				"",
				`*${secondProduct.name}*`,
				`   Sabores: ${secondProduct.flavors[0]}`,
				"   Quantidade: 1",
				`   Valor unitário: ${formatBRLString(secondProduct.price)}`,
				`   Subtotal: ${formatBRLString(secondProduct.price)}`,
				"",
				`*Total: ${formatBRLString(catalogProduct.price * 2 + secondProduct.price)}*`,
				"",
				"   Observações: Entregar à tarde.",
				"",
				"Entendo que este envio não confirma o pedido nem realiza pagamento. Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
			].join("\n"),
		);
		expect(submittedUrl).not.toContain("wa.me//");
		expect(pageErrors).toEqual([]);
	});

	test("shows an empty cart before any item is added", async ({ page }) => {
		await gotoHydrated(page, "/cart");

		await expect(
			page.getByRole("heading", { name: "Seu carrinho está vazio" }),
		).toBeVisible();
		await expect(
			page.getByRole("link", { name: "Ver todos os produtos" }),
		).toHaveAttribute("href", "/products");
	});

	test("selects only one flavor while the quantity is one", async ({
		page,
	}) => {
		await gotoHydrated(page, orderPath);

		await page.getByRole("checkbox", { name: "Beijinho" }).click();
		await page.getByRole("checkbox", { name: "Cajuzinho" }).click();

		await expect(
			page.getByRole("checkbox", { name: "Beijinho" }),
		).not.toBeChecked();
		await expect(
			page.getByRole("checkbox", { name: "Cajuzinho" }),
		).toBeChecked();
	});

	test("adds a product without flavors to the cart as-is", async ({ page }) => {
		if (!productWithoutFlavors) {
			test.skip(
				true,
				"The fixture catalog must include a product without flavors.",
			);
			return;
		}

		const inquiry = await interceptWhatsApp(page);
		await gotoHydrated(page, `/products/${productWithoutFlavors.slug}/order`);

		await expect(page.locator('input[name="sabores"]')).toHaveCount(0);

		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

		await expect(page.getByText("Item adicionado ao carrinho!")).toBeVisible();
		expect(inquiry.url).toBeUndefined();

		await page.getByRole("button", { name: /Carrinho \(1\)/ }).click();
		await expect(
			page.getByRole("heading", { name: "Seu carrinho" }),
		).toBeVisible();
		await expect(
			page.getByRole("heading", { level: 3, name: productWithoutFlavors.name }),
		).toBeVisible();
		await expect(page.getByText(/Sabores:/)).toHaveCount(0);
	});
});
