import { useState } from "react";
import { PrintQuoteSummary, PrintSpecFields } from "../components/PrintSpecFields";
import { ButtonLink, EmptyState, ErrorState, Loading, Page, PageHeader, Table, Td, Th } from "../components/ui";
import { api } from "../lib/api";
import { money } from "../lib/format";
import { useAsync, usePageTitle } from "../lib/hooks";
import { usePrintQuote } from "../lib/usePrintQuote";

export default function PrintRates() {
  usePageTitle("Print rates");
  const materials = useAsync((signal) => api.printMaterials.list({ signal }), "materials");
  const [spec, setSpec] = useState({ type: "TARPAULIN", materialId: "", width: "", height: "", quantity: "1" });
  const list = materials.data ?? [];
  const tarpaulins = list.filter((m) => m.printType === "TARPAULIN");
  const mugs = list.filter((m) => m.printType === "MUG");
  const material = list.find((m) => String(m.materialId) === spec.materialId) ?? null;
  const { problems, quote, loading, error } = usePrintQuote(material, spec);

  return (
    <Page>
      <PageHeader
        title="Print rates"
        intro="Unit prices and material details for tarpaulins and custom mugs, plus an instant price calculator."
      />
      {materials.loading && !materials.data && <Loading label="Loading rates..." />}
      {materials.error && <ErrorState error={materials.error} onRetry={materials.reload} />}
      {materials.data && list.length === 0 && (
        <EmptyState title="No print rates yet">The studio has not published any print materials.</EmptyState>
      )}

      {tarpaulins.length > 0 && (
        <section className="mb-8" aria-labelledby="tarp-heading">
          <h2 id="tarp-heading" className="mb-3 text-[28px] font-bold">Tarpaulins</h2>
          <Table label="Tarpaulin rates">
            <thead>
              <tr>
                <Th>Material</Th>
                <Th>Details</Th>
                <Th>Rate per sq ft</Th>
                <Th>Minimum per piece</Th>
                <Th>Width (ft)</Th>
                <Th>Height (ft)</Th>
              </tr>
            </thead>
            <tbody>
              {tarpaulins.map((m) => (
                <tr key={m.materialId}>
                  <Td className="font-bold">{m.materialName}</Td>
                  <Td>{m.specification || "-"}</Td>
                  <Td>{money(m.unitPrice)}</Td>
                  <Td>{m.minCharge ? money(m.minCharge) : "-"}</Td>
                  <Td>{m.minWidthFt} to {m.maxWidthFt}</Td>
                  <Td>{m.minHeightFt} to {m.maxHeightFt}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
      )}

      {mugs.length > 0 && (
        <section className="mb-8" aria-labelledby="mug-heading">
          <h2 id="mug-heading" className="mb-3 text-[28px] font-bold">Custom mugs</h2>
          <Table label="Mug rates">
            <thead>
              <tr>
                <Th>Material</Th>
                <Th>Details</Th>
                <Th>Price per piece</Th>
                <Th>Availability</Th>
              </tr>
            </thead>
            <tbody>
              {mugs.map((m) => (
                <tr key={m.materialId}>
                  <Td className="font-bold">{m.materialName}</Td>
                  <Td>{m.specification || "-"}</Td>
                  <Td>{money(m.unitPrice)}</Td>
                  <Td>{(m.stockQuantity ?? 0) > 0 ? `${m.stockQuantity} in stock` : "Out of stock"}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        </section>
      )}

      {list.length > 0 && (
        <section aria-labelledby="calc-heading" className="grid gap-8 lg:grid-cols-2">
          <div>
            <h2 id="calc-heading" className="mb-3 text-[28px] font-bold">Price calculator</h2>
            <PrintSpecFields
              materials={list}
              spec={spec}
              onChange={(patch) => setSpec((s) => ({ ...s, ...patch }))}
              errors={problems}
              showAll={false}
            />
          </div>
          <div className="lg:pt-12">
            <PrintQuoteSummary quote={quote} loading={loading} error={error} />
            <div className="mt-4">
              <ButtonLink to="/print" variant="secondary">Place a print order</ButtonLink>
            </div>
          </div>
        </section>
      )}
    </Page>
  );
}
