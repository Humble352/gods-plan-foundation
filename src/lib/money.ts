export const DEFAULT_CURRENCY = "GHS";

export function formatMoney(minor: number | bigint | string | null | undefined, currency = DEFAULT_CURRENCY) {
  const value = Number(minor ?? 0) / 100;
  try {
    return new Intl.NumberFormat("en-GH", { style: "currency", currency, minimumFractionDigits: 2 }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

/** "150.5" -> 15050. Returns null for invalid input. Avoids float rounding issues. */
export function toMinor(input: string | number): number | null {
  const s = String(input).trim().replace(/,/g, "");
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(s)) return null;
  const [whole, frac = ""] = s.split(".");
  return Number(whole) * 100 + Number((frac + "00").slice(0, 2));
}
