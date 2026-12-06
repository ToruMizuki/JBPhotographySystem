import { useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  StatusPill,
  TextAreaField,
} from "../components/ui";
import { api } from "../lib/api";
import { BOOKING_FLOW, BOOKING_TYPES, STATUS } from "../lib/constants";
import { formatDate, formatDateTime, timeRange } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { textError } from "../lib/validators";

export default function ManageBookings() {
  usePageTitle("Bookings (staff)");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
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
  const visibleRows = rows.filter((b) =>
    (status === "" || b.status === status) &&
    `${b.referenceCode} ${b.clientName} ${b.contactNumber} ${b.clientNotes ?? ""}`.toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <PageHeader title="Booking requests" intro="Confirm or decline requests. Declining releases the held time slot." />
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2" aria-label="Filter booking requests">
          {["", ...BOOKING_FLOW].map((value) => (
            <button key={value || "ALL"} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}
              className={`rounded-full px-5 py-2 text-sm font-bold ${status === value ? "bg-ink text-cream" : "bg-sand text-ink hover:bg-sun"}`}>
              {value ? STATUS[value].label : "All"}{value ? ` (${rows.filter((r) => r.status === value).length})` : ` (${rows.length})`}
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="booking-search">Search bookings</label>
        <input id="booking-search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search code, name or contact" className="w-full rounded-[14px] border-2 border-ink bg-white px-4 py-2.5 text-sm sm:max-w-[280px]" />
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && visibleRows.length === 0 && <EmptyState title="No booking requests">No requests match your search.</EmptyState>}

      {visibleRows.length > 0 && (
        <div className="grid gap-4">
          {visibleRows.map((b) => (
            <article key={b.id} className="rounded-[26px] border-2 border-ink bg-white p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><h2 className="text-2xl leading-none font-bold">{b.referenceCode}</h2><StatusPill value={b.status} /></div>
                <span className="text-xs text-ink/60">Submitted {formatDateTime(b.createdAt)}</span>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p><span className="text-ink/60">Name: </span><b>{b.clientName}</b></p>
                <p><span className="text-ink/60">Contact: </span><b>{b.contactNumber}</b></p>
                <p><span className="text-ink/60">Request: </span>{BOOKING_TYPES[b.bookingType]}</p>
                <p><span className="text-ink/60">Schedule: </span><b>{formatDate(b.slotDate)}</b>, {timeRange(b.startTime, b.endTime)}</p>
                <p className="sm:col-span-2"><span className="text-ink/60">Notes: </span>{b.quotationRefCode ? `Quotation ${b.quotationRefCode}` : b.clientNotes || "No notes"}</p>
                {b.remarks && <p className="sm:col-span-2"><span className="text-ink/60">Staff remarks: </span>{b.remarks}</p>}
                {b.handledBy && <p className="sm:col-span-2 text-ink/60">Handled by {b.handledBy}</p>}
              </div>
              {b.status === "PENDING" && (
                <div className="mt-5 flex flex-wrap justify-end gap-2">
                  <Button size="sm" onClick={() => confirm(b)} busy={busyCode === b.referenceCode} busyLabel="Working...">Confirm</Button>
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
