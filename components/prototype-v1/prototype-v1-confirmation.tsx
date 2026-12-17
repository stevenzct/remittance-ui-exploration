"use client";

import Image from "next/image";
import { gsap } from "gsap";
import { useEffect, useEffectEvent, useId, useRef, useState, type KeyboardEvent } from "react";
import { TransferCosts, type TransferSummary } from "./prototype-v1-enter-amount";
import { transferAmounts } from "./prototype-v1-transfer-amounts";
import { useSheetMotion } from "./prototype-v1-sheet-motion";
import { CurrencyFlag } from "./prototype-v1-transfer";
import cards from "./prototype-v1-enter-amount.module.css";
import sheet from "./prototype-v1-transfer.module.css";
import styles from "./prototype-v1-confirmation.module.css";

const assets = "/assets/prototype-v1/transfer/";

export function maskedAccount(account: string) {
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
          <DetailIcon name="receive" /><span>Receiving method:</span><span>{bank.name}</span>
        </div>
        <div className={cards.info}>
          <DetailIcon name="account" /><span>Account number:</span><span>{maskedAccount(account)}</span>
        </div>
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

function Paying({ onComplete }: { readonly onComplete: () => void }) {
  const id = useId();
  const indicator = useRef<HTMLDivElement>(null);
  const track = useRef<SVGCircleElement>(null);
  const active = useRef<SVGCircleElement>(null);
  const finish = useEffectEvent(onComplete);

  useEffect(() => {
    const ring = indicator.current;
    const remaining = track.current;
    const filled = active.current;
    if (!ring || !remaining || !filled) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progress = { value: 0 };

    const draw = () => {
      const value = progress.value;
      // Each mask has a 100-unit circumference. Open both gaps gradually,
      // then close them as the remaining track shrinks to a dot.
      const gap = Math.min(11, value, 100 - value);
      const sweep = value - gap * .5;
      const rest = Math.max(0, 100 - sweep - 2 * gap);
      filled.setAttribute("stroke-dasharray", `${sweep} 100`);
      filled.setAttribute("stroke-width", String(Math.min(8.2, value * 2)));
      remaining.setAttribute("stroke-dasharray", `${rest} 100`);
      remaining.setAttribute("stroke-dashoffset", String(-sweep - gap));
      remaining.setAttribute("stroke-width", String(Math.min(8.2, rest * 2)));
      ring.setAttribute("aria-valuenow", String(Math.floor(value)));
    };

    const timeline = gsap.timeline();
    timeline.to(progress, {
      value: 100,
      duration: reduced ? 0 : 1.55,
      ease: "power1.inOut",
      onUpdate: draw,
    }).call(() => finish(), [], reduced ? "+=0.45" : "+=0.20");
    return () => { timeline.kill(); };
  }, []);

  return (
    <div ref={indicator} className={styles.paying} data-payment-processing role="progressbar" aria-label="Paying" aria-valuenow={0}>
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <defs>
          <mask id={id + "-track"}>
            <circle ref={track} cx="22" cy="22" r="18" pathLength="100" transform="rotate(-80 22 22)"
              fill="none" stroke="white" strokeWidth="8.2" strokeLinecap="round" />
          </mask>
          <mask id={id + "-active"}>
            <circle ref={active} cx="22" cy="22" r="18" pathLength="100" transform="rotate(-80 22 22)"
              fill="none" stroke="white" strokeWidth="0" strokeLinecap="round" />
          </mask>
        </defs>
        <image href={assets + "paying-0.svg"} width="44" height="44" mask={`url(#${id}-track)`} />
        <image href={assets + "paying-100.svg"} width="44" height="44" mask={`url(#${id}-active)`} />
      </svg>
      <span>Paying</span>
    </div>
  );
}

export function PaymentSheet({ amount, currency, onClose, onComplete }: Pick<TransferSummary, "amount" | "currency"> & {
  readonly onClose: () => void;
  readonly onComplete: () => void;
}) {
  const { dialogRef, overlayRef, closeRef, handleRef, dismiss, handleClick } = useSheetMotion(onClose);
  const [mode, setMode] = useState<"review" | "pin" | "paying">("review");
  const showPin = mode === "pin";
  const paying = mode === "paying";
  // Simulated authentication only. Never collect or store a PIN.
  const [digits, setDigits] = useState(0);
  const { total } = transferAmounts(amount);

  useEffect(() => {
    if (!paying) closeRef.current?.focus({ preventScroll: true });
  }, [closeRef, mode, paying]);

  useEffect(() => {
    if (digits !== pinLength) return;
    const timer = window.setTimeout(() => setMode("paying"), 220);
    return () => window.clearTimeout(timer);
  }, [digits]);

  function toggleMode() {
    if (digits === pinLength) return;
    setDigits(0);
    setMode(showPin ? "review" : "pin");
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
    if (digits === pinLength) return;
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

  return (
    <div ref={overlayRef} className={sheet.sheetOverlay}>
      <button type="button" disabled={digits === pinLength} className={sheet.sheetBackdrop} tabIndex={-1} aria-label="Close payment" onClick={() => dismiss()} />
      <section ref={dialogRef} role="dialog" inert={digits === pinLength} aria-modal="true" aria-label={showPin ? "Enter any six demo digits" : "Confirm payment"}
        className={`${sheet.currencySheet} ${styles.payment}`} data-pin={showPin || undefined} onKeyDown={handleKeyboard}>
        <button ref={handleRef} type="button" className={sheet.handleButton} tabIndex={-1} aria-label="Close payment" onClick={handleClick}>
          <span className={`${sheet.dragHandle} ${styles.handle}`} />
        </button>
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
          <div className={`${styles.line} ${styles.wallet}`}>
            <DetailIcon name="wallet" /><span>From wallet</span>
            <span>{currency} wallet (balance: 10,000,000.00)</span>
          </div>
          <div className={styles.deduction}>
            <h3>About to deduct</h3>
            <Money value={total} currency={currency} />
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
            <button type="button" className={styles.primary} onClick={toggleMode}>{paying ? "Pay" : "Confirm"}</button>
          )}
        </div>
      </section>
      {paying && <Paying onComplete={onComplete} />}
    </div>
  );
}
