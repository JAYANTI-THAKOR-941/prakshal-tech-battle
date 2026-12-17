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
const installs = [
  ['Job preparation', 'The customer has confirmed Windows 11 Pro, approved a clean installation on an empty 256 GB SSD, and needs English (US) keyboard and India region. The existing 1 TB data drive must not be changed.', [
    ['Before installation', 'Verify backup and permission', 'Delete the data drive', 'Skip backup verification'],
    ['Installation media', 'Approved Windows 11 USB media', 'Unknown third-party ISO', 'Printer driver CD'],
    ['Firmware requirement', 'UEFI, TPM 2.0 and Secure Boot capable', 'Legacy BIOS only', 'Disable all firmware security'],
  ]],
  ['Boot & language', 'The approved USB installer is connected. The boot menu shows UEFI USB, internal SSD and network boot. Choose the requested language and keyboard.', [
    ['Boot entry', 'UEFI USB installer', 'Existing internal SSD', 'Network PXE'],
    ['Language', 'English (United States)', 'French', 'Japanese'],
    ['Keyboard layout', 'US', 'French AZERTY', 'German QWERTZ'],
  ]],
  ['Install destination', 'Inventory: Disk 0 is the approved empty 256 GB SSD; Disk 1 is the customer’s existing 1 TB data drive. Select the requested edition and install type without touching disk 1.', [
    ['Edition', 'Windows 11 Pro', 'Windows 11 Home', 'Windows 11 Enterprise'],
    ['Install type', 'Custom clean installation', 'Upgrade existing Windows', 'Repair only'],
    ['Destination', 'Disk 0 • 256 GB unallocated space', 'Disk 1 • 1 TB customer data', 'Delete every partition'],
  ]],
  ['First startup', 'Setup has copied the files to Disk 0 and restarted. Finish the approved initial configuration, rather than starting setup from USB again.', [
    ['Startup device', 'Windows Boot Manager on Disk 0', 'Boot USB installer again', 'Network PXE'],
    ['Region', 'India', 'United States', 'United Kingdom'],
    ['Time zone', 'India Standard Time', 'Pacific Time', 'GMT'],
  ]],
  ['Handover', 'The Windows desktop loads. Perform the required post-install checks before returning the PC. This simulator never changes the actual computer.', [
    ['Drivers', 'Install approved missing device drivers', 'Disable every device', 'Install unrelated random drivers'],
    ['Updates', 'Check Windows Update and restart if required', 'Disable updates permanently', 'Delete system files'],
    ['Final verification', 'Check Device Manager and test devices and data access', 'Only change the wallpaper', 'Format the customer data drive'],
  ]],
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
  } else {
    const isWindows = id === 'h8'
    view.activity = isWindows ? 'windows-install' : 'device-manager'
    const cases = isWindows ? installs : shuffle(drivers)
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
