"use client";

import Image from "next/image";
import { useEffect, useState, type KeyboardEvent } from "react";
import { PaymentLoader } from "./prototype-v1-payment-loader";
import { defaultWallet, PaymentWallets, type PaymentWallet } from "./prototype-v1-payment-wallets";
import { paymentQuote } from "./prototype-v1-exchange-quote";
import { TransferCosts, type TransferSummary } from "./prototype-v1-enter-amount";
import { transferAmounts } from "./prototype-v1-transfer-amounts";
import { useSheetMotion } from "./prototype-v1-sheet-motion";
import { CurrencyFlag } from "./prototype-v1-transfer";
import cards from "./prototype-v1-enter-amount.module.css";
import sheet from "./prototype-v1-transfer.module.css";
import styles from "./prototype-v1-confirmation.module.css";

const assets = "/assets/prototype-v1/transfer/";

export function maskedAccount(account: string) {
  if (account.includes("*")) return account;
  const start = account.length > 8 ? 4 : 0;
  const end = Math.min(4, Math.floor(account.length / 2));
  const hidden = "*".repeat(account.length - start - end);
  return (account.slice(0, start) + hidden + account.slice(account.length - end))
    .replace(/(.{4})(?=.)/g, "$1 ");
}

function Money({ value, currency }: { readonly value: string; readonly currency: string }) {
  return <div className={styles.money}><strong>{value}</strong><span>{currency}</span></div>;
}

function DetailIcon({ name }: { readonly name: "send" | "receive" | "account" | "wallet" | "money-bag" }) {
  return (
    <span className={styles.icon} data-icon={name}>
      <Image src={assets + name + ".svg"} alt="" width={24} height={24} unoptimized />
    </span>
  );
}

export function TransferConfirmation({ summary, method, paymentOpen, onPrevious, onPay }: {
  readonly summary: TransferSummary;
  readonly method: string;
  readonly paymentOpen: boolean;
  readonly onPrevious: () => void;
  readonly onPay: (button: HTMLButtonElement) => void;
}) {
  const { bank, currency, receiverName, account, amount, country } = summary;
  const { sending, total } = transferAmounts(amount);
  return (
    <div className={cards.form}>
      <section className={`${cards.card} ${styles.review}`} aria-label="Transfer summary">
        <h3>You are sending</h3>
        <Money value={sending} currency={currency} />
        <div className={styles.recipient}>
          <h3>to</h3>
          <div className={styles.name}>
            <span aria-label={country} role="img">
              {currency === "PHP" ? (
                <Image src={assets + "confirmation-ph.svg"} width={32} height={32} alt="" unoptimized />
              ) : <CurrencyFlag currency={currency} size={32} />}
            </span>
            <span>{receiverName}</span>
          </div>
        </div>
        <div className={cards.info}>
          <DetailIcon name="send" /><span>Transfer to:</span><span>{method}</span>
        </div>
        <div className={cards.info}>
          <DetailIcon name="receive" /><span>{account ? "Receiving method:" : "OTC store:"}</span><span>{bank.name}</span>
        </div>
        {account && (
          <div className={cards.info}>
            <DetailIcon name="account" /><span>Account number:</span><span>{maskedAccount(account)}</span>
          </div>
        )}
      </section>
      <TransferCosts currency={currency} />
      <section className={`${cards.card} ${styles.total}`}>
        <h3>Amount to pay</h3>
        <Money value={total} currency={currency} />
      </section>
      <div className={`${cards.actions} ${styles.actions}`}>
        <button type="button" onClick={onPrevious}>Previous</button>
        <button type="button" aria-haspopup="dialog" aria-expanded={paymentOpen} onClick={event => onPay(event.currentTarget)}>Pay</button>
      </div>
    </div>
  );
}

const pinLength = 6;

export function PaymentSheet({ amount, currency, onClose, onComplete }: Pick<TransferSummary, "amount" | "currency"> & {
  readonly onClose: () => void;
  readonly onComplete: (wallet: PaymentWallet) => void;
}) {
  const [choosing, setChoosing] = useState(false);
  const [wallet, setWallet] = useState<PaymentWallet>(defaultWallet);
  const { dialogRef, overlayRef, closeRef, handleRef, dismiss, handleClick } = useSheetMotion(onClose, !choosing);
  const [mode, setMode] = useState<"review" | "pin" | "fingerprint" | "verified" | "paying">("review");
  const fingerprint = mode === "fingerprint";
  const verified = mode === "verified";
  const showPin = mode === "pin";
  const paying = mode === "paying";
  // Simulated authentication only. Never collect or store a PIN.
  const [digits, setDigits] = useState(0);
  const locked = digits === pinLength || verified || paying;
  const { total } = transferAmounts(amount);
  const deduction = paymentQuote(total.replaceAll(",", ""), currency, wallet.code);

  useEffect(() => {
    if (!paying) closeRef.current?.focus({ preventScroll: true });
  }, [closeRef, mode, paying, choosing]);

  useEffect(() => {
    if (!verified && digits !== pinLength) return;
    const timer = window.setTimeout(() => setMode("paying"), verified ? 1500 : 220);
    return () => window.clearTimeout(timer);
  }, [digits, verified]);

  function toggleMode() {
    if (digits === pinLength) return;
    setDigits(0);
    setMode(showPin ? "fingerprint" : "pin");
  }

  function pressKey(key: string) {
    if (!showPin || digits === pinLength) return;
    if (key === "Backspace") {
      setDigits(Math.max(0, digits - 1));
    } else if (/^\d$/.test(key)) {
      setDigits(digits + 1);
    }
  }

  function handleKeyboard(event: KeyboardEvent<HTMLElement>) {
    if (locked) return;
    if (event.key === "Escape") {
      dismiss();
    } else if (event.key === "Tab") {
      const controls = event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not([tabindex="-1"])');
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && event.target === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && event.target === last) {
        event.preventDefault();
        first.focus();
      }
    } else if (showPin && !event.altKey && !event.ctrlKey && !event.metaKey && !event.repeat) {
      pressKey(event.key);
    }
  }

  if (choosing) {
    return <PaymentWallets selected={wallet} onClose={() => setChoosing(false)} onSelect={choice => {
      if (choice !== wallet) setDigits(0);
      setWallet(choice);
    }} />;
  }

  return (
    <div ref={overlayRef} className={sheet.sheetOverlay}>
      <button type="button" disabled={locked} className={sheet.sheetBackdrop} tabIndex={-1} aria-label="Close payment" onClick={() => dismiss()} />
      <section ref={dialogRef} role="dialog" inert={locked && !verified} aria-modal="true"
        aria-label={fingerprint ? "Verify your fingerprint" : showPin ? "Enter any six demo digits" : "Confirm payment"}
        className={`${sheet.currencySheet} ${styles.payment}`} data-mode={mode} data-pin={showPin || undefined} onKeyDown={handleKeyboard}>
        <button ref={handleRef} disabled={locked} type="button" className={sheet.handleButton} tabIndex={-1} aria-label="Close payment" onClick={handleClick}>
          <span className={`${sheet.dragHandle} ${styles.handle}`} />
        </button>
        {verified ? (
          <div className={styles.verified} role="status">
            <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
              <circle cx="26" cy="26" r="26" fill="#00aa91" />
              <path d="m17 26 6 7 12-15" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Fingerprint verified
          </div>
        ) : fingerprint ? (
          <div className={styles.biometric}>
            <button ref={closeRef} type="button" onClick={() => dismiss()} aria-label="Close payment">
              <Image src={assets + "close.svg"} alt="" width={32} height={32} unoptimized />
            </button>
            <h3>Verify your fingerprint</h3>
            <p>Please verify your fingerprint<br />to complete the payment.</p>
            <button type="button" aria-label="Simulate fingerprint verification" onClick={() => setMode("verified")}>
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" stroke="#2853bb" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true">
                <path d="M15 7Q28 0 41 7M7 18C16 5 40 5 49 18M5 31C7 9 47 9 51 31" />
                <path d="M12 46C3 16 42 13 45 33Q46 37 51 36M20 51C11 42 12 27 27 27C38 27 32 42 48 41" />
                <path d="M31 53C20 48 17 33 27 33C33 33 28 46 44 47M27 39Q29 49 39 52" />
              </svg>
            </button>
          </div>
        ) : (
        <div className={styles.content}>
          <header className={styles.tools}>
            <button ref={closeRef} type="button" onClick={() => dismiss()} aria-label="Close payment">
              <Image src={assets + "close.svg"} alt="" width={32} height={32} unoptimized />
            </button>
            <button type="button" className={styles.mode} onClick={toggleMode}>
              {showPin ? "Use biometric auth" : "Use password"}
            </button>
          </header>
          <div className={styles.line}>
            <DetailIcon name="send" /><span>Pay to</span><span>Payso Inc.</span>
          </div>
          <div className={styles.line}>
            <DetailIcon name="money-bag" /><span>Amount to pay</span><span>{total} {currency}</span>
          </div>
          <button type="button" aria-haspopup="dialog" className={`${styles.line} ${styles.wallet}`} onClick={() => setChoosing(true)}>
            <DetailIcon name="wallet" /><span>From wallet</span>
            <span>{wallet.code} wallet (balance: {wallet.balance})</span>
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m6 3 5 5-5 5" stroke="#2853bb" strokeWidth="1.6" fill="none" /></svg>
          </button>
          <div className={styles.deduction}>
            <h3>About to deduct</h3>
            <Money value={deduction.receive} currency={wallet.code} />
          </div>
          {showPin ? (
            <>
              <div className={styles.slots} role="status">
                <span className={sheet.srOnly}>{digits} of {pinLength} demo digits entered</span>
                {Array.from({ length: pinLength }, (_, i) => (
                  <span key={i} aria-hidden="true" className={styles.slot} data-filled={i < digits || undefined} />
                ))}
              </div>
              <div className={styles.keypad} role="group" aria-label="Demo PIN keypad">
                {Array.from("1234567890", digit => (
                  <button key={digit} type="button" onClick={() => pressKey(digit)}>{digit}</button>
                ))}
                <button type="button" aria-label="Delete digit" onClick={() => pressKey("Backspace")}>
                  <Image src={assets + "backspace.svg"} alt="" width={24} height={24} unoptimized />
                </button>
              </div>
            </>
          ) : (
            <button type="button" className={styles.primary} onClick={toggleMode}>Pay</button>
          )}
        </div>
        )}
      </section>
      {paying && <PaymentLoader label="Paying" onComplete={() => onComplete(wallet)} />}
    </div>
  );
}
