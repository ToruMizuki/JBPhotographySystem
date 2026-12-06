import { useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  StatusPill,
  TextAreaField,
} from "../components/ui";
import { api } from "../lib/api";
import { BOOKING_FLOW, BOOKING_TYPES, STATUS } from "../lib/constants";
import { formatDate, timeRange } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { textError } from "../lib/validators";

export default function ManageBookings() {
  usePageTitle("Bookings (staff)");
  const [status, setStatus] = useState("");
  const list = useAsync((signal) => api.admin.bookings.list(status, { signal }), status);
  const [notice, setNotice] = useState(null);
  const [busyCode, setBusyCode] = useState(null);
  const [declining, setDeclining] = useState(null);
  const [remarks, setRemarks] = useState("");
  const [remarksError, setRemarksError] = useState("");

  async function run(code, action, success) {
    setBusyCode(code);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: "success", text: success });
      return true;
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
      return false;
    } finally {
      setBusyCode(null);
      list.reload();
    }
  }

  const confirm = (b) =>
    run(b.referenceCode, () => api.admin.bookings.confirm(b.referenceCode), `${b.referenceCode} confirmed.`);

  async function submitDecline(e) {
    e.preventDefault();
    const error = textError(remarks, { label: "Remarks", max: 255 });
    setRemarksError(error);
    if (error) return;
    const code = declining.referenceCode;
    const ok = await run(code, () => api.admin.bookings.decline(code, remarks.trim()), `${code} declined.`);
    if (ok) setDeclining(null);
  }

  const rows = list.data ?? [];
  const visibleRows = rows.filter((b) => status === "" || b.status === status);
  return (
    <>
      <div className="mb-5 flex flex-wrap gap-2" aria-label="Filter booking requests">
        {["", ...BOOKING_FLOW].map((value) => (
          <button key={value || "ALL"} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}
            className={`rounded-full px-4 py-1.5 text-sm font-bold ${status === value ? "bg-ink text-cream" : "bg-sand text-ink hover:bg-sun"}`}>
            {value ? STATUS[value].label : "All"}
          </button>
        ))}
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && visibleRows.length === 0 && <EmptyState title="No bookings found">No bookings match this filter.</EmptyState>}

      {visibleRows.length > 0 && (
        <div className="grid gap-4">
          {visibleRows.map((b) => (
            <article key={b.id} className="rounded-[26px] border-2 border-ink bg-white p-6">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3"><h2 className="text-xl font-bold">{b.referenceCode}</h2><StatusPill value={b.status} /></div>
                <span className="text-sm font-bold">{formatDate(b.slotDate)} · {timeRange(b.startTime, b.endTime)}</span>
              </div>
              <div className="grid gap-1 text-sm md:grid-cols-2">
                <p><span className="text-ink/70">Client: </span><b>{b.clientName}</b> ({b.contactNumber})</p>
                <p><span className="text-ink/70">Service: </span><b>{BOOKING_TYPES[b.bookingType]}</b></p>
                <p className="md:col-span-2"><span className="text-ink/70">{b.quotationRefCode ? "Quotation code: " : "Notes: "}</span><b>{b.quotationRefCode || b.clientNotes || "No notes"}</b></p>
                {b.remarks && <p className="text-danger md:col-span-2"><span>Decline remarks: </span><b>{b.remarks}</b></p>}
                {b.handledBy && <p className="text-xs text-ink/70 md:col-span-2">Handled by {b.handledBy}</p>}
              </div>
              {b.status === "PENDING" && (
                <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                  <Button size="sm" onClick={() => confirm(b)} busy={busyCode === b.referenceCode} busyLabel="Working...">Confirm booking</Button>
                  <Button size="sm" variant="secondary" disabled={busyCode === b.referenceCode} onClick={() => { setDeclining(b); setRemarks(""); setRemarksError(""); }}>Decline</Button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(declining)} onClose={() => setDeclining(null)} title={`Decline ${declining?.referenceCode ?? ""}`}>
        <form onSubmit={submitDecline} noValidate>
          <p className="mb-3">The time slot will be released. Tell the client why.</p>
          <TextAreaField label="Remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} error={remarksError} maxLength={255} />
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={() => setDeclining(null)}>Cancel</Button>
            <Button type="submit" variant="danger" busy={busyCode === declining?.referenceCode}>Decline booking</Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
