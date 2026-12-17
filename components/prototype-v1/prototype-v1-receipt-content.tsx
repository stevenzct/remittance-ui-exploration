"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { downloadReceiptImage, type ReceiptData, type ReceiptRow as Row } from "./prototype-v1-receipt-image";
import cards from "./prototype-v1-enter-amount.module.css";
import payment from "./prototype-v1-confirmation.module.css";
import styles from "./prototype-v1-receipt.module.css";

const assets = "/assets/prototype-v1/transfer/";

export function orderStamp(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate(), date.getHours(), date.getMinutes(), date.getSeconds()]
    .map(part => String(part).padStart(2, "0")).join("");
}

export function timestamp(date: Date) {
  const day = date.getDate();
  const suffix = day >= 11 && day <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" }[day % 10] ?? "th");
  const month = date.toLocaleString("en-US", { month: "long" });
  const time = date.toTimeString().slice(0, 8);
  return `${month.length > 4 ? month.slice(0, 3) : month} ${day}${suffix}, ${date.getFullYear()} ${time}`;
}

function CopyOrder({ value, showLabel }: { readonly value: string; readonly showLabel?: boolean }) {
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(""), 1600);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied");
    } catch {
      setMessage("Select the number to copy it");
    }
  }

  return (
    <span className={styles.copy}>
      {!showLabel && <span>{value}</span>}
      <button type="button" onClick={copy} aria-label="Copy order number">
        {showLabel && "Copy order number"}
        <Image src={assets + "copy-order.svg"} width={15.5} height={15.5} alt="" unoptimized />
      </button>
      {message && <span role="status">{message}</span>}
    </span>
  );
}

function Rows({ rows }: { readonly rows: readonly Row[] }) {
  return (
    <dl className={styles.rows}>
      {rows.map(([label, value, action]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd data-action={action}>
            {action === "copy" ? <CopyOrder value={value} /> : action === "order" ? (
              <details>
                <summary>
                  {value}
                  <Image src={assets + "order-arrow.svg"} width={16} height={16} alt="" unoptimized />
                </summary>
                <CopyOrder value={value} showLabel />
              </details>
            ) : value}
            {action === "chevron" && <Image src={assets + "order-arrow.svg"} width={16} height={16} alt="" unoptimized />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function ReceiptContent({ receipt, expanded = true, onExpand }: {
  readonly receipt: ReceiptData;
  readonly expanded?: boolean;
  readonly onExpand?: () => void;
}) {
  const { paid, summary, destination, fees, fx, deduction, kind } = receipt;
  const exchange = kind === "exchange";
  const scroll = useRef<HTMLDivElement>(null);
  const [downloading, setDownloading] = useState(false);
  const [exportFailed, setExportFailed] = useState(false);

  useEffect(() => {
    scroll.current?.scrollTo(0, 0);
    scroll.current?.focus({ preventScroll: true });
  }, [expanded]);

  async function download() {
    setDownloading(true);
    setExportFailed(false);
    try {
      await downloadReceiptImage(receipt);
    } catch {
      setExportFailed(true);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <>
      <div ref={scroll} tabIndex={-1} role="region" data-kind={kind} aria-label={exchange ? "Exchange details" : expanded ? "Transfer details" : "Transfer result"}
        className={styles.scroll} data-expanded={expanded || undefined}>
        <section className={`${cards.card} ${styles.card}`}>
          <div className={styles.success} role="status">
            <span><Image src={exchange ? "/assets/prototype-v1/exchange/success.svg" : assets + "transfer-success.svg"} width={41.63} height={43.67} alt="" unoptimized /></span>
            Success
            <strong className={paid.length > 18 ? styles.compact : undefined}>{paid}</strong>
          </div>
          <Rows rows={summary} />
        </section>
        {expanded && (
          <>
            <section className={`${cards.card} ${styles.card}`}>
              <h3>{exchange ? "FX info" : "Receiver info"}</h3>
              <Rows rows={destination} />
            </section>
            <section className={`${cards.card} ${styles.card}`}>
              <h3>Fee info</h3>
              <Rows rows={fees} />
            </section>
            <section className={`${cards.card} ${styles.card}`}>
              <h3>Payment info</h3>
              {fx && <>
                <h4>FX information</h4>
                <div className={styles.fx}><Rows rows={fx} /></div>
              </>}
              <Rows rows={deduction} />
            </section>
          </>
        )}
      </div>
      <footer className={styles.footer}>
        {expanded && exportFailed && <p role="alert">Couldn’t create the image. Please try again.</p>}
        <button type="button" className={payment.primary} disabled={expanded && downloading}
          aria-busy={expanded && downloading} onClick={expanded ? download : onExpand}>
          {!expanded ? "View details" : downloading ? "Preparing PNG…" : "Download"}
        </button>
      </footer>
    </>
  );
}
