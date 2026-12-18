// Only the server knows which task goes with each card.
const tasks = [
  ['Open Task Manager', 'A program has stopped responding. Open Task Manager directly to inspect it.', 'Ctrl+Shift+Esc'],
  ['Open File Explorer', 'Find a driver installer saved in the Downloads folder.', 'Win+E'],
  ['Open the Run dialog', 'You need the small Run window to launch a Windows utility by name.', 'Win+R'],
  ['Lock the computer', 'Step away from the lab PC without signing out or closing any apps.', 'Win+L'],
  ['Open Windows Settings', 'Go straight to Settings to check the PC configuration.', 'Win+I'],
  ['Show the desktop', 'Temporarily hide all open windows. The same shortcut should bring them back.', 'Win+D'],
  ['Open the Quick Link menu', 'Open the menu you get by right-clicking Start to reach Device Manager.', 'Win+X'],
  ['Open clipboard history', 'Choose an earlier copied item. Clipboard history is already enabled.', 'Win+V'],
  ['Capture part of the screen', 'Start a screen snip so you can select just the error message.', 'Win+Shift+S'],
  ['View system information', 'Open the Windows About page to check the processor and installed RAM.', 'Win+Pause'],
  ['Open Windows Search', 'Bring up the search panel to find an installed app.', 'Win+S'],
  ['Open Task View', 'View open windows and virtual desktops together.', 'Win+Tab'],
  ['Switch between apps', 'Use the app switcher to move from the current window to another one.', 'Alt+Tab'],
  ['Open Ease of Access', 'Go directly to the accessibility settings to help a student adjust the display.', 'Win+U'],
  ['Choose a projection mode', 'A projector is connected. Open the panel with Duplicate and Extend options.', 'Win+P'],
]

export const shortcutInstructions = 'Match each task to a shortcut. Use every card once per round. Select a matched task to change or swap its card.'

// Older saved attempts have prompts and a key but no cards. Keep their prompt order.
export function shortcutView(view, key, mix = cards => cards.sort()) {
  if (view.rounds) return view
  const rounds = []
  for (let start = 0; start < view.count; start += 5) {
    const cards = view.prompts.slice(start, start + 5).map((_, i) => key[start + i])
    rounds.push(mix(cards))
  }
  return { ...view, instructions: shortcutInstructions, rounds }
}

export function shortcutChallenge(view, shuffle) {
  const key = {}
  const prompts = shuffle(tasks).map(([title, brief, answer], index) => {
    key[index] = answer
    return { title, brief }
  })
  const challenge = { ...view, activity: 'windows-shortcuts', prompts, count: prompts.length }
  return { view: shortcutView(challenge, key, shuffle), key }
}
