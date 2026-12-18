import { AxeBuilder } from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { catalogProduct } from "./fixtures";
import { gotoHydrated } from "./helpers";

const pages = [
	{ path: "/", name: "home" },
	{ path: "/cart", name: "cart" },
	{ path: "/products", name: "catalog" },
	{
		path: `/products/${catalogProduct.slug}`,
		name: "product detail",
	},
	{
		path: `/products/${catalogProduct.slug}/order`,
		name: "order",
	},
];

test.describe("Accessibility", () => {
	for (const { path, name } of pages) {
		test(`${name} has no serious or critical axe findings`, async ({
			page,
		}) => {
			await gotoHydrated(page, path);

			const results = await new AxeBuilder({ page })
				.withTags(["wcag2a", "wcag21a", "wcag2aa", "wcag21aa"])
				.analyze();

			const blocking = results.violations.filter(
				(violation) =>
					violation.impact === "serious" || violation.impact === "critical",
			);

			expect(
				blocking,
				blocking
					.map(
						(violation) =>
							`${violation.id} (${violation.impact}): ${violation.help}\n${violation.nodes
								.map(
									(node) =>
										`  ${node.target.join(" ")}: ${node.failureSummary}`,
								)
								.join("\n")}`,
					)
					.join("\n\n"),
			).toEqual([]);
		});

		test(`${name} exposes exactly one main landmark`, async ({ page }) => {
			await gotoHydrated(page, path);

			await expect(page.locator("main")).toHaveCount(1);
		});
	}

	test("the order form announces flavor errors", async ({ page }) => {
		await gotoHydrated(page, `/products/${catalogProduct.slug}/order`);

		await expect(page.getByRole("alert")).toHaveCount(0);

		await page.getByRole("button", { name: "Adicionar ao carrinho" }).click();

		const alert = page.getByRole("alert");
		await expect(alert).toBeVisible();
		await expect(alert).toHaveText(
			"Escolha pelo menos um sabor para continuar.",
		);
	});

	test("the active navigation item is exposed to assistive technology", async ({
		page,
		isMobile,
	}) => {
		await gotoHydrated(page, `/products/${catalogProduct.slug}`);

		if (isMobile) {
			await page.getByRole("button", { name: "Abrir menu" }).click();
		}

		await expect(
			page
				.getByRole("navigation", {
					name: isMobile ? "Navegação para celular" : "Navegação principal",
				})
				.getByRole("link", { name: "Produtos" }),
		).toHaveAttribute("aria-current", "page");
	});
});
