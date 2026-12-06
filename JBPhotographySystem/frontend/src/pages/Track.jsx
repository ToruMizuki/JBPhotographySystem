import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Button,
  ButtonLink,
  Card,
  ErrorState,
  Loading,
  Notice,
  Page,
  PageHeader,
  Row,
  StatusSteps,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { BOOKING_FLOW, BOOKING_TYPES, PRINT_FLOW, PRINT_TYPES, QUOTATION_FLOW } from "../lib/constants";
import { formatDate, formatDateTime, money, timeRange } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { normalizeRef } from "../lib/validators";

// Only the fields a client needs are shown. Personal details are never displayed here.

function BookingResult({ data }) {
  return (
    <Card>
      <p>{data.referenceCode}</p>
      <h2 className="mt-1 mb-4 text-[34px] leading-none font-bold">{BOOKING_TYPES[data.bookingType]}</h2>
      <StatusSteps flow={BOOKING_FLOW} current={data.status} />
      <Row label="Date">{formatDate(data.slotDate)}</Row>
      <Row label="Time">{timeRange(data.startTime, data.endTime)}</Row>
      {data.quotationRefCode && <Row label="Quotation">{data.quotationRefCode}</Row>}
      {data.clientNotes && <Row label="Notes">{data.clientNotes}</Row>}
    </Card>
  );
}

function PrintResult({ data }) {
  return (
    <Card>
      <p>{data.referenceCode}</p>
      <h2 className="mt-1 mb-4 text-[34px] leading-none font-bold">{PRINT_TYPES[data.printType]} order</h2>
      <StatusSteps flow={PRINT_FLOW} current={data.status} />
      <Row label="Material">{data.materialName}</Row>
      {data.widthFt != null && <Row label="Size">{data.widthFt} x {data.heightFt} ft</Row>}
      <Row label="Quantity">{data.quantity}</Row>
      <Row label="Total">{money(data.totalPrice)}</Row>
      <Row label="Ordered">{formatDateTime(data.orderedAt)}</Row>
      {data.status === "READY_FOR_PICKUP" && <p className="mt-3 font-bold">Your order is ready. Please pick it up at the studio.</p>}
    </Card>
  );
}

function QuotationResult({ data }) {
  return (
    <Card>
      <p>{data.referenceCode}</p>
      <h2 className="mt-1 mb-4 text-[34px] leading-none font-bold">Quotation request</h2>
      <StatusSteps flow={QUOTATION_FLOW} current={data.status} />
      <Row label="Package">{data.packageName}</Row>
      <Row label="Students">{data.headcount}</Row>
      {data.addOns?.map((a) => (
        <Row key={a.addOnId} label={`Add-on: ${a.addOnName}`}>{money(a.priceAtQuotation)}</Row>
      ))}
      <Row label="Estimated total">{money(data.estimatedTotal)}</Row>
      {data.finalPrice != null && <Row label="Final price">{money(data.finalPrice)}</Row>}
      {data.clientNotes && <Row label="Your notes">{data.clientNotes}</Row>}
      <Row label="Submitted">{formatDateTime(data.submittedAt)}</Row>
      {data.canBook && (
        <div className="mt-4">
          <p className="mb-2 font-bold">Your quotation is ready. You can now book your shoot.</p>
          <ButtonLink to={`/book?quotation=${encodeURIComponent(data.referenceCode)}`}>Book this package</ButtonLink>
        </div>
      )}
    </Card>
  );
}

export default function Track() {
  usePageTitle("Track a request");
  const { code: param } = useParams();
  const navigate = useNavigate();
  const [code, setCode] = useState(param ?? "");
  const [inputError, setInputError] = useState("");

  const ref = param ? normalizeRef(param) : null;
  const lookup = useAsync(
    (signal) => {
      if (!ref) return Promise.resolve(null);
      const call = { BK: api.bookings.track, PO: api.printOrders.track, QT: api.quotations.track }[ref.kind];
      return call(ref.code, { signal });
    },
    ref?.code ?? "none",
  );

  function handleSubmit(e) {
    e.preventDefault();
    const parsed = normalizeRef(code);
    if (!parsed) {
      setInputError("Enter a code like BK-0012 (booking), PO-0012 (print order) or Q-0012 (quotation).");
      return;
    }
    setInputError("");
    navigate(`/track/${parsed.code}`);
  }

  const notFound = lookup.error?.status === 404;
  return (
    <Page narrow>
      <PageHeader title="Track a request" intro="Enter the reference code you received for a booking, print order or quotation." />
      <form onSubmit={handleSubmit} noValidate className="mb-6">
        <TextField
          label="Reference code"
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={inputError}
          placeholder="BK-0001"
          maxLength={20}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
        />
        <Button type="submit">Track</Button>
      </form>

      {param && !ref && <Notice tone="error">That reference code is not in a valid format. Use a code like BK-0012, PO-0012 or Q-0012.</Notice>}
      {ref && lookup.loading && <Loading label="Looking up your request..." />}
      {ref && notFound && <Notice tone="error">We could not find that code. Check it and try again.</Notice>}
      {ref && lookup.error && !notFound && <ErrorState error={lookup.error} onRetry={lookup.reload} />}
      {ref && !lookup.loading && lookup.data && ref.kind === "BK" && <BookingResult data={lookup.data} />}
      {ref && !lookup.loading && lookup.data && ref.kind === "PO" && <PrintResult data={lookup.data} />}
      {ref && !lookup.loading && lookup.data && ref.kind === "QT" && <QuotationResult data={lookup.data} />}
    </Page>
  );
}
