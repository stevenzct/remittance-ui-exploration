import { SelectionSheet } from "./prototype-v1-selection-sheet";
import sheet from "./prototype-v1-transfer.module.css";
import styles from "./prototype-v1-confirmation.module.css";

const wallets = [
  { code: "PHP", symbol: "₱", balance: "100,000,000.00", available: true },
  { code: "USD", symbol: "$", balance: "100,000,000.00", available: false },
  { code: "HKD", symbol: "HK$", balance: "356.00", available: false },
  { code: "CNY", symbol: "¥", balance: "100,000,000.00", available: false },
  { code: "EUR", symbol: "€", balance: "100,000,000.00", available: true },
] as const;

export type PaymentWallet = Extract<typeof wallets[number], { available: true }>;
export const defaultWallet = wallets[0];

export function PaymentWallets({ selected, onSelect, onClose }: {
  selected: PaymentWallet;
  onSelect: (wallet: PaymentWallet) => void;
  onClose: () => void;
}) {
  return (
    <SelectionSheet<PaymentWallet["code"]> title="Wallets" closeLabel="Close wallets" onClose={onClose}
      onSelect={code => {
        const choice = wallets.find(wallet => wallet.code === code);
        if (choice?.available) onSelect(choice);
      }}>
      {(select, pending) => wallets.map(wallet => {
        const active = (pending ?? selected.code) === wallet.code;
        const insufficient = wallet.code === "HKD";
        return (
          <button key={wallet.code} type="button" aria-pressed={active} disabled={!wallet.available}
            className={`${sheet.currencyRow} ${styles.source} ${active ? sheet.currencyRowSelected : ""}`}
            data-insufficient={insufficient || undefined}
            onClick={() => wallet.available && select(wallet.code)}>
            <span className={styles.symbol} aria-hidden="true">{wallet.symbol}</span>
            <span className={styles.sourceText}>
              <strong>{wallet.code} wallet</strong>
              <span className={sheet.rowBalance}>Balance: <em>{wallet.balance}</em></span>
              {insufficient && <small>ⓘ Insufficient balance</small>}
            </span>
            <span className={sheet.rowStatus} aria-hidden="true">
              {active ? <svg width="24" height="24" viewBox="0 0 24 24">
                <circle cx="12" cy="12" r="10.5" fill="currentColor" />
                <path d="m7 12.5 3.2 3.2L17 8.6" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              </svg> : <span className={sheet.emptyStatus} />}
            </span>
          </button>
        );
      })}
    </SelectionSheet>
  );
}
