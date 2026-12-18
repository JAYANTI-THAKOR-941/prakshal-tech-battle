import { shortcutChallenge } from './shortcuts.js'
import { serviceLab } from './service-labs.js'
import { drawCCNA } from '../../seeds/ccna.js'
import { puzzle } from './puzzles.js'
import { randomInt } from 'node:crypto'
import { hardwareQuiz } from '../../seeds/hardware-quiz.js'
import { hardware, networking } from '../../seeds/curriculum.js'
export function shuffle(a) {
  const out = [...a]
  for (let i = out.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}
const take = (a, n) => shuffle(a).slice(0, n)
const pick = (a) => (a.length ? a[randomInt(a.length)] : undefined)
const range = (n) => Array.from({ length: n }, (_, i) => i)
const wires = [
  'White Green',
  'Green',
  'White Orange',
  'Blue',
  'White Blue',
  'Orange',
  'White Brown',
  'Brown',
]
const b = [2, 5, 0, 3, 4, 1, 6, 7].map((i) => wires[i])
const portNames = [
  'USB Type-A',
  'USB Type-C',
  'HDMI',
  'VGA',
  'DisplayPort',
  'PS/2',
  'Audio Jack',
  'Power Connector',
]
const parts = [
  'CPU Socket',
  'RAM Slots',
  'PCIe Slots',
  'SATA Ports',
  'CMOS Battery',
  'Chipset',
  'M.2 Slot',
  '24-pin ATX Connector',
  'CPU Power Connector',
  'CPU Fan Header',
  'Front Panel Header',
]
const bootFaults = [
  ['Memory LED • open latch', 'Reseat RAM'],
  ['CPU LED • EPS socket empty', 'Connect EPS'],
  ['Storage LED • data lead loose', 'Connect SATA'],
  ['CPU thermal trip • mount uneven', 'Refit cooler'],
  ['Fan tachometer • 0 RPM, plug loose', 'Connect CPU fan'],
  ['No signal • cable in inactive port', 'Move cable to GPU'],
  ['No standby LED • ATX plug loose', 'Seat ATX plug'],
  ['Drive self-test failed', 'Replace drive'],
]
async function loadScenarios(category) {
  const { Scenario } = await import('../../models/index.js')
  return Scenario.find({ category }).lean()
}

export async function generate(game, scenarios = loadScenarios) {
  const id = game._id
  const view = {
    id,
    name: game.name,
    instructions: game.instructions,
    image: game.image,
    variation: pick(game.variations) || '',
  }
  if (id === 'h7') return shortcutChallenge(view, shuffle)
  if (['h8', 'h9'].includes(id)) return serviceLab(view, shuffle)
  let key = {}
  function pairs(rows, limit = rows.length) {
    const selected = take(rows, limit)
    view.items = selected.map((r) => r[0])
    view.choices = shuffle([...new Set(rows.map((r) => r[1]))])
    selected.forEach((r, i) => {
      key[i] = r[1]
    })
  }
  function fields(rows) {
    view.fields = rows.map(([name, correct, ...wrong], i) => {
      key[i] = correct
      return [name, wrong.length ? shuffle([...new Set([correct, ...wrong])]) : null]
    })
  }
  const prefix = '192.168.' + (10 + randomInt(160)) + '.'
  const mask = '255.255.255.0',
    ssid = 'Prakshal-' + randomInt(100, 1000)
  const target = pick(['NVMe SSD', 'USB recovery', 'SATA SSD'])
  switch (id) {
    case 'h1':
    case 'n1':
    case 'n2': {
      const net = id === 'n2'
      const source = net ? range(7).map((i) => i + 10) : range(id === 'h1' ? 10 : 8)
      const ids = take(source, net ? 7 : 8)
      view.pictures = shuffle(ids)
      view.items = take(ids, ids.length).map((num, i) => {
        key[i] = num
        return net ? networking[num - 10][1] : hardware[num][0]
      })
      break
    }
    case 'h2':
    case 'h6': {
      const source = id === 'h2' ? portNames : parts
      view.items = take(source, id === 'h2' ? 8 : 11)
      view.items.forEach((s, i) => (key[i] = source.indexOf(s)))
      break
    }
    case 'n3':
    case 'h3':
      pairs(
        take(
          id === 'n3' ? [...networking.slice(0, 7), ...hardware.slice(0, 4)] : hardware.slice(0, 14),
          10,
        ),
      )
      break
    case 'n4':
      pairs(
        take(
          [
            ['Ethernet', 'RJ45'],
            ['Fiber optic', 'LC duplex'],
            ['Coaxial', 'F-type'],
            ['HDMI', 'HDMI Type A'],
            ['VGA', 'DE-15'],
            ['USB', 'Type-A'],
            ['SATA', '7-pin data'],
            ['Console rollover', 'DB9 serial adapter'],
          ],
          8,
        ),
      )
      break
    case 'h4':
      pairs(
        [
          ['Keyboard', 'Input'],
          ['Mouse', 'Input'],
          ['Scanner', 'Input'],
          ['Speakers', 'Output'],
          ['Monitor', 'Output'],
          ['Printer', 'Output'],
          ['HDD', 'Storage'],
          ['SSD', 'Storage'],
          ['CPU', 'Processing'],
          ['GPU', 'Processing'],
          ['DDR4 RAM', 'Memory'],
          ['SRAM cache', 'Memory'],
        ],
        12,
      )
      break
    case 'n5': {
      const questions = drawCCNA(shuffle)
      fields(questions.map(([, ...row]) => row))
      view.days = questions.map(([day]) => day)
      break
    }
    case 'h5': {
      fields(shuffle(hardwareQuiz))
      break
    }
    case 'n6': {
      const first = pick(['A', 'B']),
        cross = pick([true, false])
      view.ends = [first, cross ? (first === 'A' ? 'B' : 'A') : first]
      view.brief =
        (cross ? 'Legacy crossover' : 'Straight-through') +
        ' • ' +
        view.ends.map((e) => 'T568' + e).join(' → ')
      view.choices = shuffle(wires)
      key = Object.assign(
        {},
        view.ends.flatMap((e) => (e === 'A' ? wires : b)),
        { crimp: true, test: true },
      )
      break
    }
    case 'n7':
    case 'n8':
      return puzzle(view, shuffle)
    case 'n9': {
      view.syntax = pick([true, false])
      const n = randomInt(2, 180)
      pairs(
        view.syntax
          ? [
              [prefix + n, 'Valid'],
              ['256.8.1.' + n, 'Invalid'],
              ['10.0.' + n, 'Invalid'],
              ['172.20.' + n + '.0', 'Valid'],
              ['1.2.3.-1', 'Invalid'],
              ['127.0.0.1', 'Valid'],
            ]
          : [
              ['10.0.0.' + n, 'Private'],
              ['172.31.' + n + '.2', 'Private'],
              ['8.8.4.4', 'Public'],
              ['1.1.1.1', 'Public'],
              ['127.0.1.' + n, 'Loopback'],
              ['169.254.2.' + n, 'Link-local'],
            ],
      )
      break
    }
    case 'n10':
      pairs(
        [
          ['Bluetooth headset', 'PAN'],
          ['Computer lab', 'LAN'],
          ['Home network', 'LAN'],
          ['Single office', 'LAN'],
          ['Small college campus on one local network', 'LAN'],
          ['City-wide network', 'MAN'],
          ['International branches', 'WAN'],
        ],
        6,
      )
      view.wireless = pick([true, false])
      key.medium = view.wireless ? 'WLAN' : 'Wired LAN'
      break
    case 'n11':
      view.prefix = prefix
      view.brief = prefix + '0/24 • Router .1 • Reserved .2 to .9 • DNS 1.1.1.1 then 8.8.8.8'
      fields([
        ['IPv4 address', prefix + '10'],
        ['Subnet mask', mask],
        ['Default gateway', prefix + '1'],
        ['Preferred DNS', '1.1.1.1'],
        ['Alternate DNS', '8.8.8.8'],
      ])
      break
    case 'n12':
      view.prefix = prefix
      view.tasks = take(
        [
          ['Show all adapter details', 'ipconfig /all'],
          ['Ping the gateway', 'ping ' + prefix + '1'],
          ['Resolve lab.test', 'nslookup lab.test'],
          ['Trace the route to lab.test', 'tracert lab.test'],
          ['Show this PC name', 'hostname'],
          ['List physical addresses', 'getmac'],
          ['Show basic IP settings', 'ipconfig'],
        ],
        5,
      )
      view.tasks = view.tasks.map(([label, cmd], i) => {
        key[i] = cmd
        return label
      })
      break
    case 'n13':
    case 'h12':
    case 'h14': {
      const set = await scenarios(id === 'n13' ? 'networking' : 'hardware')
      const selected = take(set, 3)
      view.tickets = selected.map(({ symptom, evidence }) => ({ symptom, evidence }))
      const cols =
        id === 'h14' ? ['tool', 'fault', 'repair'] : id === 'h12' ? ['fault'] : ['fault', 'repair']
      fields(
        selected.flatMap((ticket, i) =>
          cols.map((c) => [
            i + 1 + ' • ' + c,
            ticket[c],
            ...take(
              set.filter((s) => s[c] !== ticket[c]),
              4,
            ).map((s) => s[c]),
          ]),
        ),
      )
      selected.forEach((_, i) => {
        key['inspect' + i] = true
        if (id !== 'h12') key['apply' + i] = true
      })
      break
    }
    case 'n14': {
      const modern = pick([true, false])
      const wifi = [
        ssid,
        'Lab!' + randomInt(10000, 99999),
        modern ? 'WPA3' : 'WPA2',
        'On',
        prefix + '1',
        modern ? '5 GHz' : '2.4 GHz',
        modern ? '36' : '6',
      ]
      view.brief = 'Client profile • ' + wifi.join(' / ') + ' • DHCP on'
      fields([
        ['SSID', wifi[0]],
        ['Wi-Fi password (simulation)', wifi[1]],
        ['Security', wifi[2], 'WPA3', 'WPA2', 'Open'],
        ['DHCP', 'On', 'Off'],
        ['LAN IP', wifi[4]],
        ['Band', wifi[5], '5 GHz', '2.4 GHz'],
        ['Channel', wifi[6], '1', '6', '11', '36'],
      ])
      key.join = true
      break
    }
    case 'n15':
      view.prefix = prefix
      view.brief = prefix + '0/24 • Gateway .1 • Printer .50 • PCs .10 through .99 except .50'
      break
    case 'h10': {
      view.rig = 'intel-ddr5'
      const steps = [
        ['Motherboard', 'Which board fits the Core i5-12400 and DDR5 memory?',
          'Look for both LGA1700 and DDR5. A DDR4 board cannot take DDR5 memory.',
          'B760M · LGA1700 · DDR5', 'B760M · LGA1700 · DDR4', 'B650M · AM5 · DDR5'],
        ['Processor', 'Which Core i5-12400 can run the display without a graphics card?',
          'The F version needs a separate graphics card. Pick the i5 with integrated graphics.',
          'Core i5-12400 · UHD 730', 'Core i5-12400F · No graphics', 'Core i3-12100 · UHD 730'],
        ['Memory', 'Which single stick gives this desktop 8 GB of DDR5 memory?',
          'Choose the full-size DIMM. SO-DIMMs are smaller laptop modules.',
          '8 GB DDR5 DIMM', '8 GB DDR5 SO-DIMM', '8 GB DDR4 DIMM'],
        ['Storage', 'Which drive meets the 512 GB NVMe requirement and fits the M.2 slot?',
          'Check the capacity and the interface. SATA and NVMe are different.',
          '512 GB M.2 NVMe SSD', '256 GB M.2 NVMe SSD', '512 GB SATA 2.5-inch SSD'],
        ['CPU cooler', 'Which cooler mounts directly over the Intel processor?',
          'Match the cooler bracket to LGA1700. Thermal paste is already applied.',
          'LGA1700 CPU cooler', 'AM4 CPU cooler', '120 mm case fan'],
        ['Power supply', 'The brief calls for an ATX unit rated at least 450 W. Which one fits?',
          'Match both ATX and the wattage. The simulator connects board, CPU and fan cables for you.',
          '500 W ATX PSU', '350 W ATX PSU', '500 W SFX PSU'],
      ]
      view.build = steps.map(([title, question, hint, ...options]) => ({
        title, question, hint, options: shuffle(options),
      }))
      key = { ...steps.map(row => row[3]), inspect: true, boot: true }
      break
    }
    case 'h11': {
      const ram = pick(['16 GB', '32 GB']),
        cpu = pick(['Ryzen 5 7600', 'Core i5-12400']),
        temp = randomInt(35, 59) + ' °C'
      view.system = [ram, cpu, 'NVMe + SATA', temp]
      view.brief = 'Restore defaults then boot from ' + target
      fields([
        ['Installed memory', ram, '8 GB', '16 GB', '32 GB'],
        ['Processor', cpu, 'Ryzen 5 7600', 'Core i5-12400'],
        ['Detected drives', 'NVMe + SATA', 'None', 'SATA only'],
        ['CPU temperature', temp, '75 °C', '21 °C'],
        ['Boot option #1', target, 'USB recovery', 'NVMe SSD', 'SATA SSD'],
      ])
      key.defaults = true
      key.saved = true
      break
    }
    case 'h13': {
      const amd = pick([true, false])
      view.brief =
        (amd
          ? 'AM5 B650 board • Ryzen 7000 • DDR5'
          : 'LGA1700 B660 DDR4 board • Intel 12th gen • DDR4') +
        ' • microATX • 32 GB max • NVMe only • 650 W minimum • dual 8-pin PCIe • GPU ≤ 300 mm'
      fields([
        ['CPU', amd ? 'Ryzen 5 7600' : 'Core i5-12400', 'Ryzen 5 7600', 'Core i5-12400', 'Ryzen 5 5600'],
        ['Memory', amd ? 'DDR5 32 GB' : 'DDR4 32 GB', 'DDR5 32 GB', 'DDR4 32 GB', 'DDR5 64 GB'],
        ['Storage', 'NVMe', 'M.2 SATA', 'SATA HDD'],
        ['Power supply', '750 W • 2×8', '550 W • 2×8', '750 W • 1×8'],
        ['Case supports', 'microATX', 'Mini-ITX only'],
        ['Cooler bracket', amd ? 'AM5' : 'LGA1700', 'AM5', 'LGA1700'],
        ['GPU length', '285 mm', '310 mm'],
      ])
      break
    }
    case 'h15': {
      const faults = take(bootFaults, 3)
      view.items = faults.map((f) => f[0])
      view.choices = shuffle(bootFaults.map((f) => f[1]))
      view.target = pick(['SATA SSD', 'NVMe SSD'])
      key = { ...faults.map((f) => f[1]), off: true, inspect: true, bootDevice: view.target, boot: true }
      break
    }
    default:
      throw Error('Unknown challenge')
  }
  return { view, key }
}
