import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ProductShare from "../../src/components/ProductShare";
import { makeProduct } from "../fixtures/products";

const product = makeProduct({
	name: "Brigadeiros clássicos",
	slug: "brigadeiros-classicos",
});

// Mock clipboard API at module level
const mockWriteText = vi.fn().mockResolvedValue(undefined);
Object.defineProperty(navigator, "clipboard", {
	value: { writeText: mockWriteText },
	configurable: true,
});

const setup = (
	withNativeShare = false,
	props: Partial<Parameters<typeof ProductShare>[0]> = {},
) => {
	const onWhatsAppShare = vi.fn();
	const onFacebookShare = vi.fn();
	const onCopyLink = vi.fn().mockResolvedValue(undefined);
	const onNativeShare = vi.fn().mockResolvedValue(undefined);

	if (withNativeShare) {
		Object.defineProperty(navigator, "share", {
			value: vi.fn().mockResolvedValue(undefined),
			configurable: true,
			writable: true,
		});
	}

	render(
		<ProductShare
			product={product}
			onWhatsAppShare={onWhatsAppShare}
			onFacebookShare={onFacebookShare}
			onCopyLink={onCopyLink}
			onNativeShare={onNativeShare}
			{...props}
		/>,
	);

	return { onWhatsAppShare, onFacebookShare, onCopyLink, onNativeShare };
};

describe("ProductShare", () => {
	beforeEach(() => {
		vi.stubEnv("PUBLIC_SANITY_PROJECT_ID", "fixture-project");
		mockWriteText.mockClear();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
		delete (navigator as { share?: unknown }).share;
	});

	it("renders a heading and the five share options", () => {
		setup();

		expect(screen.getByText(/Gostou\? Compartilhe!/i)).toBeInTheDocument();
		expect(
			screen.getByRole("link", { name: /Compartilhar no WhatsApp/i }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /Compartilhar no Facebook/i }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /Compartilhar no Instagram/i }),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", {
				name: /Abrir compartilhamento nativo do dispositivo/i,
			}),
		).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: /Copiar link do produto/i }),
		).toBeInTheDocument();
	});

	it("opens WhatsApp share URL with an encoded absolute product link", () => {
		const { onWhatsAppShare } = setup();

		fireEvent.click(
			screen.getByRole("link", { name: /Compartilhar no WhatsApp/i }),
		);

		expect(onWhatsAppShare).toHaveBeenCalledTimes(1);
		const url = onWhatsAppShare.mock.calls[0][0];
		expect(url.startsWith("https://wa.me/?text=")).toBe(true);
		expect(url).toContain(encodeURIComponent("*Brigadeiros clássicos*"));
		expect(url).toContain(
			encodeURIComponent("/products/brigadeiros-classicos"),
		);
	});

	it("opens Facebook sharer URL with the encoded absolute product link", () => {
		const { onFacebookShare } = setup();

		fireEvent.click(
			screen.getByRole("button", { name: /Compartilhar no Facebook/i }),
		);

		expect(onFacebookShare).toHaveBeenCalledTimes(1);
		const url = onFacebookShare.mock.calls[0][0];
		expect(
			url.startsWith("https://www.facebook.com/sharer/sharer.php?u="),
		).toBe(true);
		expect(url).toContain(
			encodeURIComponent("/products/brigadeiros-classicos"),
		);
		expect(new URL(url).searchParams.get("u")).toContain(
			"/products/brigadeiros-classicos",
		);
	});

	it("opens the native share sheet for Instagram, falling back to copy link", async () => {
		const { onNativeShare, onCopyLink } = setup(true);

		fireEvent.click(
			screen.getByRole("button", { name: /Compartilhar no Instagram/i }),
		);

		expect(onNativeShare).toHaveBeenCalledTimes(1);
		const data = onNativeShare.mock.calls[0][0];
		expect(data.title).toBe("Brigadeiros clássicos");
		expect(data.text).toContain("*Brigadeiros clássicos*");
		expect(data.url.startsWith("http")).toBe(true);
		expect(new URL(data.url).pathname).toBe("/products/brigadeiros-classicos");
		expect(onCopyLink).not.toHaveBeenCalled();
	});

	it("falls back to copying the link when native share is unavailable for Instagram", async () => {
		const { onNativeShare, onCopyLink } = setup(false);

		fireEvent.click(
			screen.getByRole("button", { name: /Compartilhar no Instagram/i }),
		);

		expect(onNativeShare).not.toHaveBeenCalled();
		expect(onCopyLink).toHaveBeenCalledTimes(1);
		const copiedUrl = onCopyLink.mock.calls[0][0];
		expect(new URL(copiedUrl).pathname).toBe("/products/brigadeiros-classicos");
	});

	it("copies the full absolute product URL to the clipboard", async () => {
		const { onCopyLink } = setup();

		fireEvent.click(
			screen.getByRole("button", { name: /Copiar link do produto/i }),
		);

		expect(onCopyLink).toHaveBeenCalledTimes(1);
		const copiedUrl = onCopyLink.mock.calls[0][0];
		expect(copiedUrl.startsWith("http")).toBe(true);
		expect(new URL(copiedUrl).pathname).toBe("/products/brigadeiros-classicos");

		expect(await screen.findByText(/Copiado!/i)).toBeInTheDocument();
	});

	it("falls back to copying the link when native share is unavailable", async () => {
		const { onCopyLink, onNativeShare } = setup();

		fireEvent.click(
			screen.getByRole("button", {
				name: /Abrir compartilhamento nativo do dispositivo/i,
			}),
		);

		expect(onNativeShare).not.toHaveBeenCalled();
		expect(onCopyLink).toHaveBeenCalledTimes(1);
		const copiedUrl = onCopyLink.mock.calls[0][0];
		expect(new URL(copiedUrl).pathname).toBe("/products/brigadeiros-classicos");
	});

	it("calls native share with an absolute product URL when supported", async () => {
		const { onNativeShare } = setup(true);

		const nativeButton = screen.getByRole("button", {
			name: /Abrir compartilhamento nativo do dispositivo/i,
		});

		fireEvent.click(nativeButton);

		expect(onNativeShare).toHaveBeenCalledTimes(1);
		const data = onNativeShare.mock.calls[0][0];
		expect(data.title).toBe("Brigadeiros clássicos");
		expect(data.text).toContain("*Brigadeiros clássicos*");
		expect(data.url.startsWith("http")).toBe(true);
		expect(new URL(data.url).pathname).toBe("/products/brigadeiros-classicos");
	});
});
