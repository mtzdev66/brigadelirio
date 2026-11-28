import { useState } from "react";
import type { Product } from "../../../types";
import { withBase } from "../../utils/paths";
import PriceDisplay from "../PriceDisplay";
import { createOrderMessage, createWhatsAppUrl } from "../services/whatsapp";
import ArrowIcon from "../utils/ArrowIcon";
import { getProductPricing } from "../utils/discount";
import FormattedPrice from "./FormattedPrice";

interface OrderPageProps {
	product: Product;
	/**
	 * Injected for tests; production submits to WhatsApp by assigning the URL to
	 * the current location.
	 */
	onNavigate?: (url: string) => void;
}

const navigateToWhatsApp = (url: string) => {
	window.location.href = url;
};

const OrderPage = ({
	product,
	onNavigate = navigateToWhatsApp,
}: OrderPageProps) => {
	const [selectedFlavors, setSelectedFlavors] = useState<string[]>([]);
	const [quantity, setQuantity] = useState(1);
	const [notes, setNotes] = useState("");
	const [errorMessage, setErrorMessage] = useState("");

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

		if (selectedFlavors.length === 0) {
			setErrorMessage("Escolha pelo menos um sabor para continuar.");
			return;
		}

		const message = createOrderMessage({
			product,
			flavors: selectedFlavors,
			quantity,
			notes,
		});

		onNavigate(createWhatsAppUrl(message));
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
					<aside className="h-fit overflow-hidden rounded-4xl border border-blush-100 bg-white lg:sticky lg:top-28">
						<img
							src={product.data.image}
							alt={product.data.imageAlt}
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
						className="rounded-4xl border border-blush-100 bg-white p-6 shadow-[0_12px_40px_rgba(90,50,50,0.06)] sm:p-9"
					>
						<div>
							<span className="text-xs font-semibold uppercase tracking-[0.2em] text-blush-600">
								Personalize seu pedido
							</span>
							<h2 className="mt-2 font-display text-3xl font-bold text-cocoa-900 sm:text-4xl">
								Do seu jeito
							</h2>
						</div>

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
											className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-4 font-semibold transition ${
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

						<fieldset className="mt-8">
							<legend
								id="quantity-label"
								className="text-base font-semibold text-cocoa-900"
							>
								Quantidade
							</legend>
							<div className="mt-3 inline-flex items-center rounded-full border border-blush-200 bg-blush-50 p-1">
								<button
									type="button"
									onClick={() => {
										const next = Math.max(1, quantity - 1);
										setQuantity(next);
										setSelectedFlavors((current) => current.slice(0, next));
									}}
									disabled={quantity === 1}
									aria-label="Diminuir quantidade"
									className="flex size-11 items-center justify-center rounded-full text-2xl font-medium text-cocoa-900 transition hover:bg-white disabled:cursor-not-allowed disabled:opacity-30"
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
									onClick={() => setQuantity((value) => value + 1)}
									aria-label="Aumentar quantidade"
									className="flex size-11 items-center justify-center rounded-full text-2xl font-medium text-cocoa-900 transition hover:bg-white"
								>
									+
								</button>
							</div>
						</fieldset>

						<div
							aria-live="polite"
							className="mt-8 grid gap-3 rounded-2xl border border-blush-200 bg-blush-50 p-5 sm:grid-cols-3"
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
								rows={5}
								placeholder="Alguma preferência ou detalhe sobre seu pedido?"
								className="mt-3 w-full resize-none rounded-2xl border border-blush-200 bg-cream-50 px-4 py-3 text-cocoa-900 outline-none transition placeholder:text-cocoa-700/60 focus:border-blush-500 focus:ring-2 focus:ring-blush-200"
							/>
						</div>

						<button
							type="submit"
							className="mt-8 inline-flex w-full items-center justify-center gap-2 rounded-full bg-cocoa-900 px-8 py-4 font-semibold text-white shadow-lg transition hover:bg-cocoa-800"
						>
							Adicionar ao pedido
							<ArrowIcon />
						</button>
						<p className="mt-3 text-center text-xs leading-relaxed text-cocoa-700">
							Esta etapa apenas confirma o item. O envio e o pagamento serão
							combinados depois.
						</p>
					</form>
				</div>
			</div>
		</div>
	);
};

export default OrderPage;
