"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent } from "react";
import { useSheetMotion } from "./prototype-v1-sheet-motion";
import { hiddenBalance, V1_ACCOUNT_REFERENCE, V1_WALLETS } from "./prototype-v1-wallets";
import pageStyles from "./prototype-v1-page.module.css";
import styles from "./prototype-v1-wallet-pages.module.css";

const assets = "/assets/prototype-v1/wallets";
const wallets = {
  ...V1_WALLETS,
  usd: { id: "usd", currency: "USD", symbol: "$" },
  eur: { id: "eur", currency: "EUR", symbol: "€" },
} as const;

type DetailsId = keyof typeof wallets;
export type WalletPage = "manage" | "accounts" | DetailsId;

type WalletProps = {
  page: WalletPage;
  balanceVisible: boolean;
  onToggleBalance: () => void;
  onBack: () => void;
  onCopyAccount: () => void;
  onNavigate: (page: WalletPage) => void;
  onSelect: (wallet: DetailsId) => void;
  onPreview: (label: string) => void;
  onAction: (action: "transfer" | "exchange") => void;
};

function Icon({ name, width, height = width }: { name: string; width: number; height?: number }) {
  const src = name === "flag-php" ? "/assets/prototype-v1/transfer/confirmation-ph.svg" : `${assets}/${name}.svg`;
  return <Image src={src} alt="" width={width} height={height} unoptimized />;
}

export function WalletAmount({ children }: { children: string }) {
  const riyal = V1_WALLETS.sar.symbol;
  if (!children.startsWith(riyal)) return children;
  // Keep the Unicode text for copying and use the wallet artwork on fonts missing the glyph.
  return <span><span className={styles.riyal}>{riyal}</span>{children.slice(riyal.length)}</span>;
}

export function WalletStatus() {
  return (
    <div className={styles.status}>
      <span>09:41</span>
      <Icon name="signal" width={44} height={13} />
      <Icon name="battery" width={27} height={13} />
    </div>
  );
}

function Flag({ id, compact = false }: { id: DetailsId; compact?: boolean }) {
  if (compact && id === "php") return <span className={styles.smallFlag}><Icon name="php-small" width={22} /></span>;
  return (
    <span className={compact ? styles.smallFlag : id === "sgd" ? styles.singaporeFlag : undefined}>
      <span className={styles.flag}>
        {id === "usd" ? <span className={styles.usFlag}><Icon name="us-base" width={32} /></span>
          : <Icon name={`flag-${id}`} width={32} />}
      </span>
    </span>
  );
}

function BackButton({ onBack }: Pick<WalletProps, "onBack">) {
  return <button type="button" className={styles.back} aria-label="Back" onClick={onBack}><Icon name="back" width={24} /></button>;
}

function Frozen() {
  return <span className={styles.frozen}><Icon name="lock" width={12} />Frozen</span>;
}

function Management({ onBack, onNavigate, onPreview, balanceVisible }: WalletProps) {
  const owned = [wallets.php, wallets.hkd];
  const available = [wallets.sgd, wallets.sar];
  return (
    <div className={styles.screen}>
      <header className={styles.managementHeader}>
        <BackButton onBack={onBack} />
        <h2>Wallets</h2>
      </header>
      <div className={styles.management}>
        <h3>My Wallets ({owned.length})</h3>
        {owned.map(wallet => (
          <button key={wallet.id} className={styles.owned} type="button" onClick={() => onNavigate(wallet.id)}>
            <Flag id={wallet.id} />
            <span className={styles.label}><strong>{wallet.currency} Wallet</strong><small>{wallet.name}</small></span>
            {wallet.id === "hkd" && <Frozen />}
            <span className={styles.amount}>
              {balanceVisible ? `${wallet.symbol} ${wallet.id === "hkd" ? "0.00" : "5,000.00"}` : hiddenBalance(wallet.symbol)}
              <Icon name="arrow" width={12} height={24} />
            </span>
          </button>
        ))}
        <h3>Available wallets</h3>
        {available.map(wallet => (
          <div key={wallet.id} className={styles.available}>
            <Flag id={wallet.id} />
            <span className={styles.label}><strong>{wallet.currency} Wallet</strong><small>{wallet.name}</small></span>
            <button type="button" aria-label={`Open ${wallet.currency} Wallet`} onClick={() => onPreview(`${wallet.currency} wallet setup`)}>Open Wallet</button>
          </div>
        ))}
      </div>
    </div>
  );
}

function AccountsAndCards({ onBack, onCopyAccount, onPreview }: WalletProps) {
  return (
    <div className={styles.screen}>
      <header className={styles.managementHeader}>
        <BackButton onBack={onBack} />
        <h2 className={styles.accountsTitle}>Accounts &amp; Cards</h2>
      </header>
      <section className={styles.receiving}>
        <h3>Receiving accounts</h3>
        <p>Receive local transfers directly into your USD Wallet.</p>
        <div className={styles.receivingCard}>
          <div className={styles.receivingCountry}>
            <Flag id="usd" />
            <span className={styles.label}><strong>United States</strong><small>USD receiving account</small></span>
          </div>
          <div className={styles.bankRow}>
            <span className={styles.bankLogo}>
              <Image src="/assets/prototype-v1/bank-logo.png" alt="" width={32} height={24} unoptimized />
            </span>
            <div className={styles.label}>
              <button type="button" className={styles.bankDetails} onClick={() => onPreview("Receiving account details")}>
                <strong>Asia United Bank</strong>
              </button>
              <button type="button" className={styles.copyReference} onClick={onCopyAccount}
                aria-label={`Copy account reference ${V1_ACCOUNT_REFERENCE}`}>
                <small>{V1_ACCOUNT_REFERENCE}</small>
                <Icon name="account-copy" width={16} />
              </button>
            </div>
            <span className={styles.active}><Icon name="account-active" width={12} />Active</span>
            <Icon name="account-arrow" width={12} height={24} />
          </div>
        </div>
      </section>
    </div>
  );
}

type DetailsProps = WalletProps & { page: DetailsId };

function WalletMenu({ page, onSelect, onNavigate, balanceVisible, motion }: DetailsProps & {
  motion: ReturnType<typeof useSheetMotion<HTMLHeadingElement>>;
}) {
  const { overlayRef, dialogRef, handleRef, dismiss } = motion;
  const choices: DetailsId[] = ["php", "usd", "eur"];
  if (!choices.includes(page)) choices.unshift(page);

  function handleKeys(event: KeyboardEvent<HTMLElement>) {
    const buttons = Array.from(event.currentTarget.querySelectorAll("button"));
    const index = buttons.indexOf(event.target as HTMLButtonElement);
    const delta = event.key === "ArrowDown" ? 1 : event.key === "ArrowUp" ? -1 : 0;
    if (delta) {
      event.preventDefault();
      buttons[(index + delta + buttons.length) % buttons.length].focus();
    }
  }

  return (
    <div ref={overlayRef} className={styles.overlay} onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
      <section ref={dialogRef} className={styles.dropdown} role="group" aria-label="Choose wallet" onKeyDown={handleKeys}>
        <h3 ref={handleRef}>Choose wallet</h3>
        {choices.map(id => (
          <button
            type="button" key={id} className={styles.option} aria-pressed={page === id}
            onClick={() => dismiss(() => onSelect(id))}
          >
            <Flag id={id} />
            <span className={styles.label}>
              <strong>{wallets[id].currency} Wallet</strong>
              <small><WalletAmount>{balanceVisible ? `${wallets[id].symbol} ${id === "hkd" ? "0.00" : "5,000.00"}` : hiddenBalance(wallets[id].symbol)}</WalletAmount></small>
            </span>
            {page === id && <Icon name="selected" width={20} />}
          </button>
        ))}
        <button type="button" className={styles.manage} onClick={() => dismiss(() => onNavigate("manage"))}>Manage wallets</button>
      </section>
    </div>
  );
}

const transactions = [
  { kind: "credit", date: "11:06 AM" },
  { kind: "debit", date: "25 July, 4:00 PM" },
  { kind: "credit", date: "25 July 2025, 4:00 PM" },
];

function Transactions({ symbol, onPreview }: { symbol: string; onPreview: WalletProps["onPreview"] }) {
  return (
    <section className={styles.transactions}>
      <header>
        <h3>Recent transactions</h3>
        <button type="button" onClick={() => onPreview("Transaction history")}>View All<Icon name="view" width={16} /></button>
      </header>
      {transactions.map(({ kind, date }) => (
        <button type="button" className={styles.transaction} key={date} onClick={() => onPreview("Transaction details")}>
          <span className={styles.transactionIcon} data-kind={kind}><Icon name={kind} width={22} /></span>
          <span>
            <strong>{kind === "credit" ? "+" : "-"} <WalletAmount>{`${symbol} 3,000.00`}</WalletAmount></strong>
            <small>{date}</small>
          </span>
          <Icon name="forward" width={16} />
        </button>
      ))}
    </section>
  );
}

function Details(props: DetailsProps) {
  const { page, onBack, balanceVisible, onToggleBalance, onAction, onPreview } = props;
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const wallet = wallets[page];
  const frozen = page === "hkd";

  function closeMenu() {
    setOpen(false);
    toggle.current?.focus({ preventScroll: true });
  }

  const motion = useSheetMotion<HTMLHeadingElement>(closeMenu, open, undefined, "top");

  return (
    <div className={styles.screen}
      onKeyDown={event => { if (open && event.key === "Escape") { event.stopPropagation(); motion.dismiss(); } }}
      onBlur={event => {
        if (open && event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
          motion.dismiss(() => setOpen(false));
        }
      }}
    >
      <header className={styles.detailsHeader}>
        <BackButton onBack={open ? () => motion.dismiss() : onBack} />
        <button className={styles.toggle} type="button" aria-expanded={open} ref={toggle}
          onClick={() => open ? motion.dismiss() : setOpen(true)}>
          <Flag id={page} compact />
          {wallet.currency} Wallet
          <Icon name="down" width={16} />
        </button>
      </header>
      {open && <WalletMenu {...props} motion={motion}
        onSelect={id => { closeMenu(); props.onSelect(id); }}
        onNavigate={next => { setOpen(false); props.onNavigate(next); }}
      />}
      <div className={styles.details} inert={open}>
        <section className={styles.summary}>
          <div className={styles.balanceLabel}>
            Available Balance
            <button type="button" aria-label={balanceVisible ? "Hide balance" : "Show balance"} onClick={onToggleBalance}>
              {balanceVisible ? <Icon name="eye" width={18} height={15} /> : <Image src="/assets/prototype-v1/icon-eye-closed.svg" width={20} height={20} alt="" unoptimized />}
            </button>
            {frozen && <Frozen />}
          </div>
          <div className={styles.balance}>
            <WalletAmount>{balanceVisible ? `${wallet.symbol} ${frozen ? "0.00" : "3,000.00"}` : hiddenBalance(wallet.symbol)}</WalletAmount>
            <button type="button" aria-label="Balance information" onClick={() => onPreview("Balance information")}><Icon name="info" width={20} /></button>
          </div>
          <button type="button" className={styles.accounts} onClick={() => props.onNavigate("accounts")}>
            <Icon name="accounts" width={40} />
            <span><strong>Accounts &amp; Cards</strong><small>Manage your receiving &amp; payment accounts</small></span>
            <Icon name="forward" width={16} />
          </button>
        </section>
        <div className={`${pageStyles.actions} ${styles.actions}`}>
          <button type="button" disabled={frozen} onClick={() => onAction("transfer")}>
            <Icon name="send" width={24} />
            <span><strong>Transfer</strong><small>Send money easily</small></span>
          </button>
          <button type="button" disabled={frozen} onClick={() => onAction("exchange")}>
            <Icon name="exchange" width={24} />
            <span><strong>Exchange</strong><small>Convert currencies</small></span>
          </button>
        </div>
        <Transactions symbol={wallet.symbol} onPreview={onPreview} />
      </div>
    </div>
  );
}

export function WalletPages(props: WalletProps) {
  if (props.page === "manage") return <Management {...props} />;
  if (props.page === "accounts") return <AccountsAndCards {...props} />;
  return <Details {...props} page={props.page} />;
}
