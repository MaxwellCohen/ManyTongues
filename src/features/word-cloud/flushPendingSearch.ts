/** Dispatched before copying the page URL so debounced form fields can sync first. */
export const FLUSH_PENDING_SEARCH_EVENT = "manytongues:flush-pending-search";

export function flushPendingSearch(): void {
	if (typeof window === "undefined") return;
	window.dispatchEvent(new Event(FLUSH_PENDING_SEARCH_EVENT));
}
