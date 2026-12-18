import { useCallback, useState } from "react";
import type { Product } from "../../../types";
import { buildImageUrl } from "../../utils/image";
import { withBase } from "../../utils/paths";
import { useCart } from "../cart/useCart";
import PriceDisplay from "../PriceDisplay";
import Toast from "../ui/Toast";
import ArrowIcon from "../utils/ArrowIcon";
import { getProductPricing } from "../utils/discount";
import { MAX_ITEM_NOTES_LENGTH, MAX_ITEM_QUANTITY } from "../utils/orderLimits";
import FormattedPrice from "./FormattedPrice";

interface OrderPageProps {
	product: Product;
}

const OrderPage = ({ product }: OrderPageProps) => {
	const { dispatch } = useCart();
	const [selectedFlavors, setSelectedFlavors] = useState<string[]>([]);
	const [quantity, setQuantity] = useState(1);
	const [notes, setNotes] = useState("");
	const [errorMessage, setErrorMessage] = useState("");
	const [toasts, setToasts] = useState<{ id: string; dismissing: boolean }[]>(
		[],
	);

	const EXIT_DURATION = 300;
	const MAX_VISIBLE_TOASTS = 4;

	function addToast() {
		const id = crypto.randomUUID();

		if (toasts.length >= MAX_VISIBLE_TOASTS) {
			// FIFO: dismiss the oldest toast first, then add the new one.
			setToasts((current) => {
				const next = [...current];
				next[0] = { ...next[0], dismissing: true };
				return next;
			});

			setTimeout(() => {
				setToasts((current) => {
					const next = current.slice(1);
					return [...next, { id, dismissing: false }];
				});
			}, EXIT_DURATION);
		} else {
			setToasts((current) => [...current, { id, dismissing: false }]);
		}
	}

	function dismissToast(id: string) {
		setToasts((current) => {
			const toast = current.find((t) => t.id === id);
			if (!toast) return current;
			return current.map((t) => (t.id === id ? { ...t, dismissing: true } : t));
		});

		setTimeout(() => {
			setToasts((current) => current.filter((t) => t.id !== id));
		}, EXIT_DURATION);
	}

	const dismissToastCallback = useCallback(dismissToast, []);

	const pricing = getProductPricing(
		product.data.price,
		product.data.discountType,
		product.data.discountValue,
	);

	function toggleFlavor(flavor: string) {
		setSelectedFlavors((current) => {
			if (current.includes(flavor)) {
				return current.filter((item) => item !== flavor);
			}
			if (current.length < quantity) {
				return [...current, flavor];
			}
			// With a quantity of one, choosing another flavor replaces the current one.
			return quantity === 1 ? [flavor] : current;
		});
		setErrorMessage("");
	}

	function handleSubmit(event: React.SubmitEvent<HTMLFormElement>) {
		event.preventDefault();

		// Flavors are optional. Only require a selection when the product
		// actually defines flavors; a product without flavors can be ordered
		// as-is with an empty flavors list.
		if (product.data.flavors.length > 0 && selectedFlavors.length === 0) {
			setErrorMessage("Escolha pelo menos um sabor para continuar.");
			return;
		}

		dispatch({
			type: "ADD_ITEM",
			payload: {
				productId: product.data.slug,
				productName: product.data.name,
				quantity,
				flavors: selectedFlavors,
				notes,
			},
		});

		addToast();
		setErrorMessage("");
	}

	return (
		<div className="min-h-screen bg-cream-50 px-5 pb-24 pt-28 sm:px-8 sm:pt-32">
			<div className="mx-auto max-w-5xl">
				<a
					href={withBase(`/products/${product.data.slug}`)}
					className="mb-8 inline-flex items-center gap-2 text-sm font-bold text-cocoa-700 hover:text-blush-600"
				>
					<ArrowIcon direction="left" /> Voltar aos detalhes
				</a>
				<div className="grid gap-8 lg:grid-cols-[0.75fr_1.25fr]">
					<aside className="h-fit overflow-hidden rounded-4xl [corner-shape:squircle] border border-blush-100 bg-white lg:sticky lg:top-28">
						<img
							src={buildImageUrl(product, 800)}
							alt={product.data.imageAlt}
							width="800"
							height="500"
							loading="eager"
							fetchPriority="high"
							decoding="async"
							sizes="(min-width: 1024px) 25vw, calc(100vw - 2.5rem)"
							className="aspect-16/10 w-full object-cover lg:aspect-square"
						/>
						<div className="p-6">
							<p className="text-xs font-semibold uppercase tracking-wider text-blush-600">
								Você está personalizando
							</p>
							<h1 className="mt-2 font-display text-3xl font-bold text-cocoa-900">
								{product.data.name}
							</h1>
							<p className="mt-2 font-bold text-blush-600">
								<PriceDisplay
									price={product.data.price}
									discountType={product.data.discountType}
									discountValue={product.data.discountValue}
								/>{" "}
								por unidade!
							</p>
						</div>
					</aside>

					<form
						onSubmit={handleSubmit}
						className="rounded-4xl [corner-shape:squircle] border border-blush-100 bg-white p-6 shadow-[0_12px_40px_oklch(0.35_0.02_15/_0.06)] sm:p-9"
					>
						<div>
							<span className="text-xs font-semibold uppercase tracking-[0.2em] text-blush-600">
								Personalize seu pedido
							</span>
							<h2 className="mt-2 font-display text-3xl font-bold text-cocoa-900 sm:text-4xl">
								Do seu jeito
							</h2>
						</div>

						{product.data.flavors.length > 0 && (
							<fieldset
								className="mt-9"
								aria-describedby={errorMessage ? "flavor-error" : undefined}
							>
								<legend className="text-base font-semibold text-cocoa-900">
									Escolha o sabor <span className="text-blush-600">*</span>
								</legend>
								<p className="mt-1 text-sm text-cocoa-700">
									{quantity === 1
										? "Escolha um sabor para cada unidade."
										: `Escolha até ${quantity} sabores, um para cada unidade.`}
								</p>
								<div className="mt-4 grid gap-3 sm:grid-cols-2">
									{product.data.flavors.map((flavor) => {
										const isSelected = selectedFlavors.includes(flavor);
										return (
											<label
												key={flavor}
												className={`flex cursor-pointer items-center gap-3 rounded-2xl [corner-shape:squircle] border p-4 font-semibold transition ${
													isSelected
														? "border-blush-500 bg-blush-100 text-cocoa-900 ring-1 ring-blush-500"
														: "border-blush-200 bg-cream-50 text-cocoa-700 hover:border-blush-400"
												}`}
											>
												<input
													type="checkbox"
													name="sabores"
													value={flavor}
													checked={isSelected}
													onChange={() => toggleFlavor(flavor)}
													className="size-5 accent-blush-500"
												/>
												{flavor}
											</label>
										);
									})}
								</div>
								{errorMessage && (
									<p
										id="flavor-error"
										role="alert"
										className="mt-3 text-sm font-bold text-red-700"
									>
										{errorMessage}
									</p>
								)}
							</fieldset>
						)}

						<fieldset className="mt-8">
							<legend
								id="quantity-label"
								className="text-base font-semibold text-cocoa-900"
							>
								Quantidade
							</legend>
							<div className="mt-3 inline-flex items-center rounded-full [corner-shape:squircle] border border-blush-200 bg-blush-50 p-1">
								<button
									type="button"
									onClick={() => {
										const next = Math.max(1, quantity - 1);
										setQuantity(next);
										setSelectedFlavors((current) => current.slice(0, next));
									}}
									disabled={quantity === 1}
									aria-label="Diminuir quantidade"
									className="flex size-11 items-center justify-center rounded-full [corner-shape:squircle] bg-white/70 border-t-white/40 text-2xl font-medium text-cocoa-900 shadow-lit active:shadow-pressed transition hover:bg-white backdrop-blur-sm disabled:cursor-not-allowed disabled:opacity-30"
								>
									−
								</button>
								<output
									aria-live="polite"
									aria-label={`Quantidade: ${quantity}`}
									className="min-w-14 text-center text-lg font-semibold text-cocoa-900"
								>
									{quantity}
								</output>
								<button
									type="button"
									onClick={() =>
										setQuantity((value) =>
											Math.min(MAX_ITEM_QUANTITY, value + 1),
										)
									}
									disabled={quantity >= MAX_ITEM_QUANTITY}
									aria-label="Aumentar quantidade"
									className="flex size-11 items-center justify-center rounded-full [corner-shape:squircle] bg-white/70 border-t-white/40 text-2xl font-medium text-cocoa-900 shadow-lit active:shadow-pressed transition hover:bg-white backdrop-blur-sm disabled:cursor-not-allowed disabled:opacity-30"
								>
									+
								</button>
							</div>
							{quantity >= MAX_ITEM_QUANTITY && (
								<p className="mt-2 text-sm text-cocoa-700">
									Máximo de {MAX_ITEM_QUANTITY} unidades por item.
								</p>
							)}
						</fieldset>

						<div
							aria-live="polite"
							className="mt-8 grid gap-3 rounded-4xl [corner-shape:squircle] border border-blush-200 bg-blush-50 p-5 sm:grid-cols-3"
						>
							<div>
								<p className="text-xs font-medium uppercase tracking-wider text-cocoa-700">
									Valor unitário
								</p>
								<p className="mt-1 text-xl font-semibold text-cocoa-900">
									<PriceDisplay
										price={product.data.price}
										discountType={product.data.discountType}
										discountValue={product.data.discountValue}
										variant="small"
									/>
								</p>
							</div>
							<div>
								<p className="text-xs font-medium uppercase tracking-wider text-cocoa-700">
									Quantidade
								</p>
								<p className="mt-1 font-semibold text-cocoa-900">{quantity}</p>
							</div>
							<div>
								<p className="text-xs font-medium uppercase tracking-wider text-cocoa-700">
									Subtotal
								</p>
								<p className="mt-1 text-xl font-semibold text-blush-600">
									{pricing.finalPrice === null ? (
										"A confirmar"
									) : (
										<FormattedPrice value={pricing.finalPrice * quantity} />
									)}
								</p>
							</div>
						</div>

						<div className="mt-8">
							<label
								htmlFor="notes"
								className="text-base font-semibold text-cocoa-900"
							>
								Observações{" "}
								<span className="font-normal text-cocoa-700">(opcional)</span>
							</label>
							<textarea
								id="notes"
								value={notes}
								onChange={(event) => setNotes(event.target.value)}
								maxLength={MAX_ITEM_NOTES_LENGTH}
								rows={5}
								placeholder="Alguma preferência ou detalhe sobre seu pedido?"
								className="mt-3 w-full resize-none rounded-4xl [corner-shape:squircle] border border-blush-200 bg-cream-50 px-4 py-3 text-cocoa-900 outline-none transition placeholder:text-cocoa-700/60 focus:border-blush-500 focus:ring-2 focus:ring-blush-200"
							/>
							<p className="mt-1 text-right text-xs text-cocoa-500">
								{notes.length}/{MAX_ITEM_NOTES_LENGTH} caracteres
							</p>
						</div>

						<button
							type="submit"
							className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full [corner-shape:squircle] bg-cocoa-900/90 border-t-white/20 px-8 py-4 font-semibold text-white shadow-lit active:shadow-pressed transition hover:bg-cocoa-800 backdrop-blur-sm"
						>
							Adicionar ao carrinho
							<ArrowIcon />
						</button>
						<p className="mt-3 text-center text-xs leading-relaxed text-cocoa-700">
							Esta etapa apenas confirma o item. O envio e o pagamento serão
							combinados depois.
						</p>
					</form>
					{toasts.map((toast, index) => (
						<Toast
							key={toast.id}
							id={toast.id}
							index={index}
							dismissing={toast.dismissing}
							title="Item adicionado ao carrinho!"
							variant="success"
							durationMs={3000}
							onDismiss={dismissToastCallback}
						/>
					))}
				</div>
			</div>
		</div>
	);
};

export default OrderPage;
