import { describe, expect, it } from "vitest";
import {
	type Cart,
	type CartAction,
	cartReducer,
} from "../../src/components/cart/CartContext";

const initialCart: Cart = { items: [] };

const addItem = (
	overrides: Partial<Extract<CartAction, { type: "ADD_ITEM" }>["payload"]> = {},
): CartAction => ({
	type: "ADD_ITEM",
	payload: {
		productId: "brigadeiros-classicos",
		productName: "Brigadeiros clássicos",
		quantity: 1,
		flavors: ["Chocolate ao leite", "Beijinho"],
		...overrides,
	},
});

describe("cartReducer", () => {
	it("starts with an empty cart", () => {
		const state = cartReducer(initialCart, { type: "CLEAR_CART" });

		expect(state.items).toEqual([]);
	});

	it("adds a new line item", () => {
		const state = cartReducer(initialCart, addItem());

		expect(state.items).toHaveLength(1);
		expect(state.items[0]).toMatchObject({
			productId: "brigadeiros-classicos",
			productName: "Brigadeiros clássicos",
			quantity: 1,
			flavors: ["Chocolate ao leite", "Beijinho"],
		});
		expect(state.items[0].id).toBe(
			"brigadeiros-classicos::Beijinho::Chocolate ao leite",
		);
	});

	it("merges quantity when the same product and flavors are added again", () => {
		const first = cartReducer(initialCart, addItem({ quantity: 2 }));
		const second = cartReducer(first, addItem({ quantity: 3 }));

		expect(second.items).toHaveLength(1);
		expect(second.items[0].quantity).toBe(5);
		expect(second.items[0].notes).toBeUndefined();
	});

	it("merges flavors regardless of selection order", () => {
		const first = cartReducer(
			initialCart,
			addItem({ flavors: ["Beijinho", "Chocolate ao leite"] }),
		);
		const second = cartReducer(
			first,
			addItem({ flavors: ["Chocolate ao leite", "Beijinho"] }),
		);

		expect(second.items).toHaveLength(1);
		expect(second.items[0].quantity).toBe(2);
	});

	it("stores notes with the line item", () => {
		const state = cartReducer(initialCart, addItem({ notes: "sem granulado" }));

		expect(state.items).toHaveLength(1);
		expect(state.items[0].notes).toBe("sem granulado");
	});

	it("trims notes and drops whitespace-only notes", () => {
		const trimmed = cartReducer(
			initialCart,
			addItem({ notes: "  sem granulado  " }),
		);
		const blank = cartReducer(
			initialCart,
			addItem({ notes: "   ", flavors: ["Beijinho"] }),
		);

		expect(trimmed.items[0].notes).toBe("sem granulado");
		expect(blank.items[0].notes).toBeUndefined();
	});

	it("keeps separate line items when notes differ", () => {
		const first = cartReducer(initialCart, addItem({ notes: "sem granulado" }));
		const second = cartReducer(first, addItem({ notes: "com granulado" }));

		expect(second.items).toHaveLength(2);
		expect(second.items.map((item) => item.notes)).toEqual([
			"sem granulado",
			"com granulado",
		]);
	});

	it("merges identical items with the same notes", () => {
		const first = cartReducer(
			initialCart,
			addItem({ quantity: 1, notes: "sem granulado" }),
		);
		const second = cartReducer(
			first,
			addItem({ quantity: 2, notes: "sem granulado" }),
		);

		expect(second.items).toHaveLength(1);
		expect(second.items[0].quantity).toBe(3);
	});

	it("keeps separate line items for the same product with different flavors", () => {
		const first = cartReducer(
			initialCart,
			addItem({ flavors: ["Chocolate ao leite"] }),
		);
		const second = cartReducer(first, addItem({ flavors: ["Beijinho"] }));

		expect(second.items).toHaveLength(2);
		expect(second.items.map((item) => item.quantity)).toEqual([1, 1]);
	});

	it("keeps separate line items for different products", () => {
		const first = cartReducer(initialCart, addItem());
		const second = cartReducer(
			first,
			addItem({ productId: "caixa-afeto", productName: "Caixa Afeto" }),
		);

		expect(second.items).toHaveLength(2);
	});

	it("removes an item by id", () => {
		const withItem = cartReducer(initialCart, addItem());
		const itemId = withItem.items[0].id;
		const state = cartReducer(withItem, {
			type: "REMOVE_ITEM",
			payload: { id: itemId },
		});

		expect(state.items).toHaveLength(0);
	});

	it("does not fail when removing a missing id", () => {
		const state = cartReducer(initialCart, {
			type: "REMOVE_ITEM",
			payload: { id: "nonexistent-id" },
		});

		expect(state.items).toEqual([]);
	});

	it("updates the quantity of an existing item", () => {
		const withItem = cartReducer(initialCart, addItem({ quantity: 1 }));
		const itemId = withItem.items[0].id;
		const state = cartReducer(withItem, {
			type: "UPDATE_QUANTITY",
			payload: { id: itemId, quantity: 4 },
		});

		expect(state.items[0].quantity).toBe(4);
	});

	it("clamps quantity to a minimum of 1", () => {
		const withItem = cartReducer(initialCart, addItem({ quantity: 2 }));
		const itemId = withItem.items[0].id;
		const state = cartReducer(withItem, {
			type: "UPDATE_QUANTITY",
			payload: { id: itemId, quantity: 0 },
		});

		expect(state.items[0].quantity).toBe(1);
	});

	it("clamps quantity to the maximum allowed per item", () => {
		const withItem = cartReducer(initialCart, addItem({ quantity: 99 }));
		const itemId = withItem.items[0].id;
		const updated = cartReducer(withItem, {
			type: "UPDATE_QUANTITY",
			payload: { id: itemId, quantity: 150 },
		});
		const merged = cartReducer(updated, addItem({ quantity: 5 }));

		expect(updated.items[0].quantity).toBe(100);
		expect(merged.items[0].quantity).toBe(100);
	});

	it("clamps quantity on add to the maximum allowed per item", () => {
		const state = cartReducer(initialCart, addItem({ quantity: 1000 }));

		expect(state.items[0].quantity).toBe(100);
	});

	it("caps notes at the maximum allowed length", () => {
		const state = cartReducer(initialCart, addItem({ notes: "x".repeat(250) }));

		expect(state.items[0].notes).toHaveLength(200);
	});

	it("clears the cart", () => {
		const withItems = cartReducer(
			cartReducer(initialCart, addItem()),
			addItem({ productId: "caixa-afeto", productName: "Caixa Afeto" }),
		);

		expect(withItems.items).toHaveLength(2);

		const state = cartReducer(withItems, { type: "CLEAR_CART" });

		expect(state.items).toHaveLength(0);
	});

	it("ignores unknown actions", () => {
		const state = cartReducer(initialCart, {
			type: "UNKNOWN",
		} as unknown as CartAction);

		expect(state).toBe(initialCart);
	});
});
