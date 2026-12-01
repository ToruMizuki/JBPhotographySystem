import { useCallback, useEffect, useRef, useState } from "react";

export function sleep(ms, signal) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        reject(new DOMException("Aborted", "AbortError"));
      },
      { once: true },
    );
  });
}

// Runs fn(signal) whenever `key` changes (or reload() is called). Older requests
// are cancelled, so a slow answer can never overwrite a newer one.
export function useAsync(fn, key = "") {
  const fnRef = useRef(fn);
  useEffect(() => {
    fnRef.current = fn;
  });
  const [reloadCount, setReloadCount] = useState(0);
  const requestId = `${key}#${reloadCount}`;
  const [result, setResult] = useState({ id: null, data: null, error: null });

  useEffect(() => {
    const controller = new AbortController();
    fnRef
      .current(controller.signal)
      .then((data) => setResult({ id: requestId, data, error: null }))
      .catch((error) => {
        if (error?.name !== "AbortError") setResult({ id: requestId, data: null, error });
      });
    return () => controller.abort();
  }, [requestId]);

  const reload = useCallback(() => setReloadCount((n) => n + 1), []);
  const loading = result.id !== requestId;
  return {
    data: result.data,
    error: loading ? null : result.error,
    loading,
    reload,
  };
}

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | JB Photography` : "JB Photography";
  }, [title]);
}
