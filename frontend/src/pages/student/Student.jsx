import { useState, useEffect } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import {
  LayoutDashboard,
  Gamepad2,
  Swords,
  ChartColumn,
  Trophy,
  Medal,
  FileBadge,
  UserRound,
  Settings,
  Play,
  LockKeyhole,
  CircleCheck,
  ArrowRight,
} from 'lucide-react'
import toast from 'react-hot-toast'
import Panel from '../../layouts/Panel'
import { store, http, warn, useData, date, duration, base } from '../../api'
import { Loading, Empty } from '../../components/common/UI'
import { Countdown } from '../../components/home/Hero'
import { Board } from '../../components/home/Board'
const links = [
  ['/dashboard', 'Dashboard', LayoutDashboard],
  ['/student/competition', 'My Competition', Swords],
  ['/arena', 'Game Arena', Gamepad2],
  ['/student/progress', 'My Progress', ChartColumn],
  ['/student/leaderboard', 'Leaderboard', Trophy],
  ['/student/results', 'My Results', Medal],
  ['/student/certificates', 'Certificates', FileBadge],
  ['/student/profile', 'Profile', UserRound],
  ['/student/settings', 'Settings', Settings],
]
function Profile({ settings }) {
  const { user, setUser, site } = store(),
    [motion, set] = useState(localStorage.motion === 'off')
  async function save(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    try {
      const res = await http.patch('/students/' + (settings ? 'change-password' : 'profile'), data)
      if (!settings) setUser(res)
      toast.success('Changes saved')
    } catch (e) {
      warn(e)
    }
  }
  return (
    <div className="short card stack">
      {settings ? (
        <label className="row">
          <input
            type="checkbox"
            checked={motion}
            onChange={() => {
              localStorage.motion = motion ? 'on' : 'off'
              document.documentElement.classList.toggle('reduced', !motion)
              set(!motion)
            }}
          />
          Reduce motion
        </label>
      ) : (
        <p>
          {user.email} • {user.rollNumber}
        </p>
      )}
      <form className="stack" onSubmit={save}>
        {(settings
          ? [
              ['Current password', 'currentPassword'],
              ['New password', 'password'],
            ]
          : [
              ['Full name', 'fullName'],
              ['Mobile number', 'mobile'],
              ['Course', 'course', site.courses],
              ['Batch', 'batch', site.batches],
            ]
        ).map(([label, key, options]) => (
          <label key={key}>
            {label}
            {options ? (
              <select defaultValue={user[key]} name={key}>
                {options.map((o) => (
                  <option key={o._id}>{o.name}</option>
                ))}
              </select>
            ) : (
              <input
                name={key}
                required
                type={settings ? 'password' : 'text'}
                defaultValue={user[key]}
                minLength={settings ? 8 : 1}
              />
            )}
          </label>
        ))}
        <button className="btn">{settings ? 'Change password' : 'Save profile'}</button>
      </form>
    </div>
  )
}
function Records({ certs }) {
  const [rows, , err] = useData('/students/' + (certs ? 'certificates' : 'results'), true)
  return (
    <div className="stack">
      {err ||
        (!rows ? (
          <Loading />
        ) : !rows.length ? (
          <Empty>{certs ? 'Published certificates will be available here.' : 'No attempts yet.'}</Empty>
        ) : (
          rows.map((r) => (
            <div key={r._id} className="card">
              {certs ? (
                <>
                  <h3>{r.title}</h3>
                  <p>
                    {r.competition} • {r.score} marks • {date(r.date, false)}
                  </p>
                  <a
                    className="btn small mt-4"
                    href={base + '/certificates/' + r.certificateId + '/download'}
                  >
                    Download PDF
                  </a>
                </>
              ) : (
                <>
                  <h3>
                    {r.eventId.name} {r.eventId.year}
                  </h3>
                  <p>
                    {r.competitionId} • Attempt {r.attemptNumber} •{' '}
                    {r.current ? r.status : 'Retry authorized'}
                  </p>
                  <h4 className="mt-2">
                    {r.progress.totalScore} marks • {duration(r.progress.totalTime)}{' '}
                    {r.result?.rank && ' • Official rank ' + r.result.rank}
                  </h4>
                  <Progress a={r} />
                </>
              )}
            </div>
          ))
        ))}
    </div>
  )
}
function Progress({ a }) {
  return a.progress.levels.map((l) => (
    <details className="mt-4" key={l._id}>
      <summary>
        Level {l.number} • {l.name} • {l.score} marks • {l.status}
      </summary>
      {l.games.map((g) => (
        <div className="row spread py-2" key={g._id}>
          <span>{g.name}</span>
          <small>
            {g.status} • {g.score}/{g.maximumScore}
          </small>
        </div>
      ))}
    </details>
  ))
}
function Journey({ a, detail }) {
  const { site, user } = store(),
    go = useNavigate(),
    [busy, set] = useState(false)
  const levels = site.levels.filter((l) => l.competitionId === a.competitionId).sort((a, b) => a.number - b.number)
  const c = site.competitions.find((c) => c._id === a.competitionId)
  const { progress: p, status } = a,
    last = p.levels.at(-1),
    playing = status === 'playing',
    winner = status === 'winner'
  const total = site.games.filter((g) => levels.some((l) => l._id === g.levelId)).length
  const done = p.levels.flatMap((l) => l.games).filter((g) => g.status === 'submitted').length
  const next = levels.find((l) => l.number === (last?.number || 0) + 1)
  const canStart = ['ready', 'qualified'].includes(status) && !!next
  async function start() {
    if (playing) return go('/arena')
    if (!canStart) return
    set(true)
    try {
      await http.post('/levels/' + next._id + '/start')
      go('/arena')
    } catch (e) {
      warn(e)
    } finally {
      set(false)
    }
  }
  const pct = Math.min(100, Math.round((done * 100) / Math.max(total, 1)))
  return (
    <div className="stack">
      <div className={'card focusCard ' + c._id}>
        <div>
          <span className="eyebrow">{site.open ? 'Competition open' : 'Competition closed'}</span>
          <h2 className="my-2">{c.name}</h2>
          <p>
            {user.rollNumber} • {user.course} • {user.batch}
          </p>
          <p className="mt-2">
            {last?.timedOut ? 'Time expired. ' : ''}
            {winner
              ? 'Competition winner! You cleared all three levels.'
              : a.result
                ? 'Eliminated • Your official attempt has ended.'
                : playing
                  ? 'Level ' + last.number + ' in progress'
                  : last
                    ? next ? 'Level qualified • ' + next.name + ' unlocked' : 'Next level unavailable. Please refresh or contact the administrator.'
                    : 'Starting Level 1 locks your choice. The timer continues if you leave.'}
          </p>
          <div className="row flex-wrap mt-5">
            {a.result ? (
              <>
                <Link className="btn small" to="/student/results">
                  View results
                </Link>
                <Link className="link" to="/student/certificates">
                  Certificates →
                </Link>
              </>
            ) : (
              <button
                className="btn"
                onClick={start}
                disabled={busy || (!playing && (!canStart || !site.open || !c.enabled))}
              >
                <Play size={16} />
                {playing
                  ? 'Resume Competition'
                  : last
                    ? next ? 'Start Level ' + next.number : 'Next level unavailable'
                    : 'Start Competition'}
              </button>
            )}
            {!a.isLocked && (
              <Link to="/choose-competition" className="link">
                Change competition
              </Link>
            )}
          </div>
        </div>
        <img src={'/images/' + c._id + '/' + c._id + '.webp'} alt="" />
      </div>
      <div className="stats">
        {[
          ['Total marks', p.totalScore],
          ['Current rank', a.result?.rank || a.liveRank || '—'],
          ['Level', last?.number || 1],
          ['Completed', pct + '%'],
        ].map(([l, n]) => (
          <article key={l} className="card">
            <small>{l}</small>
            <h2>{n}</h2>
          </article>
        ))}
      </div>
      <section className="card">
        <h3>Level journey</h3>
        <progress max="100" value={pct} />
        <div className="journey">
          {levels.map((l, i) => {
            const attempt = p.levels.find((entry) => entry.number === l.number),
              locked = !attempt && (!canStart || next?._id !== l._id || a.result),
              Icon = locked ? LockKeyhole : attempt?.status === 'qualified' ? CircleCheck : Gamepad2
            return (
              <details key={l._id}>
                <summary>
                  <Icon />
                  <h4>{l.name}</h4>
                  <small>{locked ? 'Locked' : attempt?.status || 'Available'}</small>
                </summary>
                <p>
                  {l.minutes} min • Pass {l.pass} •{' '}
                  {site.games.filter((g) => g.levelId === l._id).length} games
                </p>
              </details>
            )
          })}
          <div>
            <Trophy color={winner ? '#eeb329' : '#a0aba1'} />
            <h4>{winner ? 'Winner' : 'Locked'}</h4>
          </div>
        </div>
        {p.levels
          .filter((l) => l.status === 'qualified')
          .map((l) => (
            <span className="pill mr-2 mt-3" key={l._id}>
              <Medal size={16} />
              {l.name}
            </span>
          ))}
      </section>
      <div className="card">
        <h3>{detail ? 'Game progress' : 'Recent activity'}</h3>
        {!last ? (
          <p>
            Selected {c.name} on {date(a.selectedAt)}
          </p>
        ) : (
          <Progress a={a} />
        )}
      </div>
      <Countdown />
      <div className="card">
        <h3>Announcements</h3>
        {!site.announcements.length ? (
          <p>No new announcements.</p>
        ) : (
          site.announcements.map((r) => (
            <div key={r._id} className="mt-3">
              <h4>{r.title}</h4>
              <p>{r.message}</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
export default function Student() {
  const { section } = useParams(),
    { user } = store()
  const [a, , err] = useData('/students/dashboard', true)
  const title = section
    ? links.find((l) => l[0] === '/student/' + section)?.[1] || 'Dashboard'
    : 'Welcome, ' + user.fullName.split(' ')[0]
  return (
    <Panel links={links} title={title}>
      {err ||
        (section === 'settings' || section === 'profile' ? (
          <Profile key={section} settings={section === 'settings'} />
        ) : section === 'leaderboard' ? (
          <Board initial={a?.competitionId} />
        ) : ['certificates', 'results'].includes(section) ? (
          <Records key={section} certs={section === 'certificates'} />
        ) : a === undefined ? (
          <Loading />
        ) : !a ? (
          <Link className="btn" to="/choose-competition">
            Choose Your Battle <ArrowRight />
          </Link>
        ) : (
          <Journey a={a} detail={!!section} />
        ))}
    </Panel>
  )
}
