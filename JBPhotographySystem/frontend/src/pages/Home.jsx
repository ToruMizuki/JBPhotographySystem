import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, ButtonLink, Card, Page } from "../components/ui";
import { usePageTitle } from "../lib/hooks";
import { normalizeRef } from "../lib/validators";

const sheet = ["bg-sun", "bg-blush", "bg-sage", "bg-sand", "bg-cream", "bg-sun", "bg-sage", "bg-blush", "bg-sand"];

export default function Home() {
  usePageTitle("");
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [error, setError] = useState("");

  function handleTrack(e) {
    e.preventDefault();
    const ref = normalizeRef(code);
    if (!ref) {
      setError("Enter a code like BK-0012, PO-0012 or QT-0012.");
      return;
    }
    navigate(`/track/${ref.code}`);
  }

  return (
    <Page>
      <div className="grid items-center gap-10 py-8 md:grid-cols-[1.25fr_1fr]">
        <div>
          <h1 className="mb-4 text-[44px] leading-[1.02] font-bold sm:text-[60px]">
            Book the shoot. Order the print. Know where both stand.
          </h1>
          <p className="mb-6 max-w-[48ch] text-lg">
            One place for school coordinators and clients of JB Photography to schedule coverage,
            price a package, and send tarpaulin and mug jobs. Every request gets a reference code.
          </p>
          <form onSubmit={handleTrack} noValidate className="max-w-md">
            <label htmlFor="home-code" className="text-sm font-bold">
              Already have a reference code?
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
        <div
          aria-hidden="true"
          className="mx-auto grid w-full max-w-[340px] rotate-3 grid-cols-3 gap-2 rounded-[26px] bg-ink p-2"
        >
          {sheet.map((color, i) => (
            <div key={i} className={`aspect-square rounded-[14px] ${color}`} />
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card tone="white">
          <h2 className="mb-1 text-[22px] font-bold">Book a shoot</h2>
          <p className="mb-4">
            Request school event coverage or a studio session, and pick an open time slot.
          </p>
          <ButtonLink to="/book" variant="secondary" size="sm">
            Start a booking
          </ButtonLink>
        </Card>
        <Card tone="white">
          <h2 className="mb-1 text-[22px] font-bold">Compare packages and estimate cost</h2>
          <p className="mb-4">
            See what each tier includes, then price it from your student headcount with the bulk
            discount applied.
          </p>
          <ButtonLink to="/packages" variant="secondary" size="sm">
            See packages
          </ButtonLink>
        </Card>
        <Card tone="white">
          <h2 className="mb-1 text-[22px] font-bold">Order tarpaulins and mugs</h2>
          <p className="mb-4">
            Check the rates, get an instant quote, then upload your artwork and place the order.
          </p>
          <ButtonLink to="/print" variant="secondary" size="sm">
            Place a print order
          </ButtonLink>
        </Card>
      </div>
    </Page>
  );
}
