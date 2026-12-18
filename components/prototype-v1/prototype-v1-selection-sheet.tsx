"use client";

import { gsap } from "gsap";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { sheetOpenMotion, useSheetMotion } from "./prototype-v1-sheet-motion";
import styles from "./prototype-v1-transfer.module.css";

export function SelectionSheet<T extends string>({ title, closeLabel, tall, receiver, onExpand, onSelect, onClose, children }: {
  readonly title: string;
  readonly closeLabel: string;
  readonly tall?: boolean;
  readonly receiver?: "country" | "method" | "bank" | "wallet" | "store" | "directory";
  readonly onExpand?: () => void;
  readonly onSelect: (value: T) => void;
  readonly onClose: () => void;
  readonly children: (select: (value: T) => void, pending: T | null) => ReactNode;
}) {
  const [pending, setPending] = useState<T | null>(null);
  const { dialogRef, overlayRef, closeRef, handleRef, dismiss, handleClick, selectAfterPreview } =
    useSheetMotion(onClose, true, pending === null ? onExpand : undefined);
  const compactHeight = useRef(0);

  useLayoutEffect(() => {
    const sheet = dialogRef.current;
    if (!sheet) return;
    if (onExpand) {
      compactHeight.current = sheet.offsetHeight;
    } else if (compactHeight.current) {
      const distance = sheet.offsetHeight - compactHeight.current;
      compactHeight.current = 0;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        gsap.fromTo(sheet, { y: distance }, { y: 0, ...sheetOpenMotion, overwrite: "auto" });
      }
    }
  }, [dialogRef, onExpand]);

  useEffect(() => {
    const sheet = dialogRef.current;
    if (!sheet || !onExpand || pending !== null) return;
    let startY: number | null = null;
    const wheel = (event: WheelEvent) => {
      if (event.ctrlKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      onExpand();
    };
    const start = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return;
      // Draggable owns the handle until release, including upward gestures.
      if (event.target instanceof Node && handleRef.current?.contains(event.target)) return;
      startY = event.clientY;
      if (event.target instanceof Element) event.target.setPointerCapture(event.pointerId);
    };
    const move = (event: PointerEvent) => {
      if (!event.isPrimary || startY === null || startY - event.clientY < 16) return;
      // Release over the sheet itself so an upward swipe never selects a bank.
      sheet.setPointerCapture(event.pointerId);
      startY = null;
      onExpand();
    };
    const end = () => { startY = null; };
    sheet.addEventListener("wheel", wheel, { passive: false });
    sheet.addEventListener("pointerdown", start, true);
    sheet.addEventListener("pointermove", move, true);
    sheet.addEventListener("pointerup", end);
    sheet.addEventListener("pointercancel", end);
    return () => {
      sheet.removeEventListener("wheel", wheel);
      sheet.removeEventListener("pointerdown", start, true);
      sheet.removeEventListener("pointermove", move, true);
      sheet.removeEventListener("pointerup", end);
      sheet.removeEventListener("pointercancel", end);
    };
  }, [dialogRef, handleRef, onExpand, pending]);

  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
      if (event.key !== "Tab") return;
      const controls = dialogRef.current?.querySelectorAll<HTMLElement>('button:enabled:not([tabindex="-1"]), input:enabled');
      if (!controls?.length) return;
      const first = controls[0];
      const last = controls[controls.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [dismiss, dialogRef, closeRef]);

  function select(value: T) {
    setPending(value);
    selectAfterPreview(() => {
      onSelect(value);
      onClose();
    });
  }

  return (
    <div ref={overlayRef} data-receiver={receiver} className={styles.sheetOverlay} role="presentation">
      <button className={styles.sheetBackdrop} tabIndex={-1} type="button" aria-label={closeLabel} onClick={() => dismiss()} />
      <section ref={dialogRef} className={`${styles.currencySheet} ${tall ? styles.receiveSheet : styles.sendSheet}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className={styles.sheetHeader}>
          <button ref={handleRef} type="button" tabIndex={-1} aria-label={closeLabel} className={styles.handleButton} onClick={handleClick}>
            <span className={styles.dragHandle} aria-hidden="true" />
          </button>
          <h3>{title}</h3>
          <button ref={closeRef} className={styles.sheetClose} type="button" aria-label={closeLabel} onClick={() => dismiss()}>
            <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true"><path d="M9.33 9.33 22.67 22.67M22.67 9.33 9.33 22.67" stroke="currentColor" strokeWidth="2.67" strokeLinecap="round" /></svg>
          </button>
        </div>
        <div className={styles.currencyList}>
          {children(select, pending)}
        </div>
      </section>
    </div>
  );
}
