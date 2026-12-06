import { useState } from "react";
import { Button, ButtonLink, EmptyState, ErrorState, Loading, Notice, Page } from "../components/ui";
import { api } from "../lib/api";
import { TIERS } from "../lib/constants";
import { money, splitList } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";

// Frame color for each tier. Unknown tiers fall back to yellow.
const FRAME = {
  GRADUATION_PORTRAITS: "bg-sun",
  ID_SHOOTS: "bg-sky",
  CAMPUS_EVENTS: "bg-tomato",
};

function bulkText(p) {
  if (!p.bulkMinHeadcount || !p.bulkDiscountPercent || Number(p.bulkDiscountPercent) <= 0) return "None";
  return `${Number(p.bulkDiscountPercent)}% off from ${p.bulkMinHeadcount} students`;
}

function CompareTable({ chosen }) {
  const rows = [
    ["Tier", (p) => TIERS[p.packageTier] ?? p.packageTier],
    ["Price per student", (p) => money(p.basePricePerStudent)],
    ["Print sheets", (p) => p.printSheetCount ?? "-"],
    ["Size", (p) => p.sizeSpecification || "-"],
    ["Bulk discount", bulkText],
    [
      "Inclusions",
      (p) => {
        const items = splitList(p.inclusions);
        return items.length ? (
          <ul className="list-disc pl-5">
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        ) : (
          "-"
        );
      },
    ],
    [
      "Add-ons",
      (p) =>
        p.addOns.length
          ? p.addOns.map((a) => `${a.addOnName} (${money(a.price)})`).join(", ")
          : "None",
    ],
  ];
  return (
    <div className="mt-8">
      <h2 className="mb-3 text-[28px] font-bold">Side by side</h2>
      <div className="overflow-x-auto rounded-[20px] border-2 border-ink bg-white">
        <table className="w-full min-w-[640px] border-collapse text-left">
          <thead>
            <tr>
              <th scope="col" className="border-b-2 border-ink bg-sand px-4 py-3">
                <span className="sr-only">Detail</span>
              </th>
              {chosen.map((p) => (
                <th key={p.packageId} scope="col" className="border-b-2 border-ink bg-sand px-4 py-3">
                  {p.packageName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, render]) => (
              <tr key={label}>
                <th scope="row" className="border-b border-ink/15 px-4 py-3 align-top font-bold">
                  {label}
                </th>
                {chosen.map((p) => (
                  <td key={p.packageId} className="border-b border-ink/15 px-4 py-3 align-top">
                    {render(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Packages() {
  usePageTitle("Packages");
  const list = useAsync((signal) => api.packages.list({ signal }), "packages");
  const [picked, setPicked] = useState([]);
  const [comparing, setComparing] = useState(false);

  const packages = list.data ?? [];
  const chosen = packages.filter((p) => picked.includes(p.packageId));

  function toggle(id) {
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  return (
    <Page>
      <header className="mb-8 text-center">
        <h1 className="mt-5 mb-2 text-[36px] leading-none font-bold sm:text-[42px]">Photography Packages</h1>
        <p className="mx-auto max-w-[60ch] text-lg">
          Choose a tier, or tick two or more to compare what is included.
        </p>
      </header>

      {list.loading && !list.data && <Loading label="Loading packages..." />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && packages.length === 0 && (
        <EmptyState title="No packages available">The studio has not published any packages yet.</EmptyState>
      )}

      <div className="grid gap-8 sm:grid-cols-2 md:grid-cols-3">
        {packages.map((p) => {
          const items = splitList(p.inclusions);
          const frame = FRAME[p.packageTier] ?? "bg-sun";
          return (
            <article
              key={p.packageId}
              className={`flex flex-col rounded-[26px] border-2 border-ink p-3.5 shadow-[6px_8px_14px_rgba(0,0,0,0.25)] ${frame}`}
            >
              <div className="flex h-28 items-center justify-center rounded-[16px] bg-white/40 px-3 text-center">
                <p className="text-lg font-bold">{TIERS[p.packageTier] ?? p.packageTier}</p>
              </div>

              <div className="mt-2 flex flex-1 flex-col rounded-[16px] bg-white px-4 py-4">
                <h2 className="text-center text-[22px] leading-tight font-bold">{p.packageName}</h2>
                <p className="mt-1 mb-3 text-center">
                  <b className="text-[26px]">{money(p.basePricePerStudent)}</b>{" "}
                  <span className="text-ink/70">per student</span>
                </p>
                {p.description && <p className="mb-3 text-sm italic">{p.description}</p>}
                {items.length > 0 && (
                  <ul className="mb-3 list-disc pl-5 text-sm">
                    {items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                )}
                <p className="text-sm text-ink/70">
                  {p.printSheetCount ? `${p.printSheetCount} print sheet${p.printSheetCount === 1 ? "" : "s"}` : ""}
                  {p.printSheetCount && p.sizeSpecification ? ", " : ""}
                  {p.sizeSpecification}
                </p>
                <p className="mb-3 text-sm text-ink/70">Bulk discount: {bulkText(p)}</p>
                {p.addOns.length > 0 && (
                  <div className="mb-3">
                    <p className="text-sm font-bold">Add-ons</p>
                    <ul className="text-sm">
                      {p.addOns.map((a) => (
                        <li key={a.addOnId}>
                          {a.addOnName} ({money(a.price)})
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-auto pt-2 text-center">
                  <label className="mb-3 flex cursor-pointer items-center justify-center gap-2">
                    <input
                      type="checkbox"
                      className="size-5 accent-ink"
                      checked={picked.includes(p.packageId)}
                      onChange={() => toggle(p.packageId)}
                    />
                    Compare
                  </label>
                  <ButtonLink to={`/estimate?package=${p.packageId}`} size="sm">
                    Estimate cost
                  </ButtonLink>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {packages.length > 1 && (
        <div className="mt-8">
          <Button disabled={picked.length < 2} onClick={() => setComparing(true)}>
            Compare selected ({picked.length})
          </Button>
          {picked.length < 2 && <p className="mt-2 text-sm text-ink/70">Tick at least two packages to compare.</p>}
        </div>
      )}
      {comparing && chosen.length >= 2 && <CompareTable chosen={chosen} />}
      {comparing && chosen.length < 2 && <Notice tone="warn" className="mt-4">Select at least two packages to compare.</Notice>}
    </Page>
  );
}