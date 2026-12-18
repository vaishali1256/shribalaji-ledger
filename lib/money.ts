// All amounts are stored as integer paise (1 INR = 100 paise). Never store floats.

const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const plain = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const formatMoney = (paise: number): string => money.format(paise / 100);
/** Balance with a Dr/Cr suffix: positive paise = Dr, negative = Cr. */
export const formatBalance = (paise: number): string =>
  paise === 0 ? formatMoney(0) : `${formatMoney(Math.abs(paise))} ${paise > 0 ? "Dr" : "Cr"}`;
export const formatPlain = (paise: number): string => plain.format(paise / 100);

/** Parses "1,234.5" / "₹1234" into paise. Returns null unless the amount is > 0. */
export function parseMoney(raw: string): number | null {
  const s = raw.trim().replace(/[₹,\s]/g, "");
  const m = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(s);
  if (!m) return null;
  const paise = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return paise > 0 ? paise : null;
}

/** Parses a GST percentage such as "18" or "5.5%". Returns null unless 0 < rate <= 100. */
export function parseGstRate(raw: string): number | null {
  const s = raw.trim().replace(/%$/, "");
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(s)) return null;
  const rate = Number(s);
  return rate > 0 && rate <= 100 ? rate : null;
}

/**
 * Splits an entered base amount into GST and the posted total.
 * The entered amount is treated as the taxable value; GST is added on top.
 */
export function splitGst(basePaise: number, rate: number | null): { gst: number; total: number } {
  const gst = rate ? Math.round((basePaise * rate) / 100) : 0;
  return { gst, total: basePaise + gst };
}
