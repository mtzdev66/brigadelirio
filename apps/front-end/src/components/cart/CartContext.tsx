import { useCallback, useSyncExternalStore } from "react";
import {
	clampQuantity,
	clampText,
	MAX_ITEM_NOTES_LENGTH,
} from "../utils/orderLimits";

export interface CartItem {
	id: string;
	productId: string;
	productName: string;
	quantity: number;
	flavors: string[];
	notes?: string;
}

export interface Cart {
	items: CartItem[];
}

type CartAction =
	| {
			type: "ADD_ITEM";
			payload: {
				productId: string;
				productName: string;
				quantity: number;
				flavors: string[];
				notes?: string;
			};
	  }
	| { type: "REMOVE_ITEM"; payload: { id: string } }
	| { type: "UPDATE_QUANTITY"; payload: { id: string; quantity: number } }
	| { type: "CLEAR_CART" };

export type { CartAction };

const initialCart: Cart = { items: [] };

const normalizeNotes = (notes?: string): string | undefined =>
	clampText(notes, MAX_ITEM_NOTES_LENGTH);

const makeItemId = (
	productId: string,
	flavors: string[],
	notes?: string,
): string => {
	const base = `${productId}::${[...flavors].sort().join("::")}`;
	return notes ? `${base}::${notes}` : base;
};

const flavorsEqual = (a: string[], b: string[]): boolean => {
	if (a.length !== b.length) return false;

	const sortedA = [...a].sort();
	const sortedB = [...b].sort();

	return sortedA.every((value, index) => value === sortedB[index]);
};

/**
 * Pure cart reducer. Duplicate products with identical flavors and notes are
 * merged into a single line item whose quantity is incremented. Products with
 * different customizations remain separate line items so per-item
 * personalization is never lost.
 */
export const cartReducer = (state: Cart, action: CartAction): Cart => {
	switch (action.type) {
		case "ADD_ITEM": {
			const { productId, productName, flavors } = action.payload;
			const quantity = clampQuantity(action.payload.quantity);
			const notes = normalizeNotes(action.payload.notes);
			const id = makeItemId(productId, flavors, notes);
			const existing = state.items.find(
				(item) =>
					item.productId === productId &&
					flavorsEqual(item.flavors, flavors) &&
					normalizeNotes(item.notes) === notes,
			);

			if (existing) {
				return {
					items: state.items.map((item) =>
						item.id === existing.id
							? {
									...item,
									quantity: clampQuantity(item.quantity + quantity),
								}
							: item,
					),
				};
			}

			return {
				items: [
					...state.items,
					{ id, productId, productName, quantity, flavors, notes },
				],
			};
		}

		case "REMOVE_ITEM":
			return {
				items: state.items.filter((item) => item.id !== action.payload.id),
			};

		case "UPDATE_QUANTITY":
			return {
				items: state.items.map((item) =>
					item.id === action.payload.id
						? {
								...item,
								quantity: clampQuantity(action.payload.quantity),
							}
						: item,
				),
			};

		case "CLEAR_CART":
			return initialCart;

		default:
			return state;
	}
};

/**
 * Module-level cart store. Shared across all React islands on the page, so cart
 * state survives navigation between Astro pages within the same tab. In-memory
 * only: state is lost on refresh or tab close, consistent with the MVP scope.
 */
let cartState: Cart = { ...initialCart };
const listeners = new Set<(cart: Cart) => void>();

function notify(): void {
	const snapshot = cartState;
	for (const listener of listeners) {
		listener(snapshot);
	}
}

/** Returns a snapshot of the current cart state. */
export function getCartState(): Cart {
	return cartState;
}

/** Dispatches a cart action and notifies all subscribers. */
export function dispatchCartAction(action: CartAction): void {
	cartState = cartReducer(cartState, action);
	notify();
}

/** Subscribes to cart state changes. Returns an unsubscribe function. */
export function subscribe(listener: (cart: Cart) => void): () => void {
	listeners.add(listener);
	return () => listeners.delete(listener);
}

/**
 * Consumes the module-level cart store. Works across Astro island boundaries
 * because the store is a module-level singleton. Subscribers re-render whenever
 * the store changes.
 *
 * The server snapshot is always the empty cart, matching the static HTML built
 * at build time. React uses it during hydration so client-side navigations with
 * a populated in-memory cart do not trigger hydration mismatches, then swaps to
 * the live client snapshot.
 */
export const useCart = () => {
	const cart = useSyncExternalStore(subscribe, getCartState, () => initialCart);

	const dispatch = useCallback((action: CartAction) => {
		dispatchCartAction(action);
	}, []);

	return { cart, dispatch };
};
