import { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import logo from "../assets/JBCircleLogo.png";

const links = [
  ["/book", "Book"],
  ["/packages", "Packages"],
  ["/estimate", "Estimate"],
  ["/print", "Print order"],
  ["/rates", "Print rates"],
  ["/track", "Track"],
];

const linkClass = ({ isActive }) =>
  `block px-2 py-1.5 font-bold ${
    isActive
      ? "text-clay underline underline-offset-4"
      : "text-ink hover:text-clay"
  }`;

function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className="bg-sand">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-2 px-7 py-4"
      >
        <Link
          to="/"
          onClick={close}
          className="mr-auto flex items-center gap-3 text-xl font-bold tracking-tight"
        >
          <img
            src={logo}
            alt=""
            className="h-12 w-12 rounded-full border-2 border-ink object-cover"
          />
          <span>JB Photography</span>
        </Link>
        <button
          type="button"
          className="cursor-pointer rounded-full border-2 border-ink px-4 py-1.5 font-bold md:hidden"
          aria-expanded={open}
          aria-controls="site-menu"
          onClick={() => setOpen((o) => !o)}
        >
          Menu
        </button>
        <ul
          id="site-menu"
          className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 md:flex md:w-auto md:flex-row md:items-center md:gap-4`}
        >
          {links.map(([to, label]) => (
            <li key={to}>
              <NavLink to={to} onClick={close} className={linkClass}>
                {label}
              </NavLink>
            </li>
          ))}
          <li>
            <Link
              to="/admin"
              onClick={close}
              className="block rounded-full bg-sun px-3.5 py-1 text-xs font-bold text-ink hover:bg-[#e8c64d]"
            >
              Staff login
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}

export default Nav;