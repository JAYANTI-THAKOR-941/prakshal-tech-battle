import { windowsSettings } from './windows-settings.js'
import { diskChallenge } from './disk.js'

export function serviceLab(view, shuffle) {
  return view.id === 'h8' ? windowsSettings(view, shuffle) : diskChallenge(view, shuffle)
}
