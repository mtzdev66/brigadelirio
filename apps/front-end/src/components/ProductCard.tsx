import type { Product } from "../../types";
import { buildImageUrl, CARD_SIZES, CARD_WIDTHS } from "../utils/image";
import { withBase } from "../utils/paths";
import PriceDisplay from "./PriceDisplay";
import ArrowIcon from "./utils/ArrowIcon";
import {
	availabilityBadgeClassName,
	availabilityLabel,
} from "./utils/availability";

interface ProductCardProps {
	product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
	const imageSrcSet = CARD_WIDTHS.map(
		(width) => `${buildImageUrl(product, width)} ${width}w`,
	).join(", ");

	return (
		<article className="group flex h-full flex-col overflow-hidden rounded-4xl [corner-shape:squircle] border border-blush-100 bg-white shadow-[0_12px_40px_oklch(0.367_0.058_20.255_/_0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_oklch(0.367_0.058_20.255_/_0.12)]">
			<a
				href={withBase(`/products/${product.data.slug}`)}
				className="relative block aspect-4/3 overflow-hidden"
			>
				<img
					src={buildImageUrl(product, 960)}
					srcSet={imageSrcSet}
					sizes={CARD_SIZES}
					width={960}
					height={720}
					title={product.data.imageAlt}
					alt={product.data.imageAlt}
					loading="lazy"
					fetchPriority="low"
					decoding="async"
					className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
				/>
				{product.data.badge && (
					<span className="absolute left-4 top-4 rounded-2xl [corner-shape:squircle] bg-cream-50/95 px-3 py-1 text-xs font-bold text-cocoa-800 shadow-sm">
						{product.data.badge}
					</span>
				)}
				<span
					className={`absolute right-4 top-4 rounded-2xl [corner-shape:squircle] border px-3 py-1 text-xs font-bold shadow-sm ${availabilityBadgeClassName(
						product.data.availableForInquiry,
					)}`}
				>
					{availabilityLabel(product.data.availableForInquiry)}
				</span>
			</a>
			<div className="flex flex-1 flex-col p-6">
				<h3 className="font-display text-2xl font-semibold text-cocoa-900">
					{product.data.name}
				</h3>
				<p className="mt-2 flex-1 text-sm leading-relaxed text-cocoa-700">
					{product.data.shortDescription}
				</p>
				<div className="mt-6 flex flex-wrap items-end justify-between gap-3">
					<PriceDisplay
						price={product.data.price}
						discountType={product.data.discountType}
						discountValue={product.data.discountValue}
						className="text-blush-600"
					/>
					<a
						href={withBase(`/products/${product.data.slug}`)}
						aria-label={`Ver detalhes de ${product.data.name}`}
						className="inline-flex items-center gap-2 rounded-2xl [corner-shape:squircle] bg-blush-100 border-t-white px-4 py-2 text-sm font-bold text-cocoa-800 shadow-lit active:shadow-pressed transition hover:bg-blush-200 backdrop-blur-sm"
					>
						Ver detalhes <ArrowIcon />
					</a>
				</div>
			</div>
		</article>
	);
};

export default ProductCard;
