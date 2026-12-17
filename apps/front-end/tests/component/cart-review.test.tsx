import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useEffect } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
	type CartAction,
	dispatchCartAction,
} from "../../src/components/cart/CartContext";
import CartReview from "../../src/components/cart/CartReview";
import { useCart } from "../../src/components/cart/useCart";

const products = {
	"brigadeiros-classicos": {
		price: 36,
		discountType: undefined as "percentage" | "value" | null | undefined,
		discountValue: undefined as number | null | undefined,
	},
	"caixa-afeto": {
		price: 55.5,
		discountType: undefined as "percentage" | "value" | null | undefined,
		discountValue: undefined as number | null | undefined,
	},
};

/**
 * Wrapper that seeds the cart with given items on mount, then renders children.
 */
const SeedCart = ({
	items,
	children,
}: {
	items: Array<Extract<CartAction, { type: "ADD_ITEM" }>["payload"]>;
	children: React.ReactNode;
}) => {
	const { dispatch } = useCart();

	useEffect(() => {
		for (const item of items) {
			dispatch({ type: "ADD_ITEM", payload: item });
		}
	}, [items, dispatch]);

	return <>{children}</>;
};

beforeEach(() => {
	dispatchCartAction({ type: "CLEAR_CART" });
});

describe("CartReview", () => {
	it("renders empty state when cart is empty", () => {
		render(<CartReview products={products} />);

		expect(screen.getByText("Seu carrinho está vazio")).toBeInTheDocument();
		expect(screen.getByText("Ver todos os produtos")).toBeInTheDocument();
	});

	it("renders cart items with quantities and subtotals", () => {
		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 2,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		expect(screen.getByText("Brigadeiros clássicos")).toBeInTheDocument();
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(document.body.textContent).toContain("72");
	});

	it("shows the order total across multiple items", () => {
		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 2,
						flavors: ["Chocolate ao leite"],
					},
					{
						productId: "caixa-afeto",
						productName: "Caixa Afeto",
						quantity: 1,
						flavors: ["Chocolate belga"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		expect(screen.getByText("Brigadeiros clássicos")).toBeInTheDocument();
		expect(screen.getByText("Caixa Afeto")).toBeInTheDocument();
		expect(document.body.textContent).toContain("127,50");
	});

	it("allows increasing item quantity", async () => {
		const user = userEvent.setup();

		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 1,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		const increase = screen.getByRole("button", {
			name: "Aumentar quantidade",
		});
		await user.click(increase);

		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(document.body.textContent).toContain("72");
	});

	it("removes an item from the cart", async () => {
		const user = userEvent.setup();

		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 1,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		expect(screen.getByText("Brigadeiros clássicos")).toBeInTheDocument();

		const remove = screen.getByRole("button", { name: "Remover item" });
		await user.click(remove);

		expect(screen.queryByText("Brigadeiros clássicos")).not.toBeInTheDocument();
		expect(screen.getByText("Seu carrinho está vazio")).toBeInTheDocument();
	});

	it("shows the unit price and disables increment at the quantity limit", () => {
		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 100,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		expect(screen.getByText(/Valor unitário:/)).toBeInTheDocument();
		expect(document.body.textContent).toContain("36,00");
		expect(
			screen.getByRole("button", { name: "Aumentar quantidade" }),
		).toBeDisabled();
	});

	it("limits order notes to 300 characters", () => {
		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 1,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} />
			</SeedCart>,
		);

		const notes = screen.getByLabelText(/Observações para todo o pedido/i);
		expect(notes).toHaveAttribute("maxlength", "300");
		expect(screen.getByText("0/300 caracteres")).toBeInTheDocument();
	});

	it("finalizes the order into a WhatsApp URL and clears the cart", async () => {
		vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "5511999999999");
		const user = userEvent.setup();
		const navigated: string[] = [];

		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 1,
						flavors: ["Chocolate ao leite"],
						notes: "sem granulado",
					},
				]}
			>
				<CartReview
					products={products}
					onNavigate={(url) => navigated.push(url)}
				/>
			</SeedCart>,
		);

		await user.type(
			screen.getByLabelText(/Observações para todo o pedido/i),
			"entregar à tarde",
		);
		await user.click(screen.getByRole("button", { name: "Finalizar pedido" }));

		expect(navigated).toHaveLength(1);
		const url = new URL(navigated[0]);
		expect(url.origin).toBe("https://wa.me");
		expect(url.pathname).toBe("/5511999999999");
		const message = url.searchParams.get("text") ?? "";
		expect(message).toContain("*Brigadeiros clássicos*");
		expect(message).toContain("Observações: sem granulado");
		expect(message).toContain("Observações: entregar à tarde");
		expect(screen.getByText("Seu carrinho está vazio")).toBeInTheDocument();
	});

	it("keeps the cart when the WhatsApp number is not configured", async () => {
		vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "");
		const user = userEvent.setup();

		render(
			<SeedCart
				items={[
					{
						productId: "brigadeiros-classicos",
						productName: "Brigadeiros clássicos",
						quantity: 1,
						flavors: ["Chocolate ao leite"],
					},
				]}
			>
				<CartReview products={products} onNavigate={() => undefined} />
			</SeedCart>,
		);

		await user.click(screen.getByRole("button", { name: "Finalizar pedido" }));

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Não foi possível abrir o WhatsApp agora. Tente novamente.",
		);
		expect(screen.getByText("Brigadeiros clássicos")).toBeInTheDocument();
	});
});
