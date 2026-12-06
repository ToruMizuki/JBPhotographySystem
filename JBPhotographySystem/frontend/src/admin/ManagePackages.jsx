import { useState } from "react";
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Loading,
  Modal,
  Notice,
  SelectField,
  TextAreaField,
  TextField,
} from "../components/ui";
import { api } from "../lib/api";
import { TIERS } from "../lib/constants";
import { money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { intError, priceError, textError, toDecimal, toInt } from "../lib/validators";

const blankPackage = {
  packageName: "", packageTier: "", description: "", inclusions: "", printSheetCount: "",
  sizeSpecification: "", basePricePerStudent: "", bulkMinHeadcount: "", bulkDiscountPercent: "",
};
const blankAddOn = { addOnName: "", description: "", price: "" };
const str = (v) => (v === null || v === undefined ? "" : String(v));

function validatePackage(f) {
  const e = {
    packageName: textError(f.packageName, { label: "Package name", max: 255 }),
    packageTier: f.packageTier ? "" : "Choose a tier.",
    sizeSpecification: textError(f.sizeSpecification, { label: "Size", max: 255, required: false }),
    basePricePerStudent: priceError(f.basePricePerStudent, { label: "Price per student" }),
  };
  if (f.printSheetCount.trim()) e.printSheetCount = intError(f.printSheetCount, { label: "Print sheets", min: 0, max: 1000 });
  if (f.bulkMinHeadcount.trim()) e.bulkMinHeadcount = intError(f.bulkMinHeadcount, { label: "Bulk minimum", min: 1, max: 100000 });
  if (f.bulkDiscountPercent.trim()) {
    const pct = toDecimal(f.bulkDiscountPercent);
    if (Number.isNaN(pct) || pct < 0 || pct > 100) e.bulkDiscountPercent = "Enter a percentage from 0 to 100.";
    else if (pct > 0 && !f.bulkMinHeadcount.trim()) e.bulkMinHeadcount = "Set the minimum headcount for the discount.";
  }
  return Object.fromEntries(Object.entries(e).filter(([, v]) => v));
}

export default function ManagePackages() {
  usePageTitle("Packages (staff)");
  const list = useAsync((signal) => api.admin.packages.list({ signal }), "packages");
  const pendingQuotations = useAsync((signal) => api.admin.quotations.list("PENDING", { signal }), "pending-package-quotations");
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [expandedPackage, setExpandedPackage] = useState(null);
  const [notice, setNotice] = useState(null);
  const [pkgForm, setPkgForm] = useState(null); // { id|null, values }
  const [addOnForm, setAddOnForm] = useState(null); // { packageId, id|null, values }
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [removing, setRemoving] = useState(null); // { kind, id, name }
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

  function openPackage(p) {
    setErrors({});
    setPkgForm({
      id: p?.packageId ?? null,
      values: p
        ? {
            packageName: p.packageName, packageTier: p.packageTier, description: str(p.description),
            inclusions: str(p.inclusions), printSheetCount: str(p.printSheetCount),
            sizeSpecification: str(p.sizeSpecification), basePricePerStudent: str(p.basePricePerStudent),
            bulkMinHeadcount: str(p.bulkMinHeadcount),
            bulkDiscountPercent: Number(p.bulkDiscountPercent) > 0 ? str(p.bulkDiscountPercent) : "",
          }
        : blankPackage,
    });
  }

  async function savePackage(e) {
    e.preventDefault();
    const v = pkgForm.values;
    const next = validatePackage(v);
    setErrors(next);
    if (Object.keys(next).length) return;
    const body = {
      packageName: v.packageName.trim(),
      packageTier: v.packageTier,
      description: v.description.trim() || null,
      inclusions: v.inclusions.trim() || null,
      printSheetCount: v.printSheetCount.trim() ? toInt(v.printSheetCount) : null,
      sizeSpecification: v.sizeSpecification.trim() || null,
      basePricePerStudent: toDecimal(v.basePricePerStudent),
      bulkMinHeadcount: v.bulkMinHeadcount.trim() ? toInt(v.bulkMinHeadcount) : null,
      bulkDiscountPercent: v.bulkDiscountPercent.trim() ? toDecimal(v.bulkDiscountPercent) : null,
    };
    setSaving(true);
    const ok = await run(
      () => (pkgForm.id ? api.admin.packages.update(pkgForm.id, body) : api.admin.packages.create(body)),
      pkgForm.id ? "Package updated." : "Package added.",
    );
    setSaving(false);
    if (ok) setPkgForm(null);
  }

  function openAddOn(packageId, a) {
    setErrors({});
    setAddOnForm({
      packageId,
      id: a?.addOnId ?? null,
      values: a ? { addOnName: a.addOnName, description: str(a.description), price: str(a.price) } : blankAddOn,
    });
  }

  async function saveAddOn(e) {
    e.preventDefault();
    const v = addOnForm.values;
    const next = {
      addOnName: textError(v.addOnName, { label: "Add-on name", max: 255 }),
      description: textError(v.description, { label: "Description", max: 255, required: false }),
      price: priceError(v.price, { label: "Price" }),
    };
    const clean = Object.fromEntries(Object.entries(next).filter(([, m]) => m));
    setErrors(clean);
    if (Object.keys(clean).length) return;
    const body = { addOnName: v.addOnName.trim(), description: v.description.trim() || null, price: toDecimal(v.price) };
    setSaving(true);
    const ok = await run(
      () => (addOnForm.id ? api.admin.packages.updateAddOn(addOnForm.id, body) : api.admin.packages.createAddOn(addOnForm.packageId, body)),
      addOnForm.id ? "Add-on updated." : "Add-on added.",
    );
    setSaving(false);
    if (ok) setAddOnForm(null);
  }

  async function confirmRemove() {
    setRemoveBusy(true);
    await run(
      () => (removing.kind === "package" ? api.admin.packages.remove(removing.id) : api.admin.packages.removeAddOn(removing.id)),
      "Removed.",
    );
    setRemoveBusy(false);
    setRemoving(null);
  }

  const setPkg = (name, value) => setPkgForm((f) => ({ ...f, values: { ...f.values, [name]: value } }));
  const setAdd = (name, value) => setAddOnForm((f) => ({ ...f, values: { ...f.values, [name]: value } }));
  const packages = list.data ?? [];
  const activeCount = packages.filter((p) => (p.isActive ?? p.active) !== false).length;
  const inactiveCount = packages.length - activeCount;
  const visiblePackages = packages.filter((p) => {
    const active = (p.isActive ?? p.active) !== false;
    const matchesStatus = filter === "ALL" || (filter === "ACTIVE" ? active : !active);
    const matchesSearch = `${p.packageName} ${TIERS[p.packageTier] ?? p.packageTier}`
      .toLowerCase()
      .includes(search.trim().toLowerCase());
    return matchesStatus && matchesSearch;
  });

  return (
    <section className="mx-auto max-w-[960px] pb-12">
      <header className="mb-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-[36px] leading-none font-bold">Photography Packages</h1>
          <p className="mt-2 text-sm">Manage the packages clients can request a quotation for.</p>
        </div>
        <label className="sr-only" htmlFor="package-search">Search package</label>
        <input id="package-search" value={search} onChange={(e) => setSearch(e.target.value)}
          placeholder="Search package" className="w-full rounded-[14px] border-2 border-ink bg-white px-4 py-2.5 text-sm md:w-[260px]" />
      </header>
      {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      {list.loading && !list.data && <Loading />}
      {list.error && <ErrorState error={list.error} onRetry={list.reload} />}
      {list.data && packages.length === 0 && <EmptyState title="No packages yet">Add your first package.</EmptyState>}

      {packages.length > 0 && (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2" aria-label="Filter packages">
            {[["ALL", "All"], ["ACTIVE", `Active (${activeCount})`], ["INACTIVE", `Deactivated (${inactiveCount})`]].map(([value, label]) => (
              <button key={value} type="button" onClick={() => setFilter(value)}
                aria-pressed={filter === value}
                className={`rounded-full px-5 py-2 text-sm font-bold ${filter === value ? "bg-ink text-cream" : "bg-sand text-ink hover:bg-sun"}`}>
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => openPackage(null)} className="rounded-full bg-sun px-5 py-2 text-sm font-bold hover:bg-[#e8c64d]">Add a package</button>
        </div>
      )}

      {packages.length > 0 && visiblePackages.length === 0 && (
        <div className="rounded-[26px] bg-sand p-6 text-center text-sm font-bold">No packages match this filter.</div>
      )}
      <div className="grid gap-5">
        {visiblePackages.map((p) => (
          <PackageAdminCard key={p.packageId} pkg={p} pending={pendingQuotations.data ?? []}
            pendingLoaded={Boolean(pendingQuotations.data)} onEdit={() => openPackage(p)}
            onToggleAddOns={() => setExpandedPackage(expandedPackage === p.packageId ? null : p.packageId)}
            expanded={expandedPackage === p.packageId}
            onActivate={() => run(() => api.admin.packages.reactivate(p.packageId), "Package activated.")}
            onDeactivate={() => setRemoving({ kind: "package", id: p.packageId, name: p.packageName })}
            onAddAddOn={() => openAddOn(p.packageId, null)}
            onEditAddOn={(a) => openAddOn(p.packageId, a)}
            onActivateAddOn={(a) => run(() => api.admin.packages.reactivateAddOn(a.addOnId), "Add-on activated.")}
            onDeactivateAddOn={(a) => setRemoving({ kind: "add-on", id: a.addOnId, name: a.addOnName })}
          />
        ))}
      </div>

      <Modal open={Boolean(pkgForm)} onClose={() => setPkgForm(null)} title={pkgForm?.id ? "Edit package" : "Add a package"} wide>
        {pkgForm && (
          <form onSubmit={savePackage} noValidate>
            <div className="grid gap-x-4 md:grid-cols-2">
              <TextField label="Package name" value={pkgForm.values.packageName} onChange={(e) => setPkg("packageName", e.target.value)} error={errors.packageName} maxLength={255} />
              <SelectField label="Tier" value={pkgForm.values.packageTier} onChange={(e) => setPkg("packageTier", e.target.value)} error={errors.packageTier}>
                <option value="">Choose a tier</option>
                {Object.entries(TIERS).map(([v, l]) => (<option key={v} value={v}>{l}</option>))}
              </SelectField>
              <TextField label="Price per student (PHP)" inputMode="decimal" value={pkgForm.values.basePricePerStudent} onChange={(e) => setPkg("basePricePerStudent", e.target.value)} error={errors.basePricePerStudent} maxLength={11} />
              <TextField label="Print sheets" optional inputMode="numeric" value={pkgForm.values.printSheetCount} onChange={(e) => setPkg("printSheetCount", e.target.value)} error={errors.printSheetCount} maxLength={4} />
              <TextField label="Size" optional value={pkgForm.values.sizeSpecification} onChange={(e) => setPkg("sizeSpecification", e.target.value)} error={errors.sizeSpecification} maxLength={255} />
              <div className="grid grid-cols-2 gap-x-4">
                <TextField label="Bulk from (students)" optional inputMode="numeric" value={pkgForm.values.bulkMinHeadcount} onChange={(e) => setPkg("bulkMinHeadcount", e.target.value)} error={errors.bulkMinHeadcount} maxLength={6} />
                <TextField label="Discount (%)" optional inputMode="decimal" value={pkgForm.values.bulkDiscountPercent} onChange={(e) => setPkg("bulkDiscountPercent", e.target.value)} error={errors.bulkDiscountPercent} maxLength={6} />
              </div>
            </div>
            <TextAreaField label="Description" optional value={pkgForm.values.description} onChange={(e) => setPkg("description", e.target.value)} maxLength={2000} />
            <TextAreaField label="Inclusions" optional hint="One item per line." value={pkgForm.values.inclusions} onChange={(e) => setPkg("inclusions", e.target.value)} maxLength={2000} />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => setPkgForm(null)}>Cancel</Button>
              <Button type="submit" busy={saving}>Save package</Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal open={Boolean(addOnForm)} onClose={() => setAddOnForm(null)} title={addOnForm?.id ? "Edit add-on" : "Add an add-on"}>
        {addOnForm && (
          <form onSubmit={saveAddOn} noValidate>
            <TextField label="Add-on name" value={addOnForm.values.addOnName} onChange={(e) => setAdd("addOnName", e.target.value)} error={errors.addOnName} maxLength={255} />
            <TextField label="Description" optional value={addOnForm.values.description} onChange={(e) => setAdd("description", e.target.value)} error={errors.description} maxLength={255} />
            <TextField label="Price (PHP)" inputMode="decimal" value={addOnForm.values.price} onChange={(e) => setAdd("price", e.target.value)} error={errors.price} maxLength={11} />
            <div className="flex flex-wrap justify-end gap-3">
              <Button variant="secondary" onClick={() => setAddOnForm(null)}>Cancel</Button>
              <Button type="submit" busy={saving}>Save add-on</Button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(removing)}
        danger
        title={`Remove ${removing?.kind ?? ""}?`}
        message={removing ? `"${removing.name}" will be deleted, or deactivated if clients already used it in a quotation.` : ""}
        confirmLabel="Remove"
        busy={removeBusy}
        onCancel={() => setRemoving(null)}
        onConfirm={confirmRemove}
      />
    </section>
  );
}

function PackageAdminCard({ pkg: p, pending, pendingLoaded, onEdit, onToggleAddOns, expanded, onActivate, onDeactivate, onAddAddOn, onEditAddOn, onActivateAddOn, onDeactivateAddOn }) {
  const pendingCount = pending.filter((quotation) => quotation.packageId === p.packageId).length;
  const inactive = (p.isActive ?? p.active) === false;
  return (
    <Card tone="white" className="border-2 border-ink p-6">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-[22px] leading-tight font-bold">{p.packageTier === "GRADUATION_PORTRAITS" ? "Graduation Package" : TIERS[p.packageTier]}: {p.packageName}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <Button size="sm" variant="secondary" onClick={onEdit}>Edit</Button>
                <Button size="sm" variant="ghost" onClick={onToggleAddOns}>
                  {expanded ? "Hide add-ons" : "Manage add-ons"}
                </Button>
                {inactive ? (
                  <Button size="sm" onClick={onActivate} className="bg-[#1f9d55] text-white hover:bg-[#168345]">Activate</Button>
                ) : (
                  <Button size="sm" variant="danger" disabled={pendingLoaded && pendingCount > 0} title={pendingCount > 0 ? "Cannot deactivate while quotations are pending" : undefined} onClick={onDeactivate}>Deactivate</Button>
                )}
              </div>
            </div>
            <div className="grid gap-2 text-sm sm:grid-cols-2">
              <p><span className="text-ink/60">Pending quotations: </span><b>{pendingLoaded ? pendingCount : "…"}</b></p>
              <p className="sm:text-right"><span className="text-ink/60">Base price: </span><b>{money(p.basePricePerStudent)} / student</b></p>
              <p><span className="text-ink/60">Status: </span><b className={inactive ? "text-danger" : "text-[#1f9d55]"}>{inactive ? "Deactivated" : "Active"}</b></p>
            </div>
            {!inactive && pendingLoaded && pendingCount > 0 && <p className="mt-3 text-xs font-bold text-danger">This package cannot be deactivated while it has pending quotations.</p>}
            {p.bulkMinHeadcount && Number(p.bulkDiscountPercent) > 0 && <p className="mt-2 text-sm text-ink/70">{Number(p.bulkDiscountPercent)}% bulk discount from {p.bulkMinHeadcount} students</p>}
            {expanded && (
              <div className="mt-4 border-t border-line pt-3">
                <div className="mb-2 flex items-center justify-between"><h3 className="font-bold">Add-ons</h3><Button size="sm" variant="ghost" onClick={onAddAddOn}>Add an add-on</Button></div>
                {p.addOns.length === 0 && <p className="text-sm text-ink/70">No add-ons.</p>}
                <ul>{p.addOns.map((a) => (
                  <li key={a.addOnId} className="flex flex-wrap items-center gap-2 py-1">
                    <span className="mr-auto">{a.addOnName} ({money(a.price)}){(a.isActive ?? a.active) === false && " (inactive)"}</span>
                    <Button size="sm" variant="ghost" onClick={() => onEditAddOn(a)}>Edit</Button>
                    {(a.isActive ?? a.active) === false ? (
                      <Button size="sm" variant="ghost" onClick={() => onActivateAddOn(a)}>Activate</Button>
                    ) : (
                      <Button size="sm" variant="ghost" onClick={() => onDeactivateAddOn(a)}>Deactivate</Button>
                    )}
                  </li>
                ))}</ul>
              </div>
            )}
          </Card>
  );
}
