"use client";

import { PrototypeV1AnimationSource } from "./prototype-v1-animation-source";
import styles from "./prototype-v1-page.module.css";

const shortcuts = [
  {
    id: "transfer",
    label: "Transfer money",
    icon: <path d="M21.5 2.5 14 21.3l-3.1-8.2-8.2-3.2L21.5 2.5Zm0 0L10.9 13.1" />,
  },
  {
    id: "work",
    label: "Choose a country",
    icon: (
      <>
        <circle cx="12" cy="12" r="9.75" />
        <ellipse cx="12" cy="12" rx="4.5" ry="9.75" />
        <path d="M2.25 12h19.5M4 6.5Q12 9 20 6.5M4 17.5Q12 15 20 17.5" />
      </>
    ),
  },
  {
    id: "wallets",
    label: "Switch wallets",
    icon: (
      <>
        <path d="M3 8V6.9a2.3 2.3 0 0 1 1.9-2.2L16 2.8a1.5 1.5 0 0 1 1.8 1.5V6M21 11V8.5A2.5 2.5 0 0 0 18.5 6H5.4A2.4 2.4 0 0 0 3 8.4v9.1A2.5 2.5 0 0 0 5.5 20h13a2.5 2.5 0 0 0 2.5-2.5V15" />
        <path d="M22 11h-4a2 2 0 1 0 0 4h4zM18.5 13h.1" />
      </>
    ),
  },
  {
    id: "exchange",
    label: "Exchange currency",
    icon: <path d="M9 8h12l-4.5-4.5M21 8l-4.5 4.5M15 16H3l4.5 4.5M3 16l4.5-4.5" />,
  },
  {
    id: "profile",
    label: "Open your profile",
    icon: (
      <>
        <circle cx="12" cy="7" r="4.5" />
        <path d="M3 21v-1.2C3 16 7 14 12 14s9 2 9 5.8V21z" />
      </>
    ),
  },
] as const;

export type ExploreAction = (typeof shortcuts)[number]["id"];

export function PrototypeV1ExperiencePanel({ onExplore }: {
  readonly onExplore: (action: ExploreAction) => void;
}) {
  return (
    <aside className={styles.experiencePanel} aria-label="Explore the app">
      <header className={styles.experienceIntro}>
        <h1>Explore the app</h1>
        <PrototypeV1AnimationSource />
      </header>
      <div className={styles.journeyList}>
        {shortcuts.map(({ id, label, icon }) => (
          <button
            key={id}
            type="button"
            className={styles.journey}
            data-journey={id}
            aria-haspopup={id === "work" || id === "wallets" ? "dialog" : undefined}
            onClick={() => onExplore(id)}
          >
            <span className={styles.journeyIcon} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {icon}
              </svg>
            </span>
            {label}
            <svg className={styles.journeyArrow} aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="m9 5 7 7-7 7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        ))}
      </div>
    </aside>
  );
}
