"use client";

import Image from "next/image";
import { useId, useRef, useState } from "react";
import { TransferConfirmation, PaymentSheet } from "./prototype-v1-confirmation";
import { TransferReceipt } from "./prototype-v1-receipt";
import { defaultWallet, type PaymentWallet } from "./prototype-v1-payment-wallets";
import { EnterAmount } from "./prototype-v1-enter-amount";
import { bankDirectory } from "./prototype-v1-banks";
import { initialReceiver, LatestReceivers, matchingReceivers } from "./prototype-v1-latest-receivers";
import { ReceiverPicker, receiverFields, type ReceiverField } from "./prototype-v1-receiver-picker";
import styles from "./prototype-v1-receiver.module.css";

const bankFields = ["First name", "Middle name", "Last name", "Bank account"] as const;
const walletFields = ["Account", "Account number"] as const;
const storeFields = ["Email"] as const;
type Detail = (typeof bankFields | typeof walletFields | typeof storeFields)[number];
const emptyDetails: Record<Detail, string> = {
  "First name": "", "Middle name": "", "Last name": "", "Bank account": "",
  Account: "", "Account number": "", Email: "",
};

function isAccountNumber(label: Detail) {
  return label === "Bank account" || label === "Account number";
}

function detailError(label: Detail, value: string) {
  const text = value.trim();
  if (label === "Email") {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text) ? "" : "Enter a valid email address.";
  }
  if (isAccountNumber(label)) {
    if (!text) return "Enter the receiver’s account number.";
    return /^\d+$/.test(text) ? "" : "Enter digits only.";
  }
  if (!text) return label === "Middle name" ? "" : `Enter the receiver’s ${label.toLowerCase()}.`;
  if (label === "Account") return "";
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
  const account = isAccountNumber(label);
  const error = touched || (value && label !== "Email") ? detailError(label, value) : "";

  return (
    <div className={styles.detail} data-invalid={error ? true : undefined}>
      <label>
        <input
          type={label === "Email" ? "email" : "text"}
          autoComplete="off"
          inputMode={account ? "numeric" : label === "Email" ? "email" : "text"}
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

export function ReceiverInfo({ onBack, onHome, onSheetOpenChange }: {
  readonly onBack: () => void;
  readonly onHome: () => void;
  readonly onSheetOpenChange: (open: boolean) => void;
}) {
  const [step, setStep] = useState<Step>(0);
  const [initiated, setInitiated] = useState<Date | null>(null);
  const [completed, setCompleted] = useState<Date | null>(null);
  const [paidFrom, setPaidFrom] = useState<PaymentWallet>(defaultWallet);
  const [viewDetails, setViewDetails] = useState(false);
  const paymentOpen = initiated !== null && completed === null;
  const [amount, setAmount] = useState("");
  const [latest, setLatest] = useState(false);
  const [recent, setRecent] = useState(initialReceiver);
  const [query, setQuery] = useState("");
  const [sheet, setSheet] = useState<ReceiverField | null>(null);
  const [country, setCountry] = useState("");
  const [method, setMethod] = useState("");
  const [provider, setProvider] = useState("");
  const [details, setDetails] = useState(emptyDetails);
  const scrollRef = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const values = { country, method, bank: provider, wallet: provider, store: provider };
  const isWallet = method === "E-wallet";
  const isStore = method === "Over the Counter";
  const providerField = isStore ? "store" : isWallet ? "wallet" : method === "Bank" ? "bank" : null;
  const detailFields = isStore ? storeFields : isWallet ? walletFields : bankFields;
  const accountField = isWallet ? "Account number" : "Bank account";
  const destination = receiverFields.country.options.find(option => option.name === country);
  const providers = isStore ? receiverFields.store.options : isWallet ? receiverFields.wallet.options : bankDirectory;
  const selectedProvider = providers.find(option => option.name === provider);
  const results = latest ? matchingReceivers(query) : [];
  const transferMethod = latest ? recent.method : method;
  const summary = latest ? { ...recent, amount } : destination?.currency && selectedProvider ? {
    bank: selectedProvider,
    country: destination.label ?? destination.name,
    currency: destination.currency,
    receiverName: isStore ? details.Email.trim() : isWallet ? details.Account.trim() : [details["First name"], details["Middle name"], details["Last name"]]
      .map(part => part.trim()).filter(Boolean).join(" "),
    account: isStore ? "" : details[accountField],
    amount,
  } : null;
  const canContinue = latest ? results.includes(recent) : providerField && summary
    && detailFields.every(label => !detailError(label, details[label]));
  const visibleFields: (ReceiverField | "Email")[] = ["country", "method"];
  if (isStore) visibleFields.push("Email");
  if (providerField) visibleFields.push(providerField);

  function changeStep(next: Step) {
    setStep(next);
    scrollRef.current?.scrollTo(0, 0);
  }

  function switchTab(showLatest: boolean) {
    if (showLatest === latest) return;
    setLatest(showLatest);
    setQuery("");
    setAmount("");
  }

  function resetProvider() {
    setAmount("");
    setProvider("");
    setDetails(emptyDetails);
  }

  function backToWallet() {
    setStep(0);
    setInitiated(null);
    setCompleted(null);
    setViewDetails(false);
    setLatest(false);
    setRecent(initialReceiver);
    setQuery("");
    setCountry("");
    setMethod("");
    resetProvider();
    scrollRef.current?.scrollTo(0, 0);
    if (step === 3) onHome();
    else onBack();
  }

  function closeSheet() {
    setInitiated(null);
    setSheet(null);
    onSheetOpenChange(false);
    requestAnimationFrame(() => trigger.current?.focus({ preventScroll: true }));
  }

  function previous() {
    if (step === 0 || step === 3) backToWallet();
    else changeStep(step === 2 ? 1 : 0);
  }

  function selectOption(name: string) {
    if (sheet === "country") {
      if (name !== country) {
        setMethod("");
        resetProvider();
      }
      setCountry(name);
    } else if (sheet === "method") {
      if (name !== method) resetProvider();
      setMethod(name);
    } else {
      if (provider && name !== provider) {
        setAmount("");
        if (!isStore) setDetails(current => ({ ...current, [accountField]: "" }));
      }
      setProvider(name);
    }
  }

  return (
    <>
      <div ref={scrollRef} className={styles.scroll} data-result={step === 3 ? (viewDetails ? "details" : "success") : undefined} inert={sheet !== null || paymentOpen}>
        <header className={styles.header} data-screen-content>
          <button type="button" onClick={previous}
            aria-label={step === 3 ? "Close transfer and return home" : step === 2 ? "Back to amount" : step === 1 ? "Back to receiver info" : "Back to wallet"}>
            <Image src={step === 3 ? "/assets/prototype-v1/transfer/receipt-close.svg" : "/assets/prototype-figma/icon-arrow-left-exchange.svg"} alt="" width={24} height={24} unoptimized />
          </button>
          <h2>{step !== 3 ? "Transfer" : viewDetails ? "Transfer details" : "Transfer result"}</h2>
        </header>
        <TransferProgress step={step} />
        <div className={styles.stepBody} data-screen-content>
          {step === 3 && summary && initiated && completed ? (
            <TransferReceipt
              summary={summary}
              method={transferMethod}
              initiated={initiated}
              completed={completed}
              wallet={paidFrom.code}
              expanded={viewDetails}
              onExpand={() => setViewDetails(true)}
            />
          ) : step === 2 && summary ? (
            <TransferConfirmation
              summary={summary}
              method={transferMethod}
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
              <section className={styles.card} data-provider={latest ? undefined : providerField} aria-label="Transfer receiver">
                <div className={styles.tabs}>
                  <button type="button" aria-pressed={!latest} onClick={() => switchTab(false)}>Receiver info</button>
                  <button type="button" aria-pressed={latest} onClick={() => switchTab(true)}>Latest receivers</button>
                </div>
                {latest ? (
                  <LatestReceivers results={results} selected={recent} query={query} onSearch={setQuery}
                    onSelect={receiver => {
                      if (recent !== receiver) setAmount("");
                      setRecent(receiver);
                    }}
                  />
                ) : visibleFields.map(field => field === "Email" ? (
                  <ReceiverInput key={field} label={field} value={details.Email}
                    onChange={Email => setDetails(current => ({ ...current, Email }))} />
                ) : (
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
                {!latest && providerField && !isStore && (
                  <div className={styles.receiverInputs}>
                    {detailFields.map(label => (
                      <ReceiverInput
                        key={label === accountField ? `${label}-${provider}` : label}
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
          onComplete={wallet => {
            setPaidFrom(wallet);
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
