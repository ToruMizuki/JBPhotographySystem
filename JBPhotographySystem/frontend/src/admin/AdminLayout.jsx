import { useEffect } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button, Loading } from "../components/ui";
import { useAuth } from "../context/auth";
import logo from "../assets/JBCircleLogo.png";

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
  `whitespace-nowrap rounded-full px-3.5 py-1.5 font-bold ${isActive ? "bg-sun text-ink" : "text-ink hover:bg-white/60"}`;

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
      <header className="bg-sand">
        <div className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-x-5 gap-y-3 px-5 py-4 sm:px-7">
          <Link to="/admin" className="mr-auto flex shrink-0 items-center gap-3 text-xl font-bold tracking-tight">
            <img src={logo} alt="" className="h-12 w-12 rounded-full border-2 border-ink object-cover" />
            <span>JB Photography</span>
            <span className="rounded-full bg-sun px-2.5 py-0.5 text-xs font-bold">Admin</span>
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-sm sm:inline">{admin.fullName}</span>
            <Button size="sm" variant="secondary" onClick={logout}>Log out</Button>
          </div>
          <nav aria-label="Admin" className="flex w-full flex-wrap gap-1 border-t border-line pt-3">
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-7">
        <Outlet />
      </main>
    </div>
  );
}
