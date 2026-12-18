import { useState } from "react";
import CartItem from "../cart/CartItem";
import { useCart } from "../cart/useCart";
import FormattedPrice from "../order/FormattedPrice";
import {
	createOrderMessageForCart,
	createWhatsAppUrl,
} from "../services/whatsapp";
import { getProductPricing } from "../utils/discount";
import { MAX_ORDER_NOTES_LENGTH } from "../utils/orderLimits";
import CartIcon from "./CartIcon";

interface FloatingCartProps {
	products: Record<
		string,
		{
			price: number;
			discountType?: string | null;
			discountValue?: number | null;
		}
	>;
}

const FloatingCart = ({ products }: FloatingCartProps) => {
	const { cart, dispatch } = useCart();
	const [isOpen, setIsOpen] = useState(false);
	const [orderNotes, setOrderNotes] = useState("");
	const [checkoutError, setCheckoutError] = useState("");

	const itemCount = cart.items.reduce(
		(total, item) => total + item.quantity,
		0,
	);

	const handleCheckout = () => {
		if (cart.items.length === 0) return;

		const items = cart.items.map((item) => {
			const product = products[item.productId];
			return {
				productId: item.productId,
				productName: item.productName,
				quantity: item.quantity,
				flavors: item.flavors,
				notes: item.notes,
				price: product?.price ?? 0,
				discountType: product?.discountType ?? null,
				discountValue: product?.discountValue ?? null,
			};
		});

		try {
			const message = createOrderMessageForCart({ items, notes: orderNotes });
			const url = createWhatsAppUrl(message);
			setCheckoutError("");
			dispatch({ type: "CLEAR_CART" });
			setIsOpen(false);
			window.location.href = url;
		} catch {
			setCheckoutError(
				"Não foi possível abrir o WhatsApp agora. Tente novamente.",
			);
		}
	};

	const handleClear = () => {
		dispatch({ type: "CLEAR_CART" });
		setIsOpen(false);
	};

	const orderTotal = cart.items.reduce((total, item) => {
		const product = products[item.productId];
		const pricing = getProductPricing(
			product?.price ?? 0,
			product?.discountType as "percentage" | "value" | null | undefined,
			product?.discountValue ?? undefined,
		);
		const unitPrice = pricing.finalPrice;
		if (unitPrice === null) return total;
		return total + unitPrice * item.quantity;
	}, 0);

	if (itemCount === 0 && !isOpen) return null;

	return (
		<>
			{/* Floating Cart Button */}
			<button
				type="button"
				onClick={() => setIsOpen(true)}
				aria-label={`Carrinho (${itemCount})`}
				className="fixed z-50 bottom-6 right-6 inline-flex items-center justify-center rounded-tr-none rounded-br-full rounded-bl-full rounded-tl-full bg-blush-600 p-3 text-white transition-colors hover:bg-blush-700 shadow-lit active:shadow-pressed"
			>
				<CartIcon className="size-8" />
				<span className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-br-full rounded-bl-none rounded-tr-full rounded-tl-full bg-green-400 text-xs font-bold text-white ring-2 ring-white transition-colors shadow-lit active:shadow-pressed">
					{itemCount}
				</span>
			</button>

			{/* Backdrop */}
			{isOpen && (
				<button
					type="button"
					onClick={() => setIsOpen(false)}
					className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
				/>
			)}

			{/* Floating Cart Panel */}
			{isOpen && (
				<section
					className="fixed z-50 bottom-6 right-6 w-[90vw] max-w-md rounded-4xl [corner-shape:squircle] bg-white shadow-2xl border border-blush-200 flex flex-col transition-all duration-300 ease-out"
					style={{ transform: "translateY(0)", opacity: 1 }}
				>
					<div className="p-4 border-b border-blush-200 flex items-center justify-between">
						<h2 className="text-lg font-bold text-cocoa-900">Seu carrinho</h2>
						<button
							type="button"
							onClick={() => setIsOpen(false)}
							aria-label="Fechar carrinho"
							className="rounded-full [corner-shape:squircle] p-1.5 text-cocoa-700 transition hover:bg-blush-50 hover:text-cocoa-900 shadow-lit active:shadow-pressed"
						>
							<span className="sr-only">Fechar carrinho</span>
							<svg
								width="20"
								height="20"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="2.5"
								strokeLinecap="round"
								strokeLinejoin="round"
								aria-hidden="true"
							>
								<line x1="18" y1="6" x2="6" y2="18" />
								<line x1="6" y1="6" x2="18" y2="18" />
							</svg>
						</button>
					</div>

					<ul className="p-4 overflow-y-auto max-h-[60vh] space-y-4">
						{cart.items.map((item) => {
							const product = products[item.productId];
							return (
								<li key={item.id}>
									<CartItem
										item={item}
										price={product?.price ?? 0}
										discountType={
											product?.discountType as
												| "percentage"
												| "value"
												| null
												| undefined
										}
										discountValue={product?.discountValue ?? null}
										showSubtotal={false}
									/>
								</li>
							);
						})}
					</ul>

					{orderTotal > 0 && (
						<dl className="p-4 border-t border-blush-200">
							<dt className="text-sm font-semibold text-cocoa-700">
								Total estimado
							</dt>
							<dd className="flex justify-between items-baseline mb-2 text-2xl font-bold text-blush-600">
								<FormattedPrice value={orderTotal} />
							</dd>
							<p className="text-xs text-cocoa-500">
								Valores são estimativos e sujeitos a confirmação pela nossa
								equipe.
							</p>
						</dl>
					)}

					<div className="p-4">
						<label
							htmlFor="floating-order-notes"
							className="block text-base font-semibold text-cocoa-900 mb-1"
						>
							Observações para todo o pedido
							<span className="font-normal text-cocoa-700">(opcional)</span>
						</label>
						<textarea
							id="floating-order-notes"
							value={orderNotes}
							onChange={(event) =>
								setOrderNotes(
									event.target.value.slice(0, MAX_ORDER_NOTES_LENGTH),
								)
							}
							maxLength={MAX_ORDER_NOTES_LENGTH}
							rows={3}
							placeholder="Alguma preferência ou detalhe sobre todo o pedido?"
							className="w-full resize-none rounded-4xl [corner-shape:squircle] border border-blush-200 bg-cream-50 px-4 py-3 text-cocoa-900 outline-none transition placeholder:text-cocoa-700/60 focus:border-blush-500 focus:ring-2 focus:ring-blush-200"
						/>
						<p className="mt-1 text-right text-xs text-cocoa-500">
							{orderNotes.length}/{MAX_ORDER_NOTES_LENGTH} caracteres
						</p>
					</div>

					<div className="p-4 border-t border-blush-200">
						{checkoutError && (
							<p
								role="alert"
								className="mb-3 rounded-full border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
							>
								{checkoutError}
							</p>
						)}
						<div className="flex flex-col sm:flex-row gap-3">
							<button
								type="button"
								onClick={handleClear}
								className="flex-1 inline-flex items-center justify-center gap-2 rounded-full [corner-shape:squircle] border border-blush-200 bg-white px-6 py-3 font-semibold text-cocoa-700 transition hover:bg-blush-50 shadow-lit active:shadow-pressed"
							>
								Limpar carrinho
							</button>
							<button
								type="button"
								onClick={handleCheckout}
								className="flex-1 inline-flex items-center justify-center gap-2 rounded-full [corner-shape:squircle] bg-cocoa-900/90 border-t-white/20 px-6 py-3 font-semibold text-white shadow-lit active:shadow-pressed transition hover:bg-cocoa-800 backdrop-blur-sm"
							>
								Finalizar pedido
							</button>
						</div>
						<p className="mt-3 text-center text-xs text-cocoa-500">
							Ao finalizar, você será direcionado ao WhatsApp com sua
							solicitação pré-preenchida. O envio não confirma o pedido nem
							realiza pagamento.
						</p>
					</div>
				</section>
			)}
		</>
	);
};

export default FloatingCart;
export type { FloatingCartProps };
