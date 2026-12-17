# Prakshal Tech Battle

Classroom competition for Network Warriors (basic hardware and networking) and Hardware Heroes (hardware only). Each track has 15 matching puzzles. Drag or tap to assign answers.

## Run on the teacher PC

Install Node.js 24 or newer. From the repository directory run:

    npm test
    npm start

No packages or database service needed. Open http://localhost:3000 and use Teacher with the key printed in the terminal. The key changes on restart unless ADMIN_KEY is set. Create one private code per student and track. Use aliases for privacy. Sign out before projecting Winners.

On the same trusted LAN, open http://TEACHER-IP:3000 on student devices using the teacher PC's LAN IPv4 address. Allow the port on the private network only. This app uses plain HTTP and bearer codes. Keep it off the public internet. Students can rejoin with their code. Close the browser tab after each student.

## Rules

|Level|Minutes|Pass out of 100|
|---|---:|---:|
|1|10|60|
|2|15|70|
|3|20|75|

Each mission has four matches worth five points each. Submitted matches are final. Unsubmitted work earns zero at timeout. Time keeps running when leaving a level. A failed attempt ends the run. Winners can print their certificate or save as PDF. Standings refresh every five seconds and sort by total score then shortest active time.

Progress lives in battle.db. Stop the server and archive the database before starting a new event. Keep backups private. Mission definitions are in missions.js. Use four unique answers per mission. Change content between events only. These are matching exercises, without a full hardware or network simulator.
