import { useEffect } from "react";
import { Link, Navigate, NavLink, Outlet, useLocation } from "react-router-dom";
import { Button, Loading } from "../components/ui";
import { useAuth } from "../context/auth";
import logo from "../assets/JBCircleLogo.png";

const links = [
  ["/admin/bookings", "Bookings"],
  ["/admin/quotations", "Quotations"],
  ["/admin/print-orders", "Prints"],
  ["/admin/packages", "Packages"],
];

const linkClass = (isActive) =>
  `whitespace-nowrap px-2 py-1.5 font-bold ${isActive ? "text-clay underline underline-offset-4" : "text-ink hover:text-clay"}`;

// Route guard. This only decides what to SHOW. The server enforces access on every API call.
export default function AdminLayout() {
  const { status, logout } = useAuth();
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
          <nav aria-label="Admin" className="flex flex-wrap items-center justify-end gap-4 text-sm">
            {links.map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end} className={({ isActive }) => linkClass(
                isActive ||
                  (to === "/admin/bookings" && location.pathname.startsWith("/admin/slots")) ||
                  (to === "/admin/print-orders" && location.pathname.startsWith("/admin/print-materials")),
              )}>
                {label}
              </NavLink>
            ))}
            <Button size="sm" variant="secondary" onClick={logout} className="rounded-full px-4 py-1.5 text-xs">Log out</Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[1100px] px-5 py-8 sm:px-7">
        <Outlet />
      </main>
    </div>
  );
}
