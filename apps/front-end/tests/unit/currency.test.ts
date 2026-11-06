import { describe, expect, it } from "vitest";
import { formatBRL } from "../../src/components/utils/currency";

const NBSP = "\u00a0";

describe("formatBRL", () => {
	it("formats whole reais with cents and the Brazilian separator", () => {
		expect(formatBRL(36)).toBe(`R$${NBSP}36,00`);
	});

	it("formats fractional prices", () => {
		expect(formatBRL(55.5)).toBe(`R$${NBSP}55,50`);
		expect(formatBRL(12.9)).toBe(`R$${NBSP}12,90`);
	});

	it("formats thousands with a dot separator", () => {
		expect(formatBRL(1234.56)).toBe(`R$${NBSP}1.234,56`);
	});

	it("formats zero as a valid monetary amount", () => {
		expect(formatBRL(0)).toBe(`R$${NBSP}0,00`);
	});

	it("uses a non-breaking space so the amount never wraps", () => {
		expect(formatBRL(36).charCodeAt(2)).toBe(0xa0);
	});
});
