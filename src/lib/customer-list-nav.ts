/** Session cache for live search results (see CustomerSearch). */
export const CUSTOMER_SEARCH_CACHE_KEY = "de-crm.search";

/**
 * Before opening a customer from search, rewrite the list entry in history to `/customers` (no ?q=) so «Πίσω» /
 * browser back lands on an empty search, not the last typed term.
 */
export function resetCustomerSearchForBack() {
  try {
    window.history.replaceState(null, "", "/customers");
    sessionStorage.removeItem(CUSTOMER_SEARCH_CACHE_KEY);
  } catch {
    /* private mode etc. */
  }
}