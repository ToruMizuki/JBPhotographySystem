import { useState } from "react";
import {
  Button,
  ButtonLink,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  PageHeader,
  SelectField,
  TextAreaField,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { PRINT_TYPES } from "../lib/constants";
import { money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { intError, priceError, textError, toDecimal, toInt } from "../lib/validators";

const blank = {
  printType: "TARPAULIN", materialName: "", specification: "", unitOfMeasure: "", unitPrice: "",
  minCharge: "", minWidthFt: "", maxWidthFt: "", minHeightFt: "", maxHeightFt: "", stockQuantity: "",
};
const str = (v) => (v === null || v === undefined ? "" : String(v));

function rangeErrors(f, minKey, maxKey, label) {
  const e = {};
  const min = toDecimal(f[minKey]);
  const max = toDecimal(f[maxKey]);
  if (Number.isNaN(min) || min <= 0) e[minKey] = `Minimum ${label} must be greater than zero.`;
  if (Number.isNaN(max) || max <= 0) e[maxKey] = `Maximum ${label} must be greater than zero.`;
  if (!e[minKey] && !e[maxKey] && min >= max) e[maxKey] = `Maximum ${label} must be larger than the minimum.`;
  return e;
}

function validate(f) {
  const e = {
    materialName: textError(f.materialName, { label: "Material name", max: 255 }),
    unitOfMeasure: textError(f.unitOfMeasure, { label: "Unit", max: 30, required: false }),
    unitPrice: priceError(f.unitPrice, { label: "Price" }),
  };
  if (f.printType === "TARPAULIN") {
    if (f.minCharge.trim()) e.minCharge = priceError(f.minCharge, { label: "Minimum charge" });
    Object.assign(e, rangeErrors(f, "minWidthFt", "maxWidthFt", "width"), rangeErrors(f, "minHeightFt", "maxHeightFt", "height"));
  } else {
    e.stockQuantity = intError(f.stockQuantity, { label: "Stock", min: 0, max: 1000000 });
  }
  return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
}

export default function ManagePrintMaterials() {
  usePageTitle("Print rates (staff)");
  const list = useAsync((signal) => api.admin.printMaterials.list({ signal }), "materials");
  const [notice, setNotice] = useState(null);
  const [form, setForm] = useState(null); // { id|null, values }
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  async function run(action, success) {
    setNotice(null);
    try {
      const result = await action();
      setNotice({ tone: "success", text: result?.message ?? success });
      return true;
    } catch (err) {
      setNotice({ tone: "error", text: err.message });
      return false;
    } finally {
      list.reload();
    }
  }

  function openForm(m) {
    setErrors({});
    setForm({
      id: m?.materialId ?? null,
      values: m
        ? {
            printType: m.printType, materialName: m.materialName, specification: str(m.specification),
            unitOfMeasure: str(m.unitOfMeasure), unitPrice: str(m.unitPrice), minCharge: str(m.minCharge),
            minWidthFt: str(m.minWidthFt), maxWidthFt: str(m.maxWidthFt), minHeightFt: str(m.minHeightFt),
            maxHeightFt: str(m.maxHeightFt), stockQuantity: str(m.stockQuantity),
          }
        : blank,
    });
  }

  async function save(e) {
    e.preventDefault();
    const v = form.values;
    const found = validate(v);
    setErrors(found);
    if (Object.keys(found).length) return;
    const tarpaulin = v.printType === "TARPAULIN";
    const body = {
      printType: v.printType,
      materialName: v.materialName.trim(),
      specification: v.specification.trim() || null,
      unitOfMeasure: v.unitOfMeasure.trim() || null,
      unitPrice: toDecimal(v.unitPrice),
      minCharge: tarpaulin && v.minCharge.trim() ? toDecimal(v.minCharge) : null,
      minWidthFt: tarpaulin ? toDecimal(v.minWidthFt) : null,
      maxWidthFt: tarpaulin ? toDecimal(v.maxWidthFt) : null,
      minHeightFt: tarpaulin ? toDecimal(v.minHeightFt) : null,
      maxHeightFt: tarpaulin ? toDecimal(v.maxHeightFt) : null,
      stockQuantity: tarpaulin ? null : toInt(v.stockQuantity),
    };
    setSaving(true);
    const ok = await run(
      () => (form.id ? api.admin.printMaterials.update(form.id, body) : api.admin.printMaterials.create(body)),
      form.id ? "Material updated." : "Material added.",
    );
    setSaving(false);
    if (ok) setForm(null);
  }

  const set = (name, value) => setForm((f) => ({ ...f, values: { ...f.values, [name]: value } }));
  const rows = list.data ?? [];
  const tarpaulin = form?.values.printType === "TARPAULIN";

  return (
    <section className="mx-auto max-w-[960px] pb-12">
      <PageHeader title="Print rates and materials" intro="Prices and limits here are what clients see and what orders are checked against.">
        <div className="mt-3"><ButtonLink to="/admin/print-orders" variant="secondary" size="sm">Back to print orders</ButtonLink></div>
        <div className="mt-4"><Button onClick={() => openForm(null)}>Add a material</Button></div>
      </PageHeader>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && rows.length === 0 && <EmptyState title="No materials yet">Add a tarpaulin or mug material.</EmptyState>}

      {rows.length > 0 && (
        <div className="grid gap-5">
          {rows.map((m) => (
            <article key={m.materialId} className="rounded-[26px] border-2 border-ink bg-white p-6">
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-[22px] leading-tight font-bold">{m.materialName}</h2>
                    <span className="rounded-full bg-sand px-3 py-0.5 text-xs font-bold">{PRINT_TYPES[m.printType]}</span>
                    {!m.active && <span className="rounded-full bg-blush px-3 py-0.5 text-xs font-bold">Inactive</span>}
                  </div>
                  {m.specification && <p className="mt-1 text-sm text-ink/70">{m.specification}</p>}
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openForm(m)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => setRemoving(m)}>Remove</Button>
                </div>
              </div>
              <div className="grid gap-2 text-sm sm:grid-cols-2">
                <p><span className="text-ink/60">Price: </span><b>{money(m.unitPrice)}</b> per {m.unitOfMeasure}{m.minCharge ? ` · minimum ${money(m.minCharge)}` : ""}</p>
                <p className="sm:text-right"><span className="text-ink/60">Limits: </span>{m.printType === "TARPAULIN" ? `W ${m.minWidthFt}–${m.maxWidthFt} ft, H ${m.minHeightFt}–${m.maxHeightFt} ft` : `${m.stockQuantity ?? 0} in stock`}</p>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal open={Boolean(form)} onClose={() => setForm(null)} title={form?.id ? "Edit material" : "Add a material"} wide>
        {form && (
          <form onSubmit={save} noValidate>
            <div className="grid gap-x-4 md:grid-cols-2">
              <SelectField label="Product" value={form.values.printType} onChange={(e) => set("printType", e.target.value)}>
                {Object.entries(PRINT_TYPES).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
              </SelectField>
              <TextField label="Material name" value={form.values.materialName} onChange={(e) => set("materialName", e.target.value)} error={errors.materialName} maxLength={255} />
              <TextField label={tarpaulin ? "Rate per sq ft (PHP)" : "Price per piece (PHP)"} inputMode="decimal" value={form.values.unitPrice} onChange={(e) => set("unitPrice", e.target.value)} error={errors.unitPrice} maxLength={11} />
              <TextField label="Unit" optional hint={tarpaulin ? "Defaults to sq ft." : "Defaults to piece."} value={form.values.unitOfMeasure} onChange={(e) => set("unitOfMeasure", e.target.value)} error={errors.unitOfMeasure} maxLength={30} />
              {tarpaulin ? (
                <>
                  <TextField label="Minimum charge per piece (PHP)" optional inputMode="decimal" value={form.values.minCharge} onChange={(e) => set("minCharge", e.target.value)} error={errors.minCharge} maxLength={11} />
                  <span />
                  <TextField label="Minimum width (ft)" inputMode="decimal" value={form.values.minWidthFt} onChange={(e) => set("minWidthFt", e.target.value)} error={errors.minWidthFt} maxLength={9} />
                  <TextField label="Maximum width (ft)" inputMode="decimal" value={form.values.maxWidthFt} onChange={(e) => set("maxWidthFt", e.target.value)} error={errors.maxWidthFt} maxLength={9} />
                  <TextField label="Minimum height (ft)" inputMode="decimal" value={form.values.minHeightFt} onChange={(e) => set("minHeightFt", e.target.value)} error={errors.minHeightFt} maxLength={9} />
                  <TextField label="Maximum height (ft)" inputMode="decimal" value={form.values.maxHeightFt} onChange={(e) => set("maxHeightFt", e.target.value)} error={errors.maxHeightFt} maxLength={9} />
                </>
              ) : (
                <TextField label="Stock on hand" inputMode="numeric" value={form.values.stockQuantity} onChange={(e) => set("stockQuantity", e.target.value)} error={errors.stockQuantity} maxLength={7} />
              )}
            </div>
            <TextAreaField label="Details" optional value={form.values.specification} onChange={(e) => set("specification", e.target.value)} maxLength={2000} />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => setForm(null)}>Cancel</Button>
              <Button type="submit" busy={saving}>Save material</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        danger
        title="Delete this material?"
        message={removing ? `"${removing.materialName}" will be deleted, or deactivated if orders already use it.` : ""}
        confirmLabel="Delete"
        busy={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          setRemoveBusy(true);
          await run(() => api.admin.printMaterials.remove(removing.materialId), "Removed.");
          setRemoveBusy(false);
          setRemoving(null);
        }}
      />
    </section>
  );
}
