const inrWholeFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const CURRENCY_SYMBOL = '₹';

/**
 * Formats a numeric amount in INR (₹) using Indian digit grouping.
 * Whole numbers omit decimals (e.g. ₹15,000), fractional values show 2 decimals (e.g. ₹320.50).
 */
export function formatCurrency(amount: number): string {
  const safeValue = Number.isFinite(amount) ? amount : 0;
  const isNegative = safeValue < 0;
  const absValue = Math.abs(safeValue);
  const rounded = Math.round(absValue * 100) / 100;
  const hasDecimals = Math.abs(rounded - Math.round(rounded)) > 0.001;

  const formatted = hasDecimals
    ? inrDecimalFormatter.format(rounded)
    : inrWholeFormatter.format(Math.round(rounded));

  return `${isNegative ? '-' : ''}${CURRENCY_SYMBOL}${formatted}`;
}

export function formatPercentage(percentage: number): string {
  if (!Number.isFinite(percentage) || percentage <= 0) {
    return '0%';
  }
  const rounded = Math.round(percentage * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}
