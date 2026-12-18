import FormattedPrice from "../order/FormattedPrice";
import PriceDisplay from "../PriceDisplay";
import { getProductPricing } from "../utils/discount";
import { MAX_ITEM_QUANTITY } from "../utils/orderLimits";
import type { CartItem as CartItemType } from "./CartContext";
import { useCart } from "./useCart";

interface CartItemProps {
	item: CartItemType;
	price: number;
	discountType?: string | null;
	discountValue?: number | null;
	showSubtotal?: boolean;
}

const CartItem = ({
	item,
	price,
	discountType,
	discountValue,
	showSubtotal = true,
}: CartItemProps) => {
	const { dispatch } = useCart();

	const pricing = getProductPricing(
		price,
		discountType as "percentage" | "value" | null | undefined,
		discountValue,
	);
	const finalPrice = pricing.finalPrice;
	const quantity = item.quantity;
	const subtotal = finalPrice === null ? null : finalPrice * quantity;

	const handleQuantityChange = (next: number) => {
		dispatch({
			type: "UPDATE_QUANTITY",
			payload: {
				id: item.id,
				quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, next)),
			},
		});
	};

	const handleRemove = () => {
		dispatch({ type: "REMOVE_ITEM", payload: { id: item.id } });
	};

	return (
		<article className="rounded-2xl [corner-shape:squircle] border border-blush-200 bg-white p-6 shadow-sm">
			<div className="flex flex-col lg:flex-row lg:items-center lg:gap-6 gap-4">
				<div className="flex-1">
					<h3 className="font-semibold text-cocoa-900">{item.productName}</h3>
					{item.flavors.length > 0 && (
						<p className="mt-1 text-sm text-cocoa-700">
							Sabores: {item.flavors.join(", ")}
						</p>
					)}
					{item.notes && (
						<p className="mt-1 text-sm text-cocoa-700 italic">
							Observações: {item.notes}
						</p>
					)}
					<p className="mt-2 text-sm text-cocoa-700">
						Valor unitário:{" "}
						<PriceDisplay
							price={price}
							discountType={
								discountType as "percentage" | "value" | null | undefined
							}
							discountValue={discountValue}
							variant="small"
							className="font-semibold text-cocoa-900"
						/>
					</p>
				</div>

				<div className="flex flex-col sm:flex-row sm:items-center gap-4">
					<div className="flex items-center gap-2">
						<button
							type="button"
							onClick={() => handleQuantityChange(quantity - 1)}
							disabled={quantity === 1}
							aria-label="Diminuir quantidade"
							className="flex size-9 items-center justify-center rounded-full [corner-shape:squircle] border border-blush-200 bg-white/90 border-t-white/40 text-cocoa-900 shadow-lit active:shadow-pressed transition hover:bg-blush-50 backdrop-blur-sm disabled:opacity-50 disabled:cursor-not-allowed"
						>
							−
						</button>
						<output
							aria-live="polite"
							aria-label={`Quantidade: ${quantity}`}
							className="min-w-8 text-center font-semibold text-cocoa-900"
						>
							{quantity}
						</output>
						<button
							type="button"
							onClick={() => handleQuantityChange(quantity + 1)}
							disabled={quantity >= MAX_ITEM_QUANTITY}
							aria-label="Aumentar quantidade"
							className="flex size-9 items-center justify-center rounded-full [corner-shape:squircle] border border-blush-200 bg-white/90 border-t-white/40 text-cocoa-900 shadow-lit active:shadow-pressed transition hover:bg-blush-50 backdrop-blur-sm disabled:opacity-50 disabled:cursor-not-allowed"
						>
							+
						</button>
					</div>

					<button
						type="button"
						onClick={handleRemove}
						aria-label="Remover item"
						className="flex size-9 items-center justify-center rounded-full [corner-shape:squircle] border border-blush-200 bg-white text-red-600 transition hover:bg-red-50 hover:text-red-700 shadow-lit active:shadow-pressed"
					>
						×
					</button>
				</div>

				{showSubtotal && (
					<div className="text-right lg:text-left">
						{subtotal === null ? (
							<p className="text-sm font-semibold text-cocoa-700">
								A confirmar
							</p>
						) : (
							<p className="mt-1 text-lg font-semibold text-blush-600">
								<FormattedPrice value={subtotal} />
							</p>
						)}
					</div>
				)}
			</div>
		</article>
	);
};

export default CartItem;
