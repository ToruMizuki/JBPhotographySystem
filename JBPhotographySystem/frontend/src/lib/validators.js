// Client-side checks mirror the backend rules so people get fast feedback.
// They are a convenience only: the server validates everything again.

export const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MAX_ARTWORK_BYTES = 10 * 1024 * 1024;
export const MAX_PRINT_QUANTITY = 1000;

// "bk-0012" -> { code: "BK-0012", kind: "BK" }. Anything else -> null.
// Quotation codes are Q-0012 now; older ones were issued as QT-0012, so both are accepted.
export function normalizeRef(input) {
  const code = String(input ?? "").trim().toUpperCase();
  const match = /^(BK|PO|QT|Q)-\d{4,12}$/.exec(code);
  if (!match) return null;
  return { code, kind: match[1] === "Q" ? "QT" : match[1] };
}

// The booking API only accepts the new format, for example Q-0012.
export function quotationCodeError(value) {
  const text = String(value ?? "").trim();
  if (!text) return "Enter the quotation reference code.";
  if (!/^Q-\d{4,}$/i.test(text)) return "Use the code from your quotation, for example Q-0012.";
  return "";
}

export function textError(value, { label, max, required = true }) {
  const text = String(value ?? "").trim();
  if (!text) return required ? `${label} is required.` : "";
  if (text.length > max) return `${label} must be ${max} characters or fewer.`;
  return "";
}

export function phoneError(value) {
  const text = String(value ?? "").trim();
  if (!text) return "Contact number is required.";
  if (!PHONE_RE.test(text)) return "Enter a valid contact number (digits, +, -, spaces, 7 to 20 characters).";
  return "";
}

export function emailError(value, { required = false } = {}) {
  const text = String(value ?? "").trim();
  if (!text) return required ? "Email is required." : "";
  if (text.length > 255 || !EMAIL_RE.test(text)) return "Enter a valid email address.";
  return "";
}

export function toInt(value) {
  const text = String(value ?? "").trim();
  return /^\d+$/.test(text) ? Number(text) : NaN;
}

export function toDecimal(value) {
  const text = String(value ?? "").trim();
  return /^\d{1,8}(\.\d{1,2})?$/.test(text) ? Number(text) : NaN;
}

export function intError(value, { label, min = 1, max }) {
  const n = toInt(value);
  if (Number.isNaN(n)) return `${label} must be a whole number.`;
  if (n < min) return `${label} must be at least ${min}.`;
  if (max !== undefined && n > max) return `${label} must be ${max.toLocaleString("en-PH")} or fewer.`;
  return "";
}

export function priceError(value, { label }) {
  const n = toDecimal(value);
  if (Number.isNaN(n)) return `${label} must be a number with up to 2 decimals.`;
  if (n <= 0) return `${label} must be greater than zero.`;
  return "";
}

// ---- print orders -----------------------------------------------------

export function validatePrintSpec(material, { width, height, quantity }) {
  const errors = {};
  if (!material) {
    errors.material = "Choose a material.";
    return errors;
  }
  const qty = toInt(quantity);
  if (Number.isNaN(qty) || qty < 1) {
    errors.quantity = "Enter a whole number of 1 or more.";
  } else if (qty > MAX_PRINT_QUANTITY) {
    errors.quantity = `The maximum is ${MAX_PRINT_QUANTITY.toLocaleString("en-PH")} per order.`;
  } else if (material.printType === "MUG") {
    const stock = material.stockQuantity ?? 0;
    if (qty > stock) errors.quantity = stock === 0 ? "This mug is out of stock." : `Only ${stock} in stock.`;
  }
  if (material.printType === "TARPAULIN") {
    for (const [key, label, value, min, max] of [
      ["width", "Width", width, material.minWidthFt, material.maxWidthFt],
      ["height", "Height", height, material.minHeightFt, material.maxHeightFt],
    ]) {
      const n = toDecimal(value);
      if (Number.isNaN(n) || n <= 0) errors[key] = `${label} must be a number greater than zero.`;
      else if ((min != null && n < min) || (max != null && n > max)) {
        errors[key] = `${label} must be between ${min ?? "?"} and ${max ?? "?"} ft.`;
      }
    }
  }
  return errors;
}

// ---- artwork files ----------------------------------------------------

function detectFileKind(b) {
  if (b.length >= 8 && b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47 &&
      b[4] === 0x0d && b[5] === 0x0a && b[6] === 0x1a && b[7] === 0x0a) return "png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "jpg";
  if (b.length >= 4 && b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return "pdf";
  return null;
}

// Checks size, extension and the real file signature (not just the file name).
export async function checkArtwork(file) {
  if (!file) return { error: "Choose an artwork file to upload.", kind: null };
  if (file.size === 0) return { error: "That file is empty.", kind: null };
  if (file.size > MAX_ARTWORK_BYTES) return { error: "The file is larger than 10 MB.", kind: null };
  const ext = file.name.includes(".") ? file.name.split(".").pop().toLowerCase() : "";
  if (!["png", "jpg", "jpeg", "pdf"].includes(ext)) {
    return { error: "Only PNG, JPG or PDF files are accepted.", kind: null };
  }
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const kind = detectFileKind(head);
  if (!kind) return { error: "This file is not a real PNG, JPG or PDF. Export it again and retry.", kind: null };
  const expected = ext === "jpeg" ? "jpg" : ext;
  if (kind !== expected) return { error: "The file extension does not match its content.", kind: null };
  return { error: "", kind };
}
