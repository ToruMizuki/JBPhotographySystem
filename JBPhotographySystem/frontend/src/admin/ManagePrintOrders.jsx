import { useEffect, useState } from "react";
import {
  Button,
  ButtonLink,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  Row,
  StatusPill,
  StatusSteps,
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
  const list = useAsync((signal) => api.admin.printOrders.list("", { signal }), "print-orders");
  const [openCode, setOpenCode] = useState(null);
  const [notice, setNotice] = useState(null);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  const rows = list.data ?? [];
  const visibleRows = rows.filter((row) => !status || row.status === status);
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
    <section className="mx-auto max-w-[960px] pb-12">
      <PageHeader title="Print orders" intro="Move each order forward one step at a time. Steps cannot be skipped.">
        <div className="mt-3"><ButtonLink to="/admin/print-materials" variant="secondary" size="sm">Manage print rates</ButtonLink></div>
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-2" aria-label="Filter print orders">
        {["", ...PRINT_FLOW].map((value) => (
          <button key={value || "ALL"} type="button" onClick={() => setStatus(value)} aria-pressed={status === value}
            className={`rounded-full px-5 py-2 text-sm font-bold ${status === value ? "bg-ink text-cream" : "bg-sand text-ink hover:bg-sun"}`}>
            {value ? STATUS[value].label : "All"}{value ? ` ${rows.filter((r) => r.status === value).length}` : ""}
          </button>
        ))}
      </div>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && visibleRows.length === 0 && <EmptyState title="No print orders">Nothing matches this filter.</EmptyState>}

      {visibleRows.length > 0 && (
        <div className="grid gap-5">
          {visibleRows.map((o) => (
            <article key={o.printOrderId} className="rounded-[26px] border-2 border-ink bg-white p-6">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3"><h2 className="text-2xl leading-none font-bold">{o.referenceCode}</h2><StatusPill value={o.status} /></div>
                <span className="text-xs text-ink/60">{formatDateTime(o.orderedAt)}</span>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p><span className="text-ink/60">Client: </span><b>{o.clientName}</b></p>
                <p><span className="text-ink/60">Contact: </span><b>{o.contactNumber}</b></p>
                <p><span className="text-ink/60">Order: </span>{PRINT_TYPES[o.printType]} · {o.materialName}</p>
                <p><span className="text-ink/60">Quantity: </span>{o.widthFt != null ? `${o.widthFt} × ${o.heightFt} ft · ` : ""}{o.quantity}</p>
                <p><span className="text-ink/60">Total: </span><b>{money(o.totalPrice)}</b></p>
              </div>
              <div className="mt-4 flex justify-end"><Button size="sm" onClick={() => { setOpenCode(o.referenceCode); setFormError(""); }}>Open order</Button></div>
            </article>
          ))}
        </div>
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
    </section>
  );
}
