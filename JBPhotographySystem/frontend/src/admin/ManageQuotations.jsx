import { useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  Row,
  SelectField,
  StatusSteps,
  TextAreaField,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { QUOTATION_FLOW, STATUS, TIERS } from "../lib/constants";
import { money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { priceError, textError, toDecimal } from "../lib/validators";

export default function ManageQuotations() {
  usePageTitle("Quotations (staff)");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const list = useAsync((signal) => api.admin.quotations.list(status, { signal }), status);
  const [openId, setOpenId] = useState(null);
  const [finalPrice, setFinalPrice] = useState("");
  // "quote": Pending -> Quoted, "correct": fix the price while Quoted, "close": Quoted -> Closed
  const [action, setAction] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState(null);

  const rows = list.data ?? [];
  const statusStyle = {
    PENDING: "bg-sun text-ink",
    QUOTED: "bg-[#1f9d55] text-white",
    CLOSED: "bg-[#e2342f] text-white",
  };
  const visibleRows = rows.filter((row) =>
    (status === "" || row.status === status) &&
    `${row.referenceCode} ${row.clientName} ${row.packageName}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const q = rows.find((r) => r.quotationId === openId) ?? null;
  const next = action === "close" ? "CLOSED" : action ? "QUOTED" : null;
  const needsPrice = action === "quote" || action === "correct";

  function open(row) {
    setOpenId(row.quotationId);
    setFinalPrice(String(row.finalPrice ?? row.estimatedTotal ?? ""));
    setRemarks(row.remarks ?? "");
    setAction(row.status === "PENDING" ? "quote" : row.status === "QUOTED" ? "close" : null);
    setErrors({});
    setFormError("");
  }

  async function submit(e) {
    e.preventDefault();
    setFormError("");
    const found = {
      finalPrice: needsPrice ? priceError(finalPrice, { label: "Final price" }) : "",
      remarks: textError(remarks, { label: "Remarks", max: 255, required: false }),
    };
    setErrors(found);
    if (found.finalPrice || found.remarks) return;
    setBusy(true);
    try {
      await api.admin.quotations.review(q.quotationId, {
        status: next,
        // The server refuses a price change when closing, so it is only sent when it applies.
        finalPrice: needsPrice ? toDecimal(finalPrice) : null,
        // An empty string clears the saved remarks; null would leave them unchanged.
        remarks: remarks.trim(),
      });
      setNotice({
        tone: "success",
        text: action === "correct" ? `${q.referenceCode} price corrected.` : `${q.referenceCode} is now ${STATUS[next].label}.`,
      });
      setOpenId(null);
      list.reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-[960px] pb-12">
      <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-[36px] leading-none font-bold">Quotation Requests</h1>
          <p className="mt-2 text-sm">Review client requests and respond with a final price.</p>
        </div>
        <label className="sr-only" htmlFor="quotation-search">Search quotations</label>
        <input id="quotation-search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search code, name or package" className="w-full rounded-[14px] border-2 border-ink bg-white px-4 py-2.5 text-sm md:w-[280px]" />
      </header>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter quotation requests">
          {["", ...QUOTATION_FLOW].map((value) => (
            <button key={value || "ALL"} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}
              className={`rounded-full px-5 py-2 text-sm font-bold ${status === value ? "bg-ink text-cream" : "bg-sand text-ink hover:bg-sun"}`}>
              {value ? STATUS[value].label : "All"}{value ? ` ${rows.filter((r) => r.status === value).length}` : ""}
            </button>
          ))}
        </div>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && visibleRows.length === 0 && <EmptyState title="No quotation requests">No requests match your search.</EmptyState>}

      {visibleRows.length > 0 && (
        <div className="grid gap-5">
          {visibleRows.map((r) => (
            <button key={r.quotationId} type="button" onClick={() => open(r)}
              className="block w-full rounded-[26px] border-2 border-ink bg-white p-6 text-left transition-shadow hover:shadow-[6px_8px_14px_rgba(0,0,0,0.16)]">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><span className="text-2xl leading-none font-bold">{r.referenceCode}</span><span className={`rounded-full px-3 py-0.5 text-xs font-bold ${statusStyle[r.status]}`}>{STATUS[r.status]?.label ?? r.status}</span></div>
                <span className="text-lg font-bold italic">{TIERS[r.packageTier] ? `${TIERS[r.packageTier]}: ` : ""}{r.packageName}</span>
              </div>
              <div className="grid gap-3 text-sm sm:grid-cols-2">
                <div className="grid gap-2">
                  <p><span className="text-ink/60">Name: </span><b>{r.clientName}</b></p>
                  <p><span className="text-ink/60">Headcount: </span><b>{r.headcount}</b></p>
                </div>
                <div className="grid gap-2 sm:text-right">
                  <p><span className="text-ink/60">Estimated price: </span><b>{money(r.estimatedTotal)}</b></p>
                  <p className="text-xs text-ink/60">{new Date(r.submittedAt).toLocaleDateString("en-PH", { dateStyle: "long" })}</p>
                </div>
              </div>
            </button>
          ))}
        </div>
      )}

      <Modal open={Boolean(q)} onClose={() => setOpenId(null)} title={q ? `Quotation ${q.referenceCode}` : ""} wide>
        {q && (
          <>
            <StatusSteps flow={QUOTATION_FLOW} current={q.status} />
            <div className="mb-4 rounded-[14px] bg-sand p-4">
              <Row label="Client">{q.clientName}</Row>
              {q.organization && <Row label="Organization">{q.organization}</Row>}
              <Row label="Contact">{q.contactNumber}</Row>
              {q.email && <Row label="Email">{q.email}</Row>}
              <Row label="Package">{q.packageName}</Row>
              <Row label="Students">{q.headcount}</Row>
              {q.addOns.map((a) => (<Row key={a.addOnId} label={`Add-on: ${a.addOnName}`}>{money(a.priceAtQuotation)}</Row>))}
              <Row label="Subtotal">{money(q.subtotal)}</Row>
              <Row label="Bulk discount">{Number(q.discountAmount) > 0 ? `- ${money(q.discountAmount)}` : "None"}</Row>
              <Row label="Estimated total">{money(q.estimatedTotal)}</Row>
              {q.finalPrice != null && <Row label="Final price">{money(q.finalPrice)}</Row>}
              {q.handledByName && <Row label="Last handled by">{q.handledByName}</Row>}
            </div>
            {q.clientNotes && (
              <div className="mb-4">
                <p className="text-sm font-bold">Client notes</p>
                <p className="break-words whitespace-pre-wrap">{q.clientNotes}</p>
              </div>
            )}
            {action ? (
              <form onSubmit={submit} noValidate>
                {q.status === "QUOTED" ? (
                  <SelectField label="What do you want to do?" value={action} onChange={(e) => { setAction(e.target.value); setErrors({}); }}>
                    <option value="close">Close this request</option>
                    <option value="correct">Correct the final price</option>
                  </SelectField>
                ) : (
                  <h3 className="mb-2 text-[20px] font-bold">Move to Quoted</h3>
                )}
                {needsPrice && (
                  <TextField
                    label="Final price (PHP)"
                    inputMode="decimal"
                    value={finalPrice}
                    onChange={(e) => setFinalPrice(e.target.value)}
                    error={errors.finalPrice}
                    hint="Must be greater than zero. The client sees this as the final price."
                    maxLength={11}
                  />
                )}
                <TextAreaField label="Remarks (staff only)" optional hint="Never shown to the client. Clear the box to remove saved remarks." value={remarks} onChange={(e) => setRemarks(e.target.value)} error={errors.remarks} maxLength={255} />
                {formError && <Notice tone="error">{formError}</Notice>}
                <div className="flex flex-wrap justify-end gap-3">
                  <Button variant="secondary" onClick={() => setOpenId(null)}>Cancel</Button>
                  <Button type="submit" busy={busy}>{action === "correct" ? "Save corrected price" : action === "close" ? "Close request" : "Mark as Quoted"}</Button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end"><Button variant="secondary" onClick={() => setOpenId(null)}>Close</Button></div>
            )}
          </>
        )}
      </Modal>
    </section>
  );
}
