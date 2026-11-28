import { expect, test } from "@playwright/test";
import { formatBRLString } from "../../src/components/utils/currency";
import { catalogProduct, productWithoutFlavors } from "./fixtures";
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

test.describe("Order inquiry flow", () => {
	test("requires a flavor and clears the error once one is selected", async ({
		page,
	}) => {
		await gotoHydrated(page, orderPath);

		await page.getByRole("button", { name: "Adicionar ao pedido" }).click();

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

	test("opens WhatsApp with the exact encoded inquiry and sends nothing else", async ({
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

		await page.getByRole("button", { name: "Adicionar ao pedido" }).click();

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
				"Entendo que este envio não confirma o pedido nem realiza pagamento. Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
			].join("\n"),
		);
		expect(submittedUrl).not.toContain("wa.me//");
		expect(pageErrors).toEqual([]);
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

	test("blocks submission for a product without flavors instead of sending an empty inquiry", async ({
		page,
	}) => {
		if (!productWithoutFlavors) {
			test.skip(
				true,
				"The fixture catalog must include a product without flavors.",
			);
			return;
		}

		const inquiry = await interceptWhatsApp(page);
		await gotoHydrated(page, `/products/${productWithoutFlavors.slug}/order`);

		await page.getByRole("button", { name: "Adicionar ao pedido" }).click();

		await expect(page.getByRole("alert")).toHaveText(
			"Escolha pelo menos um sabor para continuar.",
		);
		expect(inquiry.url).toBeUndefined();
	});
});
