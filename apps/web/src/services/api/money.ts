/** The API stores money in pesewas (GHS 1 = 100 pesewas). Forms take cedis. */

/** "1,250.50" or 1250.5 → 125050 */
export function cedisToPesewas(cedis: string | number): number {
  const n = typeof cedis === "number" ? cedis : Number(String(cedis).replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** 125050 → 1250.5 */
export function pesewasToCedis(pesewas: number): number {
  return pesewas / 100;
}

/** 125050 → "GHS 1,250.50" */
export function formatPesewas(pesewas: number | null | undefined): string {
  return `GHS ${((pesewas ?? 0) / 100).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}
