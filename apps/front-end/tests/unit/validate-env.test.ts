import { describe, expect, it } from "vitest";
import {
	normalizeSellerNumber,
	validateBuildEnv,
} from "../../scripts/env-validation.mjs";

const validEnv = {
	PUBLIC_SITE_URL: "https://www.example.com",
	PUBLIC_SANITY_PROJECT_ID: "project-id",
	PUBLIC_SANITY_DATASET: "production",
	PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER: "+55 (11) 99999-9999",
};

describe("normalizeSellerNumber", () => {
	it("keeps only digits", () => {
		expect(normalizeSellerNumber("+55 (11) 99999-9999")).toBe("5511999999999");
	});

	it("handles an undefined value", () => {
		expect(normalizeSellerNumber(undefined)).toBe("");
	});
});

describe("validateBuildEnv", () => {
	it("accepts a complete build environment", () => {
		expect(validateBuildEnv(validEnv)).toEqual([]);
	});

	it("rejects a missing seller number before the build starts", () => {
		const errors = validateBuildEnv({
			...validEnv,
			PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER: undefined,
		});

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatch(/WHATSAPP_NUMBER/);
	});

	it.each(["", "123", "not-a-phone"])(
		"rejects the seller number %j",
		(sellerNumber) => {
			expect(
				validateBuildEnv({
					...validEnv,
					PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER: sellerNumber,
				}),
			).toHaveLength(1);
		},
	);

	it("rejects a missing Sanity project id", () => {
		const errors = validateBuildEnv({
			...validEnv,
			PUBLIC_SANITY_PROJECT_ID: undefined,
		});

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatch(/PROJECT_ID/);
	});

	it("rejects a missing Sanity dataset", () => {
		const errors = validateBuildEnv({
			...validEnv,
			PUBLIC_SANITY_DATASET: undefined,
		});

		expect(errors).toHaveLength(1);
		expect(errors[0]).toMatch(/DATASET/);
	});

	it.each(["", "www.example.com", "ftp://example.com", "not a url"])(
		"rejects the site URL %j",
		(siteUrl) => {
			const errors = validateBuildEnv({
				...validEnv,
				PUBLIC_SITE_URL: siteUrl,
			});

			expect(errors).toHaveLength(1);
			expect(errors[0]).toMatch(/PUBLIC_SITE_URL/);
		},
	);

	it("reports every missing value at once", () => {
		expect(validateBuildEnv({})).toHaveLength(4);
	});
});
