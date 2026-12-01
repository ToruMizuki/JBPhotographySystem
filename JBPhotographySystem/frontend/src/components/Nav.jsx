import { useState } from "react";
import { Link, NavLink } from "react-router-dom";

const links = [
  ["/book", "Book"],
  ["/packages", "Packages"],
  ["/estimate", "Estimate"],
  ["/print", "Print order"],
  ["/rates", "Print rates"],
  ["/track", "Track"],
];

const linkClass = ({ isActive }) =>
  `block rounded-full px-3.5 py-1.5 font-bold ${isActive ? "bg-ink text-cream" : "hover:bg-sand"}`;

function Nav() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header>
      <nav aria-label="Main" className="mx-auto flex max-w-[1100px] flex-wrap items-center gap-2 px-7 py-5">
        <Link to="/" onClick={close} className="mr-auto text-[22px] font-bold">
          JB Photo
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
          className={`${open ? "flex" : "hidden"} w-full flex-col gap-1 md:flex md:w-auto md:flex-row md:items-center`}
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
              className="block rounded-full border-2 border-ink px-3.5 py-1 font-bold hover:bg-sand"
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
