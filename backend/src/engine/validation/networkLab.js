const devices = [
  ['The lab has 18 wired PCs. Forward frames to the correct port using MAC addresses.', 'Switch', 'Hub', 'Modem', 'Repeater'],
  ['The staff LAN and student LAN use different IP networks. Which device routes between them?', 'Router', 'Hub', 'Patch panel', 'Repeater'],
  ['Students need Wi-Fi from an existing wired LAN. The gateway already works.', 'Access point', 'Patch panel', 'Modem', 'Hub'],
  ['A desktop has no Ethernet port. Which adapter adds one?', 'Ethernet NIC', 'Sound card', 'Graphics card', 'DSL filter'],
  ['The ISP supplies broadband over a DSL phone line. What terminates that DSL signal?', 'DSL modem', 'Switch', 'Access point', 'Patch panel'],
  ['IT needs to allow web traffic but block other connections using security rules.', 'Firewall', 'Hub', 'Repeater', 'Patch panel'],
  ['Terminate permanent wall cables neatly in a rack without using powered equipment.', 'Patch panel', 'Router', 'Switch', 'Wi-Fi repeater'],
  ['Extend an existing wireless signal without a wired uplink. Choose a dedicated relay.', 'Wi-Fi repeater', 'Wired NIC', 'Patch panel', 'Cable tester'],
  ['A new cable may have broken wires or crossed pins. Which tool checks the wire map?', 'Cable tester', 'Crimping tool', 'Punch-down tool', 'Wire stripper'],
  ['An old shared device repeats incoming bits to every other port without learning addresses. Identify it.', 'Hub', 'Switch', 'Router', 'Firewall'],
]
const cabling = [
  ['Connect a PC Ethernet port to a switch 5 m away. Both use copper RJ45 sockets.', 'Cat6 patch cable', 'HDMI cable', 'LC fiber patch cord', 'Coaxial cable'],
  ['Two buildings are 350 m apart. Choose a single link with electrical isolation.', 'Optical fiber', 'Cat5e copper', 'Cat6 copper', 'USB cable'],
  ['What modular plug fits the usual eight-contact twisted-pair Ethernet socket?', 'RJ45 (8P8C)', 'RJ11', 'LC', 'BNC'],
  ['An SFP module has two LC sockets. Which connector pair matches?', 'LC duplex', 'SC duplex', 'RJ45', 'F-type'],
  ['Two older switches lack Auto-MDI/MDIX and have identical fixed copper ports. Which lead connects them?', 'Crossover', 'Straight-through', 'Rollover', 'Serial console'],
  ['A straight-through lead starts with T568B. Choose the pinout at the other end.', 'T568B', 'T568A', 'Reverse all eight pins', 'Swap pins 4 and 5'],
  ['A lab needs a standard gigabit copper Ethernet channel. What is the maximum standard length for 1000BASE-T?', '100 m', '10 m', '250 m', '500 m'],
  ['A ceiling access point accepts power and data over one cable. Which switch feature supplies both?', 'PoE', 'VLAN', 'STP', 'NAT'],
  ['A stranded patch lead needs a new compatible modular plug attached. Which tool presses the contacts in?', 'Crimping tool', 'Punch-down tool', 'Cable tester', 'Screwdriver'],
  ['A cable tester shows no continuity on pin 6. What should you check first?', 'Wire termination at both ends', 'DNS server', 'Browser settings', 'Wi-Fi password'],
]
const diagnostics = [
  ['A PC can reach a website by IP but cannot resolve its name. Which service should you check?', 'DNS', 'NTP', 'SSH', 'FTP'],
  ['A Windows PC self-assigns 169.254.8.9 instead of receiving its normal lease. What should you check?', 'DHCP reachability', 'Monitor resolution', 'Web history', 'Printer queue'],
  ['Which Windows command displays the IP address, subnet mask and default gateway?', 'ipconfig', 'dir', 'hostname', 'cls'],
  ['Which command sends ICMP echo requests to the gateway at 192.168.1.1?', 'ping 192.168.1.1', 'arp -a', 'ipconfig /all', 'hostname'],
  ['A PC can reach its local printer but has no route to other networks. Which setting is missing?', 'Default gateway', 'Computer name', 'Screen resolution', 'Wi-Fi channel'],
  ['Two PCs have the same static IPv4 address on one LAN. What fixes the conflict?', 'Assign one PC an unused valid address', 'Give both the same hostname', 'Change the browser', 'Restart the monitor'],
  ['A wired PC has no link light. What is the first physical check?', 'Reseat the cable at both ends', 'Change DNS', 'Clear cookies', 'Renew the IP lease'],
  ['Which host is on the same /24 network as 192.168.8.20?', '192.168.8.21', '192.168.9.20', '192.168.18.20', '192.168.80.20'],
  ['Which address is the broadcast address of 10.0.4.0/24?', '10.0.4.255', '10.0.4.1', '10.0.4.0', '10.0.5.255'],
  ['Which device setting identifies the Wi-Fi network a student should join?', 'SSID', 'Subnet mask', 'DNS suffix', 'Gateway IP'],
]

export function networkLab(view, shuffle, prefix, questions = []) {
  const key = {}
  const setFields = (rows) => {
    view.fields = rows.map(([prompt, answer, ...other], i) => {
      key[i] = answer
      return [prompt, shuffle([...new Set([answer, ...other])])]
    })
  }
  view.lab = true
  view.minutes = [6, 6, 8, 10, 10][Number(view.id.slice(1)) - 1]
  if (view.id === 'n1' || view.id === 'n2') {
    setFields(shuffle(view.id === 'n1' ? devices : cabling))
  } else if (view.id === 'n3') {
    const groups = [
      ['Gateway', ['Router LAN']],
      ['Classroom', ['Student A', 'Student B', 'Student C', 'Student D']],
      ['Office', ['Staff PC', 'Printer']],
      ['Wireless', ['Access point']],
    ]
    view.plan = groups.map(([zone, names]) => [zone, shuffle(names)])
    const order = view.plan.flatMap(([, names]) => names)
    view.items = shuffle(order)
    view.items.forEach((item, i) => { key[i] = order.indexOf(item) + 1 })
  } else if (view.id === 'n4') {
    view.prefix = prefix
    view.hosts = ['Student A', 'Student B', 'Printer']
    view.start = Number(prefix.split('.')[2]) % 60 + 10
    view.hosts.forEach((_, i) => {
      key[i * 4] = prefix + (view.start + i)
      key[i * 4 + 1] = '255.255.255.0'
      key[i * 4 + 2] = prefix + '1'
      key[i * 4 + 3] = prefix + '2'
    })
  } else {
    const bank = questions.map((q) => [q.prompt, q.answer, ...q.options])
    const extra = shuffle([...devices, ...cabling]).slice(0, 10 - bank.length)
    const rows = shuffle([...diagnostics, ...bank, ...extra])
    setFields(rows)
    view.images = rows.map(([prompt]) => questions.find((q) => q.prompt === prompt)?.image)
  }
  view.count = Object.keys(key).length
  return { view, key }
}
