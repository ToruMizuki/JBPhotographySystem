import { api } from "./api";
import { sleep, useAsync } from "./hooks";
import { toDecimal, toInt, validatePrintSpec } from "./validators";

// Live price quote for a print spec. Returns nothing until the spec is valid.
export function usePrintQuote(material, spec) {
  const problems = validatePrintSpec(material, spec);
  const valid = Boolean(material) && Object.keys(problems).length === 0;
  const key = valid ? `${material.materialId}|${spec.width}|${spec.height}|${spec.quantity}` : "invalid";

  const result = useAsync(async (signal) => {
    if (!valid) return null;
    await sleep(300, signal);
    const tarpaulin = material.printType === "TARPAULIN";
    return api.printMaterials.quote(
      {
        materialId: material.materialId,
        widthFt: tarpaulin ? toDecimal(spec.width) : null,
        heightFt: tarpaulin ? toDecimal(spec.height) : null,
        quantity: toInt(spec.quantity),
      },
      { signal },
    );
  }, key);

  return {
    problems,
    quote: valid ? result.data : null,
    loading: valid && result.loading,
    error: valid ? result.error : null,
  };
}
