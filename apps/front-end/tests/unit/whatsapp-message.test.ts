import { describe, expect, it } from "vitest";
import {
	createOrderMessage,
	normalizeQuantity,
} from "../../src/components/services/whatsapp";
import { formatBRLString } from "../../src/components/utils/currency";
import { makeProduct } from "../fixtures/products";

const product = makeProduct({
	name: "Brigadeiros clássicos",
	price: 36,
});

const buildMessage = (
	overrides: Partial<Parameters<typeof createOrderMessage>[0]> = {},
) =>
	createOrderMessage({
		product,
		flavors: ["Chocolate ao leite", "Beijinho"],
		quantity: 2,
		notes: "",
		...overrides,
	});

describe("createOrderMessage", () => {
	it("includes the business greeting and a clear item section", () => {
		const message = buildMessage();

		expect(message).toContain(
			"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		);
		expect(message).toContain("*Itens do pedido*");
		expect(message).toContain("*Brigadeiros clássicos*");
	});

	it("includes every selected flavor in click order", () => {
		const message = buildMessage({
			flavors: ["Beijinho", "Chocolate ao leite"],
		});

		expect(message).toContain("   Sabores: Beijinho, Chocolate ao leite");
	});

	it("shows the quantity and formatted unit price and subtotal", () => {
		const message = buildMessage({ quantity: 3 });

		expect(message).toContain("   Quantidade: 3");
		expect(message).toContain(`   Valor unitário: ${formatBRLString(36)}`);
		expect(message).toContain(`   Subtotal: ${formatBRLString(108)}`);
	});

	it("uses the discounted unit price and subtotal and shows the discount", () => {
		const discountedProduct = makeProduct({
			name: "Brigadeiros promocionais",
			price: 40,
			discountType: "percentage",
			discountValue: 20,
		});

		const message = buildMessage({
			product: discountedProduct,
			quantity: 2,
		});

		expect(message).toContain(`   Valor unitário: ${formatBRLString(32)}`);
		expect(message).toContain(
			`   Desconto: 20% de desconto (preço original ${formatBRLString(40)})`,
		);
		expect(message).toContain(`   Subtotal: ${formatBRLString(64)}`);
	});

	it("shows a fixed-value discount and keeps the regular price for reference", () => {
		const discountedProduct = makeProduct({
			name: "Caixa Afeto promocional",
			price: 60,
			discountType: "value",
			discountValue: 15,
		});

		const message = buildMessage({
			product: discountedProduct,
			quantity: 1,
		});

		expect(message).toContain(`   Valor unitário: ${formatBRLString(45)}`);
		expect(message).toContain(
			`   Desconto: ${formatBRLString(15)} de desconto (preço original ${formatBRLString(60)})`,
		);
		expect(message).toContain(`   Subtotal: ${formatBRLString(45)}`);
	});

	it("does not mention a discount when the product has none", () => {
		expect(buildMessage()).not.toContain("Desconto:");
	});

	it("trims notes but preserves internal line breaks", () => {
		const message = buildMessage({
			notes: "  sem açúcar\nembalar para presente  ",
		});

		expect(message).toContain(
			"   Observações: sem açúcar\nembalar para presente",
		);
	});

	it("omits the notes line when notes are empty or whitespace", () => {
		expect(buildMessage({ notes: "" })).not.toContain("Observações:");
		expect(buildMessage({ notes: "   \n  " })).not.toContain("Observações:");
	});

	it("always ends with the confirmation disclaimer", () => {
		const message = buildMessage();

		expect(message).toContain(
			"Entendo que este envio não confirma o pedido nem realiza pagamento.",
		);
		expect(message).toContain(
			"Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
		);
	});
});

describe("normalizeQuantity", () => {
	it.each([
		[2, 2],
		[2.9, 2],
		[0, 1],
		[-3, 1],
		[Number.NaN, 1],
		[Number.POSITIVE_INFINITY, 1],
		[1000, 1000],
	])("normalizes %s to %s", (input, expected) => {
		expect(normalizeQuantity(input)).toBe(expected);
	});

	it("never emits a NaN quantity in the message", () => {
		const message = buildMessage({ quantity: Number.NaN });

		expect(message).toContain("   Quantidade: 1");
		expect(message).not.toContain("NaN");
	});
});
