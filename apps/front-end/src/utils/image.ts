import { createImageUrlBuilder } from "@sanity/image-url";
import type { Product } from "../../types";
import { getSanityClient } from "./sanity-client";

let imageUrlBuilder: ReturnType<typeof createImageUrlBuilder> | null = null;

function getImageUrlBuilder() {
	if (!imageUrlBuilder) {
		imageUrlBuilder = createImageUrlBuilder(getSanityClient());
	}
	return imageUrlBuilder;
}

export const CARD_WIDTHS = [320, 480, 640, 960] as const;
export const CARD_SIZES =
	"(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 2.5rem)";

export function buildImageUrl(product: Product, width: number) {
	return getImageUrlBuilder()
		.image(product.data.image)
		.width(width)
		.height(Math.round((width * 3) / 4))
		.fit("crop")
		.quality(80)
		.auto("format")
		.url();
}
