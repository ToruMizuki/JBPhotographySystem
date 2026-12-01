import { useCallback, useEffect, useMemo, useState } from "react";
import { api, setUnauthorizedHandler } from "../lib/api";
import { AuthContext } from "./auth";

// The login itself is an HttpOnly cookie held by the browser, so this provider
// only remembers WHO is logged in (name, username), never a token or password.

const IDLE_LIMIT_MS = 15 * 60 * 1000;
const CHANNEL = "jbphoto-auth";

function broadcastLogout() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("logout");
  channel.close();
}

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", admin: null, notice: "" });
  const goAnonymous = useCallback(
    (notice = "") => setState({ status: "anon", admin: null, notice }),
    [],
  );

  // Pick up an existing server session (for example after a page refresh).
  useEffect(() => {
    const controller = new AbortController();
    api.admin
      .me({ signal: controller.signal })
      .then((admin) => setState({ status: "authed", admin, notice: "" }))
      .catch((err) => {
        if (err?.name !== "AbortError") goAnonymous();
      });
    return () => controller.abort();
  }, [goAnonymous]);

  // Any 401 from an admin call means the session is gone: send the person to login.
  useEffect(() => {
    setUnauthorizedHandler(() => goAnonymous("Your session ended. Log in again to continue."));
    return () => setUnauthorizedHandler(null);
  }, [goAnonymous]);

  // Logging out in one tab logs out every open tab.
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return undefined;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = (event) => {
      if (event.data === "logout") goAnonymous("You logged out in another tab.");
    };
    return () => channel.close();
  }, [goAnonymous]);

  // Log out after 15 minutes without any activity.
  const authed = state.status === "authed";
  useEffect(() => {
    if (!authed) return undefined;
    let timer;
    const expire = () => {
      api.admin.logout().catch(() => {});
      broadcastLogout();
      goAnonymous("You were logged out after 15 minutes of inactivity.");
    };
    const rearm = () => {
      clearTimeout(timer);
      timer = setTimeout(expire, IDLE_LIMIT_MS);
    };
    const events = ["pointerdown", "keydown", "scroll"];
    events.forEach((name) => window.addEventListener(name, rearm, { passive: true }));
    rearm();
    return () => {
      clearTimeout(timer);
      events.forEach((name) => window.removeEventListener(name, rearm));
    };
  }, [authed, goAnonymous]);

  const login = useCallback(async (username, password) => {
    const admin = await api.admin.login({ username, password });
    setState({ status: "authed", admin, notice: "" });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.admin.logout();
    } catch {
      // the server session may already be gone, which is fine
    }
    broadcastLogout();
    goAnonymous("");
  }, [goAnonymous]);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
