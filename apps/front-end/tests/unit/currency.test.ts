import { describe, expect, it } from "vitest";
import {
	formatBRL,
	formatBRLString,
} from "../../src/components/utils/currency";

const NBSP = "\u00a0";

const joinParts = (value: number) =>
	formatBRL(value)
		.map((part) => part.value)
		.join("");

describe("formatBRLString", () => {
	it("formats whole reais with cents and the Brazilian separator", () => {
		expect(formatBRLString(36)).toBe(`R$${NBSP}36,00`);
	});

	it("formats fractional prices", () => {
		expect(formatBRLString(55.5)).toBe(`R$${NBSP}55,50`);
		expect(formatBRLString(12.9)).toBe(`R$${NBSP}12,90`);
	});

	it("formats thousands with a dot separator", () => {
		expect(formatBRLString(1234.56)).toBe(`R$${NBSP}1.234,56`);
	});

	it("formats zero as a valid monetary amount", () => {
		expect(formatBRLString(0)).toBe(`R$${NBSP}0,00`);
	});

	it("uses a non-breaking space so the amount never wraps", () => {
		expect(formatBRLString(36).charCodeAt(2)).toBe(0xa0);
	});
});

describe("formatBRL", () => {
	it("returns parts that reconstruct the formatted amount", () => {
		expect(joinParts(36)).toBe(`R$${NBSP}36,00`);
		expect(joinParts(1234.56)).toBe(`R$${NBSP}1.234,56`);
	});

	it("marks the integer part so prices can be emphasised", () => {
		expect(formatBRL(36).some((part) => part.type === "integer")).toBe(true);
	});
});
