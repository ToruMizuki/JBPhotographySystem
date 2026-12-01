# JB Photography System: frontend

React 19, Vite and Tailwind CSS 4. It talks to the Spring Boot backend in `../backend`.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:5173. Start the backend first (it listens on http://localhost:8080).
In development Vite forwards every `/api` request to the backend, so the browser sees one
origin. That is what lets the admin login cookie work without any CORS setup.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with hot reload |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run lint` | ESLint |

## Pages

Public: Home, Book a shoot, Packages (with compare), Estimate cost (with quotation request),
Print order, Print rates (with price calculator), Track (booking, print order or quotation code).

Staff (`/admin`): Dashboard, Bookings, Time slots, Packages and add-ons, Quotations,
Print orders (with artwork), Print rates and materials.

## Security built into the frontend

- **No credentials in the code.** Staff log in against `/api/admin/login`. The session is the
  server's HttpOnly cookie, so scripts cannot read it and nothing secret is kept in
  localStorage or sessionStorage.
- **Route guard and expiry.** Staff pages only render for a verified session. Any 401 from the
  API returns the person to the login page, idle staff are logged out after 15 minutes, and
  logging out in one tab logs out every tab.
- **Login protection.** Five failed attempts lock the form for 30 seconds, the password field is
  cleared after every failure, and the message never says which of the two was wrong. After login
  the app only redirects to a page inside `/admin`.
- **XSS.** Everything from the server is rendered as text by React. There is no
  `dangerouslySetInnerHTML`, no `eval` and no inline script.
- **Content Security Policy** is added to the production build (`vite.config.js`), with the same
  policy and other headers in `public/_headers`: nothing but our own scripts may run, nothing can
  be embedded, and framing is denied.
- **Input and file validation** mirrors the backend: lengths, phone and email formats, number
  ranges, stock limits. Artwork uploads are checked for size, extension and the real file
  signature (PNG, JPG or PDF), and PDFs are never rendered in the page.
- **Safe requests.** Every call carries a custom header that browsers only allow after a CORS
  preflight (a CSRF safeguard), path values are URL-encoded, requests time out, and server error
  details are hidden for 5xx answers.
- **Tracking pages** show only what a client needs. Names and contact details are never shown.

These protect the browser side only. The server must enforce the same rules, which it does for
admin routes through its session check.

## Deploying

1. `npm run build` and publish `dist/` on a static host (Netlify, Cloudflare Pages, Render static).
2. Keep `public/_redirects` (single-page-app fallback) and `public/_headers` (security headers).
3. Best: forward `/api/*` from the site's own domain to the backend (see the comment in
   `public/_redirects`). If the API stays on another domain, copy `.env.example` to `.env`,
   set `VITE_API_ORIGIN`, allow the site's origin in the backend's CORS settings, and set the
   session cookie to `SameSite=None; Secure`.
