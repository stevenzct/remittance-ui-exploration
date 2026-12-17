// The prototype quotes a flat 56.00 fee in the destination currency.
const feeCents = BigInt(5600);

export function formatCents(cents: bigint) {
  const units = cents / BigInt(100);
  const fraction = (cents % BigInt(100)).toString().padStart(2, "0");
  return units.toLocaleString("en-US") + "." + fraction;
}

export const transferFee = formatCents(feeCents);

export function parseCents(amount: string) {
  const [units, fraction = ""] = amount.split(".");
  return BigInt(units + fraction.padEnd(2, "0"));
}

export function transferAmounts(amount: string) {
  const cents = parseCents(amount);
  return {
    sending: formatCents(cents),
    total: formatCents(cents + feeCents),
  };
}
