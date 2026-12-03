/** FINDOC for an offer row on getTimeline (explicit field or legacy doc:id). */
export function offerFindoc(findoc?: string, entryId?: string): string | undefined {
  if (findoc) return findoc;
  if (entryId?.startsWith("doc:")) return entryId.slice(4);
  return undefined;
}