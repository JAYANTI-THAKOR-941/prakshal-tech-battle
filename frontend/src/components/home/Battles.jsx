import { useNavigate, Link } from 'react-router-dom'
import { lazy, Suspense, useState } from 'react'
import { Layers3, Gamepad2, Clock3, Trophy, ArrowRight, Network, Cpu, Play } from 'lucide-react'
import { http, store, warn, useData } from '../../api'
import { Loading, Modal } from '../common/UI'
const Game = lazy(() => import('../../games/Game'))
export const previews = ['h10', 'n6', 'n7', 'h12', 'h11', 'n11']
export function Preview({ id, close }) {
  const [v, , error] = useData('/previews/' + id)
  const [s, set] = useState({})
  const [resetCount, resetGame] = useState(0)
  return (
    <Modal title={v?.name || 'Practice preview'} wide close={close}>
      <p className="mb-4">{v?.instructions}</p>
      {error ||
        (!v ? (
          <Loading />
        ) : (
          <Suspense fallback={<Loading />}>
            <Game key={resetCount} {...{ v, s, set, preview: true }} test={v.build ? state => http.post('/previews/h10/inspect', state) : undefined} />
          </Suspense>
        ))}
      <div className="row spread mt-5">
        <small>Practice only • no official marks</small>
        <button className="btn small outline" onClick={() => { set({}); resetGame(n => n + 1) }}>
          Reset preview
        </button>
      </div>
    </Modal>
  )
}
export function Roadmap({ track = 'networking', syllabus = false }) {
  const [sample, setSample] = useState(null)
  const { levels, games } = store((s) => s.site)
  return (
    <div className="road">
      {levels
        .filter((l) => l.competitionId === track)
        .map((l, i) => (
          <div key={l._id} className="card">
            <span className="number">0{i + 1}</span>
            <h3>{l.name}</h3>
            <p>
              {l.difficulty} • {l.minutes} min • Pass at {l.pass} marks
            </p>
            {syllabus && (
              <ol>
                {games
                  .filter((g) => g.levelId === l._id)
                  .map((g) => (
                    <li key={g._id}>
                      {['n4', 'n5', 'n7', 'n8'].includes(g._id) && g.enabled ? (
                        <button className="link" onClick={() => setSample(g._id)}>
                          {g.name} <Play size={13} className="inline" aria-label="Preview" />
                        </button>
                      ) : g.name} <small>{g.marks}</small>
                    </li>
                  ))}
              </ol>
            )}
          </div>
        ))}
      {sample && <Preview id={sample} close={() => setSample(null)} />}
    </div>
  )
}
export function Battles({ choose = false, only }) {
  const {
    site: { competitions, levels, games },
    user,
  } = store()
  const [selected, set] = useState(),
    [preview, show] = useState(),
    [busy, wait] = useState(false)
  const go = useNavigate()
  async function enroll() {
    wait(true)
    try {
      await http.post('/competitions/' + selected._id + '/enroll')
      go('/dashboard')
    } catch (e) {
      warn(e)
    } finally {
      wait(false)
    }
  }
  return (
    <>
      <div className={only ? 'single' : 'battles'}>
        {competitions
          .filter((c) => !c.archived && (!only || c._id === only))
          .map((c) => {
            const id = c._id,
              template = c.template || id,
              net = template === 'networking',
              Icon = net ? Network : Cpu
            const lv = levels.filter((l) => l.competitionId === id),
              gs = games.filter((g) => lv.some((l) => l._id === g.levelId))
            const path = '/competitions/' + id
            return (
              <article className={'battle ' + template} key={id}>
                <div className="battlebody">
                  <span className="tag">
                    <Icon size={18} />
                    {net ? 'Networking' : 'Hardware'}
                  </span>
                  <h3>{c.name}</h3>
                  {(choose || only) && <b>{c.tagline}</b>}
                  <p>{c.description}</p>
                  <small>
                    {net ? '70% Networking • 30% Hardware' : '100% Computer Hardware'}
                    <br />
                    Easy to hard
                  </small>
                  <img loading="lazy" src={'/images/' + template + '/' + template + '.webp'} alt="" />
                </div>
                <div className="facts">
                  {[
                    [Layers3, lv.length + ' Levels'],
                    [Gamepad2, gs.length + ' Games'],
                    [Clock3, lv.reduce((a, l) => a + l.minutes, 0) + ' Min'],
                    [Trophy, gs.reduce((a, g) => a + g.marks, 0) + ' Marks'],
                  ].map(([I, label]) => (
                    <span key={label}>
                      <I size={17} />
                      {label}
                    </span>
                  ))}
                </div>
                <div className="row spread flex-wrap">
                  {choose ? (
                    <button className="btn small" disabled={!c.enabled} onClick={() => set(c)}>
                      {c.enabled ? 'Choose ' + c.name : 'Unavailable'}
                      <ArrowRight size={17} />
                    </button>
                  ) : (
                    <Link
                      className="btn small"
                      to={only ? (user ? '/choose-competition' : '/register') : path}
                    >
                      {only ? 'Choose your battle' : 'Explore ' + c.name}
                      <ArrowRight size={17} />
                    </Link>
                  )}
                  <button
                    disabled={!gs.some((g) => (g.templateId || g._id) === (net ? 'n6' : 'h10'))}
                    className="link row"
                    onClick={() => show(net ? 'n6' : 'h10')}
                  >
                    <Play size={15} />
                    Game preview
                  </button>
                </div>
                {choose && (
                  <div className="row mt-4">
                    <Link className="link" to={path}>
                      Syllabus
                    </Link>
                    <Link className="link" to="/rules">
                      View rules
                    </Link>
                  </div>
                )}
              </article>
            )
          })}
      </div>
      {selected && (
        <Modal title={selected.name} close={() => set(null)}>
          <p>{selected.description}</p>
          <p className="my-4">
            You can switch competitions until Level 1 starts. Once started, the clock runs even if you
            leave.
          </p>
          {levels
            .filter((l) => l.competitionId === selected._id)
            .map((l) => (
              <div key={l._id} className="row spread py-2">
                <strong>{l.name}</strong>
                <span>
                  {l.minutes} min • Pass {l.pass}
                </span>
              </div>
            ))}
          <button className="btn mt-6" disabled={busy} onClick={enroll}>
            Confirm selection <ArrowRight />
          </button>
        </Modal>
      )}
      {preview && <Preview id={preview} close={() => show(null)} />}
    </>
  )
}
