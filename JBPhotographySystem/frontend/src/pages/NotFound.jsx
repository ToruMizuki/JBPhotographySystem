import { Link } from "react-router-dom";
import { usePageTitle } from "../lib/hooks";

export default function NotFound() {
  usePageTitle("Page not found");
  return (
    <div className="mx-auto max-w-[600px] px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">Page not found</h1>
      <p className="mt-2 text-sm text-ink/70">
        That address does not match any page on this site.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-clay px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#bf7b39]"
      >
        Go to the home page
      </Link>
    </div>
  );
}