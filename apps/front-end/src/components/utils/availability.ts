/**
 * Editorial availability copy shared by product cards and detail pages.
 *
 * Availability is informational and may become stale between static builds; it
 * never guarantees stock or acceptance of an order.
 */
export const availabilityLabel = (isAvailable: boolean): string =>
	isAvailable ? "Disponível" : "Indisponível";

/** Tailwind classes for the availability badge, without layout utilities. */
export const availabilityBadgeClassName = (isAvailable: boolean): string =>
	isAvailable
		? "border-emerald-200 bg-emerald-50 text-emerald-800"
		: "border-rose-800/20 bg-rose-50 text-rose-800";
