import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { STATUS } from "../lib/constants";

// ---------- buttons ----------

const buttonBase =
  "inline-flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const buttonVariants = {
  primary: "bg-ink text-cream hover:bg-ink/85",
  secondary: "border-2 border-ink text-ink hover:bg-sand",
  danger: "bg-danger text-white hover:bg-danger/90",
  ghost: "text-ink underline hover:bg-sand",
};
const buttonSizes = { md: "px-6 py-3", sm: "px-4 py-1.5 text-sm" };

function buttonClass(variant, size, extra) {
  return `${buttonBase} ${buttonVariants[variant]} ${buttonSizes[size]} ${extra}`;
}

export function Button({
  variant = "primary",
  size = "md",
  busy = false,
  busyLabel = "Please wait...",
  className = "",
  type = "button",
  disabled,
  children,
  ...rest
}) {
  return (
    <button
      type={type}
      disabled={disabled || busy}
      aria-busy={busy || undefined}
      className={buttonClass(variant, size, className)}
      {...rest}
    >
      {busy ? busyLabel : children}
    </button>
  );
}

export function ButtonLink({ to, variant = "primary", size = "md", className = "", children, ...rest }) {
  return (
    <Link to={to} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </Link>
  );
}

// ---------- form fields ----------

const inputBase =
  "mt-1 w-full rounded-[14px] border-2 bg-white px-3.5 py-2.5 text-base disabled:cursor-not-allowed disabled:opacity-60";

function inputClass(error, extra = "") {
  return `${inputBase} ${error ? "border-danger" : "border-ink"} ${extra}`;
}

function Shell({ id, label, optional, hint, error, children }) {
  return (
    <div className="mb-4">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
        {optional && <span className="font-normal text-ink/70"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-ink/70">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="mt-1 text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

function describedBy(id, hint, error) {
  if (error) return `${id}-err`;
  return hint ? `${id}-hint` : undefined;
}

export function TextField({ label, error, hint, optional, className = "", ...props }) {
  const id = useId();
  return (
    <Shell id={id} label={label} optional={optional} hint={hint} error={error}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass(error, className)}
        {...props}
      />
    </Shell>
  );
}

export function TextAreaField({ label, error, hint, optional, className = "", ...props }) {
  const id = useId();
  return (
    <Shell id={id} label={label} optional={optional} hint={hint} error={error}>
      <textarea
        id={id}
        rows={3}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass(error, className)}
        {...props}
      />
    </Shell>
  );
}

export function SelectField({ label, error, hint, optional, className = "", children, ...props }) {
  const id = useId();
  return (
    <Shell id={id} label={label} optional={optional} hint={hint} error={error}>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy(id, hint, error)}
        className={inputClass(error, className)}
        {...props}
      >
        {children}
      </select>
    </Shell>
  );
}

export function CheckField({ label, hint, ...props }) {
  return (
    <label className="mb-3 flex cursor-pointer items-start gap-3">
      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-ink" {...props} />
      <span>
        {label}
        {hint && <span className="block text-sm text-ink/70">{hint}</span>}
      </span>
    </label>
  );
}

// ---------- feedback ----------

const noticeTones = { error: "bg-blush", success: "bg-sage", info: "bg-sand", warn: "bg-sun" };

export function Notice({ tone = "info", className = "", children }) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`mb-4 rounded-[14px] px-4 py-3 font-bold ${noticeTones[tone]} ${className}`}
    >
      {children}
    </div>
  );
}

export function Loading({ label = "Loading..." }) {
  return (
    <p role="status" className="py-6 text-ink/70">
      {label}
    </p>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="rounded-[26px] bg-sand p-6">
      <h2 className="mb-1 text-[22px] font-bold">{title}</h2>
      {children && <p>{children}</p>}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div role="alert" className="rounded-[26px] bg-blush p-6">
      <h2 className="mb-1 text-[22px] font-bold">That did not load</h2>
      <p className="mb-3">{error?.message ?? "Something went wrong."}</p>
      {onRetry && (
        <Button size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}

// ---------- layout ----------

export function Page({ narrow = false, children }) {
  return (
    <section className={`mx-auto px-7 pb-14 ${narrow ? "max-w-[680px]" : "max-w-[1100px]"}`}>
      {children}
    </section>
  );
}

export function PageHeader({ title, intro, children }) {
  return (
    <header className="mb-6">
      <h1 className="mt-2.5 mb-2 text-[34px] leading-none font-bold sm:text-[42px]">{title}</h1>
      {intro && <p className="max-w-[60ch] text-lg">{intro}</p>}
      {children}
    </header>
  );
}

export function Card({ tone = "sand", className = "", children }) {
  const tones = { sand: "bg-sand", white: "bg-white border-2 border-ink", sun: "bg-sun" };
  return <div className={`rounded-[26px] p-6 ${tones[tone]} ${className}`}>{children}</div>;
}

export function Row({ label, children }) {
  return (
    <div className="flex justify-between gap-4 py-1">
      <span>{label}</span>
      <b className="text-right">{children}</b>
    </div>
  );
}

// ---------- status ----------

export function StatusPill({ value, className = "" }) {
  const status = STATUS[value] ?? { label: value, color: "bg-white" };
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-sm font-bold ${status.color} ${className}`}>
      {status.label}
    </span>
  );
}

// Shows every step, with the current one coloured.
export function StatusSteps({ flow, current }) {
  return (
    <ol className="mb-4 flex flex-wrap gap-1.5" aria-label="Progress">
      {flow.map((step) => (
        <li
          key={step}
          aria-current={step === current ? "step" : undefined}
          className={`rounded-full px-3.5 py-1.5 font-bold ${
            step === current ? STATUS[step].color : "bg-white"
          }`}
        >
          {STATUS[step].label}
        </li>
      ))}
    </ol>
  );
}

// ---------- tables ----------

export function Table({ label, children }) {
  return (
    <div className="overflow-x-auto rounded-[20px] border-2 border-ink bg-white">
      <table className="w-full min-w-[720px] border-collapse text-left" aria-label={label}>
        {children}
      </table>
    </div>
  );
}

export function Th({ className = "", children }) {
  return (
    <th scope="col" className={`border-b-2 border-ink bg-sand px-4 py-3 text-sm font-bold ${className}`}>
      {children}
    </th>
  );
}

export function Td({ className = "", children }) {
  return <td className={`border-b border-ink/15 px-4 py-3 align-top ${className}`}>{children}</td>;
}

// ---------- dialogs (native <dialog>: focus is trapped and Esc closes it) ----------

export function Modal({ open, onClose, title, wide = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      aria-label={title}
      className={`m-auto w-[92%] rounded-[26px] bg-cream p-0 text-ink backdrop:bg-ink/55 ${wide ? "max-w-3xl" : "max-w-xl"}`}
    >
      {open && (
        <div className="max-h-[90vh] overflow-y-auto p-6">
          <h2 className="mb-4 text-[28px] leading-tight font-bold">{title}</h2>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Confirm",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Modal open={open} onClose={onCancel} title={title}>
      <p className="mb-5">{message}</p>
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
        <Button variant={danger ? "danger" : "primary"} onClick={onConfirm} busy={busy}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

// ---------- misc ----------

export function CopyButton({ text, label = "Copy code" }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }
  return (
    <Button variant="secondary" size="sm" onClick={copy}>
      {copied ? "Copied" : label}
    </Button>
  );
}

// Big reference code shown after a successful submission.
export function ReferenceCode({ code }) {
  return (
    <div className="my-4 flex flex-wrap items-center gap-3">
      <span className="rounded-[14px] bg-white px-4 py-2 text-[28px] font-bold tracking-wide">{code}</span>
      <CopyButton text={code} />
    </div>
  );
}
