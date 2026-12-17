import { useCallback, useState } from "react";
import type { Product } from "../../types";
import {
	buildFacebookShareUrl,
	buildProductShareUrl,
	buildWhatsAppShareUrl,
	createShareMessage,
	hasNativeShare,
} from "./services/share";

interface ProductShareProps {
	product: Product;
	/**
	 * Injected for tests. Defaults to opening the WhatsApp URL in a new tab.
	 */
	onWhatsAppShare?: (url: string) => void;
	/**
	 * Injected for tests. Defaults to opening the Facebook URL in a new tab.
	 */
	onFacebookShare?: (url: string) => void;
	/**
	 * Injected for tests. Defaults to calling navigator.share.
	 */
	onNativeShare?: (data: {
		title: string;
		text: string;
		url: string;
	}) => Promise<void>;
	/**
	 * Injected for tests. Defaults to writing the URL to the clipboard.
	 */
	onCopyLink?: (url: string) => Promise<void>;
}

const defaultOnWhatsAppShare = (url: string) => {
	window.open(url, "_blank", "noopener,noreferrer");
};

const defaultOnFacebookShare = (url: string) => {
	window.open(url, "_blank", "noopener,noreferrer");
};

const defaultOnCopyLink = async (url: string) => {
	await navigator.clipboard.writeText(url);
};

const defaultOnNativeShare = async (data: {
	title: string;
	text: string;
	url: string;
}) => {
	await navigator.share(data);
};

const ProductShare = ({
	product,
	onWhatsAppShare = defaultOnWhatsAppShare,
	onFacebookShare = defaultOnFacebookShare,
	onNativeShare = defaultOnNativeShare,
	onCopyLink = defaultOnCopyLink,
}: ProductShareProps) => {
	const [copied, setCopied] = useState(false);
	const productUrl = buildProductShareUrl(product);
	const message = createShareMessage({ product });
	const whatsappUrl = buildWhatsAppShareUrl(message);
	const facebookUrl = buildFacebookShareUrl(productUrl);

	const showCopied = useCallback(() => {
		setCopied(true);
		setTimeout(() => setCopied(false), 2000);
	}, []);

	const copyProductLink = useCallback(async () => {
		try {
			await onCopyLink(productUrl);
			showCopied();
		} catch {
			// Clipboard access can be blocked by the browser; leave the label
			// unchanged rather than falsely reporting success.
		}
	}, [onCopyLink, productUrl, showCopied]);

	const handleWhatsApp = useCallback(() => {
		onWhatsAppShare(whatsappUrl);
	}, [onWhatsAppShare, whatsappUrl]);

	const handleFacebook = useCallback(() => {
		onFacebookShare(facebookUrl);
	}, [onFacebookShare, facebookUrl]);

	const handleNativeShare = useCallback(async () => {
		// No native share sheet (e.g. desktop browser): fall back to copying.
		if (!hasNativeShare()) {
			await copyProductLink();
			return;
		}

		try {
			await onNativeShare({
				title: product.data.name,
				text: message,
				url: productUrl,
			});
		} catch (error) {
			// The user dismissed the share sheet: nothing to do.
			if ((error as DOMException)?.name === "AbortError") return;
			// Any other failure still has a useful outcome: copy the link so
			// the customer can paste it into Instagram or another app.
			await copyProductLink();
		}
	}, [onNativeShare, copyProductLink, product.data.name, message, productUrl]);

	// Instagram has no official web share URL. On mobile, open the native share
	// sheet so the customer can pick Instagram; on every client, copy link is
	// the reliable fallback so the URL can be pasted into a story or post.
	const handleInstagramShare = useCallback(async () => {
		if (!hasNativeShare()) {
			await copyProductLink();
			return;
		}

		try {
			await onNativeShare({
				title: product.data.name,
				text: message,
				url: productUrl,
			});
		} catch (error) {
			if ((error as DOMException)?.name === "AbortError") return;
			await copyProductLink();
		}
	}, [onNativeShare, copyProductLink, product.data.name, message, productUrl]);

	const platformButtonClassName =
		"inline-flex items-center justify-center gap-2 rounded-xl [corner-shape:squircle] border border-blush-200 bg-white px-3 py-2 text-xs font-semibold text-cocoa-700 shadow-sm transition hover:bg-blush-50";
	const whatsappButtonClassName =
		"inline-flex items-center justify-center gap-2 rounded-xl [corner-shape:squircle] bg-cocoa-900 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-cocoa-800";

	const platformIcon = (children: React.ReactNode) => (
		<svg
			width="16"
			height="16"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="2.5"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			{children}
		</svg>
	);

	return (
		<section
			className="mt-6 flex flex-col sm:flex-row sm:items-start sm:gap-4"
			aria-label="Compartilhar produto"
		>
			<h3
				id="product-share-heading"
				className="mb-3 sm:mb-0 text-sm font-semibold text-cocoa-700"
			>
				Gostou? Compartilhe!
			</h3>
			<div className="flex flex-wrap items-center gap-2">
				<a
					href={whatsappUrl}
					target="_blank"
					rel="noopener noreferrer"
					onClick={handleWhatsApp}
					aria-label="Compartilhar no WhatsApp"
					className={whatsappButtonClassName}
				>
					{platformIcon(
						<path d="M21 11.5a8.4 8.4 0 0 1-9 8.4 8.5 8.5 0 0 1-4-.9L3 21l1.9-4.9A8.4 8.4 0 0 1 12.4 3 8.4 8.4 0 0 1 21 11.5Z" />,
					)}
					<span>WhatsApp</span>
				</a>
				<button
					type="button"
					onClick={handleFacebook}
					aria-label="Compartilhar no Facebook"
					className={platformButtonClassName}
				>
					{platformIcon(
						<path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />,
					)}
					<span>Facebook</span>
				</button>
				<button
					type="button"
					onClick={handleInstagramShare}
					aria-label="Compartilhar no Instagram"
					className={platformButtonClassName}
				>
					{platformIcon(
						<>
							<rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
							<path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
							<line x1="17.5" y1="17.5" x2="17.51" y2="17.5" />
						</>,
					)}
					<span>Instagram</span>
				</button>
				<button
					type="button"
					onClick={handleNativeShare}
					aria-label="Abrir compartilhamento nativo do dispositivo"
					className={platformButtonClassName}
				>
					{platformIcon(
						<>
							<circle cx="18" cy="5" r="3" />
							<circle cx="6" cy="12" r="3" />
							<circle cx="18" cy="19" r="3" />
							<path d="m8.6 13.5 6.8 4" />
							<path d="m15.4 6.5-6.8 4" />
						</>,
					)}
					<span>Compartilhar</span>
				</button>
				<button
					type="button"
					onClick={copyProductLink}
					aria-label={copied ? "Link copiado" : "Copiar link do produto"}
					className={platformButtonClassName}
				>
					{platformIcon(
						<>
							<rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
							<path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
						</>,
					)}
					<span>{copied ? "Copiado!" : "Copiar link"}</span>
				</button>
			</div>
		</section>
	);
};

export default ProductShare;
