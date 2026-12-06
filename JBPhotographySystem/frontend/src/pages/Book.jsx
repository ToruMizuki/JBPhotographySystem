import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Button,
  ButtonLink,
  Card,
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
import { BOOKING_TYPES } from "../lib/constants";
import { formatDate, timeRange } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { phoneError, quotationCodeError, textError } from "../lib/validators";

const emptyForm = { clientName: "", contactNumber: "", bookingType: "", clientNotes: "", quotationRefCode: "" };
const bookingChoices = [
  { value: "SCHOOL_EVENT", title: "School event", description: "Graduation, sports fest, foundation day." },
  { value: "STUDIO_SESSION", title: "Studio session", description: "Portraits or a shoot in our studio." },
  { value: "REFER_TO_QUOTED_PACKAGE", title: "I have a quotation", description: "Use the code we sent you." },
];

export default function Book() {
  usePageTitle("Book a shoot");
  // The tracking page links here with ?quotation=Q-0012 once a quotation is ready to book.
  const [searchParams] = useSearchParams();
  const quotationParam = (searchParams.get("quotation") ?? "").trim().slice(0, 20);
  const dates = useAsync((signal) => api.slots.dates({ signal }), "dates");
  const [date, setDate] = useState(null);
  const slots = useAsync(
    (signal) => (date ? api.slots.forDate(date, { signal }) : Promise.resolve([])),
    date ?? "none",
  );
  const [slotId, setSlotId] = useState(null);
  const [form, setForm] = useState(() =>
    quotationParam
      ? { ...emptyForm, bookingType: "REFER_TO_QUOTED_PACKAGE", quotationRefCode: quotationParam.toUpperCase() }
      : emptyForm,
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);

  const slotList = slots.data ?? [];
  const slot = slotList.find((s) => s.id === slotId) ?? null;

  function setField(name, value) {
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((e) => ({ ...e, [name]: "" }));
  }

  function pickDate(iso) {
    setDate(iso);
    setSlotId(null);
    setErrors((e) => ({ ...e, slot: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError("");
    const quoted = form.bookingType === "REFER_TO_QUOTED_PACKAGE";
    const next = {
      clientName: textError(form.clientName, { label: "Client name", max: 100 }),
      contactNumber: phoneError(form.contactNumber),
      bookingType: form.bookingType ? "" : "Choose a booking type.",
      clientNotes: quoted
        ? ""
        : textError(form.clientNotes, { label: "Notes about your shoot", max: 1000 }),
      quotationRefCode: quoted ? quotationCodeError(form.quotationRefCode) : "",
      slot: slot ? "" : "Pick a date and a time slot.",
    };
    setErrors(next);
    if (Object.values(next).some(Boolean)) {
      setFormError("Check the highlighted fields and try again.");
      return;
    }

    setBusy(true);
    try {
      const result = await api.bookings.create({
        clientName: form.clientName.trim(),
        contactNumber: form.contactNumber.trim(),
        bookingType: form.bookingType,
        clientNotes: quoted ? null : form.clientNotes.trim(),
        quotationRefCode: quoted ? form.quotationRefCode.trim().toUpperCase() : null,
        slotId: slot.id,
      });
      setDone(result);
      setForm(emptyForm);
      setSlotId(null);
      setDate(null);
      dates.reload();
    } catch (err) {
      setFormError(err.message);
      if (err.fields) setErrors((prev) => ({ ...prev, ...err.fields }));
      if (err.status === 409) {
        setSlotId(null);
        slots.reload();
        dates.reload();
      }
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <Page narrow>
        <PageHeader title="Booking request sent" />
        <Card>
          <p>Your reference code</p>
          <ReferenceCode code={done.referenceCode} />
          <p className="mb-4 font-bold">Save this code. You need it to check your booking.</p>
          <Row label="Status">
            <StatusPill value={done.status} />
          </Row>
          <Row label="Type">{BOOKING_TYPES[done.bookingType]}</Row>
          <Row label="Date">{formatDate(done.slotDate)}</Row>
          <Row label="Time">{timeRange(done.startTime, done.endTime)}</Row>
          {done.quotationRefCode && <Row label="Quotation">{done.quotationRefCode}</Row>}
          {done.clientNotes && <Row label="Notes">{done.clientNotes}</Row>}
          <p className="mt-4">
            Your time slot is held while the studio reviews the request. It is only final once the
            status changes to Confirmed.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <ButtonLink to={`/track/${done.referenceCode}`}>Track this booking</ButtonLink>
            <Button variant="secondary" onClick={() => setDone(null)}>
              Make another booking
            </Button>
          </div>
        </Card>
      </Page>
    );
  }

  return (
    <Page>
      <div className="mx-auto max-w-[960px]">
        <PageHeader
          title="Book a shoot"
          intro="Pick an open date and time, then tell us who you are. The studio confirms or declines each request."
        />
        {dates.loading && !dates.data && <Loading label="Loading open dates..." />}
        {dates.error && <ErrorState error={dates.error} onRetry={dates.reload} />}
        {!dates.loading && !dates.error && (
          <form onSubmit={handleSubmit} noValidate className="grid gap-6 md:grid-cols-2">
          <section className="rounded-[26px] bg-sun p-6">
            <h2 className="mb-3 text-[26px] font-bold">1. Pick a date</h2>
            <div className="mb-6 flex flex-wrap gap-2">
              {dates.data?.length ? dates.data.map((openDate) => (
                <button key={openDate} type="button" aria-pressed={date === openDate} onClick={() => pickDate(openDate)}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold ${date === openDate ? "bg-ink text-cream" : "bg-cream text-ink hover:bg-white"}`}>
                  {formatDate(openDate)}
                </button>
              )) : <p className="text-sm">No open dates available right now.</p>}
            </div>

            <h2 className="mb-2 text-[26px] font-bold">2. Pick a time</h2>
            <p className="mb-4 text-sm">{date ? `Available times for ${formatDate(date)}:` : "Pick a date first. Held slots, booked slots and past dates are not shown."}</p>
            {slots.loading && date && <Loading label="Loading times..." />}
            {slots.error && date && <ErrorState error={slots.error} onRetry={slots.reload} />}
            {date && !slots.loading && slotList.length === 0 && <Notice tone="warn">No open times left on this date. Pick another date.</Notice>}
            <div className="flex flex-wrap gap-2">
              {slotList.map((s) => (
                <button key={s.id} type="button" aria-pressed={s.id === slotId} onClick={() => { setSlotId(s.id); setErrors((prev) => ({ ...prev, slot: "" })); }}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-sm font-bold ${s.id === slotId ? "bg-ink text-cream" : "bg-cream text-ink hover:bg-white"}`}>
                  {timeRange(s.startTime, s.endTime)}
                </button>
              ))}
            </div>
            {errors.slot && <p role="alert" className="mt-2 font-bold text-danger">{errors.slot}</p>}
          </section>

          <section className="rounded-[26px] border-2 border-ink bg-white p-6">
            <h2 className="mb-3 text-[26px] font-bold">3. Who is booking?</h2>
            <TextField
              label="Your name"
              value={form.clientName}
              onChange={(e) => setField("clientName", e.target.value)}
              error={errors.clientName}
              autoComplete="name"
              maxLength={100}
            />
            <TextField
              label="Contact number"
              type="tel"
              value={form.contactNumber}
              onChange={(e) => setField("contactNumber", e.target.value)}
              error={errors.contactNumber}
              autoComplete="tel"
              maxLength={20}
            />
            <h2 className="mt-2 mb-3 text-[26px] font-bold">4. What do you need?</h2>
            <div className="mb-3">
              {bookingChoices.map((choice) => (
                <button key={choice.value} type="button" aria-pressed={form.bookingType === choice.value}
                  onClick={() => setField("bookingType", choice.value)}
                  className={`mb-2.5 w-full cursor-pointer rounded-[16px] border-2 border-ink p-3.5 text-left ${form.bookingType === choice.value ? "bg-ink text-cream" : "bg-white hover:bg-sand"}`}>
                  <b className="block">{choice.title}</b><span className="text-sm">{choice.description}</span>
                </button>
              ))}
              {errors.bookingType && <p role="alert" className="font-bold text-danger">{errors.bookingType}</p>}
            </div>
            {form.bookingType === "REFER_TO_QUOTED_PACKAGE" ? (
              <TextField
                label="Quotation reference code"
                value={form.quotationRefCode}
                onChange={(e) => setField("quotationRefCode", e.target.value)}
                error={errors.quotationRefCode}
                hint="The Q- code from your quotation, for example Q-0012."
                placeholder="Q-0012"
                maxLength={20}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
              />
            ) : (
              <TextAreaField
                label="Notes about your shoot"
                value={form.clientNotes}
                onChange={(e) => setField("clientNotes", e.target.value)}
                error={errors.clientNotes}
                hint="Venue, number of people, and what you want photographed."
                maxLength={1000}
              />
            )}
            <div className="mb-4 rounded-[14px] bg-sand px-4 py-2.5 text-sm">
              You are booking: <b>{slot ? `${formatDate(slot.slotDate)}, ${timeRange(slot.startTime, slot.endTime)}` : "pick a date and time first"}</b>
            </div>
            {formError && <Notice tone="error">{formError}</Notice>}
            <Button type="submit" busy={busy} busyLabel="Sending request...">
              Request booking
            </Button>
          </section>
          </form>
        )}
      </div>
    </Page>
  );
}
