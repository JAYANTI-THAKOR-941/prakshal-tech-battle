# Deployment and lab operations

Run the API as a **single persistent Node service**. Socket presence, event notifications and rate limits are process-local. Scores and deadlines survive process restarts. The next deadline sweep and current-attempt reads settle overdue levels. Do not run independent API replicas without shared presence, rate limiting, coordinated event operations and a Socket.IO adapter.

## Database and secrets

Create an isolated database for production such as `prakshal_battle`. Create a database user scoped to that database, add the service's outbound addresses to the project's network access list and copy the Node driver URI with the database name included. URL-encode credentials. See the [Atlas connection guide](https://www.mongodb.com/docs/atlas/connect-to-database-deployment/). Configure backups and rehearse recovery on a separate database.

| Backend setting | Purpose |
| --- | --- |
| `NODE_ENV`, `PORT` | Use `production` on the server. The local port defaults to 5000. |
| `MONGODB_URI` | Atlas SRV URI or private MongoDB URI. Mandatory in production. |
| `JWT_SECRET`, `REFRESH_TOKEN_SECRET` | Distinct, random, server-only secrets of at least 32 characters each. |
| `JWT_EXPIRES_IN` | Access lifetime, default 8h. Refresh lifetime is one day or 30 days with Remember me. |
| `FRONTEND_URL` | Exact origin, including HTTPS in production. Omit the trailing slash. Used for browser origin checks, reset links and certificate QR codes. |
| `COOKIE_CROSS_SITE` | Set true on separate sites using Secure SameSite=None cookies. Default false selects SameSite=Lax. |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | Bootstrap an administrator on first seed. Remove the bootstrap password from service configuration after provisioning. |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Optional for bundled assets. Required for server-side production image uploads. |
| `PASSWORD_RESET_ENABLED` | Defaults to false. Set true only with working outbound mail. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | Optional Nodemailer connection for password reset. Port defaults to 587. The sender is SMTP_USER. |
| `DEMO_PASSWORD` | Optional local development only. |

Never expose backend secrets through Vite. Keep credentials in the hosting service's secret settings or an ignored private file. If a secret gets shared, rotate it before use.

## Render and Vercel

1. Create a Vercel project for the repo with `frontend` as the root. Record the final HTTPS domain. Use the Vite build command `npm run build` and output folder `dist`. The included catch-all rewrite supports direct visits to client routes. See [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite).
2. On Render, point a Blueprint at the root `render.yaml`. It targets `backend`, installs dependencies with `npm ci --omit=dev`, starts `npm start`, and checks `/api/health`. Enter the database, frontend and admin values. The manifest generates the two signing keys. See the [Render Blueprint reference](https://render.com/docs/blueprint-spec).
3. Verify database access and a healthy response. An empty database is seeded on first start. For an existing database run `npm run seed` in the backend directory with the intended production environment. Confirm admin access before opening registration.
4. On Vercel, set `VITE_API_URL` to the API origin followed by `/api` and `VITE_SOCKET_URL` to the API origin alone. Rebuild and deploy.
5. Prefer sibling HTTPS domains controlled by the academy for the web and API hosts. With same-site subdomains use `COOKIE_CROSS_SITE=false`. On unrelated domains, browser third-party cookie restrictions may block login even with `COOKIE_CROSS_SITE=true`. Test registration, refresh and downloads with the actual lab browser policies.
6. Configure Cloudinary and SMTP only if needed. Test a PDF QR code against the final web origin. The included academy mark is original project artwork. Obtain academy sign-off for the mark, signature, policy content and contact links before issuing official awards.

## Rehearsal

Use a staging event on a separate database. Verify the active year, timezone, end date, pass marks, registration switch, capacity, course list, student sign-in, clocks, Wi-Fi and recovery on the slowest lab PC. Keep the API service awake through the competition and avoid redeploying during a live level. Use one event and browser profile per participant. Log out between students on shared computers.

**Scheduled** admits starts from the start date through the end date. **Open** allows an early opening until the configured end. **Closed** blocks new starts and registration while already-running clocks continue. Allow participants to finish all levels before closing. **Archived** removes an event from activation. Publish and export its results first. Zero capacity is unlimited. Set capacity before play begins.

An admin retry preserves the earlier enrollment with a reason in student history, releases the slot and allows a fresh selection when enrollment is open. Only current attempts appear on scoreboards. Published event rankings are final. Names, scores and awards on certificates come from the verified result snapshot. Downloaded files cannot be recalled. Verify their current status online.

The browser queues unsynchronized changes in session storage for the current tab. After disconnection, return to the same tab and reconnect before expiry. A queued action that never reached the server before the deadline cannot earn credit. Tab changes are audit events and carry no automatic penalty.
