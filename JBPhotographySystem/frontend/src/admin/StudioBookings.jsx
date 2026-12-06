import { useState } from "react";
import { api } from "../lib/api";
import { useAsync } from "../lib/hooks";
import ManageBookings from "./ManageBookings";
import ManageSlots from "./ManageSlots";

const tabs = [
  ["bookings", "Booking requests"],
  ["slots", "Time slots"],
];

export default function StudioBookings({ initialTab = "bookings" }) {
  const [tab, setTab] = useState(initialTab);
  const bookings = useAsync((signal) => api.admin.bookings.list("", { signal }), "booking-tab-count");
  const slots = useAsync((signal) => api.admin.slots.list({ signal }), "slot-tab-count");
  const bookingCount = bookings.data?.length;
  const slotCount = slots.data?.length;

  return (
    <section className="mx-auto max-w-[960px] pb-12">
      <header className="mb-6">
        <h1 className="text-[36px] leading-none font-bold">Studio Bookings</h1>
        <p className="mt-1 text-sm">Review booking requests and manage available schedule slots.</p>
      </header>
      <div className="mb-6 flex flex-wrap gap-2" role="tablist" aria-label="Studio bookings">
        {tabs.map(([value, label]) => (
          <button key={value} type="button" role="tab" aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold ${tab === value ? "bg-ink text-cream" : "bg-sun text-ink hover:bg-[#e8c64d]"}`}>
            {label} ({value === "bookings" ? bookingCount ?? "…" : slotCount ?? "…"})
          </button>
        ))}
      </div>
      {tab === "bookings" ? <ManageBookings /> : <ManageSlots />}
    </section>
  );
}
