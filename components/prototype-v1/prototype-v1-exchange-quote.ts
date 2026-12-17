import { formatCents, parseCents } from "./prototype-v1-transfer-amounts";

// Demo wallet quotes in ten-thousandths of each currency per USD.
const unitsPerDollar = { USD: 10000, PHP: 582435, MYR: 43500, HKD: 78000 };
export type CurrencyCode = keyof typeof unitsPerDollar;
const feeCents = BigInt(6200);
const rateScale = BigInt(10000);

export function exchangeQuote(amount: string, from: CurrencyCode, to: CurrencyCode) {
  const cents = parseCents(amount);
  const rate = BigInt(Math.round(unitsPerDollar[to] * 10000 / unitsPerDollar[from]));
  // Convert at the displayed rate and round once to the nearest minor unit.
  const converted = (cents * rate + rateScale / BigInt(2)) / rateScale;
  const rateText = (rate / rateScale) + "." + String(rate % rateScale).padStart(4, "0");
  return {
    from, to,
    send: formatCents(cents),
    receive: formatCents(converted),
    rate: `1.0000 ${from} = ${rateText} ${to}`,
    fee: `${formatCents(feeCents)} ${from}`,
    total: `${formatCents(cents + feeCents)} ${from}`,
  };
}

export type ExchangeQuote = ReturnType<typeof exchangeQuote>;
