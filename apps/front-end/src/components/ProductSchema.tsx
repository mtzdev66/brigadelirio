import type { ProductData } from "../content/product-schema";
import { withBase } from "../utils/paths";
import { getProductPricing } from "./utils/discount";

interface Props {
	product: ProductData;
}

const siteOrigin = import.meta.env.SITE ?? "http://localhost:4321";

const ProductSchema = ({ product }: Props) => {
	const productUrl = new URL(withBase(`/products/${product.slug}`), siteOrigin)
		.href;

	const orderUrl = new URL(
		withBase(`/products/${product.slug}/order`),
		siteOrigin,
	).href;

	const pricing = getProductPricing(
		product.price,
		product.discountType,
		product.discountValue,
	);

	const jsonLd = {
		"@context": "https://schema.org/",
		"@type": "Product",
		"@id": `${productUrl}#product`,
		name: product.name,
		image: product.image,
		description: product.description || product.shortDescription,
		sku: product.slug,
		brand: {
			"@type": "Brand",
			name: "Brigadelirios",
		},
		offers: {
			"@type": "Offer",
			url: orderUrl,
			priceCurrency: "BRL",
			price: pricing.finalPrice ?? product.price,
			availability: product.availableForInquiry
				? "https://schema.org/InStock"
				: "https://schema.org/OutOfStock",
			areaServed: [
				{
					"@type": "City",
					name: "Campo Grande",
				},
				{
					"@type": "AdministrativeArea",
					name: "Mato Grosso do Sul",
				},
			],
			itemCondition: "https://schema.org/NewCondition",
		},
	};

	const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, "\\u003c");

	return <script type="application/ld+json">{safeJsonLd}</script>;
};

export default ProductSchema;
