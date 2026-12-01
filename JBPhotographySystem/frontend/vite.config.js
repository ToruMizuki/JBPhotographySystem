import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

// Browser security headers for the dev and preview servers.
// For a real deployment, public/_headers carries the same set (plus frame-ancestors).
const securityHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
};

// Content Security Policy: only our own scripts run, nothing is embedded,
// and the page may only talk to itself (plus the API origin if one is set).
function contentSecurityPolicy(apiOrigin) {
  return [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data: blob:",
    `connect-src 'self'${apiOrigin ? ` ${apiOrigin}` : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

// Adds the CSP to the production build only (the dev server needs inline scripts for hot reload).
function cspPlugin(apiOrigin) {
  return {
    name: "jbphoto-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace(
        "<head>",
        `<head>\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(apiOrigin)}" />`,
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const apiOrigin = (env.VITE_API_ORIGIN || "").replace(/\/+$/, "");
  // In development the browser talks to Vite, which forwards /api to Spring Boot.
  // That keeps everything on one origin, so the login cookie works and CORS is not needed.
  const proxy = { "/api": { target: env.VITE_DEV_API_TARGET || "http://localhost:8080" } };

  return {
    plugins: [react(), tailwindcss(), cspPlugin(apiOrigin)],
    server: { headers: securityHeaders, proxy },
    preview: { headers: securityHeaders, proxy },
    build: { sourcemap: false },
  };
});
