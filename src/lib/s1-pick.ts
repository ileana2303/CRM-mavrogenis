/** Case-insensitive field read from a SoftOne JS row (any key casing). */
export function pickCol(r: Record<string, unknown>, ...names: string[]): string | undefined {
  for (const n of names) {
    for (const k of Object.keys(r)) {
      const v = r[k];
      if (k.toLowerCase() === n.toLowerCase() && v !== null && v !== undefined && v !== "") return String(v);
    }
  }
  return undefined;
}

export function numCol(r: Record<string, unknown>, ...names: string[]): number | undefined {
  const s = pickCol(r, ...names);
  if (s === undefined) return undefined;
  const n = Number(s);
  return Number.isFinite(n) ? n : undefined;
}