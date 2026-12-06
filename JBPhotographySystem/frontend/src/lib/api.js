// All network access goes through this file.
//
// Security notes
// - The admin session lives in the server's HttpOnly cookie. Nothing secret is
//   ever kept in localStorage, sessionStorage or JavaScript variables.
// - Every request carries a custom X-Requested-With header. Browsers only allow
//   that header cross-origin after a CORS preflight, so a plain cross-site form
//   post cannot imitate our requests (defence in depth against CSRF).
// - Path values are always URL-encoded and query strings are built with
//   URLSearchParams, so user input cannot change the request path.
// - Server error text is only shown for 4xx answers. 5xx answers show a generic
//   message so internal details never reach the page.

const ORIGIN = (import.meta.env.VITE_API_ORIGIN ?? "").replace(/\/+$/, "");
const DEFAULT_TIMEOUT = 20_000;
const UPLOAD_TIMEOUT = 90_000;

export class ApiError extends Error {
  constructor(status, message, fields = null) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.fields = fields;
  }
}

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function friendlyMessage(status, serverMessage) {
  if (status >= 500) return "Something went wrong on our side. Please try again in a moment.";
  if (status === 413) return "That file is too large. The limit is 10 MB.";
  if (status === 429) return "Too many requests. Please wait a moment and try again.";
  return serverMessage || "The request could not be completed.";
}

async function request(
  path,
  { method = "GET", json, form, signal, timeout = DEFAULT_TIMEOUT, blob = false, auth = true } = {},
) {
  const headers = {
    Accept: blob ? "*/*" : "application/json",
    "X-Requested-With": "JBPhotoWeb",
  };
  let body;
  if (json !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(json);
  } else if (form) {
    body = form; // the browser sets the multipart boundary itself
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", () => controller.abort(), { once: true });
  }

  let res;
  try {
    res = await fetch(`${ORIGIN}/api${path}`, {
      method,
      headers,
      body,
      signal: controller.signal,
      credentials: ORIGIN ? "include" : "same-origin",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
    });
  } catch (err) {
    if (signal?.aborted) throw err; // the caller cancelled on purpose
    if (controller.signal.aborted) {
      throw new ApiError(0, "The server took too long to respond. Please try again.");
    }
    throw new ApiError(0, "Cannot reach the server. Check your connection and try again.");
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let data = null;
    try {
      data = await res.json();
    } catch {
      // the body was not JSON
    }
    if (res.status === 401 && auth) unauthorizedHandler?.();
    const serverMessage = typeof data?.error === "string" ? data.error : "";
    const fields = data && typeof data.fields === "object" ? data.fields : null;
    throw new ApiError(res.status, friendlyMessage(res.status, serverMessage), fields);
  }
  if (res.status === 204) return null;
  return blob ? res.blob() : res.json();
}

const seg = (value) => encodeURIComponent(String(value));

function query(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") search.set(key, String(value));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
}

const get = (path, o) => request(path, o);
const send = (method, path, json, o) => request(path, { ...o, method, json });

export const api = {
  slots: {
    dates: (o) => get("/slots/dates", o),
    forDate: (date, o) => get(`/slots${query({ date })}`, o),
  },
  bookings: {
    create: (data, o) => send("POST", "/bookings", data, o),
    track: (code, o) => get(`/bookings/track/${seg(code)}`, o),
  },
  packages: {
    list: (o) => get("/packages", o),
    estimate: (data, o) => send("POST", "/packages/estimate", data, o),
  },
  quotations: {
    create: (data, o) => send("POST", "/quotations", data, o),
    track: (code, o) => get(`/quotations/track/${seg(code)}`, o),
  },
  printMaterials: {
    list: (o) => get("/print-materials", o),
    quote: (data, o) => send("POST", "/print-materials/quote", data, o),
  },
  printOrders: {
    create: (form, o) => request("/print-orders", { ...o, method: "POST", form, timeout: UPLOAD_TIMEOUT }),
    track: (code, o) => get(`/print-orders/track/${seg(code)}`, o),
  },
  admin: {
    login: (data, o) => send("POST", "/admin/login", data, { ...o, auth: false }),
    logout: (o) => send("POST", "/admin/logout", undefined, { ...o, auth: false }),
    me: (o) => get("/admin/me", { ...o, auth: false }),
    register: (data, o) => send("POST", "/admin/register", data, { ...o, auth: false }),
    bookings: {
      list: (status, o) => get(`/admin/bookings${query({ status })}`, o),
      confirm: (code, o) => send("PUT", `/admin/bookings/${seg(code)}/confirm`, undefined, o),
      decline: (code, remarks, o) =>
        send("PUT", `/admin/bookings/${seg(code)}/decline`, { remarks }, o),
    },
    slots: {
      list: (o) => get("/admin/slots", o),
      create: (data, o) => send("POST", "/admin/slots", data, o),
      update: (id, data, o) => send("PUT", `/admin/slots/${seg(id)}`, data, o),
      remove: (id, o) => send("DELETE", `/admin/slots/${seg(id)}`, undefined, o),
      block: (id, o) => send("PUT", `/admin/slots/${seg(id)}/block`, undefined, o),
      unblock: (id, o) => send("PUT", `/admin/slots/${seg(id)}/unblock`, undefined, o),
    },
    packages: {
      list: (o) => get("/admin/packages", o),
      create: (data, o) => send("POST", "/admin/packages", data, o),
      update: (id, data, o) => send("PUT", `/admin/packages/${seg(id)}`, data, o),
      remove: (id, o) => send("DELETE", `/admin/packages/${seg(id)}`, undefined, o),
      reactivate: (id, o) => send("PUT", `/admin/packages/${seg(id)}/reactivate`, undefined, o),
      createAddOn: (packageId, data, o) =>
        send("POST", `/admin/packages/${seg(packageId)}/add-ons`, data, o),
      updateAddOn: (id, data, o) => send("PUT", `/admin/packages/add-ons/${seg(id)}`, data, o),
      removeAddOn: (id, o) => send("DELETE", `/admin/packages/add-ons/${seg(id)}`, undefined, o),
      reactivateAddOn: (id, o) =>
        send("PUT", `/admin/packages/add-ons/${seg(id)}/reactivate`, undefined, o),
    },
    quotations: {
      list: (status, o) => get(`/admin/quotations${query({ status })}`, o),
      review: (id, data, o) => send("PUT", `/admin/quotations/${seg(id)}/review`, data, o),
    },
    printOrders: {
      list: (status, o) => get(`/admin/print-orders${query({ status })}`, o),
      artwork: (code, o) => get(`/admin/print-orders/${seg(code)}/artwork`, { ...o, blob: true }),
      updateStatus: (code, status, o) =>
        send("PUT", `/admin/print-orders/${seg(code)}/status`, { status }, o),
    },
    printMaterials: {
      list: (o) => get("/admin/print-materials", o),
      create: (data, o) => send("POST", "/admin/print-materials", data, o),
      update: (id, data, o) => send("PUT", `/admin/print-materials/${seg(id)}`, data, o),
      remove: (id, o) => send("DELETE", `/admin/print-materials/${seg(id)}`, undefined, o),
    },
  },
};
