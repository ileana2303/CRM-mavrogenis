/**
 * Before opening a customer from search, rewrite the list entry in history to `/customers` (no ?q=) so «Πίσω» /
 * browser back lands on an empty search, not the last typed term.
 */
export function resetCustomerSearchForBack() {
  try {
    window.history.replaceState(null, "", "/customers");
  } catch {
    /* private mode etc. */
  }
}