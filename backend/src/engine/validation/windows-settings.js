const percent = Array.from({ length: 11 }, (_, n) => n * 10 + '%')
const timeout = ['1 minute', '5 minutes', '10 minutes', '15 minutes', '30 minutes', 'Never']
const tasks = [
  {
    page: 'display', title: 'Display',
    fields: [
      ['Display resolution', ['1280 × 720', '1600 × 900', '1920 × 1080', '2560 × 1440']],
      ['Scale', ['100%', '125%', '150%', '175%'], 'buttons'],
      ['Night light', ['Off', 'On'], 'buttons'],
    ],
    jobs: [
      ['Presentation PC', 'Use Full HD for the projector. Enlarge text and apps to 125% and keep colours accurate by turning off Night light.', '1920 × 1080', '125%', 'Off'],
      ['Evening lab', 'Set the monitor to 1600 × 900. Make text 50% larger than normal and turn on Night light.', '1600 × 900', '150%', 'On'],
    ],
  },
  {
    page: 'sound', title: 'Sound',
    fields: [
      ['Output device', ['Speakers', 'Headphones', 'HDMI monitor']],
      ['Master volume', percent, 'range'],
      ['Input device', ['Built-in microphone', 'Headset microphone', 'USB microphone']],
    ],
    jobs: [
      ['Online viva', 'Keep audio private with headphones at 40% volume. Use the microphone on the headset.', 'Headphones', '40%', 'Headset microphone'],
      ['Classroom demo', 'Play audio through the speakers at 70%. Record the instructor with the USB microphone.', 'Speakers', '70%', 'USB microphone'],
    ],
  },
  {
    page: 'power', title: 'Power & sleep',
    fields: [
      ['Turn off screen on battery', timeout],
      ['Put PC to sleep on battery', timeout],
      ['Put PC to sleep when plugged in', timeout],
    ],
    jobs: [
      ['Battery saver', 'On battery, turn off the display after 5 minutes and sleep after 15. When plugged in, keep the PC awake indefinitely.', '5 minutes', '15 minutes', 'Never'],
      ['Shared laptop', 'On battery, turn off the screen after 1 minute and sleep after 10. On mains power, sleep after half an hour.', '1 minute', '10 minutes', '30 minutes'],
    ],
  },
  {
    page: 'mouse', title: 'Mouse',
    fields: [
      ['Primary mouse button', ['Left', 'Right'], 'buttons'],
      ['Roll the mouse wheel to scroll', ['Multiple lines at a time', 'One screen at a time']],
      ['Scroll inactive windows on hover', ['Off', 'On'], 'buttons'],
    ],
    jobs: [
      ['Left-handed workstation', 'Make the right button the primary click. Scroll several lines per wheel step and allow scrolling over inactive windows.', 'Right', 'Multiple lines at a time', 'On'],
      ['Reading station', 'Use the left button as primary. Scroll a whole screen with each wheel step and disable scrolling over inactive windows.', 'Left', 'One screen at a time', 'Off'],
    ],
  },
  {
    page: 'personal', title: 'Personalization',
    fields: [
      ['Background', ['Peaks', 'Dunes', 'Ocean'], 'pictures'],
      ['Default app mode', ['Light', 'Dark'], 'buttons'],
      ['Accent colour', ['Blue', 'Green', 'Violet', 'Orange'], 'colors'],
    ],
    jobs: [
      ['Design studio', 'Choose the mountain wallpaper, use dark mode for apps and set the accent colour to violet.', 'Peaks', 'Dark', 'Violet'],
      ['Reception desktop', 'Choose the ocean wallpaper, use light mode for apps and set the accent colour to green.', 'Ocean', 'Light', 'Green'],
    ],
  },
]

export function windowsSettings(view, shuffle) {
  const key = {}
  const cases = tasks.map(({ page, title, fields, jobs }, i) => {
    const [job, brief, ...answers] = shuffle(jobs)[0]
    const offset = i * 3
    answers.forEach((value, j) => { key[offset + j] = value })
    return { page, title, job, brief, fields, offset, length: fields.length }
  })
  return { view: { ...view, activity: 'windows-settings', cases, count: Object.keys(key).length }, key }
}
