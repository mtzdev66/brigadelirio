import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import OrderPage from "../../src/components/order/OrderPage";
import { formatBRL } from "../../src/components/utils/currency";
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

		expect(screen.getByText(/^R\$\s36,00 por unidade!$/)).toBeInTheDocument();
		expect(screen.getAllByText(/^R\$\s36,00$/).length).toBeGreaterThan(0);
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
		expect(screen.getByText(/^R\$\s108,00$/)).toBeInTheDocument();

		await userEvent.click(decrease);
		expect(screen.getByLabelText("Quantidade: 2")).toBeInTheDocument();
		expect(screen.getByText(/^R\$\s72,00$/)).toBeInTheDocument();
	});

	it("navigates to a correctly encoded WhatsApp inquiry", async () => {
		vi.stubEnv("PUBLIC_BRIGADELIRIO_WHATSAPP_NUMBER", "+55 (11) 99999-9999");
		const onNavigate = renderOrderPage();

		// Selection order must be preserved in the message.
		await userEvent.click(screen.getByRole("checkbox", { name: "Cajuzinho" }));
		await userEvent.click(
			screen.getByRole("checkbox", { name: "Chocolate ao leite" }),
		);
		await userEvent.click(
			screen.getByRole("button", { name: "Aumentar quantidade" }),
		);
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
		expect(message).toContain("Sabores: Cajuzinho, Chocolate ao leite");
		expect(message).toContain("Quantidade: 2");
		expect(message).toContain(`Valor unitário: ${formatBRL(36)}`);
		expect(message).toContain(`Subtotal: ${formatBRL(72)}`);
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
