import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Swords,
  CalendarDays,
  Layers,
  Gamepad2,
  Book,
  Activity,
  ChartColumn,
  Trophy,
  Medal,
  FileBadge,
  Megaphone,
  Download,
  MessagesSquare,
  Settings,
  ClipboardList,
  Plus,
  Upload,
  SquarePen,
  Wrench,
  Trash2,
  Play,
  Pause,
  Cpu,
  Network,
} from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts'
import Panel from '../../layouts/Panel'
import { store, base, http, warn, useData, socket, useNow, duration, date } from '../../api'
import { Loading, Modal, Empty, Fullscreen } from '../../components/common/UI'
import { Board } from '../../components/home/Board'
import Merit from './Merit'
import './admin.css'
const pages = {
  dashboard: ['Dashboard', LayoutDashboard],
  merit: ['Next Level Selection', Medal],
  students: [
    'Student Management',
    Users,
    'fullName email mobile rollNumber course batch competition status isActive',
    'fullName email mobile rollNumber course batch isActive',
  ],
  courses: ['Courses', BookOpen, 'name', 'name', true],
  batches: ['Batches', BookOpen, 'name', 'name', true],
  competitions: ['Competitions', Swords, 'name enabled tagline', 'name enabled description tagline'],
  events: [
    'Events',
    CalendarDays,
    'name year status start end registration capacity participation published',
    'name year status start end registration capacity participation',
    true,
  ],
  levels: [
    'Levels',
    Layers,
    'competitionId number name difficulty minutes pass',
    'name difficulty minutes pass',
  ],
  games: [
    'Game Management',
    Gamepad2,
    'name levelId marks enabled instructions',
    'name enabled instructions marks image variations',
  ],
  scenarios: [
    'Simulation scenarios',
    Wrench,
    'category symptom evidence fault repair tool',
    'category symptom evidence fault repair tool',
    true,
  ],
  questions: [
    'Question Bank',
    Book,
    'prompt answer category difficulty',
    'prompt category difficulty options answer image',
    true,
  ],
  monitoring: [
    'Live Monitoring',
    Activity,
    'fullName rollNumber competition level game score deadline online status activity submitted',
  ],
  leaderboard: ['Leaderboard', ChartColumn],
  results: [
    'Results',
    Medal,
    'fullName rollNumber competition level1 level2 level3 score totalTime status published',
  ],
  winners: ['Winners', Trophy, 'rank fullName competition award score totalTime published'],
  certificates: ['Certificates', FileBadge, 'fullName competition title rank score status date'],
  announcements: ['Announcements', Megaphone, 'title message', 'title message', true],
  reports: ['Reports', Download],
  enquiries: ['Contact Enquiries', MessagesSquare, 'name email message resolved', 'resolved'],
  settings: ['Settings', Settings, 'address phone email social', 'address phone email social'],
  'audit-logs': ['Audit Logs', ClipboardList, 'createdAt actor action target reason'],
}
const primary = ['dashboard','students','competitions','monitoring','merit','leaderboard','results','winners','certificates','settings']
const links = primary.map(p => ['/admin/' + p, pages[p][0], pages[p][1]])
const words = (x) => x.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())
const bools = ['isActive', 'registration', 'participation', 'enabled', 'resolved']
const numbers = ['year', 'capacity', 'minutes', 'pass', 'marks']
const times = ['start', 'end']
const actions = ['students', 'monitoring', 'results', 'winners', 'questions']
const numberValue = (key, item) => item[key] ?? (key === 'year' ? 2026 : key === 'capacity' ? 0 : 1)
const download = (name) => base + '/admin/reports?type=' + name
function Summary() {
  const [s, , err] = useData('/admin/dashboard', true)
  if (!s) return err || <Loading />
  const titles = [
    'Registered students',
    'Network Warriors',
    'Hardware Heroes',
    'Active players',
    'Waiting to start',
    'Level 1 qualified',
    'Level 2 qualified',
    'Level 3 winners',
    'Eliminated',
    'Average marks',
    'Completion rate',
  ]
  const data = Object.entries(s).map(([key, value], i) => ({ name: titles[i], value, key }))
  return (
    <div className="stack">
      <div className="card row spread flex-wrap gap-3">
        <div>
          <h3>Next level selection</h3>
          <p>Manually choose students who can enter the next level.</p>
        </div>
        <Link className="btn small" to="/admin/merit"><Medal size={17} /> Select students</Link>
      </div>
      <div className="admin-shortcuts">{["events","levels","games","reports","certificates"].map(p=><Link key={p} to={"/admin/"+p} className="card"><b>{pages[p][0]}</b><small>Manage →</small></Link>)}</div><div className="stats">
        {data.map(({ name, value, key }) => (
          <article className="card" key={key}>
            <small>{name}</small>
            <h2>
              {value}
              {key === 'completion' ? '%' : ''}
            </h2>
          </article>
        ))}
      </div>
      <div className="card">
        <h3 className="mb-5">Participation and progression</h3>
        <ResponsiveContainer width="100%" height={265}>
          <BarChart layout="vertical" data={data.slice(1, 9)}>
            <XAxis type="number" allowDecimals={false} />
            <YAxis width={135} type="category" dataKey="name" fontSize={12} />
            <Tooltip />
            <Bar dataKey="value" fill="#68b82e" radius={6} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
function StudentDetails({ id }) {
  const [u, , error] = useData('/admin/students/' + id)
  return (
    error ||
    (!u ? (
      <Loading />
    ) : (
      <div className="stack">
        <p>
          {u.email} • {u.mobile}
        </p>
        {u.attempts.length ? (
          u.attempts.map((a) => (
            <div key={a._id}>
              <h4>
                {a.competitionId} • Attempt {a.attemptNumber}
              </h4>
              <p>
                {a.status} • {a.progress.totalScore} marks
              </p>
              <p>{a.retryReason}</p>
              {a.progress.levels.map((l) => (
                <details key={l._id}>
                  <summary>
                    {l.name} • {l.score}
                  </summary>
                  {l.games.map((g) => (
                    <p key={g._id}>
                      {g.name} • {g.score}/{g.maximumScore}
                    </p>
                  ))}
                </details>
              ))}
            </div>
          ))
        ) : (
          <Empty>No attempts yet.</Empty>
        )}
      </div>
    ))
  )
}
async function upload(url, file) {
  const data = new FormData()
  data.append('file', file)
  return http.post('/admin/' + url, data)
}
function Editor({ item, name, close, reload }) {
  const fields = pages[name][3].split(' ')
  const [image, change] = useState(item.image || ''),
    [busy, wait] = useState(false)
  const { site } = store()
  const menus = {
    course: site.courses.map((c) => c.name),
    batch: site.batches.map((c) => c.name),
    status: ['scheduled', 'open', 'closed', 'archived'],
    ...(name === 'scenarios' && { category: ['hardware', 'networking'] }),
  }
  async function save(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const body = Object.fromEntries(
      fields.map((k) => {
        const value = form.get(k)
        return [
          k,
          k === 'image'
            ? image
            : times.includes(k)
              ? new Date(value + ':00+05:30').toISOString()
              : numbers.includes(k)
                ? Number(value)
                : bools.includes(k)
                  ? form.has(k)
                  : ['options', 'variations'].includes(k)
                    ? value
                        .split('\n')
                        .map((x) => x.trim())
                        .filter(Boolean)
                    : value,
        ]
      }),
    )
    wait(true)
    try {
      await http.request({
        url: '/admin/' + name + (item._id ? '/' + item._id : ''),
        method: item._id ? 'patch' : 'post',
        data: body,
      })
      toast.success('Saved')
      close()
      reload()
    } catch (e) {
      warn(e)
    } finally {
      wait(false)
    }
  }
  return (
    <Modal title={(item._id ? 'Edit • ' : 'Add • ') + pages[name][0]} close={close}>
      <form className="stack" onSubmit={save}>
        {fields.map((k) => {
          const text = words(k)
          if (k === 'image')
            return (
              <div key={k}>
                <label>
                  Reference image
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={async (e) => {
                      const file = e.target.files[0]
                      if (!file) return
                      wait(true)
                      try {
                        change((await upload('upload', file)).url)
                      } catch (e) {
                        warn(e)
                      } finally {
                        wait(false)
                      }
                    }}
                  />
                </label>
                {image && (
                  <>
                    <img src={image} alt="" width="90" />
                    <button className="link" type="button" onClick={() => change('')}>
                      Remove image
                    </button>
                  </>
                )}
              </div>
            )
          if (bools.includes(k))
            return (
              <label className="row" key={k}>
                <input type="checkbox" name={k} defaultChecked={item[k] ?? true} />
                {text}
              </label>
            )
          const multiple = ['options', 'variations'].includes(k)
          const required =
            !['variations', 'social'].includes(k) && !(name === 'settings' && k === 'email')
          return (
            <label key={k}>
              {text}
              {times.includes(k)
                ? ' (IST)'
                : multiple
                  ? ' (one per line)'
                  : k === 'capacity'
                    ? ' (0 for unlimited)'
                    : ''}
              {menus[k] ? (
                <select name={k} defaultValue={item[k]}>
                  {menus[k].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              ) : multiple ||
                ['message', 'description', 'prompt', 'instructions', 'evidence'].includes(k) ? (
                <textarea
                  rows="4"
                  name={k}
                  required={required}
                  defaultValue={multiple ? item[k]?.join('\n') : item[k]}
                />
              ) : (
                <input
                  name={k}
                  required={required}
                  type={
                    numbers.includes(k)
                      ? 'number'
                      : times.includes(k)
                        ? 'datetime-local'
                        : k === 'email'
                          ? 'email'
                          : 'text'
                  }
                  defaultValue={
                    numbers.includes(k)
                      ? numberValue(k, item)
                      : times.includes(k) && item[k]
                        ? new Date(+new Date(item[k]) + 19800000).toISOString().slice(0, 16)
                        : item[k]
                  }
                />
              )}
            </label>
          )
        })}
        <button disabled={busy} className="btn">
          Save changes
        </button>
      </form>
    </Modal>
  )
}
function Value({ row, k, now }) {
  const v = row[k]
  if (k === 'deadline') return v ? duration(Math.max(0, new Date(v) - now)) : '—'
  if (k === 'totalTime') return duration(v)
  if (typeof v === 'boolean') return <span className={v ? 'yes' : ''}>{v ? 'Yes' : 'No'}</span>
  if (v && [...times, 'date', 'createdAt', 'activity'].includes(k)) return date(v)
  return <span title={String(v ?? '')}>{String(v ?? '—')}</span>
}
function Table({ name }) {
  const { site } = store(),
    [title, , columns, editable, canAdd] = pages[name]
  const [query, filter] = useState({ page: 1, limit: 30 }),
    [item, edit] = useState(),
    [info, detail] = useState(),
    [deleting, setDeleting] = useState(null)
  const [data, load, err] = useData(
    '/admin/' + name + '?' + new URLSearchParams(query),
    ['monitoring', 'results', 'winners'].includes(name),
  )
  const now = useNow()
  useEffect(() => {
    if (name !== 'monitoring') return
    socket.on('monitor', load)
    const t = setInterval(load, 10000)
    return () => {
      socket.off('monitor', load)
      clearInterval(t)
    }
  }, [name])
  function update(key, value) {
    filter({ ...query, page: 1, [key]: value })
  }
  async function act(path, method = 'post', body = {}) {
    try {
      await http.request({ url: '/admin/' + path, method, data: body })
      toast.success('Updated')
      load()
      store.getState().update()
    } catch (e) {
      warn(e)
    }
  }
  async function deleteStudent(student) {
    if (deleting || !window.confirm(
      'Permanently delete ' + student.fullName + ' (' + student.email + ')?\n\n' +
      'Their account, attempts, scores and related records will be removed. This cannot be undone.',
    )) return
    setDeleting(student._id)
    try {
      await http.delete('/admin/students/' + student._id)
      toast.success('Student deleted successfully')
      if (data?.rows.length === 1 && query.page > 1)
        filter(q => ({ ...q, page: Math.max(1, q.page - 1) }))
      else load()
      store.getState().update().catch(warn)
    } catch (e) {
      warn(e)
    } finally {
      setDeleting(null)
    }
  }
  const epath = 'events/' + site.event._id + '/'
  function controls(r) {
    const path = name + '/' + r._id
    return (
      <div className="row">
        {editable && (
          <button aria-label="Edit" className="icon" onClick={() => edit(r)}>
            <SquarePen />
          </button>
        )}
        {canAdd && name !== 'events' && (
          <button
            aria-label="Delete"
            className="icon"
            onClick={() => confirm('Delete this record?') && act(path, 'delete')}
          >
            <Trash2 />
          </button>
        )}
        {name === 'students' && (
          <>
            <button
              type="button"
              className="student-delete"
              title={'Delete ' + r.fullName}
              aria-label={'Delete student ' + r.fullName}
              disabled={!!deleting}
              onClick={() => deleteStudent(r)}
            >
              <Trash2 size={15} />
              {deleting === r._id ? 'Deleting…' : 'Delete'}
            </button>
            <button className="link" onClick={() => detail(r)}>
              Details
            </button>
            <button
              className="link"
              onClick={() => {
                const reason = prompt('Reason for authorizing a fresh attempt (at least 5 characters)')
                if (reason) act(path + '/retry', 'post', { reason })
              }}
            >
              Retry
            </button>
          </>
        )}
        {name === 'events' &&
          (site.event._id === r._id ? (
            <b>Current</b>
          ) : (
            <button className="link" onClick={() => act(path + '/activate')}>
              Activate
            </button>
          ))}
        {['certificates', 'winners'].includes(name) && r.certificateId && (
          <>
            <a target="_blank" rel="noopener noreferrer" className="btn small outline"
              href={base + '/certificates/' + r.certificateId + '/download'}>
              View PDF
            </a>
            <a className="link" href={base + '/certificates/' + r.certificateId + '/download?download=1'}>
              Download PDF
            </a>
          </>
        )}
        {name === 'certificates' && (
          <>
            <button
              className="link"
              onClick={() => {
                const action = r.status === 'published' ? 'revoke' : 'publish'
                if (confirm(action + ' this certificate?')) act(path + '/' + action)
              }}
            >
              {r.status === 'published' ? 'Revoke' : 'Publish'}
            </button>
          </>
        )}
        {name === 'enquiries' && (
          <button className="link" onClick={() => detail(r)}>
            Read
          </button>
        )}
      </div>
    )
  }
  const filters = {
    ...(['monitoring', 'students', 'results', 'winners'].includes(name) && {
      competition: site.competitions.map(c => c._id),
      status: ['ready', 'playing', 'qualified', 'not-selected', 'did-not-start', 'eliminated', 'winner'],
    }),
    ...(name === 'certificates' && { competition: site.competitions.map(c => c.name), status: ['published', 'draft', 'revoked'] }),
    ...(name === 'students' && {
      batch: site.batches.map((c) => c.name),
      course: site.courses.map((c) => c.name),
    }),
    ...(name === 'monitoring' && { level: [1, 2, 3] }),
    ...(name === 'questions' && {
      category: ['hardware', 'networking'],
      difficulty: ['Easy', 'Medium', 'Hard'],
    }),
  }
  return (
    <div className="card management">
      <div className="row flex-wrap mb-4">
        <b>
          {site.event.name} {site.event.year}
        </b>
        <small>
          {site.event.status} • {data?.total || 0} records
        </small>
        {canAdd && (
          <button className="btn small" onClick={() => edit({})}>
            <Plus size={16} />
            Add
          </button>
        )}
        {name === 'questions' && (
          <label className="btn small outline">
            <Upload size={16} />
            Import Excel
            <input
              className="hidden"
              type="file"
              accept=".xlsx"
              onChange={async (e) => {
                const f = e.target.files[0]
                if (!f) return
                try {
                  const res = await upload('questions/import', f)
                  toast.success(res.count + ' questions imported')
                  load()
                } catch (e) {
                  warn(e)
                }
                e.target.value = ''
              }}
            />
          </label>
        )}
        {actions.includes(name) && (
          <a className="btn small outline" href={download(name)}>
            Export Excel
          </a>
        )}
        {name === 'results' && (
          <button
            className="btn small"
            disabled={site.event.published}
            onClick={() =>
              confirm('Finalize closed event results and freeze rankings?') && act(epath + 'publish')
            }
          >
            {site.event.published ? 'Results published' : 'Publish results'}
          </button>
        )}
        {name === 'certificates' && (
          <>
            <button className="btn small" onClick={() => act(epath + 'generate')}>
              Generate PDFs
            </button>
            <button className="btn small outline" onClick={() => act('certificates/all/publish')}>
              Publish all drafts
            </button>
            <a className="link" href={base + '/admin/certificates/export'}>
              Download ZIP
            </a>
          </>
        )}
        {name === 'monitoring' && <Fullscreen />}
      </div>
      <div className="filters row flex-wrap mb-4">
        <input
          placeholder="Search records"
          aria-label="Search"
          value={query.search || ''}
          onChange={(e) => update('search', e.target.value)}
        />
        {Object.entries(filters).map(([k, values]) => (
          <select
            key={k}
            value={query[k] || ''}
            aria-label={k}
            onChange={(e) => update(k, e.target.value)}
          >
            <option value="">All • {k}</option>
            {values.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ))}
      </div>
      {err ||
        (!data ? (
          <Loading />
        ) : !data.rows.length ? (
          <Empty>No matching records</Empty>
        ) : (
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Actions</th>
                  {columns.split(' ').map((k) => (
                    <th key={k}>
                      <button
                        onClick={() =>
                          filter({
                            ...query,
                            page: 1,
                            sort: k,
                            desc: k === query.sort ? !query.desc : false,
                          })
                        }
                      >
                        {words(k)} {query.sort === k ? (query.desc ? '↓' : '↑') : ''}
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => (
                  <tr key={r._id}>
                    <td>{controls(r)}</td>
                    {columns.split(' ').map((k) => (
                      <td key={k}>
                        <Value {...{ row: r, k, now }} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
      {data?.total > 30 && (
        <div className="row mt-4">
          <button
            className="link"
            disabled={query.page === 1}
            onClick={() => filter(q => ({ ...q, page: q.page - 1 }))}
          >
            Previous
          </button>{' '}
          {query.page}{' '}
          <button
            className="link"
            disabled={query.page * 30 >= data.total}
            onClick={() => filter(q => ({ ...q, page: q.page + 1 }))}
          >
            Next
          </button>
        </div>
      )}
      {item && (
        <Editor
          item={item}
          name={name}
          close={() => edit(null)}
          reload={() => {
            load()
            store.getState().update()
          }}
        />
      )}
      {info && (
        <Modal title={info.fullName || info.name} close={() => detail(null)}>
          {name === 'students' ? <StudentDetails id={info._id} /> : <p>{info.message}</p>}
        </Modal>
      )}
    </div>
  )
}
function CompetitionManager() {
  const { site } = store()
  const [editor, setEditor] = useState(null)
  const [starting, setStarting] = useState(null)
  const [busy, setBusy] = useState(false)
  const visible = site.competitions.filter(c => !c.archived)
  const isOpen = site.open
  async function mutate(path, method, data, message) {
    if (busy) return
    setBusy(true)
    try {
      await http.request({ url: '/admin/competitions' + path, method, data })
      await store.getState().update()
      toast.success(message)
      setEditor(null)
      setStarting(null)
    } catch (e) {
      warn(e)
    } finally {
      setBusy(false)
    }
  }
  function save(e) {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(e.currentTarget))
    mutate(editor._id ? '/' + editor._id : '', editor._id ? 'patch' : 'post', data,
      editor._id ? 'Competition updated' : 'Competition created')
  }
  function start(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    mutate('/' + starting._id + '/start', 'post', {
      name: form.get('name'), end: new Date(form.get('end') + ':00+05:30').toISOString(),
    }, 'New event started')
  }
  return (
    <div className="competition-manager stack">
      <div className="card competition-toolbar">
        <div>
          <small>Current event</small>
          <h2>{site.event.name} {site.event.year}</h2>
          <span className={'competition-status ' + (isOpen ? 'live' : 'paused')}>{isOpen ? 'Event open' : 'Event not open'}</span>
          <p>{isOpen ? 'Start or pause individual competitions.' : 'Start a competition to create a fresh event without changing past results.'}</p>
        </div>
        <div className="row flex-wrap">
          <Link to="/admin/events" className="btn outline"><CalendarDays size={17} /> Events & history</Link>
          <button className="btn" disabled={busy} onClick={() => setEditor({})}><Plus size={18} /> New competition</button>
        </div>
      </div>
      <div className="competition-grid">
        {visible.map(c => {
          const running = isOpen && c.enabled
          const template = c.template || c._id
          const Icon = template === 'networking' ? Network : Cpu
          const levels = site.levels.filter(l => l.competitionId === c._id)
          const games = site.games.filter(g => levels.some(l => l._id === g.levelId))
          return <article className="card competition-card" key={c._id}>
            <div className="row spread">
              <span className="competition-symbol"><Icon size={23} /></span>
              <span className={'competition-status ' + (running ? 'live' : 'paused')}>{running ? 'Running' : 'Stopped'}</span>
            </div>
            <small>{template === 'networking' ? 'Networking' : 'Hardware'} template</small>
            <h3>{c.name}</h3>
            <p>{c.tagline}</p>
            <div className="competition-counts"><span><b>{levels.length}</b> Levels</span><span><b>{games.length}</b> Games</span><span><b>{games.reduce((n,g) => n + g.marks, 0)}</b> Marks</span></div>
            <div className="row flex-wrap">
              <button className={'btn small ' + (running ? 'outline' : '')} disabled={busy}
                onClick={() => running
                  ? (confirm('Stop new enrollments and level starts for ' + c.name + '? Active levels can finish.') && mutate('/' + c._id + '/stop', 'post', {}, 'Competition stopped'))
                  : isOpen
                    ? mutate('/' + c._id + '/start', 'post', {}, 'Competition started')
                    : setStarting(c)}>
                {running ? <Pause size={16} /> : <Play size={16} />}{running ? 'Stop' : 'Start'}
              </button>
              <button className="btn small outline" disabled={busy} onClick={() => setEditor(c)}><SquarePen size={16} /> Edit</button>
              <button className="student-delete" disabled={busy || running}
                onClick={() => {
                  if (confirm('Delete ' + c.name + ' from the competition list? Old results and certificates will be retained.')) {
                    mutate('/' + c._id, 'delete', undefined, 'Competition removed')
                  }
                }}><Trash2 size={16} /> Delete</button>
            </div>
          </article>
        })}
        {!visible.length && <Empty>No competitions. Create one to get started.</Empty>}
      </div>
      {editor && <Modal title={editor._id ? 'Edit competition' : 'Create competition'} close={() => !busy && setEditor(null)}>
        <form className="stack" onSubmit={save}>
          <label>Competition name<input name="name" required maxLength={100} defaultValue={editor.name} /></label>
          <label>Tagline<input name="tagline" required maxLength={160} defaultValue={editor.tagline} /></label>
          <label>Description<textarea name="description" required maxLength={600} rows="4" defaultValue={editor.description} /></label>
          {!editor._id && <label>Game template<select name="template" required><option value="hardware">Hardware Heroes (3 levels)</option><option value="networking">Network Warriors (3 levels)</option></select><small>Copies existing games, marks and level timers. Starts in stopped mode.</small></label>}
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : editor._id ? 'Save changes' : 'Create competition'}</button>
        </form>
      </Modal>}
      {starting && <Modal title={'Start ' + starting.name} close={() => !busy && setStarting(null)}>
        <form className="stack" onSubmit={start}>
          <p>The current event is not open. Create a new event and start this competition. Other competitions will stay stopped until you start them; earlier records remain available under Events & history.</p>
          <label>New event name<input name="name" required maxLength={100} defaultValue={starting.name} /></label>
          <label>Event end (IST)<input name="end" type="datetime-local" required min={new Date(Date.now()+19800000).toISOString().slice(0,16)} /></label>
          <button className="btn" disabled={busy}><Play size={17} />{busy ? 'Starting…' : 'Create event & start'}</button>
        </form>
      </Modal>}
    </div>
  )
}
export default function Admin() {
  const { section } = useParams()
  const name = Object.hasOwn(pages, section) ? section : 'dashboard'
  return (
    <Panel links={links} title={pages[name][0]} admin>
      {name === 'dashboard' ? (
        <Summary />
      ) : name === 'competitions' ? (
        <CompetitionManager />
      ) : name === 'merit' ? (
        <Merit />
      ) : name === 'leaderboard' ? (
        <Board />
      ) : name === 'reports' ? (
        <div className="stack">
          {actions.map((n) => (
            <a key={n} href={download(n)} className="card row">
              <Download />
              {pages[n][0]} • Excel
            </a>
          ))}
        </div>
      ) : (
        <><Table name={name} key={name} />{name==="settings"&&<div className="admin-shortcuts">{["courses","batches","questions","scenarios","announcements","enquiries","audit-logs"].map(p=><Link key={p} className="card" to={"/admin/"+p}>{pages[p][0]}</Link>)}</div>}</>
      )}
    </Panel>
  )
}
