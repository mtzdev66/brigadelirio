import FormattedPrice from "./order/FormattedPrice";
import { type DiscountType, getProductPricing } from "./utils/discount";

interface PriceDisplayProps {
	price: number | null | undefined;
	discountType?: DiscountType | null;
	discountValue?: number | null;
	variant?: "default" | "small" | "large";
	className?: string;
}

const PriceDisplay = ({
	price,
	discountType,
	discountValue,
	variant = "default",
	className = "",
}: PriceDisplayProps) => {
	const pricing = getProductPricing(price, discountType, discountValue);

	if (!pricing.hasDiscount || pricing.discount === null) {
		return (
			<FormattedPrice value={price} variant={variant} className={className} />
		);
	}

	return (
		<span className={`inline-flex flex-col gap-y-0 ${className}`}>
			<div className="flex items-baseline gap-x-2">
				<del className="text-xs font-medium text-cocoa-700/80 leading-none">
					<span className="sr-only">Preço original: </span>
					<FormattedPrice value={pricing.originalPrice} variant="small" />
				</del>
				<span className="rounded-full [corner-shape:squircle] flex-col-reverse bg-blush-100 px-2 py-0.5 text-xs font-bold uppercase tracking-wide text-blush-600">
					{pricing.discount.label}
				</span>
			</div>
			<div className="flex items-baseline gap-x-2">
				<FormattedPrice value={pricing.finalPrice} variant={variant} />
			</div>
		</span>
	);
};

export default PriceDisplay;
