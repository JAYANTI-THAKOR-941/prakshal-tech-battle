# HTTP and Socket.IO reference

The API prefix is `/api`. Requests and responses use JSON except for multipart uploads and binary reports. Include credentials and the header `X-Battle-Client: web` on mutations. Browser requests must come from the configured frontend origin. The header forces a preflight for cross-origin writes. Use the HTTP-only cookies returned by registration or login. No token belongs in browser storage.

Success returns the requested resource, an operation acknowledgement or a collection. Paginated routes return `{rows, total, page}`. Query parameters include `page`, `limit` (1–200), `search`, `sort` and `desc=true`. Errors generally use `{error}` and HTTP 400, 401, 403, 404, 409, 422, 429 or 503. A missing session on the optional identity endpoint returns JSON null.

## Public access and sessions

| Method | Path | Request or result |
| --- | --- | --- |
| GET | `/health`, `/site`, `/events/active` | Database health, public catalog with counts and server time, or current event |
| GET | `/competitions`, `/competitions/:id`, `/levels/:id`, `/games/:id` | Definitions. Track IDs are hardware and networking. |
| GET | `/previews/:id` | Practice view for n4–n8, n11, h10, h11 or h12 |
| GET | `/leaderboard/:competitionId`, `/winners/:competitionId` | Paginated provisional or published standings. Optional event ID query `event`. |
| GET | `/certificates/verify/:certificateId` | Minimal verified data for published certificates |
| POST | `/contact` | name, email, message |
| POST | `/auth/register` | fullName, email, mobile, rollNumber, course, batch, password, confirmPassword and terms set to true. Returns 201 and session cookies. |
| POST | `/auth/login`, `/admin/login` | identifier (email or roll number), password and optional remember boolean |
| GET | `/auth/me` | Current account, refreshing if needed |
| POST | `/auth/refresh`, `/auth/logout` | Renew cookies or invalidate sessions |
| POST | `/auth/forgot-password`, `/auth/reset-password` | Email address in email, then token and password. The optional reset link expires in 15 minutes and is consumed once. |

## Authenticated student

| Method | Path | Behavior |
| --- | --- | --- |
| GET, PATCH | `/students/profile` | Read or replace editable fullName, mobile, course, batch and optional HTTPS profileImage |
| PATCH | `/students/change-password` | currentPassword and password |
| GET | `/students/dashboard`, `/students/progress`, `/enrollments/current`, `/attempts/current` | Current event attempt or null. Includes server time, score, deadline, current challenge view and revision. |
| POST, PATCH | `POST /competitions/:id/enroll` or `PATCH /enrollments/current` | Select a track. PATCH accepts competitionId. |
| POST | `/levels/:id/start` | Start next eligible level from n1–n3 or h1–h3. Locks track selection on first start. Levels 2 and 3 require separate approval for this attempt. |
| GET | `/levels/:id/result` | Own level details |
| POST | `/games/:id/start` | Resume the server-selected current game. Game IDs run from n1–n15 and h1–h15. |
| POST | `/games/:id/save-progress`, `/games/:id/test`, `/games/:id/submit` | Save work, run a supported simulated check, or grade the game. |
| POST | `/levels/:id/submit` | Grade the active game and end the level early. Unplayed games score zero. |
| POST | `/students/visibility` | Optional tab visibility audit |
| GET | `/students/results`, `/students/certificates`, `/certificates` | Student history and issued PDFs |
| GET | `/certificates/:id/download` | Download by certificate ID. Owners can download issued certificates. Admins can preview drafts or request `?download=1`. |

Game writes send `{attemptId, rev, state}` using the active game's nested MongoDB ID. Increment rev when changing the workspace. The server rejects stale saves, checks the active assignment and evaluates its own challenge. Replaying an already submitted ID returns the current state. At timeout only the saved state is graded. The precise state shapes are implemented by the game components and validated by the backend scoring functions. See `backend/tests/support.js` for isolated test fixtures. That module is never bundled into the web app.

## Administrator operations

Prefix all paths here with `/api/admin` and use an authenticated admin account.

- GET `/merit?track=hardware&level=2` lists qualifiers in previous-level rank order. Use hardware or networking and level 2 or 3. Optional parameters include search, filter (pending or selected) and page (30 rows per page).
- POST `/merit/:enrollmentId` with `{"track":"hardware","level":2,"selected":true}` grants the next round. Send false to revoke before the round starts. Stale decisions return 409. Publication closes remaining selections without awarding a win.

- GET `/dashboard`, `/monitoring`, `/results`, `/winners`, `/audit-logs`, `/certificates`. Monitoring, results and student filters include competition, level, status, course and batch where applicable.
- GET `/students` or `/students/:id` for history. PATCH the detail route with editable fields, email, rollNumber and isActive. POST `/students/:id/retry` with a reason of at least five characters.
- List with GET and edit with PATCH `/:resource/:id` for courses, batches, competitions, events, levels, games, questions, scenarios, announcements, enquiries and settings. Send all editable fields as shown in `frontend/src/pages/admin/Admin.jsx`. Create courses, batches, events, questions, scenarios and announcements with POST `/:resource`. DELETE their individual routes except events, which use archive status. The two tracks and their evaluated game IDs stay fixed.
- POST `/events/:id/activate`, `/events/:id/publish` or `/events/:id/generate`. Publication requires a closed event with no running level. Generation issues drafts from published results.
- POST `/certificates/:mongoId/publish` or `/certificates/:mongoId/revoke`. Use `/certificates/all/publish` for current drafts. GET `/certificates/export` returns a ZIP of published PDFs.
- GET `/reports?type=students` returns an Excel workbook. Other types are monitoring, questions, results and winners.
- POST `/questions/import` with a multipart file field named file. Use .xlsx, the first sheet and a header row. Columns in order are prompt, category, difficulty, options separated by pipes, answer and optional HTTPS image. Use hardware or networking as category for Rapid Fire eligibility. Maximum 1,000 questions and 2 MB per upload.
- POST `/upload` with a multipart file field named file. Accepts PNG, JPEG and WebP of up to 2 MB. Local data URLs are limited to files under 320 KB without Cloudinary.

Socket.IO uses `/socket.io` on the API origin. A public `update` invalidates the public catalog and leaderboard. An authenticated admin room gets a separate `monitor` invalidation. Private fields are fetched only through the protected REST routes. Socket reconnects synchronize the UI. The countdown is derived from server dates.
