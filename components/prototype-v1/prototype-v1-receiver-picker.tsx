"use client";

import Image from "next/image";
import { useState } from "react";
import { BankDirectory } from "./prototype-v1-bank-directory";
import { SelectionSheet } from "./prototype-v1-selection-sheet";
import { CurrencyFlag } from "./prototype-v1-transfer";
import shared from "./prototype-v1-transfer.module.css";
import styles from "./prototype-v1-receiver.module.css";

type Option = {
  name: string;
  label?: string;
  icon?: string;
  currency?: "PHP" | "HKD" | "USD";
};

const countries: Option[] = [
  { name: "Philippines", currency: "PHP" },
  { name: "Hongkong", currency: "HKD", label: "Hong Kong" },
  { name: "Unites States", currency: "USD", label: "United States" },
];

const methods: Option[] = [
  { name: "Bank", icon: "bank" },
  { name: "E-wallet", icon: "e-wallet" },
  { name: "Over the Counter", icon: "counter" },
];

const wallets = [
  { name: "GCash", label: "GCash", icon: "gcash" },
  { name: "Maya", label: "Maya", icon: "maya-bank" },
  { name: "Lazada", label: "Lazada", icon: "lazada" },
];

const stores = [
  { name: "7-Eleven", label: "7-Eleven", icon: "7-eleven" },
  { name: "Cebuana Lhuillier", label: "Cebuana Lhuillier", icon: "cebuana-otc" },
  { name: "RD Pawnshop", label: "RD Pawnshop", icon: "rd-pawnshop" },
];

const banks: Option[] = [
  { name: "BDO", label: "BDO Network Bank, Inc.", icon: "bdo" },
  { name: "BPI", label: "Bank of the Philippine Islands (BPI)", icon: "bpi" },
  { name: "UBP", label: "Union Bank of the Philippines (UBP)", icon: "ubp" },
  { name: "AUB", label: "Asia United Bank Corporation (AUB)", icon: "aub" },
];

export const receiverFields = {
  country: { label: "Country / Region", title: "Select Country / Region", options: countries },
  method: { label: "Transfer to", title: "Transfer to", options: methods },
  bank: { label: "Receiving method", title: "Receiving method", options: banks },
  wallet: { label: "Receiving method", title: "Receiving method", options: wallets },
  store: { label: "OTC store", title: "Receiving method", options: stores },
};

export type ReceiverField = keyof typeof receiverFields;

export function ReceiverPicker({ field, value, onSelect, onClose }: {
  readonly field: ReceiverField;
  readonly value: string;
  readonly onSelect: (value: string) => void;
  readonly onClose: () => void;
}) {
  const [expanded, setExpanded] = useState(field === "bank" && value !== "" && !banks.some(bank => bank.name === value));
  const { label, title, options } = receiverFields[field];
  const isBank = field === "bank";
  const isProvider = isBank || field === "wallet" || field === "store";
  const size = isProvider ? 50 : 32;

  function expand() {
    setExpanded(true);
  }

  return (
    <SelectionSheet
      title={title}
      closeLabel={`Close ${label} selection`}
      receiver={expanded ? "directory" : field}
      onExpand={isBank && !expanded ? expand : undefined}
      onClose={onClose}
      onSelect={onSelect}
    >
      {(select, pending) => {
        function row(option: Option) {
          const active = (pending ?? value) === option.name;
          return (
            <button
              key={option.name}
              type="button"
              className={`${shared.currencyRow} ${styles.option}`}
              data-provider={isProvider || undefined}
              aria-label={option.label ?? option.name}
              aria-pressed={active}
              onClick={() => select(option.name)}
            >
              {option.currency && <CurrencyFlag currency={option.currency} size={32} />}
              {option.icon && <Image draggable={false} src={`/assets/prototype-v1/transfer/${option.icon}.png`} width={size} height={size} alt="" unoptimized />}
              {isProvider ? <span>{option.label ?? option.name}</span> : <strong>{option.name}</strong>}
              <span className={shared.rowStatus} aria-hidden="true">
                {active ? (
                  <svg width="24" height="24" viewBox="0 0 24 24">
                    <circle cx="12" cy="12" r="10.5" fill="currentColor" />
                    <path d="m7 12.5 3.2 3.2L17 8.6" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                ) : <span className={shared.emptyStatus} />}
              </span>
            </button>
          );
        }

        if (expanded) return <BankDirectory row={row} />;

        return (
          <>
            {options.map(row)}
            {isBank && <button type="button" className={styles.more} onClick={expand}>
              More
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path d="M3 6 8 11 13 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>}
          </>
        );
      }}
    </SelectionSheet>
  );
}
