import { windowsSettings } from './windows-settings.js'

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
  if (view.id === 'h8') return windowsSettings(view, shuffle)
  const key = {}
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
  view.count = Object.keys(key).length
  return { view, key }
}
