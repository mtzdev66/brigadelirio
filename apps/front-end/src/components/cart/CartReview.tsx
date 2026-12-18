import { useCallback, useState } from "react";
import { withBase } from "../../utils/paths";
import FormattedPrice from "../order/FormattedPrice";
import {
	createOrderMessageForCart,
	createWhatsAppUrl,
} from "../services/whatsapp";
import { getProductPricing } from "../utils/discount";
import { MAX_ORDER_NOTES_LENGTH } from "../utils/orderLimits";
import CartItem from "./CartItem";
import { useCart } from "./useCart";

interface CartProduct {
	price: number;
	discountType?: string | null;
	discountValue?: number | null;
}

interface CartReviewProps {
	products: Record<string, CartProduct>;
	onNavigate?: (url: string) => void;
}

const navigateToWhatsApp = (url: string) => {
	window.location.href = url;
};

const CartReview = ({
	products,
	onNavigate = navigateToWhatsApp,
}: CartReviewProps) => {
	const { cart, dispatch } = useCart();
	const [orderNotes, setOrderNotes] = useState("");
	const [checkoutError, setCheckoutError] = useState("");

	const handleCheckout = useCallback(() => {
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
			// Build the URL before clearing so a missing seller number fails without
			// discarding the customer's cart.
			const url = createWhatsAppUrl(message);
			setCheckoutError("");
			dispatch({ type: "CLEAR_CART" });
			onNavigate(url);
		} catch {
			setCheckoutError(
				"Não foi possível abrir o WhatsApp agora. Tente novamente.",
			);
		}
	}, [cart.items, products, orderNotes, dispatch, onNavigate]);

	const handleClear = () => {
		dispatch({ type: "CLEAR_CART" });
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

	if (cart.items.length === 0) {
		return (
			<section className="text-center py-20">
				<h1 className="text-2xl font-bold text-cocoa-900">
					Seu carrinho está vazio
				</h1>
				<p className="mt-4 text-cocoa-700">
					Nenhum item foi adicionado ainda. Explore nossos produtos e monte seu
					pedido.
				</p>
				<a
					href={withBase("/products")}
					className="mt-8 inline-flex items-center justify-center gap-2 rounded-full [corner-shape:squircle] bg-cocoa-900 px-8 py-4 font-semibold text-white transition hover:bg-cocoa-800"
				>
					Ver todos os produtos
				</a>
			</section>
		);
	}

	return (
		<section className="space-y-8">
			<div>
				<h1 className="text-2xl font-bold text-cocoa-900">Seu carrinho</h1>
				<p className="mt-2 text-cocoa-700">
					Revise os itens abaixo antes de finalizar seu pedido.
				</p>
			</div>

			<ul className="space-y-4">
				{cart.items.map((item) => {
					const product = products[item.productId];
					return (
						<li key={item.id}>
							<CartItem
								item={item}
								price={product?.price ?? 0}
								discountType={product?.discountType ?? null}
								discountValue={product?.discountValue ?? null}
							/>
						</li>
					);
				})}
			</ul>

			<div className="rounded-2xl [corner-shape:squircle] border border-blush-200 bg-white p-6 shadow-sm">
				<div className="flex justify-between items-baseline mb-2">
					<span className="text-sm font-semibold text-cocoa-700">
						Total estimado
					</span>
					{orderTotal > 0 ? (
						<span className="text-2xl font-bold text-blush-600">
							<FormattedPrice value={orderTotal} />
						</span>
					) : (
						<span className="text-2xl font-bold text-cocoa-700">
							A confirmar
						</span>
					)}
				</div>
				<p className="text-xs text-cocoa-500">
					Valores são estimativos e sujeitos a confirmação pela nossa equipe.
				</p>
			</div>

			<div>
				<label
					htmlFor="order-notes"
					className="block text-base font-semibold text-cocoa-900"
				>
					Observações para todo o pedido
					<span className="font-normal text-cocoa-700">(opcional)</span>
				</label>
				<textarea
					id="order-notes"
					value={orderNotes}
					onChange={(event) =>
						setOrderNotes(event.target.value.slice(0, MAX_ORDER_NOTES_LENGTH))
					}
					maxLength={MAX_ORDER_NOTES_LENGTH}
					rows={3}
					placeholder="Alguma preferência ou detalhe sobre todo o pedido?"
					className="mt-3 w-full resize-none rounded-2xl [corner-shape:squircle] border border-blush-200 bg-cream-50 px-4 py-3 text-cocoa-900 outline-none transition placeholder:text-cocoa-700/60 focus:border-blush-500 focus:ring-2 focus:ring-blush-200"
				/>
				<p className="mt-1 text-right text-xs text-cocoa-500">
					{orderNotes.length}/{MAX_ORDER_NOTES_LENGTH} caracteres
				</p>
			</div>

			<div className="flex flex-col sm:flex-row gap-4">
				<button
					type="button"
					onClick={handleClear}
					className="flex-1 inline-flex items-center justify-center gap-2 rounded-full [corner-shape:squircle] border border-blush-200 bg-white px-8 py-4 font-semibold text-cocoa-700 transition hover:bg-blush-50"
				>
					Limpar carrinho
				</button>
				<button
					type="button"
					onClick={handleCheckout}
					className="flex-1 inline-flex items-center justify-center gap-2 rounded-full [corner-shape:squircle] bg-cocoa-900/90 border-t-white/20 px-8 py-4 font-semibold text-white shadow-lit active:shadow-pressed transition hover:bg-cocoa-800 backdrop-blur-sm"
				>
					Finalizar pedido
				</button>
			</div>

			{checkoutError && (
				<p
					role="alert"
					className="mt-4 rounded-2xl [corner-shape:squircle] border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
				>
					{checkoutError}
				</p>
			)}

			<p className="mt-4 text-center text-xs text-cocoa-500">
				Ao finalizar, você será direcionado ao WhatsApp com sua solicitação
				pré-preenchida. O envio não confirma o pedido nem realiza pagamento.
			</p>
		</section>
	);
};

export default CartReview;
