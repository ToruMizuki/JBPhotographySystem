import { useState } from "react";
import { Link } from "react-router-dom";
import { Button, EmptyState, ErrorState, Loading, Notice } from "../components/ui";
import { api } from "../lib/api";
import { TIERS } from "../lib/constants";
import { money, splitList } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import photoA from "../assets/packages/package-a.jpg";
import photoB from "../assets/packages/package-b.jpg";
import photoSpecial from "../assets/packages/special-package-a.jpg";

// Photos and frame colors are handed out by position, like Mika's design.
const PHOTOS = [photoA, photoB, photoSpecial];
const FRAMES = ["bg-sun", "bg-sun", "bg-tomato"];

const HEADINGS = {
  GRADUATION_PORTRAITS: "Graduation Packages",
  ID_SHOOTS: "ID Shoot Packages",
  CAMPUS_EVENTS: "Campus Event Packages",
};

// From Mika's design; shown under the graduation packages only.
const GRADUATION_INCLUSIONS = [
  "Full Hair and Make-up",
  "use of Toga and Accessories",
  "edited softcopy of the chosen image",
  "use of toga (Graduation Day)",
];

const reveal =
  "overflow-hidden transition-all duration-300 md:max-h-0 md:opacity-0 md:group-hover:max-h-52 md:group-hover:opacity-100 md:group-focus-within:max-h-52 md:group-focus-within:opacity-100";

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

function PackageCard({ pkg, index, checked, onToggle }) {
  const photo = PHOTOS[index % PHOTOS.length];
  const frame = FRAMES[index % FRAMES.length];
  return (
    <div className="relative md:h-[310px]">
      <article
        className={`group rounded-[26px] border-2 border-ink p-3.5 shadow-[6px_8px_14px_rgba(0,0,0,0.25)] transition-transform duration-200 md:absolute md:top-0 md:left-0 md:w-full md:hover:z-10 md:hover:scale-105 md:focus-within:z-10 md:focus-within:scale-105 ${frame}`}
      >
        <img
          src={photo}
          alt={pkg.packageName}
          className="h-48 w-full rounded-[16px] object-cover object-top"
        />

        <div className="mt-2 rounded-[16px] bg-white px-3 py-3 text-center">
          <div className={reveal}>
            {pkg.description && <p className="pb-2 text-justify text-xs italic">{pkg.description}</p>}
          </div>

          <h3 className="flex min-h-[3.25rem] items-center justify-center text-[22px] leading-tight font-bold">
            {pkg.packageName}
          </h3>

          <div className={reveal}>
            <Link
              to={`/estimate?package=${pkg.packageId}`}
              className="mx-auto mt-2 block w-fit rounded-full bg-ink px-5 py-2 text-sm font-bold text-cream"
            >
              Show More
            </Link>
            <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 pb-1 text-xs">
              <input
                type="checkbox"
                className="size-4 accent-ink"
                checked={checked}
                onChange={onToggle}
              />
              Compare
            </label>
          </div>
        </div>
      </article>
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

  // Group by tier, keeping each package's overall position for its photo.
  const groups = [];
  packages.forEach((p, i) => {
    let group = groups.find((g) => g.tier === p.packageTier);
    if (!group) {
      group = { tier: p.packageTier, items: [] };
      groups.push(group);
    }
    group.items.push({ p, i });
  });

  function toggle(id) {
    setPicked((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]));
  }

  return (
    <section className="mx-auto max-w-[960px] px-7 pb-10">
      <h1 className="mt-5 mb-6 text-center text-[36px] leading-none font-bold">Photography Packages</h1>

      {list.loading && !list.data && <Loading label="Loading packages..." />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && packages.length === 0 && (
        <EmptyState title="No packages available">The studio has not published any packages yet.</EmptyState>
      )}

      {groups.map((g) => (
        <div key={g.tier}>
          <h2 className="mb-4 text-[26px] font-bold">{HEADINGS[g.tier] ?? TIERS[g.tier] ?? g.tier}</h2>
          <div className="mb-12 grid gap-8 sm:grid-cols-2 md:grid-cols-3">
            {g.items.map(({ p, i }) => (
              <PackageCard
                key={p.packageId}
                pkg={p}
                index={i}
                checked={picked.includes(p.packageId)}
                onToggle={() => toggle(p.packageId)}
              />
            ))}
          </div>
          {g.tier === "GRADUATION_PORTRAITS" && (
            <div className="mb-12">
              <h3 className="mb-2 text-sm font-bold italic">ALL GRADUATION PACKAGES INCLUDE:</h3>
              <ul className="columns-1 pl-5 text-sm italic sm:columns-2">
                {GRADUATION_INCLUSIONS.map((item) => (
                  <li key={item}>
                    <b>FREE</b> {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ))}

      {packages.length > 1 && (
        <div className="text-center">
          <Button disabled={picked.length < 2} onClick={() => setComparing(true)}>
            Compare selected ({picked.length})
          </Button>
          <p className="mt-2 text-sm text-ink/70">
            {picked.length < 2
              ? "Hover a card, then tick Compare on at least two packages."
              : "Ready to compare."}
          </p>
        </div>
      )}
      {comparing && chosen.length >= 2 && <CompareTable chosen={chosen} />}
      {comparing && chosen.length < 2 && (
        <Notice tone="warn" className="mt-4">
          Select at least two packages to compare.
        </Notice>
      )}
    </section>
  );
}