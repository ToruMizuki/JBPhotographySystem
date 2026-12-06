import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  ButtonLink,
  Card,
  CheckField,
  ErrorState,
  Loading,
  Notice,
  Page,
  PageHeader,
  ReferenceCode,
  Row,
  SelectField,
  StatusPill,
  TextAreaField,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { money } from "../lib/format";
import { sleep, useAsync, usePageTitle } from "../lib/hooks";
import { emailError, intError, phoneError, textError } from "../lib/validators";

const MAX_HEADCOUNT = 100000;
const emptyContact = { clientName: "", organization: "", contactNumber: "", email: "", clientNotes: "" };

export default function Estimate() {
  usePageTitle("Estimate cost");
  const [params] = useSearchParams();
  const packages = useAsync((signal) => api.packages.list({ signal }), "packages");
  const [packageId, setPackageId] = useState(() => params.get("package") ?? "");
  const [headcount, setHeadcount] = useState("");
  const [addOnIds, setAddOnIds] = useState([]);
  const [contact, setContact] = useState(emptyContact);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const selected = packages.data?.find((p) => String(p.packageId) === packageId) ?? null;
  const headcountError = headcount === "" ? "" : intError(headcount, { label: "Headcount", max: MAX_HEADCOUNT });
  const ready = Boolean(selected) && headcount !== "" && !headcountError;

  const estimate = useAsync(
    async (signal) => {
      if (!ready) return null;
      await sleep(300, signal);
      return api.packages.estimate(
        { packageId: selected.packageId, headcount: Number(headcount), addOnIds },
        { signal },
      );
    },
    ready ? `${packageId}|${headcount}|${[...addOnIds].sort((a, b) => a - b).join(",")}` : "off",
  );
  const result = ready ? estimate.data : null;

  function toggleAddOn(id) {
    setAddOnIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  function setField(name, value) {
    setContact((c) => ({ ...c, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const next = {
      clientName: textError(contact.clientName, { label: "Name", max: 100 }),
      organization: textError(contact.organization, { label: "School or organization", max: 255, required: false }),
      contactNumber: phoneError(contact.contactNumber),
      email: emailError(contact.email),
      clientNotes: textError(contact.clientNotes, { label: "Notes", max: 1000, required: false }),
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      setFormError("Check the highlighted fields and try again.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.quotations.create({
        packageId: selected.packageId,
        headcount: Number(headcount),
        addOnIds,
        clientName: contact.clientName.trim(),
        organization: contact.organization.trim() || null,
        contactNumber: contact.contactNumber.trim(),
        email: contact.email.trim() || null,
        clientNotes: contact.clientNotes.trim() || null,
      });
      setDone(response);
    } catch (err) {
      setFormError(err.message);
      if (err.fields) setErrors((prev) => ({ ...prev, ...err.fields }));
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Page narrow>
        <PageHeader title="Quotation request sent" />
        <Card>
          <p>Your reference code</p>
          <ReferenceCode code={done.referenceCode} />
          <p className="mb-4 font-bold">Save this code. You need it to check the status.</p>
          <Row label="Status">
            <StatusPill value={done.status} />
          </Row>
          <Row label="Package">{done.packageName}</Row>
          <Row label="Students">{done.headcount}</Row>
          <Row label="Estimated total">{money(done.estimatedTotal)}</Row>
          <p className="mt-4">
            The studio will review your request and update it with a final price once it is quoted.
          </p>
          <div className="mt-5">
            <ButtonLink to={`/track/${done.referenceCode}`}>Track this quotation</ButtonLink>
          </div>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Estimate your cost"
        intro="Choose a package and enter how many students. The bulk discount applies automatically when you qualify."
      />
      {packages.loading && !packages.data && <Loading label="Loading packages..." />}
      {packages.error && <ErrorState error={packages.error} onRetry={packages.reload} />}

      {packages.data && (
        <div className="grid gap-8 lg:grid-cols-2">
          <div>
            <SelectField
              label="Package"
              value={packageId}
              onChange={(e) => {
                setPackageId(e.target.value);
                setAddOnIds([]);
              }}
            >
              <option value="">Choose a package</option>
              {packages.data.map((p) => (
                <option key={p.packageId} value={p.packageId}>
                  {p.packageName} - {money(p.basePricePerStudent)} per student
                </option>
              ))}
            </SelectField>
            <TextField
              label="Number of students"
              inputMode="numeric"
              value={headcount}
              onChange={(e) => setHeadcount(e.target.value)}
              error={headcountError}
              maxLength={6}
            />
            {selected && selected.addOns.length > 0 && (
              <fieldset className="mb-4">
                <legend className="mb-2 text-sm font-bold">Add-ons</legend>
                {selected.addOns.map((a) => (
                  <CheckField
                    key={a.addOnId}
                    label={`${a.addOnName} (${money(a.price)})`}
                    hint={a.description}
                    checked={addOnIds.includes(a.addOnId)}
                    onChange={() => toggleAddOn(a.addOnId)}
                  />
                ))}
              </fieldset>
            )}
          </div>

          <div>
            {!ready && <p className="text-ink/70">Choose a package and enter a headcount to see your estimate.</p>}
            {ready && estimate.loading && <p role="status" className="text-ink/70">Calculating...</p>}
            {ready && estimate.error && <Notice tone="error">{estimate.error.message}</Notice>}
            {result && (
              <Card tone="sun">
                <h2 className="mb-2 text-[22px] font-bold">Estimate summary</h2>
                <Row label={`${headcount} students x ${money(selected.basePricePerStudent)}`}>{money(result.baseTotal)}</Row>
                <Row label="Add-ons">{money(result.addOnsTotal)}</Row>
                <Row label="Original cost">{money(result.subtotal)}</Row>
                <Row label="Bulk discount">{result.bulkDiscountApplied ? `- ${money(result.discountAmount)}` : "None"}</Row>
                <div className="mt-2 flex justify-between border-t-2 border-ink pt-2 text-[26px] font-bold">
                  <span>Estimated total</span>
                  <span>{money(result.estimatedTotal)}</span>
                </div>
                {!result.bulkDiscountApplied && selected.bulkMinHeadcount && Number(selected.bulkDiscountPercent) > 0 && (
                  <p className="mt-2 text-sm">
                    Book {selected.bulkMinHeadcount} or more students to get {Number(selected.bulkDiscountPercent)}% off.
                  </p>
                )}
                <p className="mt-2 text-sm">This is an estimate. The studio sets the final price in its quotation.</p>
              </Card>
            )}
          </div>

          {result && (
            <form onSubmit={handleSubmit} noValidate className="lg:col-span-2">
              <h2 className="mb-1 text-[28px] font-bold">Send this as a quotation request</h2>
              <p className="mb-4">Leave your contact details and the studio will get back to you.</p>
              <div className="grid gap-x-6 md:grid-cols-2">
                <TextField label="Your name" value={contact.clientName} onChange={(e) => setField("clientName", e.target.value)} error={errors.clientName} autoComplete="name" maxLength={100} />
                <TextField label="School or organization" optional value={contact.organization} onChange={(e) => setField("organization", e.target.value)} error={errors.organization} autoComplete="organization" maxLength={255} />
                <TextField label="Contact number" type="tel" value={contact.contactNumber} onChange={(e) => setField("contactNumber", e.target.value)} error={errors.contactNumber} autoComplete="tel" maxLength={20} />
                <TextField label="Email" optional type="email" value={contact.email} onChange={(e) => setField("email", e.target.value)} error={errors.email} autoComplete="email" maxLength={255} />
              </div>
              <TextAreaField label="Notes for the studio" optional value={contact.clientNotes} onChange={(e) => setField("clientNotes", e.target.value)} error={errors.clientNotes} maxLength={1000} />
              {formError && <Notice tone="error">{formError}</Notice>}
              <Button type="submit" busy={busy} busyLabel="Sending request...">
                Send quotation request
              </Button>
            </form>
          )}
        </div>
      )}
    </Page>
  );
}
