import type { Product } from "../../../types";
import { formatBRLString } from "../utils/currency";
import { getProductPricing } from "../utils/discount";
import {
	clampQuantity,
	clampText,
	MAX_ITEM_NOTES_LENGTH,
	MAX_ORDER_NOTES_LENGTH,
} from "../utils/orderLimits";

interface OrderMessageParams {
	product: Product;
	flavors: string[];
	quantity: number;
	notes: string;
}

interface CartMessageItem {
	productId: string;
	productName: string;
	quantity: number;
	flavors: string[];
	notes?: string;
	price: number;
	discountType?: string | null;
	discountValue?: number | null;
}

interface CartMessageParams {
	items: CartMessageItem[];
	notes?: string;
}

const SELLER_NUMBER_PATTERN = /^\d{10,15}$/;

const getConfiguredSellerNumber = (): string | undefined =>
	import.meta.env.PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER;

/** Converts a displayed phone number to the digits-only form required by wa.me. */
export const normalizeSellerNumber = (raw: string | undefined): string =>
	(raw ?? "").replace(/\D/g, "");

/**
 * Clamps quantities to a positive integer within the allowed limit. Invalid or
 * non-finite input falls back to 1 so the inquiry never contains "NaN" or a
 * negative amount.
 */
export const normalizeQuantity = (quantity: number): number =>
	clampQuantity(quantity);

export const createOrderMessage = ({
	product,
	flavors,
	quantity,
	notes,
}: OrderMessageParams) => {
	const normalizedQuantity = normalizeQuantity(quantity);
	const { name, price, discountType, discountValue } = product.data;
	const pricing = getProductPricing(price, discountType, discountValue);
	const trimmedNotes = clampText(notes, MAX_ITEM_NOTES_LENGTH);

	return [
		"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		"",
		"*Itens do pedido*",
		`*${name}*`,
		...(flavors.length > 0 ? [`   Sabores: ${flavors.join(", ")}`] : []),
		`   Quantidade: ${normalizedQuantity}`,
		`   Valor unitário: ${pricing.finalPrice === null ? "Sob consulta" : formatBRLString(pricing.finalPrice)}`,
		...(pricing.hasDiscount &&
		pricing.discount !== null &&
		pricing.originalPrice !== null
			? [
					`   Desconto: ${pricing.discount.label} (preço original ${formatBRLString(pricing.originalPrice)})`,
				]
			: []),
		`   Subtotal: ${pricing.finalPrice === null ? "A confirmar" : formatBRLString(pricing.finalPrice * normalizedQuantity)}`,
		...(trimmedNotes ? [`   Observações: ${trimmedNotes}`] : []),
		"",
		"Entendo que este envio não confirma o pedido nem realiza pagamento. Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
	].join("\n");
};

/**
 * Builds a multi-item WhatsApp inquiry message from a cart.
 *
 * Each item's price/discount is resolved from the catalog snapshot (passed in
 * the item's price/discountType/discountValue fields), never trusted from
 * client state. An order-level total is appended after the line items.
 */
export const createOrderMessageForCart = ({
	items,
	notes,
}: CartMessageParams) => {
	const normalizedNotes = clampText(notes, MAX_ORDER_NOTES_LENGTH);
	const lines: string[] = [
		"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		"",
		"*Itens do pedido*",
	];

	let orderTotal = 0;

	for (const item of items) {
		const pricing = getProductPricing(
			item.price,
			item.discountType as "percentage" | "value" | null | undefined,
			item.discountValue ?? undefined,
		);
		const normalizedQuantity = normalizeQuantity(item.quantity);
		const unitPrice = pricing.finalPrice ?? null;
		const itemSubtotal =
			unitPrice === null ? null : unitPrice * normalizedQuantity;

		if (itemSubtotal !== null) {
			orderTotal += itemSubtotal;
		}

		lines.push(`*${item.productName}*`);
		if (item.flavors.length > 0) {
			lines.push(`   Sabores: ${item.flavors.join(", ")}`);
		}
		lines.push(`   Quantidade: ${normalizedQuantity}`);
		lines.push(
			`   Valor unitário: ${unitPrice === null ? "Sob consulta" : formatBRLString(unitPrice)}`,
		);
		if (
			pricing.hasDiscount &&
			pricing.discount !== null &&
			pricing.originalPrice !== null
		) {
			lines.push(
				`   Desconto: ${pricing.discount.label} (preço original ${formatBRLString(pricing.originalPrice)})`,
			);
		}
		lines.push(
			`   Subtotal: ${itemSubtotal === null ? "A confirmar" : formatBRLString(itemSubtotal)}`,
		);
		const itemNotes = clampText(item.notes, MAX_ITEM_NOTES_LENGTH);
		if (itemNotes) {
			lines.push(`   Observações: ${itemNotes}`);
		}
		lines.push("");
	}

	if (orderTotal > 0) {
		lines.push(`*Total: ${formatBRLString(orderTotal)}*`);
	}

	if (normalizedNotes) {
		lines.push("", `   Observações: ${normalizedNotes}`);
	}

	lines.push(
		"",
		"Entendo que este envio não confirma o pedido nem realiza pagamento. Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
	);

	return lines.join("\n");
};

/**
 * Builds the wa.me URL for an inquiry.
 *
 * Throws instead of producing a link without a destination, so a missing
 * build-time configuration fails loudly rather than silently sending customers
 * nowhere.
 */
export const createWhatsAppUrl = (
	message: string,
	sellerNumber: string | undefined = getConfiguredSellerNumber(),
) => {
	const normalizedNumber = normalizeSellerNumber(sellerNumber);

	if (!SELLER_NUMBER_PATTERN.test(normalizedNumber)) {
		throw new Error(
			"WhatsApp seller number is missing or invalid. Set PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER to the business phone number with country code.",
		);
	}

	return `https://wa.me/${normalizedNumber}?text=${encodeURIComponent(message)}`;
};
