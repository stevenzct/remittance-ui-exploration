"use client";

import { gsap } from "gsap";
import { useEffect, useEffectEvent, useId, useRef } from "react";
import styles from "./prototype-v1-payment-loader.module.css";

const assets = "/assets/prototype-v1/transfer/";

type LoaderProps =
  | { readonly label: "Paying"; readonly onComplete: () => void }
  | { readonly label: "Processing"; readonly onComplete?: never };

export function PaymentLoader({ label, onComplete }: LoaderProps) {
  const processing = label === "Processing";
  const id = useId();
  const indicator = useRef<HTMLSpanElement>(null);
  const track = useRef<SVGCircleElement>(null);
  const active = useRef<SVGCircleElement>(null);
  const finish = useEffectEvent(() => onComplete?.());

  useEffect(() => {
    const ring = indicator.current;
    const remaining = track.current;
    const filled = active.current;
    if (!ring || !remaining || !filled) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const progress = { value: 0 };

    const draw = () => {
      const value = progress.value;
      // Each mask has a 100-unit circumference. Open both gaps gradually,
      // then close them as the remaining track shrinks to a dot.
      const gap = Math.min(11, value, 100 - value);
      const sweep = value - gap * .5;
      const rest = Math.max(0, 100 - sweep - 2 * gap);
      filled.setAttribute("stroke-dasharray", `${sweep} 100`);
      filled.setAttribute("stroke-width", String(Math.min(8.2, value * 2)));
      remaining.setAttribute("stroke-dasharray", `${rest} 100`);
      remaining.setAttribute("stroke-dashoffset", String(-sweep - gap));
      remaining.setAttribute("stroke-width", String(Math.min(8.2, rest * 2)));
      if (!processing) ring.setAttribute("aria-valuenow", String(Math.floor(value)));
    };

    // Processing has no known end time. Keep the arc moving without
    // announcing a percentage or jumping back to zero between cycles.
    if (processing) {
      progress.value = 24;
      draw();
      if (reduced) return;
      const loop = gsap.timeline({ repeat: -1 });
      loop.to(ring.querySelector("svg"), { rotation: 360, transformOrigin: "50% 50%", duration: 1.55, ease: "none" })
        .to(progress, { value: 72, duration: 0.775, ease: "sine.inOut", repeat: 1, yoyo: true, onUpdate: draw }, 0);
      return () => { loop.kill(); };
    }

    const timeline = gsap.timeline();
    timeline.to(progress, {
      value: 100,
      duration: reduced ? 0 : 1.55,
      ease: "power1.inOut",
      onUpdate: draw,
    }).call(() => finish(), [], reduced ? "+=0.45" : "+=0.20");
    return () => { timeline.kill(); };
  }, [processing]);

  return (
    <span ref={indicator} className={processing ? styles.processing : styles.paying}
      data-payment-processing={!processing || undefined} role="progressbar"
      aria-label={label} aria-valuenow={processing ? undefined : 0}>
      <svg width="44" height="44" viewBox="0 0 44 44" aria-hidden="true">
        <defs>
          <mask id={id + "-track"}>
            <circle ref={track} cx="22" cy="22" r="18" pathLength="100" transform="rotate(-80 22 22)"
              fill="none" stroke="white" strokeWidth="8.2" strokeLinecap="round" />
          </mask>
          <mask id={id + "-active"}>
            <circle ref={active} cx="22" cy="22" r="18" pathLength="100" transform="rotate(-80 22 22)"
              fill="none" stroke="white" strokeWidth="0" strokeLinecap="round" />
          </mask>
        </defs>
        <image href={assets + "paying-0.svg"} width="44" height="44" mask={`url(#${id}-track)`} />
        <image href={assets + "paying-100.svg"} width="44" height="44" mask={`url(#${id}-active)`} />
      </svg>
      <span>{label}</span>
    </span>
  );
}
