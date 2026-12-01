import { useState } from "react";
import {
  Button,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  SelectField,
  StatusPill,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { SLOT_STATUSES, STATUS } from "../lib/constants";
import { formatDate, timeRange, todayISO } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";

const blank = { slotDate: "", startTime: "", endTime: "" };

export default function ManageSlots() {
  usePageTitle("Time slots (staff)");
  const [today] = useState(todayISO);
  const [status, setStatus] = useState("");
  const [showPast, setShowPast] = useState(false);
  const list = useAsync((signal) => api.admin.slots.list({ signal }), "slots");
  const [notice, setNotice] = useState(null);
  const [editing, setEditing] = useState(null); // null | "new" | slot
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busyId, setBusyId] = useState(null);

  function openForm(slot) {
    setEditing(slot ?? "new");
    setErrors({});
    setForm(slot ? { slotDate: slot.slotDate, startTime: slot.startTime.slice(0, 5), endTime: slot.endTime.slice(0, 5) } : blank);
  }

  async function run(id, action, success) {
    setBusyId(id);
    setNotice(null);
    try {
      await action();
      setNotice({ tone: "success", text: success });
      return true;
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
      return false;
    } finally {
      setBusyId(null);
      list.reload();
    }
  }

  async function save(e) {
    e.preventDefault();
    const next = {};
    if (!form.slotDate) next.slotDate = "Pick a date.";
    else if (form.slotDate < today) next.slotDate = "The date cannot be in the past.";
    if (!form.startTime) next.startTime = "Pick a start time.";
    if (!form.endTime) next.endTime = "Pick an end time.";
    else if (form.startTime && form.endTime <= form.startTime) next.endTime = "End time must be after the start time.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const body = { slotDate: form.slotDate, startTime: form.startTime, endTime: form.endTime };
    const isNew = editing === "new";
    const ok = await run(
      isNew ? "new" : editing.id,
      () => (isNew ? api.admin.slots.create(body) : api.admin.slots.update(editing.id, body)),
      isNew ? "Time slot added." : "Time slot updated.",
    );
    setSaving(false);
    if (ok) setEditing(null);
  }

  const slots = (list.data ?? []).filter(
    (s) => (!status || s.status === status) && (showPast || s.slotDate >= today),
  );
  const byDate = new Map();
  for (const s of slots) byDate.set(s.slotDate, [...(byDate.get(s.slotDate) ?? []), s]);

  return (
    <>
      <PageHeader title="Time slots" intro="Open or block the dates clients can book. Held and booked slots cannot be changed." >
        <div className="mt-4"><Button onClick={() => openForm(null)}>Add a time slot</Button></div>
      </PageHeader>
      <div className="mb-4 flex flex-wrap items-end gap-x-6">
        <div className="w-full max-w-xs">
          <SelectField label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {SLOT_STATUSES.map((s) => (<option key={s} value={s}>{STATUS[s].label}</option>))}
          </SelectField>
        </div>
        <label className="mb-4 flex cursor-pointer items-center gap-2">
          <input type="checkbox" className="size-5 accent-ink" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} />
          Show past dates
        </label>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && slots.length === 0 && <EmptyState title="No time slots to show">Add a time slot to open a date for booking.</EmptyState>}

      <div className="grid gap-4 md:grid-cols-2">
        {[...byDate.entries()].map(([date, items]) => (
          <section key={date} className="rounded-[20px] border-2 border-ink bg-white p-4">
            <h2 className="mb-2 text-[20px] font-bold">{formatDate(date)}</h2>
            <ul>
              {items.map((s) => {
                const editable = s.status === "OPEN" || s.status === "BLOCKED";
                return (
                  <li key={s.id} className="flex flex-wrap items-center gap-2 border-t border-ink/15 py-2">
                    <span className="mr-auto font-bold">{timeRange(s.startTime, s.endTime)}</span>
                    <StatusPill value={s.status} />
                    {s.status === "OPEN" && <Button size="sm" variant="secondary" busy={busyId === s.id} busyLabel="..." onClick={() => run(s.id, () => api.admin.slots.block(s.id), "Time slot blocked.")}>Block</Button>}
                    {s.status === "BLOCKED" && <Button size="sm" variant="secondary" busy={busyId === s.id} busyLabel="..." onClick={() => run(s.id, () => api.admin.slots.unblock(s.id), "Time slot reopened.")}>Reopen</Button>}
                    {editable && <Button size="sm" variant="ghost" onClick={() => openForm(s)}>Edit</Button>}
                    {editable && <Button size="sm" variant="ghost" onClick={() => setDeleting(s)}>Delete</Button>}
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>

      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={editing === "new" ? "Add a time slot" : "Edit time slot"}>
        <form onSubmit={save} noValidate>
          <TextField label="Date" type="date" min={today} value={form.slotDate} onChange={(e) => setForm({ ...form, slotDate: e.target.value })} error={errors.slotDate} />
          <div className="grid gap-x-4 sm:grid-cols-2">
            <TextField label="Starts" type="time" value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} error={errors.startTime} />
            <TextField label="Ends" type="time" value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} error={errors.endTime} />
          </div>
          <div className="flex flex-wrap justify-end gap-3">
            <Button variant="secondary" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" busy={saving}>Save time slot</Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        danger
        title="Delete this time slot?"
        message={deleting ? `${formatDate(deleting.slotDate)}, ${timeRange(deleting.startTime, deleting.endTime)}. This cannot be undone.` : ""}
        confirmLabel="Delete time slot"
        busy={busyId === deleting?.id}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          await run(deleting.id, () => api.admin.slots.remove(deleting.id), "Time slot deleted.");
          setDeleting(null);
        }}
      />
    </>
  );
}
