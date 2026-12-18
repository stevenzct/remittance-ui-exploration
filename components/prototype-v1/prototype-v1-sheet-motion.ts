"use client";

import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { useCallback, useLayoutEffect, useRef } from "react";

gsap.registerPlugin(Draggable);

export const sheetOpenMotion = { duration: .22, ease: "power3.out" };

type SheetEdge = "top" | "bottom";

function closedPosition(sheet: HTMLElement, edge: SheetEdge) {
  // The dropdown has a small gap between its top edge and the header.
  return edge === "top" ? -(sheet.offsetTop + sheet.offsetHeight) : sheet.offsetHeight;
}

export function useSheetMotion<Handle extends HTMLElement = HTMLButtonElement>(
  onClose: () => void, enabled = true, onExpand?: () => void, edge: SheetEdge = "bottom",
) {
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<Handle>(null);
  const direction = edge === "top" ? -1 : 1;
  const closingRef = useRef(false);
  const didDragRef = useRef(false);
  const closeTimelineRef = useRef<gsap.core.Timeline | null>(null);
  const selectionTimerRef = useRef<number | null>(null);
  const onCloseRef = useRef(onClose);
  const onExpandRef = useRef(onExpand);

  // Keep changing parent callbacks from restarting an open sheet.
  useLayoutEffect(() => {
    onCloseRef.current = onClose;
    onExpandRef.current = onExpand;
  }, [onClose, onExpand]);

  const dismiss = useCallback((onClosed: () => void = onCloseRef.current) => {
    if (closingRef.current) return;

    if (selectionTimerRef.current !== null) {
      window.clearTimeout(selectionTimerRef.current);
      selectionTimerRef.current = null;
    }
    const sheet = dialogRef.current;
    const overlay = overlayRef.current;
    const phone = edge === "bottom" ? sheet?.closest<HTMLElement>("[data-screen]") : null;
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!sheet || !overlay || prefersReducedMotion) {
      closingRef.current = false;
      onClosed();
      return;
    }

    const backdropTargets = phone ? [overlay, phone] : [overlay];
    closingRef.current = true;
    Draggable.get(sheet)?.disable();
    gsap.killTweensOf([sheet, ...backdropTargets]);
    closeTimelineRef.current?.kill();

    const closedY = closedPosition(sheet, edge);
    const sheetHeight = Math.max(Math.abs(closedY), 1);
    const currentY = Math.max(0, direction * Number(gsap.getProperty(sheet, "y")) || 0);
    const remainingDistance = Math.max(0, sheetHeight - currentY);
    const duration = Math.max(.12, Math.min(.24, (remainingDistance / sheetHeight) * .24));
    const timeline = gsap.timeline({
      defaults: { overwrite: true },
      onComplete: () => {
        if (closeTimelineRef.current !== timeline) return;
        closeTimelineRef.current = null;
        closingRef.current = false;
        onClosed();
      },
    });
    closeTimelineRef.current = timeline;
    timeline
      .to(sheet, { y: closedY, duration, ease: "power2.in" }, 0)
      .to(backdropTargets, { "--v1-sheet-backdrop-opacity": 0, duration: duration * .8, ease: "power1.out" }, 0);
  }, [direction, edge]);

  useLayoutEffect(() => {
    if (!enabled) return;

    const sheet = dialogRef.current;
    const overlay = overlayRef.current;
    const handle = handleRef.current;
    const phone = edge === "bottom" ? sheet?.closest<HTMLElement>("[data-screen]") : null;
    if (!sheet || !overlay || !handle) return;

    const backdropTargets = phone ? [overlay, phone] : [overlay];
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    closingRef.current = false;
    didDragRef.current = false;
    closeTimelineRef.current?.kill();
    closeTimelineRef.current = null;
    const bounds = () => edge === "top"
      ? { minY: closedPosition(sheet, edge), maxY: 0 }
      : { minY: 0, maxY: sheet.offsetHeight };
    gsap.set(sheet, { y: prefersReducedMotion ? 0 : closedPosition(sheet, edge), willChange: prefersReducedMotion ? "auto" : "transform" });
    gsap.set(backdropTargets, { "--v1-sheet-backdrop-opacity": prefersReducedMotion ? .6 : 0 });

    let pressY = 0;
    let lastDragY = 0;
    let lastDragTime = performance.now();
    let dragVelocity = 0;
    let disposed = false;

    const [draggable] = Draggable.create(sheet, {
      type: "y",
      trigger: handle,
      bounds: bounds(),
      edgeResistance: .9,
      dragClickables: true,
      suppressClickOnDrag: true,
      minimumMovement: 6,
      zIndexBoost: false,
      allowEventDefault: false,
      allowNativeTouchScrolling: false,
      autoScroll: 0,
      force3D: true,
      onPress: () => {
        if (disposed) return;
        draggable.applyBounds(bounds());
        gsap.killTweensOf([sheet, ...backdropTargets]);
        gsap.set(sheet, { willChange: "transform" });
        handle.dataset.dragging = "true";
        didDragRef.current = false;
        dragVelocity = 0;
        pressY = draggable.pointerY;
        lastDragY = draggable.y;
        lastDragTime = performance.now();
      },
      onDrag: () => {
        if (disposed) return;
        const now = performance.now();
        const elapsed = Math.max(now - lastDragTime, 1);
        const instantVelocity = direction * (draggable.y - lastDragY) / elapsed;
        dragVelocity = dragVelocity * .55 + instantVelocity * .45;
        lastDragY = draggable.y;
        lastDragTime = now;
        const distance = direction * draggable.y;
        didDragRef.current ||= distance > 4;

        const progress = Math.min(Math.max(distance / Math.max(sheet.offsetHeight, 1), 0), 1);
        gsap.set(backdropTargets, { "--v1-sheet-backdrop-opacity": .6 * (1 - progress * .88) });
      },
      onRelease: () => { delete handle.dataset.dragging; },
      onDragEnd: () => {
        if (disposed || closingRef.current) return;

        const sheetHeight = Math.max(sheet.offsetHeight, 1);
        const recentVelocity = performance.now() - lastDragTime <= 120 ? dragVelocity : 0;
        const flickVelocityThreshold = Math.max(.55, (sheetHeight * 2.2) / 1000);
        const distance = direction * draggable.y;
        const shouldDismiss = distance >= sheetHeight * .24
          || (distance >= sheetHeight * .04 && recentVelocity >= flickVelocityThreshold);

        if (onExpandRef.current && pressY - draggable.pointerY >= 16) {
          didDragRef.current = true;
          gsap.set(sheet, { y: 0, clearProps: "willChange" });
          gsap.set(backdropTargets, { "--v1-sheet-backdrop-opacity": .6 });
          onExpandRef.current();
        } else if (shouldDismiss) {
          dismiss();
        } else if (prefersReducedMotion) {
          gsap.set(sheet, { y: 0, clearProps: "willChange" });
          gsap.set(backdropTargets, { "--v1-sheet-backdrop-opacity": .6 });
          draggable.update(true);
        } else {
          gsap.to(sheet, {
            y: 0,
            duration: .24,
            ease: "power3.out",
            overwrite: true,
            onComplete: () => {
              gsap.set(sheet, { clearProps: "willChange" });
              draggable.update(true);
            },
          });
          gsap.to(backdropTargets, {
            "--v1-sheet-backdrop-opacity": .6,
            duration: .2,
            ease: "power2.out",
            overwrite: true,
          });
        }

        if (didDragRef.current) {
          window.setTimeout(() => { didDragRef.current = false; }, 0);
        }
      },
    });

    const openTimeline = prefersReducedMotion ? null : gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        gsap.set(sheet, { clearProps: "willChange" });
        draggable.update(true);
      },
    })
      .to(backdropTargets, { "--v1-sheet-backdrop-opacity": .6, duration: .14, ease: "power1.out" }, 0)
      .to(sheet, { y: 0, ...sheetOpenMotion }, 0);

    const resizeObserver = new ResizeObserver(() => draggable.applyBounds(bounds()));
    resizeObserver.observe(sheet);

    return () => {
      disposed = true;
      if (selectionTimerRef.current !== null) window.clearTimeout(selectionTimerRef.current);
      resizeObserver.disconnect();
      openTimeline?.kill();
      draggable.kill();
      delete handle.dataset.dragging;
      closingRef.current = false;
      didDragRef.current = false;
      closeTimelineRef.current?.kill();
      closeTimelineRef.current = null;
      gsap.killTweensOf([sheet, ...backdropTargets]);
      gsap.set(sheet, { clearProps: "transform,willChange" });
      overlay.style.removeProperty("--v1-sheet-backdrop-opacity");
      phone?.style.removeProperty("--v1-sheet-backdrop-opacity");
    };
  }, [direction, dismiss, edge, enabled]);

  const selectAfterPreview = useCallback((commit: () => void) => {
    if (closingRef.current) return;
    if (selectionTimerRef.current !== null) window.clearTimeout(selectionTimerRef.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      commit();
      return;
    }
    selectionTimerRef.current = window.setTimeout(() => {
      selectionTimerRef.current = null;
      dismiss(commit);
    }, 320);
  }, [dismiss]);

  function handleClick() {
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    dismiss();
  }

  return { dialogRef, closeRef, overlayRef, handleRef, handleClick, dismiss, selectAfterPreview };
}
