"use client";
import VelvetHaze from "./velvet-haze";
import { useRef, useLayoutEffect } from "react";
// Responsive four-position version of the supplied LiquidGlassTabBar.
const labels = ["Week", "Month", "Year", "All time"];
export function LiquidGlassTabBar({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const index = labels.indexOf(value);
  return (
    <div className="lgt" role="group" aria-label="Report period">
      <div className="pill" />
      <LiquidLens index={index} />
      {labels.map((label, i) => (
        <button
          type="button"
          key={label}
          aria-pressed={index === i}
          onClick={() => onChange(label)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function LiquidLens({index}: {index:number}) {
  const lens = useRef<HTMLDivElement>(null);
  const current = useRef(index);
  useLayoutEffect(() => {
    if (index < 0) return;
    const from = current.current;
    const paint = (x: number) => {
      current.current = x;
      lens.current!.style.transform = "translateX(" + x * 100 + "%)";
    };
    if (
      from === index ||
      matchMedia("(prefers-reduced-motion:reduce)").matches
    ) {
      paint(index);
      return;
    }
    let raf = 0;
    // damped spring: ~14% overshoot, peak at 0.33 s
    const z = 0.53,
      wn = 11.1,
      wd = wn * Math.sqrt(1 - z * z),
      k = z / Math.sqrt(1 - z * z);
    const sp = (t: number) =>
      t <= 0
        ? 0
        : 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + k * Math.sin(wd * t));
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = (now - t0) / 1000,
        p = t > 1.2 ? 1 : sp(t);
      paint(from + (index - from) * p);
      if (p !== 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [index]);
  return (
      <div
        ref={lens}
        className="tab-lens"
        hidden={index < 0}
        aria-hidden="true"
      >
        <div className="clip">
          <VelvetHaze height="100%" preset="chrome" maxDpr={1} interactive={false} className="tab-haze"/>
          <div className="glass" />
          <div className="refr">
            <div className="band t" />
            <div className="band b" />
          </div>
        </div>
        <div className="rim" />
      </div>
  );
}
