import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import OrderPage from "../../src/components/order/OrderPage";
import { formatBRLString } from "../../src/components/utils/currency";
import { makeProduct } from "../fixtures/products";

const FLAVORS = ["Chocolate ao leite", "Beijinho", "Cajuzinho"];

const product = makeProduct({
	name: "Brigadeiros clássicos",
	price: 36,
	flavors: FLAVORS,
});

const renderOrderPage = () => {
	const onNavigate = vi.fn();

	render(<OrderPage product={product} onNavigate={onNavigate} />);

	return onNavigate;
};

const submit = () =>
	userEvent.click(screen.getByRole("button", { name: /adicionar ao pedido/i }));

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
		const onNavigate = renderOrderPage();

		await submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Escolha pelo menos um sabor para continuar.",
		);
		expect(onNavigate).not.toHaveBeenCalled();

		await userEvent.click(screen.getByRole("checkbox", { name: "Beijinho" }));

		expect(screen.queryByRole("alert")).not.toBeInTheDocument();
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
			<OrderPage
				product={makeProduct({
					price: 40,
					discountType: "percentage",
					discountValue: 20,
				})}
				onNavigate={vi.fn()}
			/>,
		);

		expect(screen.getByText(/por unidade!/)).toHaveTextContent(
			/R\$\s32,00/,
		);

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
			<OrderPage
				product={makeProduct({
					price: 40,
					discountType: "value",
					discountValue: 10,
				})}
				onNavigate={vi.fn()}
			/>,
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
			<OrderPage product={product} onNavigate={vi.fn()} />,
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

	it("navigates to a correctly encoded WhatsApp inquiry", async () => {
		vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "+55 (11) 99999-9999");
		const onNavigate = renderOrderPage();

		// 1. Select first flavor (quantity is 1)
		await userEvent.click(screen.getByRole("checkbox", { name: "Cajuzinho" }));
		// 2. Select second flavor (quantity is 1) -> should replace the first one
		await userEvent.click(
			screen.getByRole("checkbox", { name: "Chocolate ao leite" }),
		);
		// 3. Increase quantity to 2
		await userEvent.click(
			screen.getByRole("button", { name: "Aumentar quantidade" }),
		);
		// 4. Select third flavor (quantity is 2) -> should allow multiple
		await userEvent.click(screen.getByRole("checkbox", { name: "Beijinho" }));
		// 5. Notes preserve special characters through URL encoding.
		fireEvent.change(screen.getByLabelText(/Observações/), {
			target: { value: "  sem açúcar\nembalar 50% + café #1  " },
		});

		await submit();

		expect(onNavigate).toHaveBeenCalledOnce();

		const url = onNavigate.mock.calls[0]?.[0] as string;
		const parsed = new URL(url);

		expect(parsed.origin).toBe("https://wa.me");
		expect(parsed.pathname).toBe("/5511999999999");
		expect(url).toContain("%25");
		expect(url).toContain("%2B");
		expect(url).toContain("%23");

		const message = parsed.searchParams.get("text") ?? "";

		expect(message).toContain(
			"Olá! Gostaria de solicitar um pedido na *Brigadelirio*.",
		);
		expect(message).toContain("*Brigadeiros clássicos*");
		expect(message).toContain("Sabores: Chocolate ao leite, Beijinho");
		expect(message).toContain("Quantidade: 2");
		expect(message).toContain("Valor unitário: R$\u00a036,00");
		expect(message).toContain("Subtotal: R$\u00a072,00");
		expect(message).toContain("Observações: sem açúcar\nembalar 50% + café #1");
		expect(message).toContain(
			"Entendo que este envio não confirma o pedido nem realiza pagamento.",
		);
		expect(message).not.toContain("NaN");
	});

	it("pins the current behavior for a product without flavors", async () => {
		const onNavigate = vi.fn();
		render(
			<OrderPage
				product={makeProduct({ flavors: [] })}
				onNavigate={onNavigate}
			/>,
		);

		expect(screen.queryAllByRole("checkbox")).toHaveLength(0);

		await submit();

		expect(screen.getByRole("alert")).toHaveTextContent(
			"Escolha pelo menos um sabor para continuar.",
		);
		expect(onNavigate).not.toHaveBeenCalled();
	});
});
