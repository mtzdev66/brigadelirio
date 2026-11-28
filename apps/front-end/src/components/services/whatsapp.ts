import type { Product } from "../../../types";
import { formatBRLString } from "../utils/currency";
import { getProductPricing } from "../utils/discount";

interface OrderMessageParams {
	product: Product;
	flavors: string[];
	quantity: number;
	notes: string;
}

const SELLER_NUMBER_PATTERN = /^\d{10,15}$/;

const getConfiguredSellerNumber = (): string | undefined =>
	import.meta.env.PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER;

/** Converts a displayed phone number to the digits-only form required by wa.me. */
export const normalizeSellerNumber = (raw: string | undefined): string =>
	(raw ?? "").replace(/\D/g, "");

/**
 * Clamps quantities to a positive integer. Invalid or non-finite input falls
 * back to 1 so the inquiry never contains "NaN" or a negative amount.
 */
export const normalizeQuantity = (quantity: number): number =>
	Number.isFinite(quantity) ? Math.max(1, Math.trunc(quantity)) : 1;

export const createOrderMessage = ({
	product,
	flavors,
	quantity,
	notes,
}: OrderMessageParams) => {
	const normalizedQuantity = normalizeQuantity(quantity);
	const { name, price, discountType, discountValue } = product.data;
	const pricing = getProductPricing(price, discountType, discountValue);
	const trimmedNotes = notes.trim();

	return [
		"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		"",
		"*Itens do pedido*",
		`*${name}*`,
		`   Sabores: ${flavors.join(", ")}`,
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
