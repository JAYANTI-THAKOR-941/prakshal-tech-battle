import { useState } from 'react'
import { motion } from 'framer-motion'
import { Trophy } from 'lucide-react'
import { Empty, Loading, Fullscreen } from '../common/UI'
import { store, useData, duration } from '../../api'
export function Board({ official = false, compact = false, initial = 'networking' }) {
  const [id, set] = useState(initial),
    [search, filter] = useState(''),
    [page, change] = useState(1)
  const { competitions } = store((s) => s.site),
    user = store((s) => s.user)
  const [mine] = useData(user?.role === 'student' ? '/attempts/current' : null)
  const [data, , error] = useData(
    '/' +
      (official ? 'winners/' : 'leaderboard/') +
      id +
      '?limit=' +
      (compact ? 5 : 50) +
      '&search=' +
      encodeURIComponent(search) +
      '&page=' +
      page,
    true,
  )
  const rows = data?.rows || []
  const name = competitions.find((c) => c._id === id)?.name
  return (
    <div className="board card">
      <div className="row spread flex-wrap mb-5">
        <div className="tabs">
          {competitions.map((c) => (
            <button
              key={c._id}
              className={id === c._id ? 'active' : ''}
              onClick={() => {
                set(c._id)
                change(1)
              }}
            >
              {c.name}
            </button>
          ))}
        </div>
        {!compact && (
          <div className="row">
            <input
              aria-label="Search"
              placeholder="Search participants"
              value={search}
              onChange={(e) => {
                filter(e.target.value)
                change(1)
              }}
            />
            <Fullscreen />
          </div>
        )}
      </div>
      {error ||
        (!data ? (
          <Loading />
        ) : !rows.length ? (
          <Empty>
            {search
              ? 'No matching participants.'
              : official
                ? 'Published winners will appear here.'
                : 'The first official attempt will open this leaderboard.'}
          </Empty>
        ) : (
          <>
            {!compact && !search && page === 1 && (
              <div className="podium">
                {rows
                  .filter((r) => r.rank <= 3)
                  .slice(0, 3)
                  .map((r) => (
                    <div key={r.id}>
                      <Trophy color={['', '#cc8a08', '#8994a8', '#bd6d31'][r.rank]} size={34} />
                      <h4>
                        #{r.rank} {r.name}
                      </h4>
                      <p>{r.totalScore} marks</p>
                    </div>
                  ))}
              </div>
            )}
            <p className="mb-4">{official ? "Official published rankings" : "Ranked by highest marks first; fastest time breaks ties."}</p><div className="scroll">
              <table>
                <thead>
                  <tr>
                    {['Rank', 'Participant', 'Competition', 'Level', 'Marks', 'Time', 'Status'].map(
                      (n) => (
                        <th key={n}>{n}</th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <motion.tr layout key={r.id} className={mine?._id === r.id ? 'mine' : ''}>
                      <td>#{r.rank}</td>
                      <td>
                        <strong>{r.name}</strong>
                      </td>
                      <td>{name}</td>
                      <td>{r.level}</td>
                      <td>{r.totalScore}</td>
                      <td>{duration(r.totalTime)}</td>
                      <td>
                        {official
                          ? r.award || [
                              '',
                              'Ultimate ' + (id === 'networking' ? 'Network' : id === 'hardware' ? 'Hardware' : 'Competition') + ' Champion',
                              (id === 'networking' ? 'Network' : id === 'hardware' ? 'Hardware' : 'Competition') + ' Expert',
                              (id === 'networking' ? 'Network' : id === 'hardware' ? 'Hardware' : 'Competition') + ' Star',
                            ][r.rank] || 'Winner'
                          : r.status}
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!compact && data.total > 50 && (
              <div className="row">
                <button disabled={page === 1} onClick={() => change(page - 1)}>
                  Previous
                </button>
                {page}
                <button disabled={page * 50 >= data.total} onClick={() => change(page + 1)}>
                  Next
                </button>
              </div>
            )}
          </>
        ))}
    </div>
  )
}
