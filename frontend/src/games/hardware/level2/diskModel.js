export const actions = {
  create: 'New Simple Volume', shrink: 'Shrink Volume', extend: 'Extend Volume',
  format: 'Format', letter: 'Change Letter', delete: 'Delete Volume',
}
export function available(parts, i) {
  const part = parts[i]
  if (!part || part.letter === 'C') return []
  if (!part.letter) return ['create']
  const ops = []
  if (part.fs === 'NTFS') {
    if (part.size > part.used + 1) ops.push('shrink')
    if (parts[i+1] && !parts[i+1].letter) ops.push('extend')
  }
  return [...ops, 'format', 'letter', 'delete']
}
export function limit(parts, i, op) {
  if (op === 'extend') return parts[i+1]?.size
  if (op === 'shrink') return parts[i].size - Math.max(1, parts[i].used)
  return parts[i].size
}
export const letters = parts => [...'DEFGHIJKLMNOPQRSTUVWXYZ'].filter(l => !parts.some(p => p.letter === l))

// Pure array operations only. Never use host file or disk APIs.
export function simulate(parts, command) {
  const { target: i, op, size, letter, fs, mode } = command
  if (!available(parts, i).includes(op)) return { error: 'Select an available operation.' }
  const next = parts.slice()
  const part = parts[i]
  if (['create','shrink','extend'].includes(op)) {
    const max = limit(parts, i, op)
    if (!Number.isInteger(size) || size < 1 || size > max) return { error: 'Enter a whole number from 1 to ' + max + ' GB.' }
  }
  if (['create','letter'].includes(op) && !letters(parts).includes(letter))
    return { error: 'Choose an unused drive letter.' }
  if (['create','format'].includes(op)) {
    if (!['FAT32','NTFS'].includes(fs)) return { error: 'Choose a file system.' }
    if (fs === 'FAT32' && (op === 'create' ? size : part.size) > 32)
      return { error: 'This lab limits FAT32 formatting to 32 GB. Select NTFS or a smaller volume.' }
  }
  if (op === 'create') {
    next[i] = { size, letter, name: 'New Volume', fs, used: 0 }
    if (size < part.size) next.splice(i + 1, 0, { size: part.size - size })
  } else if (op === 'extend') {
    next[i] = { ...part, size: part.size + size }
    const left = parts[i + 1].size - size
    if (left) next[i + 1] = { size: left }
    else next.splice(i + 1, 1)
  } else if (op === 'shrink') {
    next[i] = { ...part, size: part.size - size }
    next.splice(i + 1, 0, { size })
  } else if (op === 'delete') next[i] = { size: part.size }
  else if (op === 'format') {
    if (!['Quick','Full'].includes(mode)) return { error: 'Choose a format type.' }
    next[i] = { ...part, fs, used: 0 }
  } else if (op === 'letter') next[i] = { ...part, letter }
  const merged = []
  for (const p of next) {
    if (!p.letter && merged.length && !merged.at(-1).letter) merged.at(-1).size += p.size
    else merged.push({ ...p })
  }
  return { parts: merged }
}
export function replay(initial, log) {
  return log.reduce((parts, step) => simulate(parts, step).parts || parts, initial)
}
