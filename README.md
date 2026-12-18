# Prakshal Tech Battle

**Prakshal IT Academy, Gandhinagar**

Learn. Play. Compete. Conquer.

The academy can run a timed hardware or networking competition from a shared lab server. Each student registers for free, starts a session immediately and chooses one track per event. Official scores and deadlines are stored in MongoDB.

[Games and implementation report](docs/implementation.md) · [REST API](docs/api.md) · [Deployment and lab operations](docs/operations.md) · [Artwork](docs/artwork.md) · [Checklist](TASKS.md)

## Run on a workstation

Use Node.js 24 and npm. The first local database startup downloads a MongoDB server binary. Allow enough time and disk space for that download before the event.

```sh
git clone https://github.com/JAYANTI-THAKOR-941/prakshal-tech-battle.git
cd prakshal-tech-battle
npm run install:all
npm run seed
npm run dev
```

Open [the student site](http://localhost:5173), [the admin sign-in page](http://localhost:5173/admin/login) or [API health](http://localhost:5000/api/health). Run the UI or API separately with `npm run dev:frontend` and `npm run dev:backend`. Vite proxies API and Socket.IO requests in local development.

No configuration is needed to try the student experience. Without `MONGODB_URI`, development uses a real loopback MongoDB process on port 27963. Files and locally generated signing secrets persist under the ignored `backend/.local/` directory. Keep this folder private. An uninitialized server seeds its first event on startup. The development event is open for 30 days from initial seeding. Production starts with registration disabled.

### Administrator setup

1. Create a private `backend/.env`. Use the repository's blank `backend/.env.example` to identify the keys. Never put credentials in tracked files.
2. Set `ADMIN_NAME`, `ADMIN_EMAIL` and a unique `ADMIN_PASSWORD` of at least 12 characters and at most 72 UTF-8 bytes (development accepts 8 or more characters). Use a password manager. There is no default administrator password.
3. Run `npm run seed` and log in at `/admin/login` with that email. The seed inserts missing defaults and migrates known retired game titles. It preserves accounts, existing attempts, customized records and results. It can restore deleted default content. It does not rotate existing account passwords.
4. Optionally set `DEMO_PASSWORD` before seeding a development database for the two accounts `DEMO1` and `DEMO2`. Leave it empty when counting only real registrations.

### Run a competition

1. Set course and batch options, edit the two tracks and inspect level durations, pass marks and game values. Keep each level at 100 marks to retain the default scoring scheme.
2. Configure an event in **Events**. Activate it, enable registration and choose an opening time. Event inputs use India Standard Time. A capacity of zero means unlimited starts.
3. Direct students to **Register & Play**. Students can switch until they start Level 1. Use **Live Monitoring** for activity, time and connectivity. **Leaderboard** shows provisional scores.
4. In **Merit Selection**, choose the track and Level 2. Review students who passed Level 1 and select each student to admit. Repeat for Level 3 after Level 2. Access can be revoked until the student starts. Practice accounts are separate.
5. When students finish, close the event. Verify results and any retries. Choose **Results → Publish results** to freeze the official winner order. Under **Certificates**, generate the drafts, inspect the PDFs and publish them. Use the ZIP export for the issued set.
6. Students get published PDFs under **Certificates**. The QR links to the public verification page. Revocation removes verification and future student downloads. Create and activate a new event for another competition.

| Level | Games | Minutes | Pass | Marks |
| --- | ---: | ---: | ---: | ---: |
| Easy | 5 | 40 | 60 | 100 |
| Medium | 5 | 30 | 70 | 100 |
| Hard | 5 | 15 | 75 | 100 |

The server grades completed objectives, floors fractional game marks and sums the results. It submits the last synchronized workspace on timeout. Meeting the threshold makes a student eligible for selection. The merit list uses the previous level’s score, then the shortest active time. Failure ends the attempt. Students who clear Level 3 win. Rankings use total score descending, then cumulative active milliseconds ascending. Exact ties share rank with competition-style gaps.

## Verify the build

```sh
npm run build
npm test
npm run test:e2e
npm run test:load
```

The Playwright suite serves the production build on loopback port 5199 and uses installed Google Chrome. Run the build first without deployment-specific frontend variables so the tests use their isolated API. Backend and browser tests and the load harness each create disposable MongoDB instances. The load harness starts 50 sessions, connects 50 sockets and checks the stored submissions.

## Project layout

- `frontend/src/pages` contains the public, auth, student and admin routes. The workbenches live in `frontend/src/games`. Components that share a mechanic use the same interaction primitives.
- `backend/src/engine` assigns challenges, grades submissions and advances attempts. `backend/src/routes` enforces account, ownership and administrative boundaries.
- `backend/src/models` defines the data model. `backend/src/seeds` contains the curriculum. `backend/src/services` generates awards. `backend/src/service.js` owns HTTP, Socket.IO and expiry sweeps.
- `render.yaml` and `frontend/vercel.json` prepare one API service and a static Vite client. Follow the [operations guide](docs/operations.md) before a real event.
