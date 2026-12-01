import { useEffect, useId, useState } from "react";
import { PrintQuoteSummary, PrintSpecFields } from "../components/PrintSpecFields";
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorState,
  Loading,
  Notice,
  Page,
  PageHeader,
  ReferenceCode,
  Row,
  StatusPill,
  TextAreaField,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { PRINT_TYPES } from "../lib/constants";
import { money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { usePrintQuote } from "../lib/usePrintQuote";
import { checkArtwork, phoneError, textError, toDecimal, toInt } from "../lib/validators";

const initialSpec = { type: "TARPAULIN", materialId: "", width: "", height: "", quantity: "1" };
const initialContact = { clientName: "", contactNumber: "", instructions: "" };

export default function PrintOrder() {
  usePageTitle("Place a print order");
  const materials = useAsync((signal) => api.printMaterials.list({ signal }), "materials");
  const [spec, setSpec] = useState(initialSpec);
  const [contact, setContact] = useState(initialContact);
  const [errors, setErrors] = useState({});
  const [artwork, setArtwork] = useState(null); // { file, kind, url }
  const [artworkError, setArtworkError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const fileId = useId();

  const material = materials.data?.find((m) => String(m.materialId) === spec.materialId) ?? null;
  const { problems, quote, loading: quoting, error: quoteError } = usePrintQuote(material, spec);

  // Release the preview image's memory when it changes or the page closes.
  const previewUrl = artwork?.url ?? null;
  useEffect(
    () => () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
    [previewUrl],
  );

  function setField(name, value) {
    setContact((c) => ({ ...c, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
  }

  async function pickFile(e) {
    const input = e.target;
    const file = input.files?.[0];
    setArtworkError("");
    if (!file) {
      setArtwork(null);
      return;
    }
    const { error, kind } = await checkArtwork(file);
    if (error) {
      setArtwork(null);
      setArtworkError(error);
      input.value = "";
      return;
    }
    setArtwork({ file, kind, url: kind === "pdf" ? null : URL.createObjectURL(file) });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitted(true);
    setFormError("");
    const next = {
      clientName: textError(contact.clientName, { label: "Name", max: 100 }),
      contactNumber: phoneError(contact.contactNumber),
      instructions: textError(contact.instructions, { label: "Instructions", max: 1000, required: false }),
    };
    setErrors(next);
    const missingFile = !artwork;
    if (missingFile) setArtworkError("Upload your artwork file.");
    if (Object.values(next).some(Boolean) || Object.keys(problems).length > 0 || missingFile) {
      setFormError("Check the highlighted fields and try again.");
      return;
    }

    const form = new FormData();
    form.append("clientName", contact.clientName.trim());
    form.append("contactNumber", contact.contactNumber.trim());
    form.append("materialId", String(material.materialId));
    if (material.printType === "TARPAULIN") {
      form.append("widthFt", String(toDecimal(spec.width)));
      form.append("heightFt", String(toDecimal(spec.height)));
    }
    form.append("quantity", String(toInt(spec.quantity)));
    if (contact.instructions.trim()) form.append("specialInstructions", contact.instructions.trim());
    form.append("artwork", artwork.file);

    setBusy(true);
    try {
      setDone(await api.printOrders.create(form));
      setSpec(initialSpec);
      setContact(initialContact);
      setArtwork(null);
      setSubmitted(false);
      materials.reload();
    } catch (err) {
      setFormError(err.message);
      if (err.status === 409) materials.reload();
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Page narrow>
        <PageHeader title="Print order received" />
        <Card>
          <p>Your reference code</p>
          <ReferenceCode code={done.referenceCode} />
          <p className="mb-4 font-bold">Save this code. You need it to follow your order.</p>
          <Row label="Status">
            <StatusPill value={done.status} />
          </Row>
          <Row label="Product">{PRINT_TYPES[done.printType]}</Row>
          <Row label="Material">{done.materialName}</Row>
          {done.widthFt != null && <Row label="Size">{done.widthFt} x {done.heightFt} ft</Row>}
          <Row label="Quantity">{done.quantity}</Row>
          <Row label="Total">{money(done.totalPrice)}</Row>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink to={`/track/${done.referenceCode}`}>Track this order</ButtonLink>
            <Button variant="secondary" onClick={() => setDone(null)}>
              Place another order
            </Button>
          </div>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Place a print order"
        intro="Tell us what to print, upload your artwork, and we will send you a reference code to follow the order."
      />
      {materials.loading && !materials.data && <Loading label="Loading materials..." />}
      {materials.error && <ErrorState error={materials.error} onRetry={materials.reload} />}
      {materials.data?.length === 0 && (
        <EmptyState title="Print ordering is not available yet">The studio has not added any print materials.</EmptyState>
      )}

      {materials.data?.length > 0 && (
        <form onSubmit={handleSubmit} noValidate className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 className="mb-3 text-[22px] font-bold">What to print</h2>
            <PrintSpecFields
              materials={materials.data}
              spec={spec}
              onChange={(patch) => setSpec((s) => ({ ...s, ...patch }))}
              errors={problems}
              showAll={submitted}
            />
            <PrintQuoteSummary quote={quote} loading={quoting} error={quoteError} />
          </div>

          <div>
            <h2 className="mb-3 text-[22px] font-bold">Artwork and contact</h2>
            <div className="mb-4">
              <label htmlFor={fileId} className="text-sm font-bold">
                Artwork file
              </label>
              <input
                id={fileId}
                type="file"
                accept=".png,.jpg,.jpeg,.pdf,image/png,image/jpeg,application/pdf"
                onChange={pickFile}
                aria-invalid={artworkError ? true : undefined}
                aria-describedby={`${fileId}-hint`}
                className={`mt-1 block w-full rounded-[14px] border-2 bg-white p-2.5 ${artworkError ? "border-danger" : "border-ink"}`}
              />
              <p id={`${fileId}-hint`} className={`mt-1 text-sm ${artworkError ? "font-bold text-danger" : "text-ink/70"}`}>
                {artworkError || "PNG, JPG or PDF, up to 10 MB."}
              </p>
              {artwork && (
                <div className="mt-3 rounded-[14px] bg-sand p-3">
                  <p className="mb-2 text-sm font-bold break-all">{artwork.file.name}</p>
                  {artwork.url ? (
                    <img src={artwork.url} alt="Preview of your artwork" className="max-h-48 rounded-[10px]" />
                  ) : (
                    <p className="text-sm">PDF selected. It will be checked by the studio after upload.</p>
                  )}
                </div>
              )}
            </div>
            <TextField label="Your name" value={contact.clientName} onChange={(e) => setField("clientName", e.target.value)} error={errors.clientName} autoComplete="name" maxLength={100} />
            <TextField label="Contact number" type="tel" value={contact.contactNumber} onChange={(e) => setField("contactNumber", e.target.value)} error={errors.contactNumber} autoComplete="tel" maxLength={20} />
            <TextAreaField label="Special instructions" optional value={contact.instructions} onChange={(e) => setField("instructions", e.target.value)} error={errors.instructions} maxLength={1000} />
            {formError && <Notice tone="error">{formError}</Notice>}
            <Button type="submit" busy={busy} busyLabel="Uploading and sending...">
              Place order
            </Button>
          </div>
        </form>
      )}
    </Page>
  );
}
