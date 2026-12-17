// These virtual service tasks use server-only answers. The client gets shuffled
// choices and visible work orders, never the answer key.
const maintenance = [
  {
    title: 'Dusty desktop service',
    brief: 'The desktop is shut down but still connected to mains power. The customer wants a safe internal dust-cleaning service, not a component replacement.',
    steps: [
      'Unplug mains power and disconnect peripherals',
      'Prepare an ESD-safe work area and open the case',
      'Hold fan blades still and remove dust with dry air',
      'Inspect connectors, refit the case and reconnect cables',
      'Start the system and check fan operation',
    ],
  },
  {
    title: 'CPU cooler service',
    brief: 'The desktop is overheating. Inspection found old thermal paste under the CPU cooler. The PC is still running; plan the complete cooler service.',
    steps: [
      'Shut down, unplug power and use ESD precautions',
      'Disconnect the fan lead and remove the cooler',
      'Clean old paste from the CPU and cooler contact surfaces',
      'Apply fresh paste, mount the cooler and reconnect the fan',
      'Close the case, boot and monitor CPU temperature',
    ],
  },
  {
    title: 'Replace a noisy case fan',
    brief: 'A confirmed noisy rear exhaust fan needs replacement with a suitable spare. The PC is currently running. Keep the airflow direction correct.',
    steps: [
      'Shut down, unplug power and use ESD precautions',
      'Open the case, unplug the old fan lead and unscrew the fan',
      'Mount the new fan as a rear exhaust',
      'Connect the new fan to its header and close the case',
      'Reconnect power, boot and verify airflow and noise',
    ],
  },
]
// A shared, simulated category view, not the live Windows settings UI.
const panel = [
  ['System and Security', [
    ['Security and Maintenance', ['Review security messages', 'Review maintenance messages']],
    ['System', ['View computer information', 'View Windows activation status']],
  ]],
  ['Network and Internet', [
    ['Network and Sharing Center', ['View active networks', 'View network status']],
    ['Internet Options', ['View connection settings', 'View browsing history settings']],
  ]],
  ['Hardware and Sound', [
    ['Mouse', ['Set double-click speed to Slow', 'Set double-click speed to Fast', 'Switch primary mouse button']],
    ['Sound', ['Set Speakers as default playback device', 'Set Headphones as default playback device', 'View recording devices']],
  ]],
  ['Programs', [
    ['Programs and Features', ['Uninstall Demo Media Player', 'Repair Demo Media Player', 'View installed updates']],
    ['Default Programs', ['View default apps', 'View file type associations']],
  ]],
  ['User Accounts', [
    ['User Accounts', ['Set Lab Student to Standard user', 'Set Lab Student to Administrator', 'Change account picture']],
    ['Credential Manager', ['View Windows credentials', 'View web credential entries']],
  ]],
  ['Appearance and Personalization', [
    ['File Explorer Options', ['Show file name extensions', 'Hide file name extensions', 'Show hidden files']],
    ['Fonts', ['View installed fonts', 'View font settings']],
  ]],
  ['Clock and Region', [
    ['Date and Time', ['Set time zone to (UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi', 'Set time zone to (UTC+00:00) London', 'Set time zone to (UTC-08:00) Pacific Time']],
    ['Region', ['Set regional format to English (India)', 'Set regional format to English (United States)', 'Set regional format to English (United Kingdom)']],
  ]],
  ['Ease of Access', [
    ['Ease of Access Center', ['Turn on Magnifier', 'Turn on On-Screen Keyboard', 'View accessibility settings']],
  ]],
]
const panelJobs = [
  ['Set the correct time zone', 'This training PC is in Gandhinagar, India. The clock currently uses a foreign time zone. Set its time zone to India Standard Time.', 'Clock and Region', 'Date and Time', 'Set time zone to (UTC+05:30) Chennai, Kolkata, Mumbai, New Delhi'],
  ['Adjust mouse speed', 'The lab student finds it difficult to double-click quickly. Keep the primary button unchanged and make double-clicking easier by selecting Slow.', 'Hardware and Sound', 'Mouse', 'Set double-click speed to Slow'],
  ['Remove an unused application', 'The lab administrator approved removal of Demo Media Player. Remove only this application from the virtual PC rather than repairing it.', 'Programs', 'Programs and Features', 'Uninstall Demo Media Player'],
  ['Show filename extensions', 'Files must visibly show their extensions, such as .txt and .pdf, so students can identify the actual file type. Keep existing hidden-file settings.', 'Appearance and Personalization', 'File Explorer Options', 'Show file name extensions'],
  ['Set a student account type', 'The lab administrator has approved changing the separate Lab Student account to a non-administrator. The current administrator account must remain unchanged.', 'User Accounts', 'User Accounts', 'Set Lab Student to Standard user'],
]
const drivers = [
  ['Audio missing', 'The speakers are connected and powered. The playback device has no driver installed (report code 28).', [
    ['Affected device', 'High Definition Audio', 'USB keyboard', 'Display adapter'],
    ['Repair action', 'Install the approved audio driver', 'Disable the audio device', 'Change the screen refresh rate'],
    ['Expected device status', 'Device working properly', 'Driver not installed', 'Device disabled'],
    ['Functional test', 'Play a test sound', 'Print a document', 'Check webcam video'],
  ]],
  ['Webcam disabled', 'A separate USB webcam is detected but disabled in the virtual hardware report (code 22). Privacy permission is already allowed.', [
    ['Affected device', 'USB webcam', 'Bluetooth radio', 'Audio output'],
    ['Repair action', 'Enable the webcam device', 'Uninstall the display driver', 'Change speaker volume'],
    ['Expected device status', 'Device working properly', 'Device disabled', 'Driver not installed'],
    ['Functional test', 'Open the camera preview', 'Print a test page', 'Play a sound'],
  ]],
  ['Display problem after driver update', 'The monitor worked before a graphics driver update. The report shows the previous approved graphics driver is available for rollback.', [
    ['Affected device', 'Display adapter', 'Network adapter', 'USB mouse'],
    ['Repair action', 'Roll back the graphics driver', 'Disable the storage controller', 'Install a printer driver'],
    ['Expected device status', 'Device working properly', 'Device disabled', 'Driver error persists'],
    ['Functional test', 'Verify native resolution and display output', 'Record microphone audio', 'Print a document'],
  ]],
  ['New printer not recognized', 'The USB printer is powered and plugged in. The virtual report shows an unknown printer with a missing driver. The approved driver package is available.', [
    ['Affected device', 'USB printer', 'Webcam', 'Sound controller'],
    ['Repair action', 'Install the approved printer driver', 'Disable USB controllers', 'Install a graphics driver'],
    ['Expected device status', 'Device working properly', 'Driver not installed', 'Device disabled'],
    ['Functional test', 'Print a test page', 'Test camera preview', 'Play a test sound'],
  ]],
  ['Bluetooth no longer available', 'The Bluetooth adapter is present and enabled, but its driver failed to start. Vendor instructions require reinstalling the approved driver; the matching package is available.', [
    ['Affected device', 'Bluetooth adapter', 'Monitor', 'Storage controller'],
    ['Repair action', 'Reinstall the approved Bluetooth driver', 'Change keyboard layout', 'Disable the Bluetooth adapter'],
    ['Expected device status', 'Device working properly', 'Device disabled', 'Driver failed to start'],
    ['Functional test', 'Pair a test Bluetooth peripheral', 'Print a test page', 'Check screen resolution'],
  ]],
]
export function serviceLab(view, shuffle) {
  const key = {}
  const id = view.id
  if (id === 'h7') {
    view.activity = 'maintenance'
    view.cases = shuffle(maintenance).map(({ title, brief, steps }, i) => {
      const offset = i * 5
      steps.forEach((step, j) => { key[offset + j] = step })
      return { title, brief, offset, choices: shuffle(steps), length: steps.length }
    })
  } else if (id === 'h8') {
    view.activity = 'control-panel'
    view.panel = panel
    view.cases = shuffle(panelJobs).map(([title, brief, category, applet, action], i) => {
      const offset = i * 3
      key[offset] = category
      key[offset + 1] = applet
      key[offset + 2] = action
      return { title, brief, offset, length: 3 }
    })
  } else {
    view.activity = 'device-manager'
    const cases = shuffle(drivers)
    let offset = 0
    view.cases = cases.map(([title, brief, rows]) => {
      const start = offset
      const fields = rows.map(([label, correct, ...wrong]) => {
        key[offset++] = correct
        return [label, shuffle([correct, ...wrong])]
      })
      return { title, brief, offset: start, fields, length: rows.length }
    })
  }
  view.count = Object.keys(key).length
  return { view, key }
}
