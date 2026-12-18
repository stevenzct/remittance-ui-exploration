"use client";

import Image from "next/image";
import { useRef, useState, type PointerEvent, type ReactNode } from "react";
import { bankDirectory } from "./prototype-v1-banks";
import styles from "./prototype-v1-receiver.module.css";

type Bank = (typeof bankDirectory)[number];
const alphabet = Array.from("ABCDEFGHIJKLMNOPQRSTUVWXYZ");

export function BankDirectory({ row }: { readonly row: (bank: Bank) => ReactNode }) {
  const [query, setQuery] = useState("");
  const [activeLetter, setActiveLetter] = useState("A");
  const listRef = useRef<HTMLDivElement>(null);
  const jumpPosition = useRef<number | null>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const term = query.trim().toLowerCase();
  const results = bankDirectory.filter(({ label, name }) =>
    label.toLowerCase().includes(term) || name.toLowerCase().includes(term)
  );
  const letters = new Set(results.map(bank => bank.label[0]));

  function search(text: string) {
    jumpPosition.current = null;
    setQuery(text);
    setActiveLetter("");
    listRef.current?.scrollTo(0, 0);
  }

  function jumpToLetter(letter: string) {
    const list = listRef.current;
    const heading = list?.querySelector<HTMLElement>(`[data-letter="${letter}"]`);
    if (!list || !heading) return;
    list.scrollTop = heading.offsetTop;
    // The last few sections can share the same clamped scroll position.
    jumpPosition.current = list.scrollTop;
    setActiveLetter(letter);
  }

  function syncLetter() {
    const list = listRef.current;
    if (!list || list.scrollTop === jumpPosition.current) return;
    jumpPosition.current = null;
    const headings = list.querySelectorAll<HTMLElement>("[data-letter]");
    const atEnd = list.scrollTop > 0 && list.scrollTop + list.clientHeight >= list.scrollHeight - 1;
    let current = "";
    for (const heading of headings) {
      if (heading.offsetTop > list.scrollTop + 1 && !atEnd) break;
      current = heading.dataset.letter ?? "";
    }
    setActiveLetter(current);
  }

  return (
    <div className={styles.directory}>
      <DirectorySearch label="Search receiving methods" query={query} search={search} />
      {results.length === 0 ? (
        <DirectoryNoResults />
      ) : (
        <>
          <div
            className={styles.bankList}
            ref={listRef}
            onScroll={syncLetter}
            onPointerDown={event => {
              if (event.pointerType === "mouse" && event.button === 0) {
                drag.current = { y: event.clientY, top: event.currentTarget.scrollTop };
              }
            }}
            onPointerMove={event => {
              if (!drag.current || !(event.buttons & 1)) return;
              const list = event.currentTarget;
              const distance = drag.current.y - event.clientY;
              if (Math.abs(distance) < 5 && !list.hasPointerCapture(event.pointerId)) return;
              list.setPointerCapture(event.pointerId);
              list.scrollTop = drag.current.top + distance * list.offsetWidth / list.getBoundingClientRect().width;
            }}
            onPointerUp={() => { drag.current = null; }}
            onPointerCancel={() => { drag.current = null; }}
          >
            {results.map((bank, index) => (
              <div key={bank.name}>
                {results[index - 1]?.label[0] !== bank.label[0] &&
                  <h4 data-letter={bank.label[0]}>{bank.label[0]}</h4>}
                {row(bank)}
              </div>
            ))}
          </div>
          <LetterIndex letters={letters} activeLetter={activeLetter || results[0].label[0]} jumpToLetter={jumpToLetter} />
        </>
      )}
    </div>
  );
}

export function DirectoryNoResults() {
  return (
    <div role="status" className={styles.noResults}>
      <Image src="/assets/prototype-v1/transfer/no-results.png" width={220} height={172} alt="" unoptimized />
      <strong>No results found</strong>
      <p>Try a different keyword.</p>
    </div>
  );
}

export function DirectorySearch({ label, query, search }: {
  readonly label: string;
  readonly query: string;
  readonly search: (value: string) => void;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  return (
    <div className={styles.search}>
      <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" fill="none" aria-hidden="true">
        <circle cx="9.5" cy="9.5" r="5.5" /><path d="m14 14 6 6" strokeLinecap="square" />
      </svg>
      <input
        ref={searchRef}
        type="search"
        placeholder="Search"
        aria-label={label}
        autoComplete="off"
        value={query}
        onChange={event => search(event.currentTarget.value)}
      />
      {query && (
        <button type="button" aria-label="Clear search" onClick={() => {
          search("");
          searchRef.current?.focus({ preventScroll: true });
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function LetterIndex({ letters, activeLetter, jumpToLetter }: {
  readonly letters: ReadonlySet<string>;
  readonly activeLetter: string;
  readonly jumpToLetter: (letter: string) => void;
}) {
  function scrubIndex(event: PointerEvent<HTMLDivElement>) {
    const index = event.currentTarget;
    if (event.type === "pointerdown") {
      if (!event.isPrimary || event.button !== 0) return;
      index.setPointerCapture(event.pointerId);
    } else if (!index.hasPointerCapture(event.pointerId)) {
      return;
    }

    // Use the rendered height so the same gesture works at any phone scale.
    const { top, height } = index.getBoundingClientRect();
    const position = (event.clientY - top) / height * alphabet.length;
    let nearest = "";
    let distance = Infinity;
    alphabet.forEach((letter, i) => {
      if (!letters.has(letter)) return;
      const delta = Math.abs(position - (i + .5));
      if (delta < distance) {
        nearest = letter;
        distance = delta;
      }
    });
    if (event.type === "pointerdown" || nearest !== activeLetter) jumpToLetter(nearest);
  }

  return (
    <div
      className={styles.index}
      role="group"
      aria-label="Browse by letter"
      onPointerDown={scrubIndex}
      onPointerMove={scrubIndex}
      onPointerUp={scrubIndex}
    >
      {alphabet.map(letter => (
        <button
          type="button"
          key={letter}
          disabled={!letters.has(letter)}
          aria-current={letter === activeLetter || undefined}
          onClick={() => jumpToLetter(letter)}
        >{letter}</button>
      ))}
    </div>
  );
}
