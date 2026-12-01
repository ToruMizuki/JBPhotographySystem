import { useEffect, useState } from "react";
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
  Td,
  Th,
} from "../components/ui";
import { api } from "../lib/api";
import { PRINT_FLOW, PRINT_TYPES, STATUS } from "../lib/constants";
import { formatDateTime, money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";

// Artwork is fetched with the admin session and shown from a temporary in-memory URL.
// Images are previewed; PDFs are offered as a download and never rendered in the page.
function Artwork({ code }) {
  const art = useAsync(async (signal) => {
    const blob = await api.admin.printOrders.artwork(code, { signal });
    return { type: blob.type, url: URL.createObjectURL(blob) };
  }, code);
  const url = art.data?.url;
  useEffect(
    () => () => {
      if (url) URL.revokeObjectURL(url);
    },
    [url],
  );

  if (art.loading) return <p role="status" className="text-ink/70">Loading artwork...</p>;
  if (art.error) return <Notice tone="error">{art.error.message}</Notice>;
  const isImage = art.data.type.startsWith("image/");
  const extension = art.data.type === "application/pdf" ? "pdf" : art.data.type === "image/png" ? "png" : "jpg";
  return (
    <div>
      {isImage && <img src={art.data.url} alt={`Artwork for ${code}`} className="mb-2 max-h-72 rounded-[10px] border-2 border-ink bg-white" />}
      <a href={art.data.url} download={`${code}-artwork.${extension}`} className="font-bold underline">
        Download artwork ({extension.toUpperCase()})
      </a>
    </div>
  );
}

export default function ManagePrintOrders() {
  usePageTitle("Print orders (staff)");
  const [status, setStatus] = useState("");
  const list = useAsync((signal) => api.admin.printOrders.list(status, { signal }), status);
  const [openCode, setOpenCode] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = list.data ?? [];
  const order = rows.find((o) => o.referenceCode === openCode) ?? null;
  const next = order ? PRINT_FLOW[PRINT_FLOW.indexOf(order.status) + 1] : null;

  async function advance() {
    setBusy(true);
    setFormError("");
    try {
      await api.admin.printOrders.updateStatus(order.referenceCode, next);
      setNotice({ tone: "success", text: `${order.referenceCode} is now ${STATUS[next].label}.` });
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
      list.reload();
    }
  }

  return (
    <>
      <PageHeader title="Print orders" intro="Move each order forward one step at a time. Steps cannot be skipped." />
      <div className="mb-4 max-w-xs">
        <SelectField label="Show" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All orders</option>
          {PRINT_FLOW.map((s) => (<option key={s} value={s}>{STATUS[s].label}</option>))}
        </SelectField>
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && rows.length === 0 && <EmptyState title="No print orders">Nothing matches this filter.</EmptyState>}

      {rows.length > 0 && (
        <Table label="Print orders">
          <thead>
            <tr><Th>Reference</Th><Th>Client</Th><Th>Order</Th><Th>Total</Th><Th>Status</Th><Th>Actions</Th></tr>
          </thead>
          <tbody>
            {rows.map((o) => (
              <tr key={o.printOrderId}>
                <Td className="font-bold">{o.referenceCode}<br /><span className="text-sm font-normal text-ink/70">{formatDateTime(o.orderedAt)}</span></Td>
                <Td>{o.clientName}<br /><span className="text-sm text-ink/70">{o.contactNumber}</span></Td>
                <Td>{PRINT_TYPES[o.printType]}: {o.materialName}<br /><span className="text-sm text-ink/70">{o.widthFt != null ? `${o.widthFt} x ${o.heightFt} ft, ` : ""}qty {o.quantity}</span></Td>
                <Td>{money(o.totalPrice)}</Td>
                <Td><StatusPill value={o.status} /></Td>
                <Td><Button size="sm" onClick={() => { setOpenCode(o.referenceCode); setFormError(""); }}>Open</Button></Td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Modal open={Boolean(order)} onClose={() => setOpenCode(null)} title={order ? `Order ${order.referenceCode}` : ""} wide>
        {order && (
          <>
            <StatusSteps flow={PRINT_FLOW} current={order.status} />
            <div className="mb-4 rounded-[14px] bg-sand p-4">
              <Row label="Client">{order.clientName}</Row>
              <Row label="Contact">{order.contactNumber}</Row>
              <Row label="Product">{PRINT_TYPES[order.printType]}</Row>
              <Row label="Material">{order.materialName}</Row>
              {order.widthFt != null && <Row label="Size">{order.widthFt} x {order.heightFt} ft</Row>}
              <Row label="Quantity">{order.quantity}</Row>
              <Row label="Rate">{money(order.unitPrice)}</Row>
              <Row label="Total">{money(order.totalPrice)}</Row>
              <Row label="Ordered">{formatDateTime(order.orderedAt)}</Row>
              {order.processedByName && <Row label="Last handled by">{order.processedByName}</Row>}
            </div>
            {order.specialInstructions && (
              <div className="mb-4">
                <p className="text-sm font-bold">Special instructions</p>
                <p className="break-words whitespace-pre-wrap">{order.specialInstructions}</p>
              </div>
            )}
            <div className="mb-4">
              <p className="mb-1 text-sm font-bold">Artwork</p>
              <Artwork code={order.referenceCode} />
            </div>
            {formError && <Notice tone="error">{formError}</Notice>}
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => setOpenCode(null)}>Close</Button>
              {next && <Button onClick={advance} busy={busy}>Mark as {STATUS[next].label}</Button>}
            </div>
          </>
        )}
      </Modal>
    </>
  );
}
