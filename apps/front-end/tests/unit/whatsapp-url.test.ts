import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	createWhatsAppUrl,
	normalizeSellerNumber,
} from "../../src/components/services/whatsapp";

describe("normalizeSellerNumber", () => {
	it("keeps only digits", () => {
		expect(normalizeSellerNumber("+55 (11) 99999-9999")).toBe("5511999999999");
	});

	it("handles an undefined value", () => {
		expect(normalizeSellerNumber(undefined)).toBe("");
	});
});

describe("createWhatsAppUrl", () => {
	it("builds a wa.me link with the encoded message", () => {
		const message = "Olá! Quero *brigadeiros* com acento & vírgula\nNova linha";
		const url = createWhatsAppUrl(message, "+55 (11) 99999-9999");

		expect(url.startsWith("https://wa.me/5511999999999?text=")).toBe(true);

		const parsed = new URL(url);
		expect(parsed.hostname).toBe("wa.me");
		expect(parsed.pathname).toBe("/5511999999999");
		expect(parsed.searchParams.get("text")).toBe(message);
	});

	it("encodes reserved URL characters instead of leaving them raw", () => {
		const message = "50% de açúcar + café #1";
		const url = createWhatsAppUrl(message, "5511999999999");

		expect(url).toContain("%25");
		expect(url).toContain("%2B");
		expect(url).toContain("%23");
		expect(new URL(url).searchParams.get("text")).toBe(message);
	});

	it("rejects a missing number instead of producing wa.me//", () => {
		expect(() => createWhatsAppUrl("Olá", "")).toThrow(
			/seller number is missing or invalid/i,
		);

		vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "");
		expect(() => createWhatsAppUrl("Olá", undefined)).toThrow(/WhatsApp/);
	});

	it("rejects a malformed number", () => {
		expect(() => createWhatsAppUrl("Olá", "123")).toThrow(/WhatsApp/);
		expect(() => createWhatsAppUrl("Olá", "not-a-phone")).toThrow(/WhatsApp/);
	});

	describe("environment configuration", () => {
		beforeEach(() => {
			vi.unstubAllEnvs();
		});

		it("uses PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER by default", () => {
			vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "55 (11) 98888-7777");

			expect(createWhatsAppUrl("Olá")).toContain(
				"https://wa.me/5511988887777?text=",
			);
		});

		it("fails when the public number is not configured", () => {
			vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "");

			expect(() => createWhatsAppUrl("Olá")).toThrow(/WhatsApp/);
		});
	});
});
