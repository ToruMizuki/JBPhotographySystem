import { useState } from "react";
import {
  Button,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  SelectField,
  StatusPill,
  Table,
  TextAreaField,
  Td,
  Th,
} from "../components/ui";
import { api } from "../lib/api";
import { BOOKING_FLOW, BOOKING_TYPES, STATUS } from "../lib/constants";
import { formatDate, formatDateTime, timeRange } from "../lib/format";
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
  return (
    <>
      <PageHeader title="Booking requests" intro="Confirm or decline requests. Declining releases the held time slot." />
      <div className="mb-4 max-w-xs">
        <SelectField label="Show" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All requests</option>
          {BOOKING_FLOW.map((s) => (
            <option key={s} value={s}>{STATUS[s].label}</option>
          ))}
        </SelectField>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && rows.length === 0 && <EmptyState title="No booking requests">Nothing matches this filter.</EmptyState>}

      {rows.length > 0 && (
        <Table label="Booking requests">
          <thead>
            <tr>
              <Th>Reference</Th>
              <Th>Client</Th>
              <Th>Type and notes</Th>
              <Th>Date and time</Th>
              <Th>Status</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.id}>
                <Td className="font-bold">{b.referenceCode}<br /><span className="text-sm font-normal text-ink/70">{formatDateTime(b.createdAt)}</span></Td>
                <Td>{b.clientName}<br /><span className="text-sm text-ink/70">{b.contactNumber}</span></Td>
                <Td>{BOOKING_TYPES[b.bookingType]}<br /><span className="text-sm text-ink/70">{b.quotationRefCode ? `Quotation ${b.quotationRefCode}` : b.clientNotes || "No notes"}</span></Td>
                <Td>{formatDate(b.slotDate)}<br />{timeRange(b.startTime, b.endTime)}</Td>
                <Td>
                  <StatusPill value={b.status} />
                  {b.remarks && <p className="mt-1 text-sm">{b.remarks}</p>}
                  {b.handledBy && <p className="mt-1 text-sm text-ink/70">By {b.handledBy}</p>}
                </Td>
                <Td>
                  {b.status === "PENDING" ? (
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" onClick={() => confirm(b)} busy={busyCode === b.referenceCode} busyLabel="Working...">Confirm</Button>
                      <Button size="sm" variant="secondary" disabled={busyCode === b.referenceCode} onClick={() => { setDeclining(b); setRemarks(""); setRemarksError(""); }}>Decline</Button>
                    </div>
                  ) : (
                    <span className="text-sm text-ink/70">Final</span>
                  )}
                </Td>
              </tr>
            ))}
          </tbody>
        </Table>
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
