import { describe, expect, it } from "vitest";
import {
	availabilityBadgeClassName,
	availabilityLabel,
} from "../../src/components/utils/availability";

describe("availabilityLabel", () => {
	it("labels available products clearly", () => {
		expect(availabilityLabel(true)).toBe("Disponível");
	});

	it("labels unavailable products clearly", () => {
		expect(availabilityLabel(false)).toBe("Indisponível");
	});
});

describe("availabilityBadgeClassName", () => {
	it("uses distinct styling for available and unavailable products", () => {
		expect(availabilityBadgeClassName(true)).not.toBe(
			availabilityBadgeClassName(false),
		);
	});
});
