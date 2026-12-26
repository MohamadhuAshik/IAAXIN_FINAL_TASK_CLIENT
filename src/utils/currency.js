export const INR = new Intl.NumberFormat('en-IN', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatInr(value) {
  return `₹ ${INR.format(Number(value) || 0)}`;
}
