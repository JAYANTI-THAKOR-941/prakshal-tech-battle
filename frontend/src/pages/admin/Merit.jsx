import { useState } from 'react'
import { Check, LockKeyhole, RefreshCw } from 'lucide-react'
import toast from 'react-hot-toast'
import { duration, http, store, useData, warn } from '../../api'
import { Loading } from '../../components/common/UI'
import './merit.css'

export default function Merit() {
  const competitions = store(s => s.site.competitions)
  const [query, set] = useState({ track: 'hardware', level: 2, filter: '', search: '', page: 1 })
  const [busy, saving] = useState(null)
  const { track, level, filter, search, page } = query
  const [data, refresh, error] = useData('/admin/merit?' + new URLSearchParams(query), true)
  const update = patch => {
    if (!busy) set(q => ({ ...q, page: 1, ...patch }))
  }

  async function toggle(row) {
    if (row.selected && !window.confirm('Revoke Level ' + level + ' access for ' + row.name + '?')) return
    saving(row.id)
    try {
      await http.post('/admin/merit/' + row.id, { track, level, selected: !row.selected })
      toast.success(row.name + (row.selected ? ' · Access revoked' : ' · Selected for Level ' + level))
      if (['selected', 'pending'].includes(filter) && data.rows.length === 1 && page > 1)
        set(q => ({ ...q, page: page - 1 }))
    } catch (e) {
      warn(e)
    } finally {
      saving(null)
      refresh()
    }
  }

  return <div className="merit stack">
    <section className="merit-banner">
      <div>
        <small>{data?.event || 'Active event'}</small>
        <h3>Level {level} selection</h3>
        <p>{level === 2 ? 'Select any student who completed Level 1, including rejected students. Their original marks remain unchanged.' : 'Select students who passed Level 2 to unlock Level 3.'}</p>
      </div>
      <div className="merit-count" aria-live="polite">
        <strong>{data ? data.selected + ' / ' + data.qualified : '…'}</strong>
        <span>Students granted access</span>
      </div>
    </section>
    <section className="management card stack">
      <fieldset className="merit-controls" disabled={!!busy}>
        <label>Competition
          <select value={track} onChange={e => update({ track: e.target.value, search: '', filter: '' })}>
            {competitions.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </label>
        <label>Grant access to
          <select value={level} onChange={e => update({ level: Number(e.target.value), search: '', filter: '' })}>
            <option value="2">Level 2</option><option value="3">Level 3</option>
          </select>
        </label>
        <label>Selection
          <select value={filter} onChange={e => update({ filter: e.target.value })}>
            <option value="">All eligible students</option><option value="pending">Not selected</option><option value="selected">Selected</option>
            {level === 2 && <option value="rejected">Rejected in Level 1</option>}
          </select>
        </label>
        <label>Find a student
          <input type="search" placeholder="Name, roll no. or batch" value={search} onChange={e => update({ search: e.target.value })} />
        </label>
        <button className="btn small outline" onClick={refresh}><RefreshCw size={16} /> Refresh</button>
      </fieldset>
      <p>Ranked by Level {level - 1} marks, then fastest time. {data?.frozen ? 'Selections are closed.' : 'You can revoke access until the student starts.'}</p>
      {error ? <p role="alert">{error}</p> : !data ? <Loading /> :
        !data.rows.length ? <p className="merit-empty">{data.qualified ? 'No matching students on this page.' : 'Students will appear here after ' + (level === 2 ? 'completing' : 'passing') + ' Level ' + (level - 1) + '.'}</p> :
        <div className="scroll">
          <table>
            <thead><tr><th>Rank</th><th>Student</th><th>Batch</th><th>Marks</th><th>Time</th><th>Level {level - 1} result</th><th>Access</th><th>Action</th></tr></thead>
            <tbody>{data.rows.map(r => <tr key={r.id}>
              <td data-label="Rank"><strong>#{r.rank}</strong></td>
              <td data-label="Student"><strong>{r.name}</strong><br />{r.roll}</td>
              <td data-label="Batch">{r.batch || '—'}</td><td data-label="Marks">{r.score}</td>
              <td data-label="Time">{duration(r.time)}.{String(r.time % 1000).padStart(3, '0')}</td>
              <td data-label={'Level ' + (level - 1) + ' result'}>{r.previousStatus === 'failed' ? <strong style={{ color: '#b91c1c' }}>Rejected</strong> : <span className="yes">Passed</span>}</td>
              <td data-label="Access">{r.started ? 'Started' : r.selected ? <span className="yes">Selected</span> : data.frozen ? 'Not selected' : 'Pending'}</td>
              <td data-label="Action">{r.started || data.frozen ? <LockKeyhole size={16} aria-label="Locked" /> :
                <button className={r.selected ? 'link' : 'btn small'} disabled={!!busy} onClick={() => toggle(r)}>
                  {busy === r.id ? 'Saving…' : r.selected ? 'Revoke' : <><Check size={15} /> Allow next level</>}
                </button>}</td>
            </tr>)}</tbody>
          </table>
        </div>}
      {data && (data.total > 30 || page > 1) && <div className="row spread">
        <button className="link" disabled={page === 1} onClick={() => update({ page: page - 1 })}>Previous</button>
        Page {page} · {data.total} students
        <button className="link" disabled={page * 30 >= data.total} onClick={() => update({ page: page + 1 })}>Next</button>
      </div>}
    </section>
  </div>
}
