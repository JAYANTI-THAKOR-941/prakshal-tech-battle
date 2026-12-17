const layers = ['Application', 'Presentation', 'Session', 'Transport', 'Network', 'Data Link', 'Physical']
const protocols = [
  ['HTTP', 'Application'], ['DNS', 'Application'], ['SMTP', 'Application'],
  ['TCP', 'Transport'], ['UDP', 'Transport'],
  ['IPv4', 'Network'], ['ICMP', 'Network'], ['PPP', 'Data Link'],
]
const clues = {
  ROUTER: ['Forwards packets between different IP networks.', 'Often your default gateway.'],
  SWITCH: ['Forwards LAN frames using a learned MAC table.', 'Usually has many Ethernet ports.'],
  DNS: ['Resolves website names to IP addresses.', 'The Domain Name System, abbreviated.'],
  DHCP: ['Automatically leases IP settings to clients.', 'Its four steps are Discover, Offer, Request and Acknowledge.'],
  FIREWALL: ['Filters traffic according to security rules.', 'Its name also describes a barrier that stops flames.'],
  MODEM: ['Modulates and demodulates signals on a broadband link.', 'Its name combines two signal conversion operations.'],
  SERVER: ['Provides resources to clients on a network.', 'A web browser sends its requests here.'],
  CLIENT: ['Requests a service from a server.', 'A web browser plays this role.'],
  LAN: ['Network covering one small site, in short.', 'The L stands for local.'],
  WAN: ['Network connecting distant branches, in short.', 'The W stands for wide.'],
  PING: ['Command that tests reachability using ICMP echo.', 'It reports round-trip time.'],
  MAC: ['Three-letter name for an Ethernet hardware address type.', 'Short for Media Access Control.'],
  PORT: ['Number identifying a service endpoint in TCP or UDP.', 'HTTPS typically uses number 443.'],
  PROTOCOL: ['Agreed rules for exchanging network messages.', 'HTTP and TCP are examples.'],
  PACKET: ['Unit of data forwarded by a router at Layer 3.', 'It contains an IP header.'],
  FRAME: ['Unit of data carried at the Data Link layer.', 'Ethernet adds a header and trailer to form this.'],
  FIBER: ['Cable medium that transmits pulses of light. Use US spelling.', 'Often made of thin glass strands.'],
  MASK: ['Complete the term “subnet ____”.', '255.255.255.0 is an example.'],
  GATEWAY: ['Default next hop for traffic leaving the local network.', 'Complete the term “default _______”.'],
  TCP: ['Transport protocol with ordered delivery and retransmission.', 'Uses a three-way handshake.'],
  UDP: ['Connectionless transport protocol for datagrams.', 'Short for User Datagram Protocol.'],
  HTTP: ['Web protocol that normally uses TCP port 80.', 'HTTPS without the final letter.'],
  WIFI: ['Wireless LAN technology based on IEEE 802.11. Omit punctuation.', 'Your phone uses this to join a hotspot.'],
  STAR: ['Topology with all spokes meeting at a central device.', 'Its name also describes the Sun.'],
  HUB: ['Repeats incoming bits to all other Ethernet ports.', 'Older device with no MAC table.'],
  ARP: ['Maps a local IPv4 address to a MAC address.', 'Short for Address Resolution Protocol.'],
  VLAN: ['Logical LAN separated on a managed switch.', 'The V stands for virtual.'],
}

// Each entry stores the word, starting column, starting row and direction (1 = down).
export const boards = [
  [["LAN",6,2,1],["VLAN",4,3,0],["SERVER",4,0,1],["STAR",4,0,0],["PORT",2,5,0],["UDP",2,3,1],["FRAME",0,1,0],["FIBER",0,1,1],["TCP",5,5,1],["DHCP",2,7,0]],
  [["TCP",3,2,0],["UDP",5,0,1],["HTTP",3,0,1],["DNS",5,1,0],["STAR",7,1,1],["MAC",6,3,0],["ARP",1,3,0],["PACKET",1,2,1],["SERVER",0,6,0],["PORT",5,4,1]],
  [["ARP",3,5,1],["UDP",1,7,0],["LAN",2,5,0],["WAN",4,3,1],["HUB",1,6,1],["FIREWALL",0,3,0],["CLIENT",6,2,1],["DNS",5,6,0],["WIFI",1,0,1],["PING",0,1,0]],
  [["DNS",0,4,0],["LAN",1,2,1],["STAR",2,4,1],["SERVER",0,7,0],["ROUTER",5,2,1],["VLAN",0,2,0],["PING",3,0,1],["TCP",1,0,0],["HTTP",4,5,0],["ARP",7,3,1]],
  [["WAN",1,3,1],["ARP",1,4,0],["TCP",3,2,1],["STAR",2,2,0],["ROUTER",5,2,1],["PORT",3,7,0],["HTTP",4,5,0],["UDP",7,3,1],["DNS",2,0,1],["MODEM",0,0,0]],
  [["UDP",5,8,0],["PORT",7,8,1],["ARP",6,10,0],["HUB",5,7,1],["SWITCH",0,7,0],["FIREWALL",1,3,1],["PROTOCOL",0,5,0],["TCP",3,7,1],["FIBER",1,3,0],["STAR",5,0,1]],
  [["WAN",6,4,0],["ARP",7,4,1],["UDP",5,6,0],["HUB",5,5,1],["LAN",8,2,1],["VLAN",7,2,0],["PING",10,0,1],["DHCP",7,0,0],["SWITCH",0,5,0],["GATEWAY",3,3,1]],
  [["WAN",5,4,0],["LAN",7,2,1],["GATEWAY",5,0,1],["PORT",2,2,0],["ROUTER",3,1,1],["STAR",0,6,0],["HTTP",1,4,1],["ARP",7,3,0],["DHCP",9,0,1],["UDP",8,0,0]],
  [["MAC",0,3,1],["ARP",0,4,0],["TCP",2,2,1],["STAR",1,2,0],["FRAME",4,1,1],["MASK",4,4,0],["PACKET",7,1,1],["DNS",1,0,1],["UDP",0,0,0],["HTTP",5,6,0]],
  [["UDP",2,4,1],["DNS",2,5,0],["MASK",4,3,1],["MODEM",4,3,0],["FRAME",8,0,1],["DHCP",6,3,1],["SERVER",3,1,0],["PING",6,6,0],["TCP",0,6,0],["PORT",0,3,1]],
]

export function puzzle(view, shuffle) {
  const key = {}
  view.count = 10
  if (view.id === 'n7') {
    view.activity = 'osi'
    view.layers = shuffle(layers)
    layers.forEach((name, i) => { key[i] = name })
    const chosen = shuffle(protocols).filter((row, i, rows) =>
      rows.findIndex((item) => item[1] === row[1]) === i).slice(0, 3)
    view.protocols = chosen.map(([name, layer], i) => {
      key[i + 7] = layer
      return name
    })
  } else {
    view.activity = 'crossword'
    const starts = new Map()
    const board = shuffle(boards)[0].slice().sort((a, b) => a[2] - b[2] || a[1] - b[1])
    view.words = board.map(([word, x, y, down], i) => {
      const start = x + '_' + y
      if (!starts.has(start)) starts.set(start, starts.size + 1)
      const [clue, hint] = clues[word]
      key[i] = word
      const cells = Array.from(word, (_, j) => (x + (down ? 0 : j)) + '_' + (y + (down ? j : 0)))
      return { number: starts.get(start), down: !!down, cells, clue, hint }
    })
  }
  return { view, key }
}
