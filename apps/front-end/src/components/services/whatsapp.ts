import type { Product } from "../../../types";
import { formatBRL } from "../utils/currency";

interface OrderMessageParams {
	product: Product;
	flavors: string[];
	quantity: number;
	notes: string;
}

export const createOrderMessage = ({
	product,
	flavors,
	quantity,
	notes,
}: OrderMessageParams) => {
	const normalizedQuantity = Math.max(1, Math.trunc(quantity));
	const { name, price } = product.data;
	const trimmedNotes = notes.trim();

	return [
		"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		"",
		"*Itens do pedido*",
		`*${name}*`,
		`   Sabores: ${flavors.join(", ")}`,
		`   Quantidade: ${normalizedQuantity}`,
		`   Valor unitário: ${price === null ? "Sob consulta" : formatBRL(price)}`,
		`   Subtotal: ${price === null ? "A confirmar" : formatBRL(price * normalizedQuantity)}`,
		...(trimmedNotes ? [`   Observações: ${trimmedNotes}`] : []),
		"",
		"Entendo que este envio não confirma o pedido nem realiza pagamento. Aguardo a confirmação de disponibilidade, valor final, entrega e forma de pagamento.",
	].join("\n");
};

export const createWhatsAppUrl = (message: string) => {
	const sellerNumber = (
		import.meta.env.VITE_BRIGADELIRIO_WHATSAPP_NUMBER ?? ""
	).replace(/\D/g, "");

	return `https://wa.me/${sellerNumber}?text=${encodeURIComponent(message)}`;
};
