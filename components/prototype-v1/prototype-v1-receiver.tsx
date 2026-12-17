"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { TransferConfirmation, PaymentSheet } from "./prototype-v1-confirmation";
import { TransferReceipt } from "./prototype-v1-receipt";
import { EnterAmount } from "./prototype-v1-enter-amount";
import { bankDirectory } from "./prototype-v1-banks";
import { ReceiverPicker, receiverFields, type ReceiverField } from "./prototype-v1-receiver-picker";
import styles from "./prototype-v1-receiver.module.css";

const emptyDetails = { "First name": "", "Middle name": "", "Last name": "", "Bank account": "" };
type Detail = keyof typeof emptyDetails;
const detailFields = Object.keys(emptyDetails) as Detail[];
const defaultBank = receiverFields.bank.options[0].name;

function detailError(label: Detail, value: string) {
  const text = value.trim();
  if (!text && label === "Bank account") return "Enter the receiver’s account number.";
  if (!text) return label === "Middle name" ? "" : `Enter the receiver’s ${label.toLowerCase()}.`;
  if (label === "Bank account") return /^\d+$/.test(text) ? "" : "Enter digits only.";
  if (/\p{N}/u.test(text)) return "Enter a name without numbers.";
  if (!/\p{L}/u.test(text) || /[^\p{L}\p{M} .'’\-]/u.test(text)) {
    return "Enter a valid name.";
  }
  return "";
}

function ReceiverInput({ label, value, onChange }: {
  readonly label: Detail;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const errorId = useId();
  const [touched, setTouched] = useState(false);
  const account = label === "Bank account";
  const error = touched || value ? detailError(label, value) : "";

  return (
    <div className={styles.detail} data-invalid={error ? true : undefined}>
      <label>
        <input
          type="text"
          autoComplete="off"
          inputMode={account ? "numeric" : "text"}
          placeholder={label}
          value={value}
          required={label !== "Middle name"}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onBlur={() => setTouched(true)}
          onChange={event => {
            const input = event.currentTarget.value;
            onChange(account ? input.replace(/[\s-]/g, "") : input);
          }}
        />
        <span>{label}</span>
      </label>
      {error && <p id={errorId} role="alert">{error}</p>}
    </div>
  );
}

type Step = 0 | 1 | 2 | 3;

function TransferProgress({ step: currentStep }: { readonly step: Step }) {
  return (
    <ol className={styles.progress} aria-label="Transfer progress" data-screen-content>
      {["Fill in\nreceiver info", "Enter\namount", "Confirm", "Completed"].map((step, index) => (
        <li key={step} data-reached={index <= currentStep || undefined} aria-current={index === currentStep ? "step" : undefined}>
          <span aria-hidden="true">{index + 1}</span>
          {step}
        </li>
      ))}
    </ol>
  );
}

export function ReceiverInfo({ onBack, onSheetOpenChange }: {
  readonly onBack: () => void;
  readonly onSheetOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>(0);
  const [initiated, setInitiated] = useState<Date | null>(null);
  const [completed, setCompleted] = useState<Date | null>(null);
  const [viewDetails, setViewDetails] = useState(false);
  const paymentOpen = initiated !== null && completed === null;
  const [amount, setAmount] = useState("");
  const [latest, setLatest] = useState(false);
  const [sheet, setSheet] = useState<ReceiverField | null>(null);
  const [country, setCountry] = useState("");
  const [method, setMethod] = useState("");
  const [bank, setBank] = useState(defaultBank);
  const [details, setDetails] = useState(emptyDetails);
  const scrollRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const values = { country, method, bank };
  const showBank = method === "Bank" && !latest;
  const destination = receiverFields.country.options.find(option => option.name === country);
  const selectedBank = bankDirectory.find(option => option.name === bank);
  const summary = destination?.currency && selectedBank ? {
    bank: selectedBank,
    country: destination.label ?? destination.name,
    currency: destination.currency,
    receiverName: [details["First name"], details["Middle name"], details["Last name"]]
      .map(part => part.trim()).filter(Boolean).join(" "),
    account: details["Bank account"],
    amount,
  } : null;
  const canContinue = showBank && summary
    && detailFields.every(label => !detailError(label, details[label]));
  const visibleFields: ReceiverField[] = showBank ? ["country", "method", "bank"] : ["country", "method"];

  function changeStep(next: Step) {
    setStep(next);
    scrollRef.current?.scrollTo(0, 0);
  }

  function resetBank() {
    setAmount("");
    setBank(defaultBank);
    setDetails(emptyDetails);
  }

  function backToWallet() {
    setStep(0);
    setInitiated(null);
    setCompleted(null);
    setViewDetails(false);
    setLatest(false);
    setCountry("");
    setMethod("");
    resetBank();
    scrollRef.current?.scrollTo(0, 0);
    onBack();
  }

  function closeSheet() {
    setInitiated(null);
    setSheet(null);
    onSheetOpenChange(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  function previous() {
    if (viewDetails) setViewDetails(false);
    else if (step === 0 || step === 3) backToWallet();
    else changeStep(step === 2 ? 1 : 0);
  }

  function selectOption(name: string) {
    if (sheet === "country") {
      if (name !== country) {
        setMethod("");
        resetBank();
      }
      setCountry(name);
    } else if (sheet === "method") {
      if (name !== method) resetBank();
      setMethod(name);
    } else {
      if (name !== bank) {
        setAmount("");
        setDetails(current => ({ ...current, "Bank account": "" }));
      }
      setBank(name);
    }
  }

  return (
    <>
      <div ref={scrollRef} className={styles.scroll} data-result={step === 3 ? (viewDetails ? "details" : "success") : undefined} inert={sheet !== null || paymentOpen}>
        <header className={styles.header} data-screen-content>
          <button type="button" onClick={previous}
            aria-label={viewDetails ? "Close transfer details" : step === 2 ? "Back to amount" : step === 1 ? "Back to receiver info" : "Back to wallet"}>
            <Image src={step === 3 ? "/assets/prototype-v1/transfer/receipt-close.svg" : "/assets/prototype-figma/icon-arrow-left-exchange.svg"} alt="" width={24} height={24} unoptimized />
          </button>
          <h2>{step !== 3 ? "Transfer" : viewDetails ? "Transfer details" : "Transfer result"}</h2>
        </header>
        <TransferProgress step={step} />
        <div className={styles.stepBody} data-screen-content>
          {step === 3 && summary && initiated && completed ? (
            <TransferReceipt
              summary={summary}
              method={method}
              initiated={initiated}
              completed={completed}
              expanded={viewDetails}
              onExpand={() => setViewDetails(true)}
            />
          ) : step === 2 && summary ? (
            <TransferConfirmation
              summary={summary}
              method={method}
              paymentOpen={paymentOpen}
              onPrevious={previous}
              onPay={button => {
                trigger.current = button;
                setInitiated(new Date());
                onSheetOpenChange(true);
              }}
            />
          ) : step === 1 && summary ? (
            <EnterAmount
              {...summary}
              onAmountChange={setAmount}
              onPrevious={previous}
              onNext={() => changeStep(2)}
            />
          ) : (
            <>
              <section className={styles.card} data-bank={showBank || undefined} aria-label="Transfer receiver">
                <div className={styles.tabs}>
                  <button type="button" aria-pressed={!latest} onClick={() => setLatest(false)}>Receiver info</button>
                  <button type="button" aria-pressed={latest} onClick={() => setLatest(true)}>Latest receivers</button>
                </div>
                {latest ? <p className={styles.empty}>No recent receivers</p> : visibleFields.map((field) => (
                  <div key={field} className={styles.field}>
                    <span>{receiverFields[field].label}</span>
                    <button
                      type="button"
                      aria-label={`${receiverFields[field].label}, ${values[field] || "Please select"}`}
                      aria-haspopup="dialog"
                      aria-expanded={sheet === field}
                      onClick={(event) => {
                        trigger.current = event.currentTarget;
                        setSheet(field);
                        onSheetOpenChange(true);
                      }}
                    >
                      {values[field] || "Please select"}
                      <Image src="/assets/prototype-v1/icon-down.svg" alt="" width={16} height={16} unoptimized />
                    </button>
                  </div>
                ))}
                {showBank && (
                  <div className={styles.bankInputs}>
                    {detailFields.map(label => (
                      <ReceiverInput
                        key={label === "Bank account" ? bank : label}
                        label={label}
                        value={details[label]}
                        onChange={value => setDetails(current => ({ ...current, [label]: value }))}
                      />
                    ))}
                  </div>
                )}
              </section>
              <button className={styles.next} type="button" disabled={!canContinue} onClick={() => changeStep(1)}>Next</button>
            </>
          )}
        </div>
      </div>
      {paymentOpen && summary && (
        <PaymentSheet
          currency={summary.currency}
          amount={amount}
          onClose={closeSheet}
          onComplete={() => {
            setCompleted(new Date());
            onSheetOpenChange(false);
            changeStep(3);
          }}
        />
      )}
      {sheet && (
        <ReceiverPicker field={sheet} value={values[sheet]} onClose={closeSheet} onSelect={selectOption} />
      )}
    </>
  );
}
