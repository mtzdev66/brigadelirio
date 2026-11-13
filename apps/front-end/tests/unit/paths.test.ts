import { afterEach, describe, expect, it, vi } from "vitest";
import { withBase } from "../../src/utils/paths";

afterEach(() => {
	vi.unstubAllEnvs();
});

describe("withBase", () => {
	it("keeps root-relative paths unchanged at the domain root", () => {
		vi.stubEnv("BASE_URL", "/");

		expect(withBase("/")).toBe("/");
		expect(withBase("/products")).toBe("/products");
		expect(withBase("/products/caixa-afeto/order")).toBe(
			"/products/caixa-afeto/order",
		);
	});

	it("prefixes paths for a Cloudflare Pages base path", () => {
		vi.stubEnv("BASE_URL", "/brigadelirio/");

		expect(withBase("/")).toBe("/brigadelirio/");
		expect(withBase("/products")).toBe("/brigadelirio/products");
		expect(withBase("products")).toBe("/brigadelirio/products");
		expect(withBase("/favicon.svg")).toBe("/brigadelirio/favicon.svg");
	});

	it("normalizes a base path without a trailing slash", () => {
		vi.stubEnv("BASE_URL", "/brigadelirio");

		expect(withBase("/products")).toBe("/brigadelirio/products");
	});

	it("leaves absolute and protocol-relative URLs untouched", () => {
		vi.stubEnv("BASE_URL", "/brigadelirio/");

		expect(withBase("https://wa.me/5511999999999")).toBe(
			"https://wa.me/5511999999999",
		);
		expect(withBase("//cdn.example.com/image.jpg")).toBe(
			"//cdn.example.com/image.jpg",
		);
	});
});
