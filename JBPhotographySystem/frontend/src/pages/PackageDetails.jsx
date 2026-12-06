import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ErrorState, Loading, Notice } from "../components/ui";
import { api } from "../lib/api";
import { TIERS } from "../lib/constants";
import { splitList } from "../lib/format";
import { sleep, useAsync, usePageTitle } from "../lib/hooks";
import { emailError, intError, phoneError, textError } from "../lib/validators";

const MAX_HEADCOUNT = 100000;
const emptyForm = { firstName: "", lastName: "", contactNumber: "", email: "", headcount: "" };

const labelClass = "block text-sm font-bold";
const inputBase = "mt-1 mb-3 w-full rounded-[14px] border-2 bg-white px-3.5 py-2.5";

function Field({ id, label, error, className = "", ...props }) {
  return (
    <>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      <input
        id={id}
        name={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`${inputBase} ${error ? "border-danger" : "border-ink"} ${className}`}
        {...props}
      />
      {error && (
        <p id={`${id}-err`} className="-mt-2 mb-3 text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </>
  );
}

function readDraft(key, pkg) {
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && typeof saved.form === "object" && Array.isArray(saved.addOnIds)) {
      return {
        form: { ...emptyForm, ...saved.form },
        addOnIds: saved.addOnIds.filter((id) => pkg.addOns.some((a) => a.addOnId === id)),
      };
    }
  } catch {
    // storage unavailable or unreadable: start with an empty form
  }
  return { form: emptyForm, addOnIds: [] };
}

function bulkText(p) {
  if (!p.bulkMinHeadcount || !p.bulkDiscountPercent || Number(p.bulkDiscountPercent) <= 0) return "";
  return `Bulk discount: ${Number(p.bulkDiscountPercent)}% off from ${p.bulkMinHeadcount} students`;
}

function QuotationForm({ pkg }) {
  const draftKey = `quotationDraft-${pkg.packageId}`;
  const [form, setForm] = useState(() => readDraft(draftKey, pkg).form);
  const [addOnIds, setAddOnIds] = useState(() => readDraft(draftKey, pkg).addOnIds);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sentCode, setSentCode] = useState("");

  // Saves the draft one second after the person stops typing, like Mika's version.
  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const empty = addOnIds.length === 0 && Object.values(form).every((v) => v === "");
        if (empty) localStorage.removeItem(draftKey);
        else localStorage.setItem(draftKey, JSON.stringify({ form, addOnIds }));
      } catch {
        // storage can be unavailable; the draft is only a convenience
      }
    }, 1000);
    return () => clearTimeout(id);
  }, [draftKey, form, addOnIds]);

  const headcountError =
    form.headcount === "" ? "" : intError(form.headcount, { label: "Headcount", max: MAX_HEADCOUNT });
  const ready = form.headcount !== "" && !headcountError;

  // The real price (with any bulk discount) comes from the backend.
  const estimate = useAsync(
    async (signal) => {
      if (!ready) return null;
      await sleep(300, signal);
      return api.packages.estimate(
        { packageId: pkg.packageId, headcount: Number(form.headcount), addOnIds },
        { signal },
      );
    },
    ready ? `${pkg.packageId}|${form.headcount}|${[...addOnIds].sort((a, b) => a - b).join(",")}` : "off",
  );
  const result = ready ? estimate.data : null;

  // Before a headcount is typed, show the price for one student, like Mika's version.
  const addOnsPerStudent = pkg.addOns
    .filter((a) => addOnIds.includes(a.addOnId))
    .reduce((sum, a) => sum + Number(a.price), 0);
  const total = result ? Number(result.estimatedTotal) : Number(pkg.basePricePerStudent) + addOnsPerStudent;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  function toggleAddOn(id) {
    setAddOnIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    setSentCode("");
    const next = {
      firstName: textError(form.firstName, { label: "First name", max: 49 }),
      lastName: textError(form.lastName, { label: "Last name", max: 49 }),
      contactNumber: phoneError(form.contactNumber),
      email: emailError(form.email, { required: true }),
      headcount: intError(form.headcount, { label: "Headcount", max: MAX_HEADCOUNT }),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      setFormError("Check the highlighted fields and try again.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.quotations.create({
        packageId: pkg.packageId,
        headcount: Number(form.headcount),
        addOnIds,
        clientName: `${form.firstName.trim()} ${form.lastName.trim()}`,
        organization: null,
        contactNumber: form.contactNumber.trim(),
        email: form.email.trim() || null,
        clientNotes: null,
      });
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
      setSentCode(response.referenceCode);
      setForm(emptyForm);
      setAddOnIds([]);
    } catch (err) {
      setFormError(err.message);
      if (err.fields) setErrors((prev) => ({ ...prev, ...err.fields }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[26px] border-2 border-ink bg-white p-6 md:p-8"
    >
      <h2 className="mb-5 text-[26px] leading-tight font-bold">
        Enter your details to send a quotation request:
      </h2>

      <div className="grid gap-8 md:grid-cols-2">
        {/* left column: client details */}
        <div>
          <label htmlFor="selectedPackage" className={labelClass}>
            Selected Package
          </label>
          <input
            id="selectedPackage"
            value={pkg.packageName}
            readOnly
            className={`${inputBase} border-ink bg-sand`}
          />
          <Field id="firstName" label="First name" value={form.firstName} onChange={handleChange} error={errors.firstName} autoComplete="given-name" maxLength={49} />
          <Field id="lastName" label="Last name" value={form.lastName} onChange={handleChange} error={errors.lastName} autoComplete="family-name" maxLength={49} />
          <Field id="contactNumber" label="Contact number" type="tel" value={form.contactNumber} onChange={handleChange} error={errors.contactNumber} autoComplete="tel" maxLength={20} />
          <Field id="email" label="Email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" maxLength={255} />
          <Field id="headcount" label="Headcount" inputMode="numeric" value={form.headcount} onChange={handleChange} error={errors.headcount || headcountError} maxLength={6} className="max-w-[140px]" />
        </div>

        {/* right column: add-ons */}
        <div className="md:border-l-2 md:border-ink md:pl-8">
          <h3 className="text-sm font-bold">Add-ons:</h3>
          <p className="mb-3 text-xs text-ink/70">Add-on prices are per student.</p>

          <label className="mb-2 flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              checked={addOnIds.length === 0}
              onChange={() => setAddOnIds([])}
              className="mt-1"
            />
            <span className="flex-1">None</span>
          </label>

          {pkg.addOns.map((a) => (
            <label key={a.addOnId} className="mb-2 flex items-start gap-2 text-sm">
              <input
                type="checkbox"
                checked={addOnIds.includes(a.addOnId)}
                onChange={() => toggleAddOn(a.addOnId)}
                className="mt-1"
              />
              <span className="flex-1">{a.addOnName}</span>
              <b>
                {"\u20B1"}
                {Number(a.price).toLocaleString("en-PH")}
              </b>
            </label>
          ))}
        </div>
      </div>

      <div className="my-5 rounded-[14px] bg-sand px-4 py-2.5 text-lg" aria-live="polite">
        Estimated price:{" "}
        <b>
          {ready && estimate.loading
            ? "Calculating..."
            : `${total.toLocaleString("en-PH", { maximumFractionDigits: 2 })} php`}
        </b>
        {result?.bulkDiscountApplied && (
          <span className="block text-sm">Includes the bulk discount.</span>
        )}
      </div>

      {formError && <Notice tone="error">{formError}</Notice>}

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="submit"
          disabled={busy}
          className="w-full cursor-pointer rounded-full bg-ink px-8 py-3 font-bold text-cream disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {busy ? "Sending..." : "Send request"}
        </button>
        {sentCode && (
          <p role="status" className="text-sm font-bold text-[#1F7A3A]">
            Request sent successfully! Your reference code is {sentCode}.{" "}
            <Link to={`/track/${sentCode}`} className="underline">
              Track it here
            </Link>
          </p>
        )}
      </div>
    </form>
  );
}

export default function PackageDetails() {
  const { packageId } = useParams();
  const list = useAsync((signal) => api.packages.list({ signal }), "packages");
  const pkg = list.data?.find((p) => String(p.packageId) === packageId) ?? null;
  usePageTitle(pkg ? pkg.packageName : "Package");

  if (list.loading && !list.data) {
    return (
      <section className="mx-auto max-w-[1100px] px-7 pb-10">
        <Loading label="Loading package..." />
      </section>
    );
  }
  if (list.error) {
    return (
      <section className="mx-auto max-w-[1100px] px-7 pb-10">
        <ErrorState error={list.error} onRetry={list.reload} />
      </section>
    );
  }
  if (!pkg) {
    return (
      <section className="mx-auto max-w-[960px] px-7 pb-10 text-center">
        <h1 className="mt-5 mb-3 text-[36px] leading-none font-bold">Package not found</h1>
        <Link to="/packages" className="font-bold underline">
          Back to packages
        </Link>
      </section>
    );
  }

  const items = splitList(pkg.inclusions);
  const sheets = pkg.printSheetCount
    ? `${pkg.printSheetCount} print sheet${pkg.printSheetCount === 1 ? "" : "s"}`
    : "";
  const sheetLine = [sheets, pkg.sizeSpecification].filter(Boolean).join(", ");
  const tierLabel =
    pkg.packageTier === "GRADUATION_PORTRAITS" ? "Graduation Packages" : (TIERS[pkg.packageTier] ?? "");

  return (
    <section className="mx-auto grid max-w-[1100px] items-start gap-8 px-7 pb-10 md:grid-cols-[1fr_1.6fr]">
      {/* left: package info */}
      <div>
        <p className="mt-5 text-sm text-ink/70">{tierLabel}</p>
        <h1 className="mb-3 text-[36px] leading-none font-bold">{pkg.packageName}</h1>

        <section className="rounded-[26px] bg-sun p-6 italic">
          {pkg.description && <p className="mb-4 text-center font-bold">{pkg.description}</p>}
          {items.length > 0 && (
            <>
              <h3 className="mb-2 font-bold">Print Breakdown:</h3>
              <ul className="grid gap-1 pl-3 text-sm sm:pl-8">
                {items.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            </>
          )}
          {sheetLine && <p className="mt-3 text-sm">{sheetLine}</p>}
          {bulkText(pkg) && <p className="mt-1 text-sm">{bulkText(pkg)}</p>}
        </section>

        <div className="mt-6 text-sm">
          <b>Already sent a quotation request?</b>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <span>Keep track of your status here!</span>
            <Link
              to="/track"
              className="rounded-full bg-ink px-4 py-2 text-sm font-bold text-cream"
            >
              Track Status
            </Link>
          </div>
        </div>
      </div>

      <QuotationForm key={pkg.packageId} pkg={pkg} />
    </section>
  );
}