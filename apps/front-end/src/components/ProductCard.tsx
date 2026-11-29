import { createImageUrlBuilder } from "@sanity/image-url";
import type { Product } from "../../types";
import { withBase } from "../utils/paths";
import { getSanityClient } from "../utils/sanity-client";
import PriceDisplay from "./PriceDisplay";
import ArrowIcon from "./utils/ArrowIcon";
import {
	availabilityBadgeClassName,
	availabilityLabel,
} from "./utils/availability";

let imageUrlBuilder: ReturnType<typeof createImageUrlBuilder> | null = null;

function getImageUrlBuilder() {
	if (!imageUrlBuilder) {
		imageUrlBuilder = createImageUrlBuilder(getSanityClient());
	}
	return imageUrlBuilder;
}

const CARD_WIDTHS = [320, 480, 640, 960] as const;
const CARD_SIZES =
	"(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 2.5rem)";

function buildImageUrl(product: Product, width: number) {
	return getImageUrlBuilder()
		.image(product.data.image)
		.width(width)
		.height(Math.round((width * 3) / 4))
		.fit("crop")
		.quality(80)
		.auto("format")
		.url();
}

interface ProductCardProps {
	product: Product;
}

const ProductCard = ({ product }: ProductCardProps) => {
	const imageSrcSet = CARD_WIDTHS.map(
		(width) => `${buildImageUrl(product, width)} ${width}w`,
	).join(", ");

	return (
		<article
			className="group flex h-full flex-col overflow-hidden rounded-4xl [corner-shape:squircle]
      border border-blush-100 bg-white shadow-[0_12px_40px_rgba(90,50,50,0.06)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(90,50,50,0.12)]"
		>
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
						className="inline-flex items-center gap-2 rounded-2xl [corner-shape:squircle] bg-blush-100 px-4 py-2 text-sm font-bold text-cocoa-800 transition hover:bg-blush-200"
					>
						Ver detalhes <ArrowIcon />
					</a>
				</div>
			</div>
		</article>
	);
};

export default ProductCard;
