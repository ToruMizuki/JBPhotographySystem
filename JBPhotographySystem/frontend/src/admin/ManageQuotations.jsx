import { useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Row,
  SelectField,
  StatusPill,
  StatusSteps,
  Table,
  TextAreaField,
  TextField,
  Td,
  Th,
} from "../components/ui";
import { api } from "../lib/api";
import { QUOTATION_FLOW, STATUS } from "../lib/constants";
import { formatDateTime, money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { priceError, textError, toDecimal } from "../lib/validators";

export default function ManageQuotations() {
  usePageTitle("Quotations (staff)");
  const [status, setStatus] = useState("");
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
    <>
      <PageHeader title="Quotation requests" intro="Review each request, set the final price, and move it from Pending to Quoted to Closed." />
      <div className="mb-4 max-w-xs">
        <SelectField label="Show" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All requests</option>
          {QUOTATION_FLOW.map((s) => (<option key={s} value={s}>{STATUS[s].label}</option>))}
        </SelectField>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && rows.length === 0 && <EmptyState title="No quotation requests">Nothing matches this filter.</EmptyState>}

      {rows.length > 0 && (
        <Table label="Quotation requests">
          <thead>
            <tr><Th>Reference</Th><Th>Client</Th><Th>Package</Th><Th>Estimate</Th><Th>Status</Th><Th>Actions</Th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.quotationId}>
                <Td className="font-bold">{r.referenceCode}<br /><span className="text-sm font-normal text-ink/70">{formatDateTime(r.submittedAt)}</span></Td>
                <Td>{r.clientName}{r.organization && <><br /><span className="text-sm text-ink/70">{r.organization}</span></>}<br /><span className="text-sm text-ink/70">{r.contactNumber}</span></Td>
                <Td>{r.packageName}<br /><span className="text-sm text-ink/70">{r.headcount} students</span></Td>
                <Td>{money(r.estimatedTotal)}{r.finalPrice != null && <><br /><b>Quote {money(r.finalPrice)}</b></>}</Td>
                <Td><StatusPill value={r.status} /></Td>
                <Td><Button size="sm" variant={r.status === "CLOSED" ? "secondary" : "primary"} onClick={() => open(r)}>{r.status === "CLOSED" ? "View" : "Review"}</Button></Td>
              </tr>
            ))}
          </tbody>
        </Table>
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
    </>
  );
}
