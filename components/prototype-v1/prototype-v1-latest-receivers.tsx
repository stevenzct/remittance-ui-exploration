"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { DirectoryNoResults, DirectorySearch, LetterIndex } from "./prototype-v1-bank-directory";
import type { TransferSummary } from "./prototype-v1-enter-amount";
import styles from "./prototype-v1-receiver.module.css";

type Receiver = Omit<TransferSummary, "amount"> & { method: "Bank" | "E-wallet" };

// Only the masked account labels from the prototype are available.
const bryan: Receiver = {
  receiverName: "Bryan John", country: "Philippines", currency: "PHP",
  method: "Bank", bank: { name: "AUB", label: "Asia United Bank (AUB)", icon: "aub" },
  account: "7179 **** **** **** 6888",
};

export const initialReceiver = bryan;

const receivers: Receiver[] = [
  {
    receiverName: "Alice John", country: "Hong Kong", currency: "HKD",
    method: "E-wallet", bank: { name: "Alipay HK", label: "Alipay HK", icon: "alipay" },
    account: "1****6789",
  },
  {
    receiverName: "Bob John", country: "United States", currency: "USD",
    method: "E-wallet", bank: { name: "Wise", label: "Wise", icon: "wise" },
    account: "56****6789",
  },
  bryan,
  {
    receiverName: "Smith John", country: "Singapore", currency: "SGD",
    method: "Bank", bank: { name: "Maybank", label: "Maybank", icon: "maybank" },
    account: "6225 **** ******** 6666",
  },
];

export function matchingReceivers(query: string) {
  const term = query.toLowerCase().replace(/\s/g, "");
  return receivers.filter(({ receiverName, bank, country, account }) =>
    [receiverName, bank.name, bank.label, country, account].some(value =>
      value.toLowerCase().replace(/\s/g, "").includes(term)
    )
  );
}

export function LatestReceivers({ results, selected, onSelect, query, onSearch }: {
  readonly results: Receiver[];
  readonly selected: Receiver;
  readonly onSelect: (receiver: Receiver) => void;
  readonly query: string;
  readonly onSearch: (value: string) => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [letter, setLetter] = useState("");
  const letters = new Set(results.map(receiver => receiver.receiverName[0]));

  function jumpToLetter(value: string) {
    setLetter(value);
    const first = list.current?.querySelector<HTMLButtonElement>(`[data-initial="${value}"]`);
    first?.focus({ preventScroll: true });
    first?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className={styles.latest} ref={list}>
      <DirectorySearch label="Search latest receivers" query={query} search={value => {
        setLetter("");
        onSearch(value);
      }} />
      {results.length === 0 ? (
        <DirectoryNoResults />
      ) : (
        <>
          {Array.from(letters, initial => (
            <div key={initial} className={styles.receiverGroup}>
              <h3>{initial}</h3>
              {results.filter(receiver => receiver.receiverName[0] === initial).map(receiver => (
                <button key={receiver.receiverName} type="button" data-initial={initial}
                  className={styles.recent} aria-pressed={selected === receiver}
                  onClick={() => onSelect(receiver)}>
                  <span className={styles.methodIcon} aria-hidden="true">
                    {receiver.method === "E-wallet" ? (
                      <Image src="/assets/prototype-v1/transfer/wallet.svg" width={24} height={24} alt="" unoptimized />
                    ) : (
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                        <path d="M2.5 4.5h19v15h-19zM3 9.5h18M15 16h4" />
                      </svg>
                    )}
                  </span>
                  <span className={styles.receiverLabel}>
                    <strong>{receiver.receiverName}</strong>
                    <span>{receiver.bank.name} {receiver.account}</span>
                  </span>
                  <span className={styles.receiverFlag} data-currency={receiver.currency} role="img" aria-label={receiver.country} />
                  <span className={styles.receiverCheck} aria-hidden="true">
                    {selected === receiver && (
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path d="m3 8 3.5 3.5L13 5" stroke="white" strokeWidth="1.7" />
                      </svg>
                    )}
                  </span>
                </button>
              ))}
            </div>
          ))}
          <LetterIndex letters={letters} activeLetter={letter || results[0].receiverName[0]} jumpToLetter={jumpToLetter} />
        </>
      )}
    </div>
  );
}
