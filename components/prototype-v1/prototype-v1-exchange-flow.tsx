"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ExchangeQuote } from "./prototype-v1-exchange-quote";
import { PaymentLoader } from "./prototype-v1-payment-loader";
import { ReceiptContent, orderStamp, timestamp } from "./prototype-v1-receipt-content";
import type { ReceiptData } from "./prototype-v1-receipt-image";
import styles from "./prototype-v1-exchange-flow.module.css";

const assets = "/assets/prototype-v1/";
const artwork = assets + "exchange/";
const transfer = assets + "transfer/";
const processingDurationMs = 3000;

type IconName = "wallet" | "rate" | "fee" | "send" | "receive" | "money-bag" | "transaction" | "date";

function RowIcon({ name }: { readonly name: IconName }) {
  const path = name === "rate" || name === "transaction" || name === "date" ? artwork : transfer;
  return (
    <span className={styles.icon} data-icon={name}>
      <Image src={path + name + ".svg"} alt="" width={24} height={24} unoptimized />
    </span>
  );
}

function Row({ icon, label, value }: { readonly icon: IconName; readonly label: string; readonly value: string }) {
  return (
    <div className={styles.row}>
      <RowIcon name={icon} />
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Amount({ label, amount, currency }: { readonly label: string; readonly amount: string; readonly currency: string }) {
  const size = amount.length >= 15 ? 18 : amount.length >= 12 ? 21 : 24;
  return (
    <div className={styles.amount}>
      <h3>{label}</h3>
      <div>
        <strong style={{ fontSize: Math.max(12, Math.min(size, Math.floor(410 / amount.length))) }}>{amount}</strong>
        <span>{currency}</span>
      </div>
    </div>
  );
}

function Review({ quote, onPay }: { readonly quote: ExchangeQuote; readonly onPay: () => void }) {
  return (
    <>
      <div className={styles.content}>
        <section className={styles.amounts} aria-label="Exchange amounts">
          <Amount label="Send" amount={quote.send} currency={quote.from} />
          <div className={styles.arrow}>
            <Image src={artwork + "down.svg"} alt="" width={24} height={24} unoptimized />
          </div>
          <Amount label="Receive" amount={quote.receive} currency={quote.to} />
        </section>
        <section className={styles.rates} aria-label="Exchange information">
          <Row icon="wallet" label="Receiving account:" value={quote.to + " Wallet"} />
          <Row icon="rate" label="Exchange rate:" value={quote.rate} />
          <Row icon="fee" label="Fee:" value={quote.fee} />
        </section>
        <section className={styles.total}>
          <RowIcon name="money-bag" />
          <div>Amount to pay:<small>Amount sent + fee</small></div>
          <strong className={quote.total.length > 21 ? styles.smallTotal : undefined}>{quote.total}</strong>
        </section>
      </div>
      <footer className={styles.actions}>
        <button type="button" onClick={onPay}>Pay</button>
      </footer>
    </>
  );
}

type ExchangeOrder = { initiated: Date; completed?: Date };

function exchangeReceipt(quote: ExchangeQuote, initiated: Date, completed: Date): ReceiptData {
  const stamp = orderStamp(initiated);
  const order = "EXG" + stamp;
  const finished = timestamp(completed);
  return {
    kind: "exchange", order, paid: quote.total,
    summary: [
      ["Merchant name:", "Payso. Inc"],
      ["Goods/Services:", "FX"],
      ["FX order No.:", order, "copy"],
      ["FX order initiated at:", timestamp(initiated)],
      ["FX order completed at:", finished, "date"],
      ["Transfer order No.:", "TSF" + stamp, "chevron"],
    ],
    destination: [
      ["Amount received:", quote.receive + " " + quote.to],
      ["FX rate:", quote.rate],
      ["Receiving wallet:", quote.to + " wallet"],
    ],
    fees: [
      ["Amount sent:", quote.send + " " + quote.from],
      ["Fee:", quote.fee],
      ["Amount to pay:", quote.total],
    ],
    deduction: [
      ["Amount deducted:", quote.total],
      ["Deducted from:", quote.from + " wallet"],
      ["Payment order No.:", "PMT" + orderStamp(completed), "chevron"],
      ["Payment completed at:", finished],
      ["FX cash-in order No.:", "FXG" + stamp, "chevron"],
    ],
  };
}

function Result({ quote, order, onDetails, onHome }: {
  readonly quote: ExchangeQuote;
  readonly order: ExchangeOrder;
  readonly onDetails: () => void;
  readonly onHome: () => void;
}) {
  const stamp = orderStamp(order.initiated);
  const date = stamp.replace(/^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})$/, "$1/$2/$3 $4:$5:$6");
  return (
    <>
      <div className={styles.content}>
        <section className={styles.status} role="status">
          {order.completed ? (
            <>
              <span className={styles.completed}><Image src={artwork + "success.svg"} alt="" width={41.63} height={43.67} unoptimized /></span>
              <h3>Success</h3>
              <p>Your exchange is complete.</p>
            </>
          ) : (
            <>
              <span className={styles.processing}><Image src={artwork + "processing.png"} alt="" width={130} height={130} unoptimized /></span>
              <h3><PaymentLoader label="Processing" /></h3>
              <p>Your transaction is being processed.</p>
            </>
          )}
        </section>
        <section className={styles.overview}>
          <h3>Transaction overview</h3>
          <Row icon="wallet" label="Receiving account:" value={quote.to + " Wallet"} />
          <Row icon="send" label="Sent:" value={quote.send + " " + quote.from} />
          <Row icon="receive" label="Receive:" value={quote.receive + " " + quote.to} />
          <Row icon="money-bag" label="Total payment:" value={quote.total} />
          <Row icon="rate" label="Exchange rate:" value={quote.rate} />
          <Row icon="fee" label="Fee:" value={quote.fee} />
          <Row icon="transaction" label="Transaction no." value={String(order.initiated.getTime()).slice(-9)} />
          <Row icon="date" label="Transaction date:" value={date} />
        </section>
      </div>
      <footer className={styles.actions}>
        <button type="button" disabled={!order.completed} onClick={onDetails}>Transaction details</button>
        <button type="button" onClick={onHome}>Back to home</button>
      </footer>
    </>
  );
}

export function ExchangeFlow({ quote, onEdit, onHome }: {
  readonly quote: ExchangeQuote;
  readonly onEdit: () => void;
  readonly onHome: () => void;
}) {
  const [state, setState] = useState<
    | { page: "review" }
    | { page: "result"; order: ExchangeOrder }
    | { page: "details"; order: Required<ExchangeOrder> }
  >({ page: "review" });
  const heading = useRef<HTMLHeadingElement>(null);
  const { page } = state;
  const details = page === "details";
  const result = page === "result";

  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [page]);

  useEffect(() => {
    if (state.page !== "result" || state.order.completed) return;
    const { initiated } = state.order;
    const timer = window.setTimeout(() => {
      setState({ page: "result", order: { initiated, completed: new Date() } });
    }, processingDurationMs);
    return () => window.clearTimeout(timer);
  }, [state]);

  function openDetails() {
    if (state.page !== "result" || !state.order.completed) return;
    const { initiated, completed } = state.order;
    setState({ page: "details", order: { initiated, completed } });
  }

  return (
    <div className={styles.flow} data-page={page} data-exchange-content>
      <header className={styles.header}>
        <button type="button" onClick={details ? () => setState({ page: "result", order: state.order }) : result ? onHome : onEdit}
          aria-label={details ? "Back to exchange result" : result ? "Close exchange and return home" : "Back to exchange amount"}>
          <Image src={details ? artwork + "back.svg" : result ? transfer + "receipt-close.svg" : "/assets/prototype-figma/icon-arrow-left-exchange.svg"}
            width={24} height={24} alt="" unoptimized />
        </button>
        <h2 tabIndex={-1} ref={heading}>{details ? "Exchange details" : result ? "Exchange Result" : "Exchange"}</h2>
      </header>
      {details ? (
        <ReceiptContent receipt={exchangeReceipt(quote, state.order.initiated, state.order.completed)} />
      ) : result ? (
        <Result quote={quote} order={state.order} onHome={onHome} onDetails={openDetails} />
      ) : (
        <Review quote={quote} onPay={() => setState({ page: "result", order: { initiated: new Date() } })} />
      )}
    </div>
  );
}
