export function formatNpr(amount = 0) {
  const numeric = Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;
  return `Rs. ${safeValue.toLocaleString('en-NP')}`;
}