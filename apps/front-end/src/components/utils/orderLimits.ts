/** Maximum quantity allowed for a single cart line item. */
export const MAX_ITEM_QUANTITY = 100;

/** Maximum length for a per-item personalization note. */
export const MAX_ITEM_NOTES_LENGTH = 200;

/** Maximum length for the order-level note. */
export const MAX_ORDER_NOTES_LENGTH = 300;

/**
 * Clamps a quantity to a positive integer within the allowed UI limit. Invalid
 * or non-finite input falls back to 1 so messages never contain "NaN" or a
 * negative amount.
 */
export const clampQuantity = (quantity: number): number =>
	Number.isFinite(quantity)
		? Math.min(MAX_ITEM_QUANTITY, Math.max(1, Math.trunc(quantity)))
		: 1;

/**
 * Trims user-provided text and caps it to the given length. Empty or
 * whitespace-only values become undefined.
 */
export const clampText = (
	value: string | undefined,
	maxLength: number,
): string | undefined => {
	const trimmed = value?.trim();
	if (!trimmed) return undefined;
	return trimmed.slice(0, maxLength);
};
