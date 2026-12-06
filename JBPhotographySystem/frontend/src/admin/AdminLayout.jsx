import { useEffect } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button, Loading } from "../components/ui";
import { useAuth } from "../context/auth";

const links = [
  ["/admin", "Dashboard", true],
  ["/admin/bookings", "Bookings"],
  ["/admin/slots", "Time slots"],
  ["/admin/packages", "Packages"],
  ["/admin/quotations", "Quotations"],
  ["/admin/print-orders", "Print orders"],
  ["/admin/print-materials", "Print rates"],
];

const linkClass = ({ isActive }) =>
  `whitespace-nowrap rounded-full px-3.5 py-1.5 font-bold ${isActive ? "bg-sun text-ink" : "hover:bg-cream/15"}`;

// Route guard. This only decides what to SHOW. The server enforces access on every API call.
export default function AdminLayout() {
  const { status, admin, logout } = useAuth();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  if (status === "loading") return <Loading label="Checking your session..." />;
  if (status === "anon") {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <div className="min-h-screen">
      <header className="bg-ink text-cream">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-7">
          <Link to="/admin" className="shrink-0 text-[20px] font-bold">
            JB Photo Studio
          </Link>
          <div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-x-4 gap-y-2">
            <span className="text-right text-sm">Signed in as {admin.fullName}</span>
            <Button size="sm" variant="secondary" className="border-cream bg-cream text-ink hover:bg-sun" onClick={logout}>
              Log out
            </Button>
          </div>
          <nav aria-label="Admin" className="order-3 flex w-full flex-wrap gap-1 border-t border-cream/20 pt-3">
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-[1440px] px-5 py-8 sm:px-7">
        <Outlet />
      </main>
    </div>
  );
}
