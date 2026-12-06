import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/auth";
import { usePageTitle } from "../lib/hooks";
import { Button, Notice, TextField } from "./ui";

// Real login against the backend. There are no credentials in this file.
// The lockout below is only a convenience for honest users: the server must
// also rate-limit logins, because anyone can bypass browser code.

const MAX_FAILURES = 5;
const LOCK_SECONDS = 30;
const LOCK_KEY = "jbphoto.login.lockUntil";

function readLock() {
  try {
    const value = Number(sessionStorage.getItem(LOCK_KEY));
    return Number.isFinite(value) && value > 0 ? value : 0;
  } catch {
    return 0;
  }
}

function writeLock(until) {
  try {
    sessionStorage.setItem(LOCK_KEY, String(until));
  } catch {
    // storage can be unavailable; the lockout then only lasts for this page
  }
}

// Only allow returning to a page inside the admin area.
function safeDestination(from) {
  if (typeof from !== "string") return "/admin";
  if (!/^\/admin(\/|$)/.test(from) || from.startsWith("/admin/login")) return "/admin";
  return from;
}

export default function AdminLogin() {
  usePageTitle("Studio login");
  const { status, notice, login } = useAuth();
  const location = useLocation();
  const usernameRef = useRef(null);
  const [form, setForm] = useState({ username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [failures, setFailures] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(readLock);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    usernameRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!lockedUntil) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const secondsLeft = lockedUntil ? Math.max(0, Math.ceil((lockedUntil - now) / 1000)) : 0;

  if (status === "authed") return <Navigate to={safeDestination(location.state?.from)} replace />;

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy || secondsLeft > 0) return;
    const username = form.username.trim();
    if (!username || !form.password) {
      setError("Enter your username and password.");
      usernameRef.current?.focus();
      return;
    }
    setBusy(true);
    setError("");
    try {
      await login(username, form.password);
    } catch (err) {
      setForm({ username, password: "" }); // never keep a rejected password around
      if (err.status === 401 || err.status === 400) {
        const count = failures + 1;
        if (count >= MAX_FAILURES) {
          const until = Date.now() + LOCK_SECONDS * 1000;
          writeLock(until);
          setLockedUntil(until);
          setNow(Date.now());
          setFailures(0);
        } else {
          setFailures(count);
        }
        setError("Invalid username or password.");
      } else {
        setError(err.message);
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-sun px-4">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="w-[360px] max-w-full rounded-[26px] bg-cream p-6"
      >
        <b className="text-[22px]">JB Photography</b>
        <h1 className="mt-3.5 mb-1.5 text-[42px] leading-none font-bold">Studio login</h1>
        <p className="mb-5">For studio staff only.</p>
        {location.state?.registered && (
          <Notice tone="success">Account created. You can log in now.</Notice>
        )}
        {notice && <Notice tone="warn">{notice}</Notice>}
        <TextField
          label="Username"
          name="username"
          ref={usernameRef}
          value={form.username}
          onChange={handleChange}
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={50}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          autoComplete="current-password"
          maxLength={128}
        />
        <Button
          type="submit"
          className="w-full"
          busy={busy}
          busyLabel="Logging in..."
          disabled={secondsLeft > 0}
        >
          {secondsLeft > 0 ? `Try again in ${secondsLeft}s` : "Log in"}
        </Button>
        {error && (
          <p role="alert" className="mt-3 font-bold text-danger">
            {secondsLeft > 0 ? "Too many failed attempts. Wait a moment before trying again." : error}
          </p>
        )}
        <p className="mt-5 text-sm">
          <Link to="/admin/register" className="underline">
            New staff member? Create an account
          </Link>
        </p>
        <p className="mt-2 text-sm">
          <Link to="/" className="underline">
            Back to the public site
          </Link>
        </p>
      </form>
    </main>
  );
}
