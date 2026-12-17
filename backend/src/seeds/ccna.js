// CCNA 200-301 with AI, 2026 faculty log sheet.
// Each row is [day, prompt, correct answer, ...distractors]. Draw two per group.
export const ccnaBank = [
  [
    [2, 'Which network normally covers one computer lab?', 'LAN', 'WAN', 'MAN', 'PAN'],
    [3, 'Each lab PC has a separate link to one central switch. Which topology is this?', 'Star', 'Ring', 'Bus', 'Full mesh'],
    [3, 'In a full mesh of four routers, how many direct links are required?', '6', '4', '8', '12'],
    [15, 'Which device bridges wireless clients onto a wired LAN?', 'Access point', 'Repeater hub', 'Patch panel', 'DSL filter'],
  ],
  [
    [4, 'Which OSI layer handles logical addressing and packet routing?', 'Network', 'Session', 'Physical', 'Presentation'],
    [4, 'At which OSI layer does an Ethernet switch normally forward frames?', 'Data Link', 'Network', 'Transport', 'Application'],
    [5, 'Which layer of the four-layer TCP/IP model contains IP?', 'Internet', 'Transport', 'Application', 'Network access'],
    [6, 'Which protocol provides ordered delivery with retransmission?', 'TCP', 'UDP', 'ARP', 'ICMP'],
  ],
  [
    [7, 'Which protocol finds the MAC address of an IPv4 neighbor on the same LAN?', 'ARP', 'RARP', 'DNS', 'NTP'],
    [7, 'Which legacy protocol used a hardware address to request an IPv4 address?', 'RARP', 'ARP', 'SSH', 'CDP'],
    [10, 'How many bits are in an IPv4 address?', '32', '16', '48', '128'],
    [11, 'Which IPv4 address belongs to a private range?', '172.20.4.9', '172.32.4.9', '11.0.0.1', '192.169.1.5'],
  ],
  [
    [11, 'What is the network address of 192.168.12.77/24?', '192.168.12.0', '192.168.12.1', '192.168.12.77', '192.168.12.255'],
    [12, 'Which mask represents a /26 prefix?', '255.255.255.192', '255.255.255.0', '255.255.255.128', '255.255.255.224'],
    [13, 'Which method lets different departments use different subnet sizes?', 'VLSM', 'FLSM', 'ARP', 'NAT'],
    [14, 'Which single prefix covers exactly 10.0.0.0/24 and 10.0.1.0/24?', '10.0.0.0/23', '10.0.0.0/22', '10.0.0.0/24', '10.0.0.0/25'],
  ],
  [
    [16, 'What does a router consult to choose a next hop for a packet?', 'Routing table', 'DNS cache', 'VLAN name', 'DHCP lease time'],
    [17, 'Which Cisco IOS file is normally loaded into running configuration at boot?', 'startup-config', 'vlan.dat', 'crashinfo', 'hosts.txt'],
    [18, 'Which Cisco IOS command enters global configuration mode from privileged EXEC?', 'configure terminal', 'show version', 'enable', 'end'],
    [23, 'Which remote CLI protocol encrypts a management session?', 'SSH', 'Telnet', 'TFTP', 'CDP'],
  ],
  [
    [20, 'A new laptop needs an automatic IPv4 lease. Which service supplies it?', 'DHCP', 'DNS', 'HTTP', 'SNMP'],
    [20, 'What is the first broadcast sent by a new DHCPv4 client seeking a lease?', 'Discover', 'Offer', 'Request', 'Acknowledgment'],
    [24, 'Which standards-based protocol discovers directly connected devices from different vendors?', 'LLDP', 'CDP', 'RIP', 'NTP'],
    [53, 'A site works by IP but the host name cannot be resolved. Which service should you check?', 'DNS', 'NAT', 'SSH', 'NTP'],
  ],
  [
    [26, 'Which kind of route is entered manually by an administrator?', 'Static route', 'OSPF route', 'RIP route', 'Connected route'],
    [29, 'Which metric does RIP use?', 'Hop count', 'Delay', 'Cost based on bandwidth', 'Link utilization'],
    [31, 'What type of routing protocol is OSPF?', 'Link-state', 'Path-vector', 'Distance-vector', 'Static'],
    [32, 'What is the backbone area in a multi-area OSPF network?', 'Area 0', 'Area 1', 'Area 10', 'Area 100'],
  ],
  [
    [39, 'Which field does a standard IPv4 ACL use to filter packets?', 'Source IPv4 address', 'Destination port', 'Destination MAC address', 'TCP flags'],
    [41, 'Which protocol keeps router clocks synchronized?', 'NTP', 'FTP', 'PPP', 'DHCP'],
    [43, 'Which feature translates private IPv4 addresses to public addresses at the network edge?', 'NAT', 'STP', 'ARP', 'LLDP'],
    [45, 'How many bits make up an IPv6 address?', '128', '32', '48', '64'],
  ],
  [
    [56, 'Which field does a switch learn from an incoming Ethernet frame?', 'Source MAC', 'Destination MAC', 'Destination IP', 'Source TCP port'],
    [57, 'What separates departments into different broadcast domains on a managed switch?', 'VLANs', 'DNS names', 'Port descriptions', 'NTP servers'],
    [62, 'Which protocol prevents Layer 2 loops by blocking redundant forwarding paths?', 'STP', 'DHCP', 'OSPF', 'HTTP'],
    [64, 'What groups multiple Ethernet links into one logical link on Cisco switches?', 'EtherChannel', 'NAT', 'HSRP', 'Syslog'],
  ],
  [
    [66, 'What identifies a Wi-Fi network in the list of available networks?', 'SSID', 'Subnet mask', 'Default gateway', 'DNS suffix'],
    [69, 'Which technology carries telephone calls over IP networks?', 'VoIP', 'VTP', 'STP', 'ARP'],
    [9, 'An AI tool suggests a router configuration. What should a student do before using it?', 'Check the commands in a lab', 'Apply it directly to all routers', 'Skip checking interface names', 'Delete the existing backup'],
    [71, 'What lets an automation program request device information through defined software operations?', 'API', 'SSID', 'MAC address', 'Subnet mask'],
  ],
]

export const drawCCNA = (shuffle) =>
  shuffle(ccnaBank.flatMap((group) => shuffle(group).slice(0, 2)))
