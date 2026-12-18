"use client";

import Image from "next/image";
import { Icon } from "@iconify/react";
import { useEffect, useState, type Ref } from "react";
import { SelectionSheet } from "./prototype-v1-selection-sheet";
import { ExchangeFlow } from "./prototype-v1-exchange-flow";
import { exchangeQuote, type CurrencyCode } from "./prototype-v1-exchange-quote";
import styles from "./prototype-v1-transfer.module.css";

type CurrencySheetKind = "send" | "receive";

function amountFont(value: string) {
  const base = value.length >= 15 ? 20 : value.length >= 11 ? 24 : 32;
  return Math.max(10, Math.min(base, Math.floor(312 / value.length)));
}

export function PrototypeV1Exchange({ active, rootRef, onBack, onHome, onSheetOpenChange }: {
  readonly active: boolean;
  readonly rootRef?: Ref<HTMLDivElement>;
  readonly onBack: () => void;
  readonly onHome: () => void;
  readonly onSheetOpenChange?: (isOpen: boolean) => void;
}) {
  const [amount, setAmount] = useState("");
  const [isFocused, setIsFocused] = useState(false);
  const [sendCurrency, setSendCurrency] = useState<CurrencyCode>("USD");
  const [receiveCurrency, setReceiveCurrency] = useState<CurrencyCode>("PHP");
  const [currencySheet, setCurrencySheet] = useState<CurrencySheetKind | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const hasAmount = /\d/.test(amount);
  const hasValidAmount = /[1-9]/.test(amount.split(".")[0]);
  const hasError = hasAmount && !hasValidAmount;
  const quote = exchangeQuote(amount, sendCurrency, receiveCurrency);
  const receiveDisplay = hasValidAmount ? quote.receive : "0.00";

  function updateAmount(value: string) {
    const sanitized = value.replace(/[^\d.]/g, "");
    const [whole = "", ...decimalParts] = sanitized.split(".");
    const decimal = decimalParts.join("").slice(0, 2);
    const next = sanitized.includes(".") ? `${whole}.${decimal}` : whole;
    setAmount(next.replace(/^0+(?=\d)/, ""));
  }

  useEffect(() => {
    onSheetOpenChange?.(currencySheet !== null);
    return () => onSheetOpenChange?.(false);
  }, [currencySheet, onSheetOpenChange]);

  function selectSendCurrency(currency: CurrencyCode) {
    if (currency === receiveCurrency) {
      setReceiveCurrency(sendCurrency);
    }
    setSendCurrency(currency);
  }

  function selectReceiveCurrency(currency: CurrencyCode) {
    if (currency === sendCurrency) return;
    setReceiveCurrency(currency);
  }

  function swapCurrencies() {
    setSendCurrency(receiveCurrency);
    setReceiveCurrency(sendCurrency);
  }

  if (reviewing) {
    return (
      <div ref={rootRef} className={styles.screen} aria-label="Exchange" aria-hidden={!active} inert={!active}>
        <ExchangeFlow quote={quote} onEdit={() => setReviewing(false)} onHome={() => {
          onHome();
          setReviewing(false);
          setAmount("");
        }} />
      </div>
    );
  }

  return (
    <div ref={rootRef} className={styles.screen} aria-label="Exchange" aria-hidden={!active} inert={!active}>
      <header className={styles.header} data-exchange-content>
        <button type="button" className={styles.back} aria-label="Back to wallet" onClick={onBack}>
          <Image src="/assets/prototype-figma/icon-arrow-left-exchange.svg" alt="" width={24} height={24} unoptimized />
        </button>
        <h2>Exchange</h2>
      </header>

      <section className={`${styles.moneyCard} ${styles.sendCard}`} aria-label="Amount to send" data-exchange-content>
        <span className={styles.cardLabel}>Send</span>
        <label className={styles.amountInputWrap}>
          <span className={styles.srOnly}>Amount in {sendCurrency}</span>
          <input
            className={styles.amountInput}
            style={{ fontSize: amountFont(quote.send) }}
            type="text"
            inputMode="decimal"
            autoComplete="off"
            value={isFocused ? amount : quote.send}
            placeholder="0.00"
            aria-invalid={hasError}
            aria-describedby={hasError ? "transfer-amount-error" : undefined}
            onFocus={(event) => {
              setIsFocused(true);
              const input = event.currentTarget;
              requestAnimationFrame(() => input.select());
            }}
            onBlur={() => setIsFocused(false)}
            onChange={(event) => updateAmount(event.target.value)}
          />
        </label>
        {hasError && <span id="transfer-amount-error" className={styles.error} role="alert">The amount needs to be greater than 0</span>}
        <CurrencyPill code={sendCurrency} onClick={() => setCurrencySheet("send")} expanded={currencySheet === "send"} />
        <div className={styles.balanceLine}><span>Available balance:</span><strong>76,022 {sendCurrency}</strong></div>
      </section>

      <button type="button" className={styles.swap} aria-label={`Swap ${sendCurrency} and ${receiveCurrency}`} onClick={swapCurrencies} data-exchange-content>
        <Icon icon="humbleicons:exchange-vertical" width="24" height="24" />
      </button>

      <section className={`${styles.moneyCard} ${styles.receiveCard}`} aria-label="Estimated amount to receive" data-exchange-content>
        <span className={styles.cardLabel}>Receive</span>
        <output style={{ fontSize: amountFont(receiveDisplay) }} className={`${styles.receiveAmount} ${hasValidAmount ? styles.receiveFilled : ""}`} aria-live="polite">{receiveDisplay}</output>
        <CurrencyPill code={receiveCurrency} onClick={() => setCurrencySheet("receive")} expanded={currencySheet === "receive"} />
        <div className={styles.balanceLine}><span>Estimated amount:</span>{hasAmount && <strong>{receiveDisplay} {receiveCurrency}</strong>}</div>
      </section>

      <section className={styles.detailsCard} aria-label="Exchange details" data-exchange-content>
        <div className={styles.detailRow}>
          <span className={`${styles.detailIcon} ${styles.rateIcon}`}><Icon icon="ic:baseline-show-chart" width="24" height="24" /></span>
          <span>Reference rate:</span>
          {hasAmount && <strong>{quote.rate}</strong>}
        </div>
        <div className={styles.detailRow}>
          <span className={`${styles.detailIcon} ${styles.feeIcon}`}><Icon icon="ant-design:tags-outlined" width="24" height="24" /></span>
          <span>Fee</span>
          {hasAmount && <strong>{quote.fee}</strong>}
        </div>
        <div className={`${styles.detailRow} ${styles.noteRow}`}>
          <span className={`${styles.detailIcon} ${styles.infoIcon}`}><Icon icon="material-symbols:info-outline" width="24" height="24" /></span>
          <p>The estimated amount is for your reference only. Final amount shown at confirmation page.</p>
        </div>
      </section>

      <button className={styles.next} type="button" disabled={!hasValidAmount} onClick={() => setReviewing(true)} data-exchange-content>Next</button>
      {currencySheet && (
        <CurrencyBottomSheet
          kind={currencySheet}
          selected={currencySheet === "send" ? sendCurrency : receiveCurrency}
          disabledCurrency={currencySheet === "receive" ? sendCurrency : undefined}
          onClose={() => setCurrencySheet(null)}
          onSelect={currencySheet === "send" ? selectSendCurrency : selectReceiveCurrency}
        />
      )}
    </div>
  );
}

function CurrencyPill({ code, expanded, onClick }: {
  readonly code: CurrencyCode | "Select";
  readonly expanded: boolean;
  readonly onClick: () => void;
}) {
  return (
    <button type="button" className={styles.currencyPill} aria-label={`${code} currency`} aria-haspopup="dialog" aria-expanded={expanded} onClick={onClick}>
      {code !== "Select" && <CurrencyFlag currency={code} size={22} />}
      <span>{code}</span>
      <Icon icon="gridicons:dropdown" width="24" height="24" />
    </button>
  );
}

const RECEIVE_CURRENCIES: readonly CurrencyCode[] = ["USD", "PHP", "MYR", "HKD", "MYR", "HKD"];

function CurrencyBottomSheet({ kind, selected, disabledCurrency, onClose, onSelect }: {
  readonly kind: CurrencySheetKind;
  readonly selected: CurrencyCode;
  readonly disabledCurrency?: CurrencyCode;
  readonly onClose: () => void;
  readonly onSelect: (currency: CurrencyCode) => void;
}) {
  const currencies: readonly CurrencyCode[] = kind === "send" ? ["USD", "PHP"] : RECEIVE_CURRENCIES;

  return (
    <SelectionSheet<CurrencyCode>
      title="Select currency"
      closeLabel="Close currency selection"
      tall={kind === "receive"}
      onSelect={onSelect}
      onClose={onClose}
    >
      {(selectCurrency, pending) => currencies.map((currency, index) => {
        const disabled = currency === disabledCurrency;
        const locked = kind === "receive" && currency === "MYR" && index === 2;
        const isSelected = (kind === "send" || pending !== null) && !disabled && !locked && currency === (pending ?? selected) && currencies.indexOf(currency) === index;
        return (
          <button
            type="button"
            className={`${styles.currencyRow}${isSelected ? ` ${styles.currencyRowSelected}` : ""}${disabled ? ` ${styles.currencyRowDisabled}` : ""}${locked ? ` ${styles.currencyRowLocked}` : ""}`}
            key={`${currency}-${index}`}
            disabled={disabled}
            onClick={() => locked ? undefined : selectCurrency(currency)}
          >
            <CurrencyFlag currency={currency} size={32} />
            <strong>{currency}</strong>
            {locked ? <span className={styles.lockedCopy}>Wallet not opened yet.<br />Tap and open</span> : <span className={styles.rowBalance}>Balance: <em>{currency === "USD" || currency === "PHP" ? "1000.00" : "00.00"}</em></span>}
            <span className={styles.rowStatus} aria-hidden="true">
              {disabled ? <Icon icon="mynaui:ban" width="24" height="24" /> : locked ? <Icon icon="material-symbols:lock-outline" width="24" height="24" /> : isSelected ? <Icon icon="ep:circle-check-filled" width="24" height="24" /> : <span className={styles.emptyStatus} />}
            </span>
          </button>
        );
      })}
    </SelectionSheet>
  );
}

export function CurrencyFlag({ currency, size }: { readonly currency: CurrencyCode | "SGD"; readonly size: number }) {
  const src = currency === "USD"
    ? `/assets/prototype-figma/flag-us-${size >= 32 ? "32" : "22"}.png`
    : currency === "PHP"
      ? "/assets/prototype-figma/flag-ph.svg"
      : currency === "MYR"
        ? "/assets/prototype-figma/flag-malaysia.svg"
        : currency === "SGD"
          ? "/assets/prototype-figma/flag-singapore.svg"
          : "/assets/prototype-figma/flag-hong-kong.svg";
  const exactExport = currency === "USD";
  const isMalaysia = currency === "MYR";

  return (
    <span
      className={`${styles.flagFrame}${exactExport ? ` ${styles.exactFlag}` : ""}${isMalaysia ? ` ${styles.malaysiaFlag}` : ""}`}
      style={{ width: size, height: size, flexBasis: size }}
      aria-hidden="true"
    >
      <Image className={styles.flagImage} src={src} width={size} height={size} alt="" unoptimized />
    </span>
  );
}
