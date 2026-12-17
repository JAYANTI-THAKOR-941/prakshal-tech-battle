import { serviceLab } from './service-labs.js'
import { drawCCNA } from '../../seeds/ccna.js'
import { puzzle } from './puzzles.js'
import { randomInt } from 'node:crypto'
import { Scenario } from '../../models/index.js'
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
export const wires = [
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
const ddr = ['DDR', 'DDR2', 'DDR3', 'DDR4', 'DDR5']
export const modules = ddr.flatMap((gen, i) =>
  ['DIMM', 'SO-DIMM'].map(
    (form, j) =>
      gen +
      ' ' +
      form +
      ' • ' +
      [
        [184, 240, 240, 288, 288],
        [200, 200, 204, 260, 262],
      ][j][i] +
      ' pins • ' +
      [2.5, 1.8, 1.5, 1.2, 1.1][i] +
      ' V',
  ),
)
export const bootFaults = [
  ['Memory LED • open latch', 'Reseat RAM'],
  ['CPU LED • EPS socket empty', 'Connect EPS'],
  ['Storage LED • data lead loose', 'Connect SATA'],
  ['CPU thermal trip • mount uneven', 'Refit cooler'],
  ['Fan tachometer • 0 RPM, plug loose', 'Connect CPU fan'],
  ['No signal • cable in inactive port', 'Move cable to GPU'],
  ['No standby LED • ATX plug loose', 'Seat ATX plug'],
  ['Drive self-test failed', 'Replace drive'],
]
export async function generate(game) {
  const id = game._id
  const view = {
    id,
    name: game.name,
    instructions: game.instructions,
    image: game.image,
    variation: pick(game.variations) || '',
  }
  if (['h7', 'h8', 'h9'].includes(id)) return serviceLab(view, shuffle)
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
      view.images = []
      break
    }
    case 'h5': {
      fields(shuffle([
        [
          "What is the main function of a computer?",
          "Process data into information",
          "Generate electricity",
          "Only store files",
          "Only display pictures"
        ],
        [
          "Which device is used to enter printed documents into a computer?",
          "Scanner",
          "Monitor",
          "Speaker",
          "Projector"
        ],
        [
          "Which device produces hard-copy output?",
          "Printer",
          "Keyboard",
          "Mouse",
          "Microphone"
        ],
        [
          "What does GIGO stand for?",
          "Garbage In, Garbage Out",
          "General Input, General Output",
          "Graphics In, Graphics Out",
          "Global Input, Global Output"
        ],
        [
          "Which component executes program instructions?",
          "CPU",
          "SMPS",
          "HDD",
          "Monitor"
        ],
        [
          "Which component connects the major internal PC components?",
          "Motherboard",
          "UPS",
          "Keyboard",
          "Heat sink"
        ],
        [
          "Which memory loses its contents when power is removed?",
          "RAM",
          "SSD",
          "HDD",
          "Flash drive"
        ],
        [
          "Which CPU unit performs arithmetic and logical operations?",
          "ALU",
          "SMPS",
          "BIOS",
          "GPU fan"
        ],
        [
          "Which storage device uses flash memory without moving parts?",
          "SSD",
          "HDD",
          "DVD",
          "Floppy disk"
        ],
        [
          "What is the primary function of an SMPS?",
          "Convert AC into regulated DC",
          "Store files",
          "Cool the CPU",
          "Display video"
        ],
        [
          "Which component maintains the real-time clock when mains power is disconnected?",
          "CMOS battery",
          "RAM",
          "Graphics card",
          "SATA cable"
        ],
        [
          "What is the purpose of thermal paste?",
          "Improve heat transfer to the cooler",
          "Increase storage capacity",
          "Supply CPU power",
          "Prevent file corruption"
        ],
        [
          "Which connector commonly carries digital video and audio?",
          "HDMI",
          "PS/2",
          "VGA",
          "SATA power"
        ],
        [
          "Which expansion interface commonly connects a dedicated graphics card?",
          "PCIe",
          "PS/2",
          "SATA power",
          "Audio jack"
        ],
        [
          "Which memory module form factor is commonly used in laptops?",
          "SO-DIMM",
          "ATX",
          "PCIe",
          "LGA"
        ],
        [
          "What does POST do during startup?",
          "Checks essential hardware",
          "Formats the system drive",
          "Installs Windows",
          "Updates applications"
        ],
        [
          "Which device provides temporary backup power during an outage?",
          "UPS",
          "SMPS",
          "SSD",
          "CPU"
        ],
        [
          "What should be done before reseating desktop RAM?",
          "Shut down and disconnect power",
          "Open a browser",
          "Start a disk format",
          "Increase screen brightness"
        ],
        [
          "A CPU overheats because its cooler is loose. What should be checked first?",
          "Cooler mounting and thermal contact",
          "Monitor resolution",
          "Keyboard layout",
          "Printer queue"
        ],
        [
          "Which Windows utility shows installed hardware and driver status?",
          "Device Manager",
          "Calculator",
          "Notepad",
          "Paint"
        ]
      ]))
      view.images = []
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
      const set = await Scenario.find({ category: id === 'n13' ? 'networking' : 'hardware' }).lean()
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
      const ram = pick(['DDR4', 'DDR5'])
      view.brief = (ram === 'DDR4' ? 'AM4' : 'AM5') + ' • ' + ram + ' • ATX • 650 W minimum'
      view.slots = [
        'Board',
        'Processor',
        'Thermal layer',
        'Cooling',
        'Memory',
        'System drive',
        'Storage bay',
        'Power supply',
        'Expansion',
        'Main power',
        'Data',
        'Airflow',
      ]
      const correct = [
        'ATX board',
        ram === 'DDR4' ? 'AM4 CPU' : 'AM5 CPU',
        'Thermal paste',
        'CPU cooler',
        ram,
        'M.2 SSD',
        'HDD',
        '750 W SMPS',
        'GPU',
        'Power harness',
        'SATA lead',
        'Case fans',
      ]
      view.inventory = shuffle([
        ...correct,
        ram === 'DDR4' ? 'DDR5' : 'DDR4',
        ram === 'DDR4' ? 'AM5 CPU' : 'AM4 CPU',
        '400 W SMPS',
      ])
      key = { ...correct, inspect: true, boot: true }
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
