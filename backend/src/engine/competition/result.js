export function recordResult(a, at) {
  a.completedAt = at
  a.result = {
    ...Object.fromEntries(a.progress.levels.map((t) => ['level' + t.number + 'Score', t.score])),
    totalScore: a.progress.totalScore,
    totalTime: a.progress.totalTime,
    qualificationStatus: a.status,
    isWinner: a.status === 'winner',
    isPublished: false,
    completedAt: at,
  }
}

// A passing round may be the student's last round when the event is published.
export function closeSelection(a) {
  const last = a.progress.levels.at(-1)
  const selectedReject = a.status === 'eliminated' && last?.number === 1 &&
    last.status === 'failed' && a.approvedLevel === 2
  if (a.status !== 'qualified' && !selectedReject) return
  a.status = a.approvedLevel === last.number + 1 ? 'did-not-start' : 'not-selected'
  recordResult(a, last.submittedAt)
}
