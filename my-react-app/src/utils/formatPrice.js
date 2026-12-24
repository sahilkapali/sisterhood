export function formatNpr(amount = 0) {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? Math.round(numeric) : 0;

  try {
    return `Rs. ${safeValue.toLocaleString("en-NP")}`;
  } catch {
    // Fallback for environments missing the en-NP ICU locale
    const sign = safeValue < 0 ? "-" : "";
    const digits = String(Math.abs(safeValue));
    if (digits.length <= 3) return `Rs. ${sign}${digits}`;
    const lastThree = digits.slice(-3);
    const rest = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ",");
    return `Rs. ${sign}${rest},${lastThree}`;
  }
}

export function normalizeNprAmount(amount, fallback = 0) {
  const numeric = Number(amount);
  if (!Number.isFinite(numeric)) return fallback;
  return Math.max(0, Math.round(numeric));
}