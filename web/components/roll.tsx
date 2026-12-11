"use client";

import { useEffect, useState } from "react";
import { formatNumber } from "@/lib/format";
import { rollDuration } from "@/lib/landing";

/**
 * A count rolling from one number to another after `delay` ms, easing out, then popping once it
 * lands: a Stamp row's count ticking up, or the Points counting up or rolling down.
 */
export function Roll({ from, to, delay }: { from: number; to: number; delay: number }) {
  const [value, setValue] = useState(from);
  const [landed, setLanded] = useState(false);

  useEffect(() => {
    const duration = rollDuration(from, to);
    const start = performance.now() + delay;
    let frame = 0;
    const tick = (now: number) => {
      const p = Math.max(0, Math.min(1, (now - start) / duration));
      setValue(Math.round(from + (to - from) * (1 - (1 - p) ** 3)));
      if (p < 1) frame = requestAnimationFrame(tick);
      else setLanded(true);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [from, to, delay]);

  return <span className={`inline-block ${landed ? "roll-pop" : ""}`}>{formatNumber(value)}</span>;
}
