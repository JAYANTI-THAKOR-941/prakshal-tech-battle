# Implementation and verification report

## Delivered experience

Prakshal Tech Battle provides a public competition site, instant student registration, track selection, a timed arena, private results and an academy operations console. New accounts receive an authenticated session and go directly to competition selection. The browser uses HTTP-only JWT cookies. Authorization, attempt ownership, scoring, level access and time limits are enforced in Express.

The public site includes both competition details, practice previews, live and published boards, the academy and contact pages, rules, recovery forms, policies and QR verification. The student dashboard displays rank, level progress, results, profile, settings and released awards. Administrators can edit event availability and course options, change game and question content, view attempts, review tab changes, authorize retries, export spreadsheets and issue or revoke certificates. Socket.IO signals when data changes. The browser fetches private monitoring records through authenticated routes.

## Game inventory

Each row is one official game per track. Marks are listed in parentheses. The initial curriculum includes 108 prompts per category, generated in both directions from 54 concepts per field, plus 20 network and 20 PC service scenarios. Most games use practical state and assigned constraints. Rapid Fire draws from the CCNA log sheet. The hardware quiz uses its own 20-question bank.

| Level | Network Warriors | Hardware Heroes |
| --- | --- | --- |
| 1 | n1 Hardware Hunter (20), identify components | h1 Picture Puzzle (20), tag component photos |
| 1 | n2 Network Device Detective (20), match equipment to service needs | h2 Port Finder (20), inspect rear I/O |
| 1 | n3 Match the Components (20), draw function links | h3 Component Matcher (20), patch functions |
| 1 | n4 Cable Master (20), fit connectors | h4 Hardware Sorting (20), assign categories |
| 1 | n5 Rapid Fire (20), CCNA questions | h5 Hardware Knowledge Challenge (20), hardware MCQs |
| 2 | n6 RJ45 Cable Puzzle (20), wire both ends and test | h6 Motherboard Puzzle (20), position 11 labels |
| 2 | n7 OSI Layer Puzzle (20), stack layers and assign protocols | h7 Windows Shortcut Challenge (15), match 15 tasks to shortcut cards |
| 2 | n8 Protocol & Port Master (20), match ten service tickets to protocols and ports | h8 Windows Settings Challenge (15), configure display, sound, power, mouse and personalization |
| 2 | n9 IP Address Challenge (20), classify dotted addresses | h9 Disk Management Simulator (20), configure five virtual disks |
| 2 | n10 Network Classification (20), sort scopes and media | h10 Virtual PC Assembly (30), ₹35,000 virtual shop and desktop assembly (2 per compatible purchase and 2 per fit), inspection (3) and successful startup (3) |
| 3 | n11 IP Configuration Simulator (20), configure a client | h11 Windows Installation Simulator (20), set up Windows 11 |
| 3 | n12 Network Command Challenge (15), simulated console | h12 CMD Master (15), complete five command-line tasks |
| 3 | n13 Network Troubleshooting (20), repair service tickets and test | h13 User Account Manager (15), provision an account and restrict folder access |
| 3 | n14 Wi-Fi Setup Simulator (15), configure a router and join | h14 Windows Troubleshooting (20), repair four workstations |
| 3 | n15 Build a Computer Lab (30), connect and configure eight endpoints | h15 Office PC Setup Challenge (30), configure seven settings and verify |

## Persistence

The Mongoose collection models are User, Course, Batch, Competition, Event, Level, Game, Question, Scenario, Enrollment, Practice, Certificate, Announcement, ContactEnquiry, AuditLog, Settings and PasswordResetToken. User includes the admin role. GameAttempt, LevelAttempt, StudentProgress and Result are embedded schemas under Enrollment. Leaderboard is an indexed projection of current attempts. This avoids a second scoreboard that could diverge from the score a student sees. Publication stores official display names and ranks.

A unique partial index enforces one current enrollment per event and student. A second partial index prevents two participants from claiming the same numbered capacity slot. The document version, current game ID and state revision protect writes. Historical attempts are retained on retries. Assignment keys stay on the server. The service calculates partial credit and the browser displays the returned marks.

## Verification on 17 December 2026

The verification environment used Windows, Node 24.22.0, Chrome, the Vite production build and isolated MongoDB 7.0.24 processes. The [API contract](api.md) and [operations guide](operations.md) describe endpoints and host configuration.

- **Production build** passed. The Three.js dependency chunk loads on demand. Vite flagged the size of this chunk and the initial bundle, and Rollup stripped an annotation from a dependency.
- **Backend** passed nine tests. These cover repeated and concurrent seeding, randomized game checks, authentication, duplicate accounts, roles and CSRF, timing and qualification boundaries, locking, stale writes, concurrent grading, disabled accounts, future events, workbook import, rankings, certificate generation, verification, revocation and export.
- **Browser** passed four Playwright tests. The suite exercises public routes, six widths from 360 through 1920 pixels, six previews, admin pages, registration and immediate selection, offline and reload recovery, and both full tracks. It drives controls with answers from the isolated test database and asserts full marks after each game. Both runs reached 300/300. Browser errors and HTTP failures fail the suite.
- **Atlas** responded to a connection check. Initial records and the environment-defined administrator were verified independently of test data.

### Concurrent classroom simulation

The last local run completed **450 HTTP requests from 50 concurrent simulated participants in 6.121 seconds**. It registered 50 accounts split evenly across tracks, connected 50 sockets, enrolled and started each student, saved four actions apiece, submitted one game and read each board. All 50 submissions persisted. Clients observed 330 update notifications.

| Operation | Requests | Median (ms) | p95 (ms) |
| --- | ---: | ---: | ---: |
| Registration | 50 | 3180 | 5374 |
| Enrollment | 50 | 194 | 316 |
| Start level | 50 | 272 | 537 |
| Save action | 200 | 152 | 244 |
| Submit game | 50 | 155 | 352 |
| Read board | 50 | 125 | 201 |

These measurements cover a short loopback burst against a disposable database. The lab network, deployed hosts, full 45-minute duration, GPU frame rates and simultaneous browser rendering require a site rehearsal. The load test drives API and socket clients. The browser suite runs separate complete playthroughs.

## Deployment boundaries

The local app and deployment manifests are ready for hosting configuration. The work did not provision Render or Vercel, deliver email, upload to Cloudinary or issue real academy awards. Use separate production secrets, domains and a backed-up production database. Verify the optional integrations, legal copy, branding, signature authorization and the event schedule with the academy.

The workbenches are educational simulations. They use simplified component geometry, stylized wiring, bounded command outputs and predefined diagnostics. The assembly case snaps parts to labeled slots. The starter event uses a relative date for development. The 3D models are generated from geometry at runtime, with a lightweight illustration and 2D assembly fallback. The two evaluated game catalogs are fixed. Admins can manage content within these activities. Reporting and monitoring are sized for classroom use on a single server. PDF text uses the built-in Latin fonts. Verify student names in the draft PDFs before publication and embed appropriate fonts before issuing certificates in additional writing systems.
