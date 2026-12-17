# Prakshal Tech Battle

React + Vite classroom game with a Node.js API and SQLite. Run on one teacher PC with Node.js 24 or newer.

    npm ci
    npm test
    npm start

Open http://localhost:3000. For a trusted classroom LAN use the teacher PC's IPv4 address instead of localhost. The server builds and serves React and the API together. Keep the terminal open. Set PORT to change the port.

## Student flow

1. Register with your certificate name, unique roll number and a dedicated password of at least eight characters. Roll numbers accept 2–30 letters, digits, underscores or hyphens. Returning students sign in.
2. Select Network Warriors (basic networking and hardware) or Hardware Heroes (hardware only). Change tracks before starting Level 1. Starting locks the choice for this account.
3. Drag tiles or tap to match. Each level has five missions with four matches worth five points each. Submitted matches are final. Leaving does not pause the timer. Sign back in to resume from the last submission.
4. Clear all levels to print a certificate. Winners are ranked by total points then elapsed play time in each track.

| Level | Minutes | Pass out of 100 |
|---|---:|---:|
| 1 | 10 | 60 |
| 2 | 15 | 70 |
| 3 | 20 | 75 |

## Teacher

Use the teacher key printed at startup to load the roster and scores. Set ADMIN_KEY privately for a stable key. Leave the teacher dashboard before projecting standings. Sign out on shared devices. Only winner names, scores and times appear on public boards.

Progress lives in battle.db. Stop the server before backing it up. Older attempts remain archived in the roster and old winners remain on the boards. Earlier student codes cannot resume those attempts. For a fresh event set DB to a new database path.

Self-registration does not verify roll numbers against an institute roster. Check identities in class. Use only on a trusted private network. HTTP is unencrypted. For remote access use an HTTPS reverse proxy and SECURE_COOKIE=1. Do not reuse real account passwords.

The 30 missions are matching exercises defined in missions.js. Change content only between events. Use four unique answers per mission.
