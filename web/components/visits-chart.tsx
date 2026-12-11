"use client";

import { useState } from "react";
import { formatNumber, localDate, shortDate } from "@/lib/format";

type Day = { date: string; visits: number };

/** Clean y-axis ticks from 0 to just past the busiest day, in steps of 1, 2, 5, 10, 20… and at most 5 steps. */
function axisTicks(max: number) {
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((s) => max / s <= 5) ?? Math.ceil(max / 5);
  const top = Math.max(step, Math.ceil(max / step) * step);
  return Array.from({ length: top / step + 1 }, (_, i) => i * step);
}

const visitsLabel = (n: number) => `${formatNumber(n)} Visit${n === 1 ? "" : "s"}`;

/** The bar chart of Visits per day, oldest first, ending today. The last 7 days, which the tiles count, sit on a band. */
export function VisitsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null);
  const ticks = axisTicks(Math.max(0, ...days.map((d) => d.visits)));
  const top = ticks.at(-1)!;
  const last = days.length - 1;
  const height = (n: number) => `${(n / top) * 100}%`;
  const dayName = (i: number) =>
    i === last
      ? "Today"
      : localDate(days[i]!.date).toLocaleDateString("en-PH", { weekday: "short", month: "short", day: "numeric" });

  return (
    <figure>
      <div className="flex">
        <div className="relative h-56 w-8 shrink-0" aria-hidden>
          {ticks.map((t) => (
            <span
              key={t}
              className="absolute right-3 translate-y-1/2 text-xs font-bold text-muted tabular-nums"
              style={{ bottom: height(t) }}
            >
              {t}
            </span>
          ))}
        </div>
        <div className="relative h-56 flex-1">
          <div className="absolute inset-y-0 right-0 bg-paper" style={{ width: `${(7 / days.length) * 100}%` }} aria-hidden>
            <span className="absolute -top-6 right-0 text-xs font-bold text-muted">Last 7 days</span>
          </div>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0 h-px bg-line" style={{ bottom: height(t) }} aria-hidden />
          ))}
          <div className="absolute inset-0 flex" aria-hidden>
            {days.map((d, i) => (
              <div
                key={d.date}
                className="relative flex flex-1 items-end justify-center px-[3px]"
                onPointerEnter={() => setActive(i)}
                onPointerLeave={() => setActive(null)}
              >
                <div
                  className={`w-full max-w-6 rounded-t-[4px] bg-ink transition-opacity ${active === i ? "opacity-75" : ""}`}
                  style={{ height: height(d.visits) }}
                />
                {i === last && active !== last && (
                  <span
                    className="absolute font-display text-lg leading-none font-bold"
                    style={{ bottom: `calc(${height(d.visits)} + 6px)` }}
                  >
                    {d.visits}
                  </span>
                )}
                {active === i && (
                  <span
                    className={`absolute z-10 rounded-lg bg-ink px-2.5 py-1.5 text-sm font-bold whitespace-nowrap text-white ${
                      i < 3 ? "left-0" : i > last - 3 ? "right-0" : "left-1/2 -translate-x-1/2"
                    }`}
                    style={{ bottom: `calc(${height(d.visits)} + 8px)` }}
                  >
                    {dayName(i)}: {visitsLabel(d.visits)}
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="ml-8 flex pt-2" aria-hidden>
        {days.map((d, i) => (
          <span key={d.date} className="flex flex-1 justify-center text-xs font-bold whitespace-nowrap text-muted">
            {(last - i) % 7 === 0 ? (i === last ? "Today" : shortDate(localDate(d.date))) : ""}
          </span>
        ))}
      </div>
      <table className="sr-only">
        <caption>Visits per day, the last {days.length} days</caption>
        <tbody>
          {days.map((d, i) => (
            <tr key={d.date}>
              <th scope="row">{dayName(i)}</th>
              <td>{visitsLabel(d.visits)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
