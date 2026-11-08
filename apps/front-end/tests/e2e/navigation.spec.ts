import { expect, test } from "@playwright/test";
import { catalogProduct } from "./fixtures";
import { gotoHydrated, tabTo } from "./helpers";

async function openNavigation(
	page: import("@playwright/test").Page,
	isMobile: boolean,
) {
	if (!isMobile) {
		return page.getByRole("navigation", { name: "Navegação principal" });
	}

	await page.getByRole("button", { name: "Abrir menu" }).click();
	return page.getByRole("navigation", { name: "Navegação para celular" });
}

test.describe("Navigation", () => {
	test("/home redirects to the site root", async ({ page }) => {
		await gotoHydrated(page, "/home");

		await expect(page).toHaveURL(/\/$/);
		await expect(
			page.getByRole("heading", { name: /pequenos doces/i }),
		).toBeVisible();
	});

	test("main navigation marks the current section with aria-current", async ({
		page,
		isMobile,
	}) => {
		await gotoHydrated(page, `/products/${catalogProduct.slug}`);

		const mainNav = await openNavigation(page, isMobile);
		await expect(
			mainNav.getByRole("link", { name: "Produtos" }),
		).toHaveAttribute("aria-current", "page");
		await expect(
			mainNav.getByRole("link", { name: "Início" }),
		).not.toHaveAttribute("aria-current", "page");
	});

	test("keyboard-only journey reaches the order form with visible focus", async ({
		page,
	}) => {
		await gotoHydrated(page, "/");

		await tabTo(page, "link", /ver todos os produtos/i);
		await expect(page.locator(":focus")).toBeVisible();
		const outlineWidth = await page
			.locator(":focus")
			.evaluate((element) => getComputedStyle(element).outlineWidth);
		expect(outlineWidth).not.toBe("0px");

		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(/\/products$/);
		await expect(
			page.getByRole("heading", { name: "Doces para todos os delírios" }),
		).toBeVisible();

		await tabTo(page, "link", /ver detalhes de/i);
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(
			new RegExp(`/products/${catalogProduct.slug}$`),
		);

		await tabTo(page, "link", /personalizar pedido/i);
		await page.keyboard.press("Enter");
		await expect(page).toHaveURL(
			new RegExp(`/products/${catalogProduct.slug}/order$`),
		);

		const flavor = page.getByRole("checkbox").first();
		await flavor.focus();
		await page.keyboard.press("Space");
		await expect(flavor).toBeChecked();
	});

	test("mobile menu toggles ARIA state and closes after navigation", async ({
		page,
		isMobile,
	}) => {
		test.skip(
			!isMobile,
			"The mobile menu is only interactive below the md breakpoint.",
		);

		await gotoHydrated(page, "/");

		const menuButton = page.getByRole("button", { name: "Abrir menu" });
		await expect(menuButton).toHaveAttribute("aria-expanded", "false");

		await menuButton.click();
		await expect(
			page.getByRole("button", { name: "Fechar menu" }),
		).toHaveAttribute("aria-expanded", "true");
		await expect(
			page.getByRole("navigation", { name: "Navegação para celular" }),
		).toBeVisible();

		await page
			.getByRole("navigation", { name: "Navegação para celular" })
			.getByRole("link", { name: "Produtos", exact: true })
			.click();
		await expect(page).toHaveURL(/\/products$/);
		await expect(
			page.getByRole("button", { name: "Abrir menu" }),
		).toHaveAttribute("aria-expanded", "false");
	});

	test("footer shows the current year", async ({ page }) => {
		await gotoHydrated(page, "/");

		await expect(
			page.getByText(new RegExp(`© ${new Date().getFullYear()} Brigadelirio`)),
		).toBeVisible();
	});
});

test.describe("Reduced motion", () => {
	test.use({ reducedMotion: "reduce" });

	test("disables smooth scrolling and finishes same-page navigation immediately", async ({
		page,
		isMobile,
	}) => {
		await gotoHydrated(page, "/");

		const scrollBehavior = await page.evaluate(
			() => getComputedStyle(document.documentElement).scrollBehavior,
		);
		expect(scrollBehavior).toBe("auto");

		const mainNav = await openNavigation(page, isMobile);
		await mainNav.getByRole("link", { name: "Destaques" }).click();

		// Same-page navigation scrolls without changing the URL.
		await expect(page).toHaveURL(/\/$/);
		await expect(page.locator("#featured")).toBeInViewport();
	});
});
