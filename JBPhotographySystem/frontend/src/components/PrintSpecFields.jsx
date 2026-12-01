import { PRINT_TYPES } from "../lib/constants";
import { money } from "../lib/format";
import { MAX_PRINT_QUANTITY } from "../lib/validators";
import { Button, Card, Notice, Row, SelectField, TextField } from "./ui";

// Product, material, size and quantity fields shared by the order form and the rate calculator.
export function PrintSpecFields({ materials, spec, onChange, errors, showAll }) {
  const options = materials.filter((m) => m.printType === spec.type);
  const material = options.find((m) => String(m.materialId) === spec.materialId) ?? null;
  const tarpaulin = spec.type === "TARPAULIN";
  // Show a problem once the person has typed in that field, or after they press submit.
  const shown = (key) => (showAll || spec[key] ? errors[key] : "");

  const maxQty = !tarpaulin && material ? Math.min(material.stockQuantity ?? 0, MAX_PRINT_QUANTITY) : MAX_PRINT_QUANTITY;

  return (
    <>
      <div className="mb-4" role="group" aria-label="Product">
        <p className="mb-1 text-sm font-bold">Product</p>
        <div className="flex gap-2">
          {Object.entries(PRINT_TYPES).map(([value, label]) => (
            <Button
              key={value}
              size="sm"
              variant={spec.type === value ? "primary" : "secondary"}
              aria-pressed={spec.type === value}
              onClick={() => onChange({ type: value, materialId: "", width: "", height: "" })}
            >
              {label}
            </Button>
          ))}
        </div>
      </div>

      <SelectField
        label="Material"
        value={spec.materialId}
        onChange={(e) => onChange({ materialId: e.target.value })}
        error={showAll ? errors.material : ""}
        hint={material?.specification}
      >
        <option value="">Choose a material</option>
        {options.map((m) => {
          const soldOut = m.printType === "MUG" && (m.stockQuantity ?? 0) === 0;
          return (
            <option key={m.materialId} value={m.materialId} disabled={soldOut}>
              {m.materialName} ({money(m.unitPrice)} per {m.unitOfMeasure}){soldOut ? " - out of stock" : ""}
            </option>
          );
        })}
      </SelectField>

      {tarpaulin && material && (
        <div className="grid gap-x-4 sm:grid-cols-2">
          <TextField
            label="Width (ft)"
            inputMode="decimal"
            value={spec.width}
            onChange={(e) => onChange({ width: e.target.value })}
            error={shown("width")}
            hint={`Between ${material.minWidthFt} and ${material.maxWidthFt} ft`}
            maxLength={9}
          />
          <TextField
            label="Height (ft)"
            inputMode="decimal"
            value={spec.height}
            onChange={(e) => onChange({ height: e.target.value })}
            error={shown("height")}
            hint={`Between ${material.minHeightFt} and ${material.maxHeightFt} ft`}
            maxLength={9}
          />
        </div>
      )}

      <TextField
        label="Quantity"
        inputMode="numeric"
        value={spec.quantity}
        onChange={(e) => onChange({ quantity: e.target.value })}
        error={shown("quantity")}
        hint={!tarpaulin && material ? `${material.stockQuantity ?? 0} in stock` : `Up to ${MAX_PRINT_QUANTITY.toLocaleString("en-PH")} per order`}
        maxLength={String(maxQty).length + 1}
      />
    </>
  );
}

export function PrintQuoteSummary({ quote, loading, error }) {
  if (error) return <Notice tone="error">{error.message}</Notice>;
  if (loading) return <p role="status" className="text-ink/70">Calculating your price...</p>;
  if (!quote) return <p className="text-ink/70">Fill in the details to see your price.</p>;
  return (
    <Card tone="sun">
      <h3 className="mb-2 text-[22px] font-bold">Your price</h3>
      <Row label="Material">{quote.materialName}</Row>
      {quote.areaSqFtPerPiece != null && <Row label="Area per piece">{quote.areaSqFtPerPiece} sq ft</Row>}
      <Row label="Rate">{money(quote.rate)}</Row>
      <Row label="Price per piece">{money(quote.pricePerPiece)}</Row>
      <Row label="Quantity">{quote.quantity}</Row>
      <div className="mt-2 flex justify-between border-t-2 border-ink pt-2 text-[24px] font-bold">
        <span>Total</span>
        <span>{money(quote.totalPrice)}</span>
      </div>
      {quote.minimumChargeApplied && (
        <p className="mt-2 text-sm">The minimum charge per piece was applied.</p>
      )}
      <p className="mt-2 text-sm">This is an estimate. Place an order to confirm it.</p>
    </Card>
  );
}
