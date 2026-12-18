const modifiers = ['Ctrl', 'Win', 'Alt', 'Shift']
export const keysOf = answer => typeof answer === 'string' && answer ? answer.split('+') : []

export function toggleKey(answer, key) {
  const keys = keysOf(answer)
  if (keys.includes(key)) return keys.filter(item => item !== key).join('+')
  const held = modifiers.filter(item => keys.includes(item) || item === key)
  const action = modifiers.includes(key) ? keys.find(item => !modifiers.includes(item)) : key
  return [...held, action].filter(Boolean).join('+')
}

export function complete(answer) {
  const keys = keysOf(answer)
  return keys.some(k => modifiers.includes(k)) && keys.some(k => !modifiers.includes(k))
}
