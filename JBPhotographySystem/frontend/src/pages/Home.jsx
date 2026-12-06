import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button, Page } from "../components/ui";
import { usePageTitle } from "../lib/hooks";
import { normalizeRef } from "../lib/validators";

const tiles = ["bg-sky", "bg-sun", "bg-blush", "bg-sage", "bg-sand", "bg-tomato"];

const cards = [
  {
    title: "Book a shoot",
    text: "Request school event coverage or a studio session, and pick an open time slot.",
    action: "Start a booking",
    href: "/book",
    color: "bg-sun",
  },
  {
    title: "Packages and estimator",
    text: "See what each tier includes, then price it from your student headcount with the bulk discount applied.",
    action: "See packages",
    href: "/packages",
    color: "bg-blush",
  },
  {
    title: "Print order",
    text: "Check the rates, get an instant quote, then upload your artwork and place the order.",
    action: "Place a print order",
    href: "/print",
    color: "bg-sage",
  },
];

const pill =
  "inline-block cursor-pointer rounded-full bg-ink px-6 py-3 font-bold text-cream";

export default function Home() {
  usePageTitle("");
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function handleTrack(e) {
    e.preventDefault();
    const ref = normalizeRef(code);
    if (!ref) {
      setError("Enter a code like BK-0012, PO-0012 or Q-0012.");
      return;
    }
    navigate(`/track/${ref.code}`);
  }

  return (
    <Page>
      <div className="grid items-center gap-6 py-4 md:grid-cols-2">
        <div>
          <h1 className="text-[44px] leading-none font-bold sm:text-[52px]">
            Book the shoot.
            <br />
            Order the print.
            <br />
            Know where both stand.
          </h1>
          <p className="mt-4 max-w-[48ch]">
            One place for school coordinators and clients of JB Photography to
            schedule coverage, price a package, and send tarpaulin and mug jobs.
            Every request gets a reference code.
          </p>
        </div>
        <div
          aria-hidden="true"
          className="mx-auto grid w-full max-w-[420px] rotate-3 grid-cols-3 gap-2.5 p-4"
        >
          {tiles.map((color) => (
            <div key={color} className={`h-[110px] rounded-2xl ${color}`} />
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {cards.map((card) => (
          <div
            key={card.title}
            className={`flex flex-col justify-between rounded-[26px] p-6 ${card.color}`}
          >
            <div>
              <h2 className="text-2xl font-bold">{card.title}</h2>
              <p className="mt-2 mb-5">{card.text}</p>
            </div>
            <div>
              <Link to={card.href} className={pill}>
                {card.action}
              </Link>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-[26px] bg-sand p-6">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold">Already submitted a request?</h2>
          <span className="text-sm text-ink/70">
            Enter your code to check status and staff remarks.
          </span>
        </div>
        <form onSubmit={handleTrack} noValidate className="max-w-md">
          <label htmlFor="home-code" className="text-sm font-bold">
            Reference code
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="home-code"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="BK-0012"
              maxLength={20}
              autoComplete="off"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? "home-code-err" : undefined}
              className="w-full rounded-[14px] border-2 border-ink bg-white px-3.5 py-2.5"
            />
            <Button type="submit">Track</Button>
          </div>
          {error && (
            <p id="home-code-err" role="alert" className="mt-2 font-bold text-danger">
              {error}
            </p>
          )}
        </form>
      </div>
    </Page>
  );
}