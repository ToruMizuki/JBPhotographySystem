const peso = new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" });

export const money = (n) => (n === null || n === undefined ? "-" : peso.format(Number(n)));

export function formatDate(iso) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":");
  const hour = Number(h);
  return `${hour % 12 || 12}:${m} ${hour >= 12 ? "PM" : "AM"}`;
}

export const timeRange = (start, end) => `${formatTime(start)} to ${formatTime(end)}`;

export function formatDateTime(iso) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-PH", { dateStyle: "medium", timeStyle: "short" });
}

// Today's date in the studio's time zone, as YYYY-MM-DD.
export const todayISO = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Manila" }).format(new Date());

// "a, b" or "a\nb" -> ["a", "b"]
export function splitList(text) {
  if (!text) return [];
  const lines = text.split(/\r?\n|;/).map((s) => s.trim()).filter(Boolean);
  const parts = lines.length > 1 ? lines : (lines[0] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  return parts;
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
