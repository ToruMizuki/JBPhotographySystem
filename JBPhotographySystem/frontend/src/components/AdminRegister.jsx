import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/auth";
import { api } from "../lib/api";
import { usePageTitle } from "../lib/hooks";
import { emailError, textError } from "../lib/validators";
import { Button, Notice, TextField } from "./ui";

// Creating a staff account needs the studio access code, which the studio owner keeps.
// The code is checked on the server only. Nothing secret is stored in this file.

const USERNAME_RE = /^[A-Za-z0-9._-]{3,50}$/;
const empty = { fullName: "", username: "", email: "", password: "", confirm: "", studioCode: "" };

function validate(f) {
  const errors = {
    fullName: textError(f.fullName, { label: "Full name", max: 100 }),
    username: USERNAME_RE.test(f.username.trim())
      ? ""
      : "Use 3 to 50 letters, numbers, dots, dashes or underscores.",
    email: emailError(f.email, { required: true }),
    password:
      f.password.length < 8
        ? "Use at least 8 characters."
        : new TextEncoder().encode(f.password).length > 72
          ? "Use 72 bytes or fewer."
          : "",
    confirm: f.confirm === f.password ? "" : "The passwords do not match.",
    studioCode: f.studioCode.trim() ? "" : "Enter the studio access code.",
  };
  return errors;
}

export default function AdminRegister() {
  usePageTitle("Create a staff account");
  const { status } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);

  if (status === "authed") return <Navigate to="/admin" replace />;

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setFormError("");
    const found = validate(form);
    setErrors(found);
    if (Object.values(found).some(Boolean)) {
      setFormError("Check the highlighted fields and try again.");
      return;
    }
    setBusy(true);
    try {
      await api.admin.register({
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        password: form.password,
        studioCode: form.studioCode.trim(),
      });
      navigate("/admin/login", { replace: true, state: { registered: true } });
    } catch (err) {
      setForm((f) => ({ ...f, password: "", confirm: "" })); // never keep a password around
      setFormError(err.message);
      if (err.fields) setErrors((prev) => ({ ...prev, ...err.fields }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-sun px-4 py-8">
      <form onSubmit={handleSubmit} noValidate className="w-[420px] max-w-full rounded-[26px] bg-cream p-6">
        <b className="text-[22px]">JB Photography</b>
        <h1 className="mt-3.5 mb-1.5 text-[38px] leading-none font-bold">Create a staff account</h1>
        <p className="mb-5">You need the studio access code from the studio owner.</p>
        <TextField label="Full name" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} autoComplete="name" maxLength={100} />
        <TextField label="Username" name="username" value={form.username} onChange={handleChange} error={errors.username} autoComplete="username" autoCapitalize="none" spellCheck={false} maxLength={50} />
        <TextField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} autoComplete="email" maxLength={100} />
        <TextField label="Password" name="password" type="password" value={form.password} onChange={handleChange} error={errors.password} hint="8 to 72 characters." autoComplete="new-password" maxLength={72} />
        <TextField label="Confirm password" name="confirm" type="password" value={form.confirm} onChange={handleChange} error={errors.confirm} autoComplete="new-password" maxLength={72} />
        <TextField label="Studio access code" name="studioCode" type="password" value={form.studioCode} onChange={handleChange} error={errors.studioCode} autoComplete="off" spellCheck={false} maxLength={128} />
        {formError && <Notice tone="error">{formError}</Notice>}
        <Button type="submit" className="w-full" busy={busy} busyLabel="Creating account...">
          Create account
        </Button>
        <p className="mt-5 text-sm">
          <Link to="/admin/login" className="underline">Back to login</Link>
        </p>
      </form>
    </main>
  );
}
