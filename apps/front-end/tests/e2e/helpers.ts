import { expect, type Page, type Route } from "@playwright/test";

const BLOCKED_HOSTS = [
	"res.cloudinary.com",
	"cdn.sanity.io",
	"fonts.googleapis.com",
	"fonts.gstatic.com",
];

/**
 * Keeps the smoke suite deterministic and offline. Product images, the
 * portrait used on the home page, and the font stylesheet are all hosted
 * externally; the tests assert markup and behavior, not remote assets.
 */
export async function blockExternalHosts(page: Page): Promise<void> {
	await page.route(
		(url) => BLOCKED_HOSTS.includes(url.hostname),
		async (route: Route) => {
			await route.abort();
		},
	);
}

export type WhatsAppInquiry = {
	/** The complete URL captured from the navigation request, once submitted. */
	url: string | undefined;
	/** Decoded text query parameter, or undefined before submission. */
	message: string | undefined;
};

/**
 * Intercepts WhatsApp navigation so no real message can be sent. The route is
 * fulfilled with a local placeholder document; the captured request URL is the
 * assertion target.
 */
export async function interceptWhatsApp(page: Page): Promise<WhatsAppInquiry> {
	const inquiry: WhatsAppInquiry = { url: undefined, message: undefined };

	await page.route(
		(url) => url.hostname === "wa.me",
		async (route: Route) => {
			inquiry.url = route.request().url();
			inquiry.message = new URL(inquiry.url).searchParams.get("text") ?? "";

			await route.fulfill({
				status: 200,
				contentType: "text/html",
				body: '<!doctype html><html lang="pt-BR"><body><h1>WhatsApp interceptado</h1></body></html>',
			});
		},
	);

	return inquiry;
}

/** Waits until the client-side island is hydrated and responsive. */
export async function gotoHydrated(page: Page, path: string): Promise<void> {
	await blockExternalHosts(page);
	await page.goto(path, { waitUntil: "networkidle" });
}

/** Tabs until the focused element matches the supplied accessible name. */
export async function tabTo(
	page: Page,
	role: "link" | "button",
	name: RegExp,
	maxTabs = 20,
): Promise<void> {
	// A completed navigation drops focus back to the body. Start from a known
	// state so the first Tab always lands on the first focusable element.
	await page.evaluate(() => {
		if (document.activeElement instanceof HTMLElement) {
			document.activeElement.blur();
		}
	});

	const expectedTag = role === "link" ? "A" : "BUTTON";

	for (let index = 0; index < maxTabs; index++) {
		await page.keyboard.press("Tab");

		const focused = await page.evaluate(() => {
			const element = document.activeElement as HTMLElement | null;
			if (!element || element === document.body) {
				return null;
			}
			return {
				tagName: element.tagName,
				accessibleName:
					element.getAttribute("aria-label") ?? element.textContent ?? "",
			};
		});

		if (focused?.tagName === expectedTag && name.test(focused.accessibleName)) {
			return;
		}
	}

	throw new Error(`Could not reach a ${role} named ${name} with the keyboard.`);
}

export function expectNoPageErrors(page: Page): string[] {
	const errors: string[] = [];
	page.on("pageerror", (error) => {
		errors.push(error.message);
	});
	return errors;
}

export async function expectNoCustomerStorage(page: Page): Promise<void> {
	const storage = await page.evaluate(() => ({
		localStorage: Object.keys(localStorage),
		sessionStorage: Object.keys(sessionStorage),
		cookies: document.cookie,
	}));

	expect(storage.localStorage).toEqual([]);
	expect(storage.sessionStorage).toEqual([]);
	expect(storage.cookies).toBe("");
}
