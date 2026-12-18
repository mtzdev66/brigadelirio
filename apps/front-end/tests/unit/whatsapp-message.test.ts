import { describe, expect, it } from "vitest";
import {
	createOrderMessage,
	createOrderMessageForCart,
	createWhatsAppUrl,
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
		[100, 100],
		[101, 100],
		[1000, 100],
	])("normalizes %s to %s", (input, expected) => {
		expect(normalizeQuantity(input)).toBe(expected);
	});

	it("never emits a NaN quantity in the message", () => {
		const message = buildMessage({ quantity: Number.NaN });

		expect(message).toContain("   Quantidade: 1");
		expect(message).not.toContain("NaN");
	});
});

describe("createOrderMessageForCart", () => {
	const baseItem = {
		productId: "brigadeiros-classicos",
		productName: "Brigadeiros clássicos",
		quantity: 2,
		flavors: ["Chocolate ao leite", "Beijinho"],
		price: 36,
	};

	const buildCartMessage = (
		overrides: Partial<Parameters<typeof createOrderMessageForCart>[0]> = {},
	) =>
		createOrderMessageForCart({
			items: [baseItem],
			...overrides,
		});

	it("includes the business greeting and item section", () => {
		const message = buildCartMessage();

		expect(message).toContain(
			"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		);
		expect(message).toContain("*Itens do pedido*");
		expect(message).toContain("*Brigadeiros clássicos*");
	});

	it("omits the flavors line for a product without flavors", () => {
		const message = buildCartMessage({
			items: [{ ...baseItem, flavors: [] }],
		});

		expect(message).not.toContain("Sabores:");
		expect(message).toContain(`   Quantidade: ${baseItem.quantity}`);
	});

	it("lists each item with flavors, quantity, unit price, and subtotal", () => {
		const message = buildCartMessage();

		expect(message).toContain("   Sabores: Chocolate ao leite, Beijinho");
		expect(message).toContain("   Quantidade: 2");
		expect(message).toContain(`   Valor unitário: ${formatBRLString(36)}`);
		expect(message).toContain(`   Subtotal: ${formatBRLString(72)}`);
	});

	it("includes an order-level total for multiple items", () => {
		const message = buildCartMessage({
			items: [
				baseItem,
				{
					...baseItem,
					productId: "caixa-afeto",
					productName: "Caixa Afeto",
					quantity: 1,
					flavors: ["Chocolate belga"],
					price: 55.5,
				},
			],
		});

		expect(message).toContain(`*Total: ${formatBRLString(36 * 2 + 55.5)}*`);
	});

	it("applies discounts per item and shows the discount label", () => {
		const message = buildCartMessage({
			items: [
				{
					...baseItem,
					price: 40,
					discountType: "percentage",
					discountValue: 20,
				},
			],
		});

		expect(message).toContain(`   Valor unitário: ${formatBRLString(32)}`);
		expect(message).toContain("   Desconto: 20% de desconto");
		expect(message).toContain(`   Subtotal: ${formatBRLString(64)}`);
	});

	it("shows Sob consulta when price is not available", () => {
		const message = buildCartMessage({
			items: [
				{
					...baseItem,
					price: 0,
				},
			],
		});

		expect(message).toContain("   Valor unitário: Sob consulta");
		expect(message).toContain("   Subtotal: A confirmar");
	});

	it("includes per-item notes when present", () => {
		const message = buildCartMessage({
			items: [
				{
					...baseItem,
					notes: "sem granulado",
				},
			],
		});

		expect(message).toContain("   Observações: sem granulado");
	});

	it("includes order-level notes", () => {
		const message = buildCartMessage({
			notes: "entregar após as 18h",
		});

		expect(message).toContain("   Observações: entregar após as 18h");
	});

	it("caps item and order notes at their maximum lengths", () => {
		const longItemNote = "a".repeat(250);
		const longOrderNote = "b".repeat(350);
		const message = buildCartMessage({
			items: [{ ...baseItem, notes: longItemNote }],
			notes: longOrderNote,
		});

		expect(message).toContain(`   Observações: ${"a".repeat(200)}`);
		expect(message).toContain(`   Observações: ${"b".repeat(300)}`);
		expect(message).not.toContain("a".repeat(201));
		expect(message).not.toContain("b".repeat(301));
	});

	it("omits the order total line when no item has a price", () => {
		const message = buildCartMessage({
			items: [
				{
					...baseItem,
					price: 0,
				},
			],
		});

		expect(message).not.toContain("*Total:");
	});

	it("keeps the single-product message details for a one-item cart", () => {
		const singleProductMessage = createOrderMessage({
			product,
			flavors: ["Chocolate ao leite", "Beijinho"],
			quantity: 2,
			notes: "sem granulado",
		});
		const cartMessage = createOrderMessageForCart({
			items: [
				{
					productId: "brigadeiros-classicos",
					productName: "Brigadeiros clássicos",
					quantity: 2,
					flavors: ["Chocolate ao leite", "Beijinho"],
					notes: "sem granulado",
					price: 36,
				},
			],
		});

		for (const line of singleProductMessage.split("\n")) {
			expect(cartMessage).toContain(line);
		}
	});

	it("always ends with the confirmation disclaimer", () => {
		const message = buildCartMessage();

		expect(message).toContain(
			"Entendo que este envio não confirma o pedido nem realiza pagamento.",
		);
		expect(message).toContain(
			"Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
		);
	});

	it("produces a URL-safe message via createWhatsAppUrl", () => {
		const message = buildCartMessage({
			notes: "50% + açúcar #1",
		});
		const url = createWhatsAppUrl(message, "+55 (11) 99999-9999");

		const parsed = new URL(url);
		expect(parsed.searchParams.get("text")).toBe(message);
		expect(url).toContain("%25");
		expect(url).toContain("%2B");
		expect(url).toContain("%23");
	});
});
