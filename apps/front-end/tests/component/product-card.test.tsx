import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ProductCard from "../../src/components/ProductCard";
import { formatBRLString } from "../../src/components/utils/currency";
import { makeProduct } from "../fixtures/products";

vi.mock("../../src/utils/sanity-client", () => ({
	getSanityClient: vi.fn(() => ({
		projectId: "test-project",
		dataset: "production",
	})),
}));

describe("ProductCard", () => {
	it("shows the available status badge by default", () => {
		render(<ProductCard product={makeProduct()} />);

		expect(screen.getByText("Disponível")).toBeInTheDocument();
		expect(screen.queryByText("Indisponível")).not.toBeInTheDocument();
	});

	it("shows the unavailable status badge", () => {
		render(
			<ProductCard product={makeProduct({ availableForInquiry: false })} />,
		);

		expect(screen.getByText("Indisponível")).toBeInTheDocument();
		expect(screen.queryByText("Disponível")).not.toBeInTheDocument();
	});

	it("shows the original price, discounted price, and discount label for a promotion", () => {
		const { container } = render(
			<ProductCard
				product={makeProduct({
					price: 40,
					discountType: "percentage",
					discountValue: 20,
				})}
			/>,
		);

		expect(screen.getByText("20% de desconto")).toBeInTheDocument();
		expect(container.textContent).toContain(formatBRLString(32));
		expect(container.querySelector("del")).toHaveTextContent(/R\$\s40,00/);
	});

	it("does not show discount elements without a promotion", () => {
		const { container } = render(<ProductCard product={makeProduct()} />);

		expect(container.querySelectorAll("del")).toHaveLength(0);
		expect(screen.queryByText(/de desconto/)).not.toBeInTheDocument();
	});
});
