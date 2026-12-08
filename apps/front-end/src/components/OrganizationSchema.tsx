import { withBase } from "../utils/paths";

const siteOrigin = (import.meta.env.SITE ?? "http://localhost:4321").replace(
	/\/$/,
	"",
);

const OrganizationSchema = () => {
	const jsonLd = {
		"@context": "https://schema.org/",
		"@type": "LocalBusiness",
		name: "Brigadelirios",
		alternateName: "Brigadelirios Brigadeiros Artesanais",
		description:
			"Brigadeiros artesanais feitos com afeto em Campo Grande, Mato Grosso do Sul.",
		url: siteOrigin,
		telephone: "+5567",
		address: {
			"@type": "PostalAddress",
			streetAddress: "Campo Grande",
			addressLocality: "Campo Grande",
			addressRegion: "Mato Grosso do Sul",
			addressCountry: "BR",
			postalCode: "",
		},
		areaServed: [
			{
				"@type": "City",
				name: "Campo Grande",
			},
			{
				"@type": "State",
				name: "Mato Grosso do Sul",
			},
			"BR",
		],
		priceRange: "$$",
		sameAs: [siteOrigin],
		logo: new URL(withBase("/favicon.svg"), siteOrigin).href,
		image:
			"https://res.cloudinary.com/dogo0tzcm/image/upload/f_auto,q_auto,w_1200,h_630,c_fill/v1793891040/home-hero-image_uxfewa.jpg",
	};

	return <script type="application/ld+json">{JSON.stringify(jsonLd)}</script>;
};

export default OrganizationSchema;
