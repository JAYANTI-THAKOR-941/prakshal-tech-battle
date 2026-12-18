// Each approval belongs to one official enrollment and one upcoming level.
export function canEnter(attempt, number) {
  const levels = attempt.progress.levels
  if (number === 1) return attempt.status === 'ready' && levels.length === 0
  return (number === 2 || number === 3) && attempt.status === 'qualified' &&
    levels.length === number - 1 && levels.at(-1)?.number === number - 1 &&
    levels.at(-1).status === 'qualified' && attempt.approvedLevel === number
}

export function meritRows(attempts, target) {
  const rows = []
  for (const a of attempts) {
    const student = a.studentId
    const previous = a.progress.levels[target - 2]
    if (!student || previous?.number !== target - 1 || previous.status !== 'qualified') continue
    rows.push({
      id: a._id, name: student.fullName, roll: student.rollNumber, batch: student.batch,
      score: previous.score, time: Math.max(0, previous.submittedAt - previous.startedAt),
      started: a.progress.levels.length >= target,
      selected: canEnter(a, target) || (a.status === 'did-not-start' && a.approvedLevel === target),
    })
  }
  rows.sort((a, b) => b.score - a.score || a.time - b.time || a.roll.localeCompare(b.roll))
  rows.forEach((row, i) => {
    const prior = rows[i - 1]
    row.rank = prior && row.score === prior.score && row.time === prior.time ? prior.rank : i + 1
  })
  return rows
}
