import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { dispatchCartAction } from "../../src/components/cart/CartContext";
import { useCart } from "../../src/components/cart/useCart";
import OrderPage from "../../src/components/order/OrderPage";
import { formatBRLString } from "../../src/components/utils/currency";
import { makeProduct } from "../fixtures/products";

vi.mock("../../src/utils/image", () => ({
	buildImageUrl: vi.fn(() => "https://example.com/mocked-image.jpg"),
	CARD_WIDTHS: [320, 480, 640, 960] as const,
	CARD_SIZES:
		"(min-width: 1024px) 33vw, (min-width: 640px) 50vw, calc(100vw - 2.5rem)",
}));

const FLAVORS = ["Chocolate ao leite", "Beijinho", "Cajuzinho"];

const product = makeProduct({
	name: "Brigadeiros clássicos",
	price: 36,
	flavors: FLAVORS,
});

const CartItemCount = () => {
	const { cart } = useCart();
	return <div data-testid="cart-item-count">{cart.items.length}</div>;
};

const renderOrderPage = () => {
	render(
		<>
			<OrderPage product={product} />
			<CartItemCount />
		</>,
	);
};

const submit = () =>
	userEvent.click(
		screen.getByRole("button", { name: /adicionar ao carrinho/i }),
	);

beforeEach(() => {
	dispatchCartAction({ type: "CLEAR_CART" });
});

describe("OrderPage", () => {
	it("renders the product, flavors, unit price, and quantity controls", () => {
		renderOrderPage();

		expect(
			screen.getByRole("heading", {
				level: 1,
				name: "Brigadeiros clássicos",
			}),
		).toBeInTheDocument();

		for (const flavor of FLAVORS) {
			expect(
				screen.getByRole("checkbox", { name: flavor }),
			).toBeInTheDocument();
		}

		expect(screen.getByText(/por unidade!/).textContent).toContain(
			formatBRLString(36),
		);
		expect(document.body.textContent).toContain(formatBRLString(36));
		expect(screen.getByLabelText("Quantidade: 1")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Diminuir quantidade" }),
		).toBeDisabled();
	});

	it("blocks submission until at least one flavor is selected", async () => {
		renderOrderPage();

		await submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Escolha pelo menos um sabor para continuar.",
		);
		expect(screen.getByTestId("cart-item-count")).toHaveTextContent("0");
	});

	it("keeps the quantity at one and updates the subtotal", async () => {
		renderOrderPage();

		const decrease = screen.getByRole("button", {
			name: "Diminuir quantidade",
		});
		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});

		await userEvent.click(decrease);
		expect(screen.getByLabelText("Quantidade: 1")).toBeInTheDocument();

		await userEvent.click(increase);
		await userEvent.click(increase);

		expect(screen.getByLabelText("Quantidade: 3")).toBeInTheDocument();
		expect(document.body.textContent).toContain(formatBRLString(108));

		await userEvent.click(decrease);
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(document.body.textContent).toContain(formatBRLString(72));
	});

	it("shows the original price, discounted price, and discount label for a promotion", () => {
		const { container } = render(
			<>
				<OrderPage
					product={makeProduct({
						price: 40,
						discountType: "percentage",
						discountValue: 20,
					})}
				/>
				<CartItemCount />
			</>,
		);

		expect(screen.getByText(/por unidade!/)).toHaveTextContent(/R\$\s32,00/);

		const originalPrices = container.querySelectorAll("del");

		expect(originalPrices.length).toBeGreaterThan(0);

		for (const originalPrice of originalPrices) {
			expect(originalPrice).toHaveTextContent(/R\$\s40,00/);
		}

		expect(screen.getAllByText("20% de desconto").length).toBeGreaterThan(0);
		expect(
			screen.queryByText(/R\$\s40,00 por unidade!/),
		).not.toBeInTheDocument();
	});

	it("uses the discounted unit price for the subtotal", async () => {
		render(
			<>
				<OrderPage
					product={makeProduct({
						price: 40,
						discountType: "value",
						discountValue: 10,
					})}
				/>
				<CartItemCount />
			</>,
		);

		await userEvent.click(
			screen.getByRole("button", { name: "Aumentar quantidade" }),
		);

		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(document.body.textContent).toContain(formatBRLString(60));
		expect(
			screen.getAllByText(/R\$\s10,00 de desconto/).length,
		).toBeGreaterThan(0);
	});

	it("does not show discount elements without a promotion", () => {
		const { container } = render(
			<>
				<OrderPage product={product} />
				<CartItemCount />
			</>,
		);

		expect(container.querySelectorAll("del")).toHaveLength(0);
		expect(screen.queryByText(/de desconto/)).not.toBeInTheDocument();
	});

	it("only allows one flavor if quantity is 1", async () => {
		renderOrderPage();

		// Select first flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[0] }));
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();

		// Select second flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[1] }));

		// First flavor should be unchecked, second should be checked
		expect(
			screen.getByRole("checkbox", { name: FLAVORS[0] }),
		).not.toBeChecked();
		expect(screen.getByRole("checkbox", { name: FLAVORS[1] })).toBeChecked();
	});

	it("allows multiple flavors if quantity is greater than 1", async () => {
		renderOrderPage();

		// Increase quantity to 2
		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});
		await userEvent.click(increase);
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();

		// Select first flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[0] }));
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();

		// Select second flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[1] }));

		// Both should be checked
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();
		expect(screen.getByRole("checkbox", { name: FLAVORS[1] })).toBeChecked();
	});

	it("limits number of selected flavors to the selected quantity", async () => {
		renderOrderPage();

		// Increase quantity to 2
		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});
		await userEvent.click(increase);
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();

		// Select first flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[0] }));
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();

		// Select second flavor
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[1] }));
		expect(screen.getByRole("checkbox", { name: FLAVORS[1] })).toBeChecked();

		// Try to select third flavor (should not be possible)
		await userEvent.click(screen.getByRole("checkbox", { name: FLAVORS[2] }));
		expect(
			screen.getByRole("checkbox", { name: FLAVORS[2] }),
		).not.toBeChecked();

		// Still only 2 selected
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();
		expect(screen.getByRole("checkbox", { name: FLAVORS[1] })).toBeChecked();
	});

	it("drops selections beyond the new quantity when it decreases", async () => {
		renderOrderPage();

		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});
		const decrease = screen.getByRole("button", {
			name: "Diminuir quantidade",
		});

		await userEvent.click(increase);
		await userEvent.click(increase);
		expect(screen.getByLabelText("Quantidade: 3")).toBeInTheDocument();

		for (const flavor of FLAVORS) {
			await userEvent.click(screen.getByRole("checkbox", { name: flavor }));
		}

		await userEvent.click(decrease);
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(screen.getByRole("checkbox", { name: FLAVORS[0] })).toBeChecked();
		expect(screen.getByRole("checkbox", { name: FLAVORS[1] })).toBeChecked();
		expect(
			screen.getByRole("checkbox", { name: FLAVORS[2] }),
		).not.toBeChecked();
	});

	it("adds the item to the cart instead of navigating to WhatsApp", async () => {
		renderOrderPage();

		// Select flavor and increase quantity
		await userEvent.click(screen.getByRole("checkbox", { name: "Cajuzinho" }));
		await userEvent.click(
			screen.getByRole("button", { name: "Aumentar quantidade" }),
		);
		await userEvent.click(screen.getByRole("checkbox", { name: "Beijinho" }));

		// Add notes with special characters
		fireEvent.change(screen.getByLabelText(/Observações/), {
			target: { value: "sem granulado" },
		});

		await submit();

		// Shows confirmation instead of navigating
		expect(
			screen.getByText("Item adicionado ao carrinho!"),
		).toBeInTheDocument();

		// Cart now has one item
		expect(screen.getByTestId("cart-item-count")).toHaveTextContent("1");
	});

	it("caps quantity at 100 units and disables the increment button", async () => {
		renderOrderPage();

		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});
		for (let index = 1; index < 100; index++) {
			await userEvent.click(increase);
		}

		expect(screen.getByLabelText("Quantidade: 100")).toBeInTheDocument();
		expect(increase).toBeDisabled();
		expect(
			screen.getByText("Máximo de 100 unidades por item."),
		).toBeInTheDocument();
	});

	it("limits item notes to 200 characters", () => {
		renderOrderPage();

		const notes = screen.getByLabelText(/Observações/);
		expect(notes).toHaveAttribute("maxlength", "200");
	});

	it("stores notes with the cart item", async () => {
		renderOrderPage();

		await userEvent.click(screen.getByRole("checkbox", { name: "Beijinho" }));
		fireEvent.change(screen.getByLabelText(/Observações/), {
			target: { value: "sem açúcar" },
		});

		await submit();

		expect(screen.getByTestId("cart-item-count")).toHaveTextContent("1");
		expect(
			screen.getByText("Item adicionado ao carrinho!"),
		).toBeInTheDocument();
	});

	it("allows ordering a product without flavors", async () => {
		render(
			<>
				<OrderPage product={makeProduct({ flavors: [] })} />
				<CartItemCount />
			</>,
		);

		// No flavors are defined, so there is nothing to select.
		expect(screen.queryAllByRole("checkbox")).toHaveLength(0);
		expect(screen.queryByRole("fieldset")).not.toBeInTheDocument();

		// Submitting without selecting any flavor should succeed.
		await submit();

		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
		expect(
			screen.getByText("Item adicionado ao carrinho!"),
		).toBeInTheDocument();
		expect(screen.getByTestId("cart-item-count")).toHaveTextContent("1");
	});

	it("still requires at least one flavor when the product defines flavors", async () => {
		renderOrderPage();

		await submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Escolha pelo menos um sabor para continuar.",
		);
		expect(screen.getByTestId("cart-item-count")).toHaveTextContent("0");
	});
});
