import { useCallback, useRef, useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import {
  Volume2,
  VolumeX,
  Timer,
  RotateCcw,
  ArrowRight,
  Trophy,
  ChevronLeft,
  LoaderCircle,
} from 'lucide-react'
import { http, warn, store, duration, useNow, useData } from '../../api'
import { Fullscreen, Loading, Empty, Modal } from '../../components/common/UI'
import Game from '../../games/Game'
import '../../styles/arena.css'
let ctx
function sound() {
  if (localStorage.mute === 'yes' || !window.AudioContext) return
  ctx ??= new AudioContext()
  const osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.frequency.value = 720
  gain.gain.value = 0.032
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start()
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.12)
  osc.stop(ctx.currentTime + 0.13)
}
const current = (a) => a?.progress.levels.at(-1)?.games.find((g) => g.status === 'playing')
function Result({ attempt: a, previous, proceed }) {
  const practice = store((x) => x.user?.practice === true)
  const l = a.progress.levels.at(-1),
    winner = a.status === 'winner',
    more = a.status === 'playing'
  const finished = l.games.find((g) => g._id === previous)
  useEffect(() => {
    if (
      (winner || a.status === 'qualified') &&
      localStorage.motion !== 'off' &&
      !matchMedia('(prefers-reduced-motion: reduce)').matches
    )
      import('canvas-confetti').then((m) => m.default({ particleCount: 120, spread: 90 }))
  }, [])
  return (
    <div className="celebration">
      <section className="card stack center">
        <Trophy size={62} color="#f5b942" />
        {l.timedOut && <strong>Time expired</strong>}
        <h2>
          {more
            ? 'Game completed'
            : practice
              ? 'Practice completed'
              : winner
              ? 'Competition winner!'
              : a.status === 'qualified'
                ? 'Level passed · Awaiting admin selection'
                : l.number === 1 ? 'Level 1 rejected · Admin may still select you for Level 2' : 'Level failed • Eliminated'}
        </h2>
        {finished && (
          <p>
            {finished.name} • {finished.score}/{finished.maximumScore} marks
          </p>
        )}
        <h3>
          Level {l.number} • {l.score} marks
        </h3>
        <p>
          Total {a.progress.totalScore} marks · {practice ? 'Practice only' : 'Pass at ' + l.pass + ' for this level'}
        </p>
        {more ? (
          <button className="btn" onClick={proceed}>
            Next game <ArrowRight />
          </button>
        ) : (
          <Link className="btn" to="/dashboard">
            {practice ? 'Choose another practice' : a.result && l.number !== 1 ? 'Final result summary' : 'Check selection on dashboard'}
          </Link>
        )}
      </section>
    </div>
  )
}
function Play({ initial, done, offset }) {
  const l = initial.progress.levels.at(-1),
    g = current(initial),
    v = g.challenge

  const practice = store((x) => x.user?.practice === true)
  const time = useNow(),
    remaining = practice ? Infinity : Math.max(0, new Date(l.deadline) - time - offset)
  const key = 'pending-' + g._id
  const [draft] = useState(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(key) || 'null')
      if (saved?.attemptId === g._id && Number.isInteger(saved.rev) &&
          saved.state && typeof saved.state === 'object' && !Array.isArray(saved.state)) return saved
    } catch {
      // A broken draft should not prevent loading the last server save.
    }
    return null
  })
  const pending = draft?.rev > g.rev
  const [resetCount, resetGame] = useState(0)
  const [s, setState] = useState(pending ? draft.state : g.savedState || {})
  const revision = useRef(pending ? draft.rev : g.rev)
  const state = useRef(s),
    saving = useRef(),
    timer = useRef(),
    locked = useRef(false)
  const [status, setStatus] = useState(pending ? 'Syncing…' : 'Saved'),
    [busy, wait] = useState(false),
    [muted, mute] = useState(localStorage.mute === 'yes'),
    [reset, ask] = useState(false)
  const site = store((x) => x.site)
  const payload = () => ({ attemptId: g._id, state: state.current, rev: revision.current })
  const path = '/games/' + g.gameId
  const sync = useCallback(async () => {
    clearTimeout(timer.current)
    if (locked.current) return
    if (saving.current) {
      await saving.current
      if (!sessionStorage.getItem(key) || locked.current) return
    }
    const body = payload()
    saving.current = http
      .post(path + '/save-progress', body)
      .then((res) => {
        if (res.progress) {
          done(res, g._id)
          return
        }
        if (body.rev === revision.current) {
          sessionStorage.removeItem(key)
          setStatus('Saved')
        }
      })
      .catch((e) => {
        setStatus(navigator.onLine ? 'Save failed • retrying' : 'Offline • queued')
        timer.current = setTimeout(sync, 3000)
      })
      .finally(() => (saving.current = null))
    await saving.current
  }, [])
  const set = (next) => {
    if (locked.current || !remaining) return
    const value = typeof next === 'function' ? next(state.current) : next
    state.current = value
    revision.current++
    setState(value)
    sessionStorage.setItem(key, JSON.stringify(payload()))
    setStatus('Saving…')
    sound()
    clearTimeout(timer.current)
    timer.current = setTimeout(sync, 250)
  }
  useEffect(() => {
    function visibility() {
      if (document.hidden) {
        sync()
        http.post('/students/visibility').catch(() => {})
      }
    }
    function retry() {
      if (sessionStorage.getItem(key)) sync()
    }
    retry()
    document.addEventListener('visibilitychange', visibility)
    window.addEventListener('online', retry)
    return () => {
      clearTimeout(timer.current)
      if (!locked.current) retry()
      document.removeEventListener('visibilitychange', visibility)
      window.removeEventListener('online', retry)
    }
  }, [])
  async function submit() {
    if (locked.current) return
    if (!practice && remaining && v.build && !state.current.boot &&
      !window.confirm('Your PC has not started yet. Submit this build anyway?')) return
    const quiz = (v.id === 'h5' || v.id === 'n5') && v.fields
    if (!practice && (quiz || v.lab || v.activity) && remaining) {
      const blanks = v.activity === 'disk-management'
        ? v.cases.filter((task, i) => state.current[i]?.length !== task.steps).length
        : v.activity === 'windows-shortcuts'
        ? v.prompts.filter((_, i) => !v.rounds[Math.floor(i / 5)].includes(state.current[i])).length
        : v.activity === 'crossword'
        ? v.words.filter((word) => word.cells.some((cell) => !state.current[cell])).length
        : Array.from({ length: quiz ? quiz.length : v.count }, (_, i) => state.current[i])
            .filter(value => value == null || value === '').length
      if (blanks && !window.confirm(blanks + ' unanswered. Submit anyway? You cannot return to this mission.')) return
    }
    locked.current = true
    wait(true)
    clearTimeout(timer.current)
    try {
      await saving.current
      const next = await http.post(path + '/submit', payload())
      sessionStorage.removeItem(key)
      sound()
      done(next, g._id)
    } catch (e) {
      locked.current = false
      wait(false)
      warn(e)
    }
  }
  useEffect(() => {
    if (remaining || busy) return
    const t = setTimeout(submit, 500)
    return () => clearTimeout(t)
  }, [remaining, busy, time])
  const completed = l.games.filter((x) => x.status === 'submitted').length
  return (
    <div className="arena">
      <header className="row spread">
        <div className="row">
          <Link to="/dashboard" className="icon" title="Return to dashboard">
            <ChevronLeft />
          </Link>
          <div>
            <h4>{site.competitions.find((c) => c._id === initial.competitionId)?.name}</h4>
            <small>
              {l.name} • Game {completed + 1}/{l.games.length}
            </small>
          </div>
        </div>
        <b className={'clock row ' + (remaining < 60000 ? 'low' : '')}>
          <Timer />
          {duration(Math.ceil(remaining / 1000) * 1000)}
        </b>
        <div className="row">
          <strong>{initial.progress.totalScore} marks</strong>
          <button
            className="icon"
            aria-label="Toggle sound"
            onClick={() => {
              localStorage.mute = muted ? 'no' : 'yes'
              mute(!muted)
            }}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </button>
          <Fullscreen />
        </div>
      </header>
      <div className="playfield">
        <aside>
          <span className="eyebrow">Mission {completed + 1}</span>
          <h3>{g.name}</h3>
          <b className="pill">{g.maximumScore} marks</b>
          <p>{v.instructions}</p>
          {v.image && <img src={v.image} alt="Challenge reference" />}
          <progress value={completed} max={l.games.length} />
          <small>
            {completed} of {l.games.length} submitted · {practice ? 'Practice' : 'Pass ' + l.pass}
          </small>
        </aside>
        <section className="stage">
          <Game
            key={resetCount}
            {...{ v, s, set, remaining }}
            test={(state) => http.post(path + '/test', { ...payload(), state })}
          />
        </section>
        <aside>
          <h4>Level objectives</h4>
          {l.games.map((x, i) => (
            <div key={x._id} className={'task ' + x.status}>
              <b>{x.status === 'submitted' ? '✓' : i + 1}</b>
              {x.name}
            </div>
          ))}
          <small>Submit when ready. Each game can be submitted once. Partial marks apply.</small>
        </aside>
      </div>
      <div className="arenaBar row spread">
        <button className="row link" onClick={() => ask(true)}>
          <RotateCcw size={16} /> Reset workspace
        </button>
        <small aria-live="polite">{status}</small>
        <button className="btn small" onClick={submit} disabled={busy}>
          {busy ? <LoaderCircle className="animate-spin" /> : 'Submit challenge'}{' '}
          <ArrowRight size={17} />
        </button>
      </div>
      {reset && (
        <Modal title="Clear this workspace?" close={() => ask(false)}>
          <p>Only the current game will be cleared. The timer keeps running.</p>
          <button
            className="btn mt-5"
            onClick={() => {
              set({})
              resetGame(n => n + 1)
              ask(false)
            }}
          >
            Reset game
          </button>
        </Modal>
      )}
    </div>
  )
}
export default function Arena() {
  const [attempt, , err] = useData('/attempts/current')
  const [next, update] = useState(),
    [last, show] = useState(null)
  const a = next || attempt
  const offset = useRef(null)
  if (a && offset.current === null) offset.current = a.serverTime - Date.now()
  if (err) return <Empty>{err}</Empty>
  if (attempt === undefined) return <Loading />
  if (!a || (!current(a) && !last))
    return (
      <div className="celebration">
        <div className="card stack">
          <h2>No active game</h2>
          <Link className="btn" to="/dashboard">
            Go to dashboard
          </Link>
        </div>
      </div>
    )
  return last ? (
    <Result attempt={a} previous={last} proceed={() => show(null)} />
  ) : (
    <Play
      key={current(a)._id}
      initial={a}
      offset={offset.current}
      done={(fresh, id) => {
        offset.current = fresh.serverTime - Date.now()
        update(fresh)
        show(id)
      }}
    />
  )
}
