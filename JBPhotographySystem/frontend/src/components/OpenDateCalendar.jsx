import { useMemo, useState } from "react";
import { formatDate } from "../lib/format";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const pad = (n) => String(n).padStart(2, "0");

// Month calendar where only dates the studio has opened can be picked.
export default function OpenDateCalendar({ openDates, value, onChange }) {
  const sorted = useMemo(() => [...openDates].sort(), [openDates]);
  const openSet = useMemo(() => new Set(sorted), [sorted]);
  const [cursor, setCursor] = useState(null); // "YYYY-MM"

  const month = cursor ?? (value ?? sorted[0])?.slice(0, 7);
  if (!month) return null;

  const [year, monthNumber] = month.split("-").map(Number);
  const startDay = new Date(year, monthNumber - 1, 1).getDay();
  const daysInMonth = new Date(year, monthNumber, 0).getDate();
  const cells = [...Array(startDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];
  const title = new Date(year, monthNumber - 1, 1).toLocaleDateString("en-PH", {
    month: "long",
    year: "numeric",
  });
  const canGoBack = month > sorted[0].slice(0, 7);
  const canGoForward = month < sorted[sorted.length - 1].slice(0, 7);

  function shift(delta) {
    const d = new Date(year, monthNumber - 1 + delta, 1);
    setCursor(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
  }

  return (
    <div className="rounded-[20px] border-2 border-ink bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => shift(-1)}
          disabled={!canGoBack}
          aria-label="Previous month"
          className="cursor-pointer rounded-full px-3 py-1 font-bold hover:bg-sand disabled:cursor-not-allowed disabled:opacity-30"
        >
          Prev
        </button>
        <b aria-live="polite">{title}</b>
        <button
          type="button"
          onClick={() => shift(1)}
          disabled={!canGoForward}
          aria-label="Next month"
          className="cursor-pointer rounded-full px-3 py-1 font-bold hover:bg-sand disabled:cursor-not-allowed disabled:opacity-30"
        >
          Next
        </button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-sm" aria-hidden="true">
        {WEEKDAYS.map((d) => (
          <span key={d} className="py-1 font-bold text-ink/70">
            {d}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((day, index) => {
          if (day === null) return <span key={`blank-${index}`} />;
          const iso = `${month}-${pad(day)}`;
          const open = openSet.has(iso);
          const selected = value === iso;
          return (
            <button
              key={iso}
              type="button"
              disabled={!open}
              aria-pressed={selected}
              aria-label={formatDate(iso)}
              onClick={() => onChange(iso)}
              className={`aspect-square cursor-pointer rounded-[12px] font-bold ${
                selected
                  ? "bg-ink text-cream"
                  : open
                    ? "bg-sage hover:bg-sun"
                    : "cursor-not-allowed text-ink/30"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}
