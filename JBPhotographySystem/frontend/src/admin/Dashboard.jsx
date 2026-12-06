import { Link } from "react-router-dom";
import { ErrorState, Loading, PageHeader } from "../components/ui";
import { useAuth } from "../context/auth";
import { api } from "../lib/api";
import { useAsync, usePageTitle } from "../lib/hooks";

export default function Dashboard() {
  usePageTitle("Dashboard (staff)");
  const { admin } = useAuth();
  const counts = useAsync(async (signal) => {
    const [bookings, quotations, orders] = await Promise.all([
      api.admin.bookings.list("PENDING", { signal }),
      api.admin.quotations.list("PENDING", { signal }),
      api.admin.printOrders.list("RECEIVED", { signal }),
    ]);
    return { bookings: bookings.length, quotations: quotations.length, orders: orders.length };
  }, "counts");

  const cards = counts.data && [
    ["/admin/bookings", counts.data.bookings, "booking requests waiting for a decision"],
    ["/admin/quotations", counts.data.quotations, "quotation requests to review"],
    ["/admin/print-orders", counts.data.orders, "new print orders to start"],
  ];

  return (
    <>
      <PageHeader title={`Welcome, ${admin.fullName}`} intro="Here is what needs attention." />
      {counts.loading && !counts.data && <Loading />}
      {counts.error && <ErrorState error={counts.error} onRetry={counts.reload} />}
      {cards && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map(([to, count, text]) => (
            <Link key={to} to={to} className="flex min-h-40 flex-col justify-between rounded-[26px] bg-sand p-6 transition-colors hover:bg-sun">
              <span className="block text-[56px] leading-none font-bold">{count}</span>
              <span className="mt-5 block max-w-[32ch] text-lg">{text}</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
