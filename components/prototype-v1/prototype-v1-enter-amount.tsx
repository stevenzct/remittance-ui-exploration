"use client";

import Image from "next/image";
import { type ChangeEvent, useId, useRef, useState } from "react";
import type { bankDirectory } from "./prototype-v1-banks";
import { transferAmounts, transferFee } from "./prototype-v1-transfer-amounts";
import { CurrencyFlag } from "./prototype-v1-transfer";
import shared from "./prototype-v1-receiver.module.css";
import styles from "./prototype-v1-enter-amount.module.css";

export type TransferSummary = {
  readonly bank: (typeof bankDirectory)[number];
  readonly country: string;
  readonly currency: "PHP" | "HKD" | "USD" | "SGD";
  readonly receiverName: string;
  readonly account: string;
  readonly amount: string;
};

type AmountProps = TransferSummary & {
  readonly onAmountChange: (amount: string) => void;
  readonly onPrevious: () => void;
  readonly onNext: () => void;
};

const decimalAmount = /^\d+(?:\.\d{0,2})?$/;

function amountError(value: string) {
  if (!value.trim()) return "Enter an amount to send.";
  if (!decimalAmount.test(value.replace(/^-/, ""))) return "Enter a valid amount.";
  if (value.startsWith("-") || !/[1-9]/.test(value)) return "Enter an amount greater than 0.";
  return null;
}

function formatAmount(value: string, editing: boolean) {
  if (!decimalAmount.test(value)) return value;
  if (!editing) return transferAmounts(value).sending;
  const [whole, fraction] = value.split(".");
  const grouped = BigInt(whole || "0").toLocaleString("en-US");

  return fraction === undefined ? grouped : grouped + "." + fraction;
}

export function EnterAmount({
  bank, country, currency, receiverName, account, amount, onAmountChange, onPrevious, onNext,
}: AmountProps) {
  const input = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const [editing, setEditing] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const error = amountError(amount);
  const invalid = submitted && !!error;
  const bankName = bank.label.replace(/\s*\([A-Z]+\)$/, "");

  function updateAmount({ currentTarget: field, nativeEvent }: ChangeEvent<HTMLInputElement>) {
    // Check new separators, but let existing ones move as digits are edited.
    const inserted = nativeEvent instanceof InputEvent ? nativeEvent.data : null;
    const checkGrouping = inserted?.includes(",") || amount.includes(",") || !/^\d{4}/.test(amount);
    if (checkGrouping && field.value.includes(",") && !/^-?\d{1,3}(,\d{3})+(\.\d*)?$/.test(field.value)) {
      onAmountChange(field.value);
      return;
    }
    const raw = field.value.replaceAll(",", "").replace(/^\.(?=\d)/, "0.").replace(/^-\.(?=\d)/, "-0.");
    if (!decimalAmount.test(raw)) {
      onAmountChange(raw);
      return;
    }
    const value = raw.replace(/^0+(?=\d)/, "");
    // Keep the caret next to the same digits when grouping inserts a comma.
    const tail = field.value.slice(field.selectionStart ?? 0).replaceAll(",", "").length;
    onAmountChange(value);
    requestAnimationFrame(() => {
      if (field !== document.activeElement) return;
      let caret = field.value.length;
      for (let left = tail; left > 0 && caret > 0;) {
        if (field.value[--caret] !== ",") left--;
      }
      field.setSelectionRange(caret, caret);
    });
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={event => {
        event.preventDefault();
        setSubmitted(true);
        if (error) {
          input.current?.focus();
          return;
        }
        input.current?.blur();
        onNext();
      }}
    >
      <section className={styles.card} aria-label="Receiver info">
        <h3>Receiver info</h3>
        <span className={styles.country}>
          <CurrencyFlag currency={currency} size={18} />
          {country}
        </span>
        <div className={styles.receiver}>
          {bank.name === "AUB" ? (
            <span className={styles.aub}>
              <Image src="/assets/prototype-v1/transfer/aub-mark.png" alt="" width={33} height={36} unoptimized />
            </span>
          ) : (
            <Image className={styles.logo} src={`/assets/prototype-v1/transfer/${bank.icon}.png`} alt="" width={60} height={60} unoptimized />
          )}
          <div className={styles.summary}>
            <strong>{receiverName}</strong>
            <span>{bankName}</span>
            {account && <span>{account.replace(/(\d{4})(?=\d)/g, "$1 ")}</span>}
          </div>
        </div>
      </section>

      <section className={`${styles.card} ${styles.amountCard}`} aria-label="Amount to send">
        <h3>Amount to send</h3>
        <div className={styles.amountRow} data-raised={editing || !!amount || invalid || undefined}>
          <div className={shared.detail} data-invalid={invalid || undefined}>
            <label>
              <input
                ref={input}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Transfer Amount"
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                value={formatAmount(amount, editing || !!error)}
                onFocus={() => setEditing(true)}
                onBlur={() => setEditing(false)}
                onChange={updateAmount}
                required
              />
              <span>Transfer Amount</span>
            </label>
            {invalid && <p role="alert" id={errorId}>{error}</p>}
          </div>
          <span className={styles.currency}>{currency}</span>
        </div>
      </section>

      <TransferCosts currency={currency} showTitle />

      <div className={styles.actions}>
        <button type="button" onClick={onPrevious}>Previous</button>
        <button type="submit">Next</button>
      </div>
    </form>
  );
}

export function TransferCosts({ currency, showTitle }: Pick<TransferSummary, "currency"> & { readonly showTitle?: boolean }) {
  return (
    <section className={styles.card} aria-label="Other info">
      {showTitle && <h3>Other info</h3>}
      <div className={styles.info}>
        <span className={styles.clock}>
          <Image src="/assets/prototype-v1/transfer/time.svg" alt="" width={22} height={22} unoptimized />
        </span>
        <span>Estimate time of receipt:</span>
        <span>Real time</span>
      </div>
      <div className={styles.info}>
        <span className={styles.fee}>
          <Image src="/assets/prototype-v1/transfer/fee.svg" alt="" width={24} height={24} unoptimized />
        </span>
        <span>Fee:</span>
        <span>{transferFee} {currency}</span>
      </div>
    </section>
  );
}
