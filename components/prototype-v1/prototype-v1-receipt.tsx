"use client";

import type { TransferSummary } from "./prototype-v1-enter-amount";
import { maskedAccount } from "./prototype-v1-confirmation";
import type { ReceiptRow as Row } from "./prototype-v1-receipt-image";
import { ReceiptContent, orderStamp, timestamp } from "./prototype-v1-receipt-content";
import { transferAmounts, transferFee } from "./prototype-v1-transfer-amounts";

type ReceiptProps = {
  readonly summary: TransferSummary;
  readonly method: string;
  readonly initiated: Date;
  readonly completed: Date;
  readonly expanded: boolean;
  readonly onExpand: () => void;
};

export function TransferReceipt({ summary, method, initiated, completed, expanded, onExpand }: ReceiptProps) {
  const { amount, currency, country, receiverName, account, bank } = summary;
  const { sending, total } = transferAmounts(amount);
  const paid = total + " " + currency;
  const order = "TSF" + orderStamp(initiated);
  const finished = timestamp(completed);

  const merchant: Row[] = [["Merchant name:", "Payso. Inc"], ["Goods/Services:", "Transfer"]];
  const transfer: Row[] = [
    ["Transfer order No.:", order, "copy"],
    ["Transfer order initiated at:", timestamp(initiated)],
    ["Transfer order completed at", finished, "date"],
  ];
  const receiver: Row[] = [
    ["Country/Region:", country],
    ["Transfer to:", method],
    ["Receiver:", receiverName],
    ["Receiving method:", bank.name],
    ["Account number:", maskedAccount(account)],
  ];
  const fees: Row[] = [
    ["Amount sent:", sending + " " + currency],
    ["Fee:", transferFee + " " + currency],
    ["Amount to pay:", paid],
  ];
  // The demo payment sheet always deducts from a wallet in the destination currency.
  const fx: Row[] = [
    ["Amount paid:", paid],
    ["FX rate:", `1 ${currency} = 1.0000 ${currency}`],
    ["FX order No.", "FXG" + orderStamp(completed), "chevron"],
    ["FX completed at:", finished],
  ];
  const deduction: Row[] = [
    ["Amount deducted:", paid],
    ["Deducted from:", currency + " wallet"],
    ["Payment order No.:", "PMT" + orderStamp(completed), "chevron"],
    ["Payment completed at:", finished],
  ];

  return (
    <ReceiptContent
      expanded={expanded}
      onExpand={onExpand}
      receipt={{
        kind: "transfer", paid, order,
        summary: expanded ? [...merchant, ...transfer] : transfer,
        destination: receiver, fees, fx, deduction,
      }}
    />
  );
}
