export const tracks = [
  [
    'networking',
    'Network Warriors',
    'Connect. Configure. Conquer.',
    'Build networks, connect devices, configure IP addresses and solve connectivity challenges.',
    ['Tech Explorer', 'Connection Master', 'Network Savior'],
  ],
  [
    'hardware',
    'Hardware Heroes',
    'Identify. Assemble. Repair.',
    'Identify computer components, assemble virtual computers and troubleshoot hardware problems.',
    ['Hardware Hunter', 'PC Builder', 'Hardware Doctor'],
  ],
]
export const syllabus = [
  ['Hardware Hunter', 'Find each requested part on the workbench. Select the image to tag it.'],
  ['Network Device Detective', 'Use the service tickets and product pictures to identify each device.'],
  [
    'Match the Components',
    'Patch each device to its job. Select a left terminal and then a right terminal.',
  ],
  [
    'Cable Master',
    'Fit each cable into its compatible port. Drag or select a plug and its destination.',
  ],
  ['Rapid Fire', 'Answer 20 questions from the CCNA 200-301 with AI log sheet. Each correct answer earns one mark.'],
  [
    'RJ45 Cable Puzzle',
    'Wire both plugs with contacts facing you, cable entering from below. Pin 1 is on the left. Crimp both ends and test the cable.',
  ],
  [
    'OSI Layer Puzzle',
    'Drag or tap the seven layers into position, then match three protocols to their layers. Each correct placement earns 2 marks.',
  ],
  [
    'Network Crossword',
    'Select a clue and type the answer. Across and Down share letters. Each correct word earns 2 marks. Hints are free.',
  ],
  [
    'IP Address Challenge',
    'Sort each address by the requested test. Use standard dotted decimal without leading zeroes.',
  ],
  [
    'Network Classification',
    'Sort the illustrated sites by geographic scope, then classify the separate wireless connection.',
  ],
  [
    'IP Configuration Simulator',
    'Configure this workstation on the requested subnet. Use an available host address and the specified DNS servers.',
  ],
  [
    'Network Command Challenge',
    'Use the simulated console to complete the ticket. Enter help to see supported commands.',
  ],
  [
    'Network Troubleshooting',
    'Inspect the virtual network. Use the evidence to identify the fault and apply a repair.',
  ],
  [
    'Wi-Fi Setup Simulator',
    'Configure the wireless router to the client specification. Apply your changes and join the test device.',
  ],
  [
    'Build a Computer Lab',
    'Wire six PCs, the gateway and the printer to the switch. Assign unique host addresses, then run a connectivity test.',
  ],
  [
    'Picture Puzzle',
    'Locate each requested part among the components. Select a picture to add a label.',
  ],
  ['Port Finder', 'Zoom into the back panel and locate each requested connector.'],
  [
    'Component Matcher',
    'Connect each part with its primary function by dragging or selecting two terminals.',
  ],
  [
    'Hardware Sorting',
    'Move each item to its primary hardware category. Select an item and a bin or drag it across.',
  ],
  ['Hardware Knowledge Challenge', 'Answer 20 hardware MCQs. Each correct answer earns one mark.'],
  [
    'Motherboard Puzzle',
    'Inspect the mainboard. Move each label to a numbered hotspot or select the label and its target.',
  ],
  ['PC Maintenance Lab', 'Arrange the five service steps in the correct order for each work order. Tap a step to put it on the checklist; tap a placed step to remove it.'],
  ['Control Panel Challenge', 'Complete five virtual Windows 10 work orders. Open the correct Control Panel category, choose the correct applet, select the requested setting and click Apply. Each task earns three marks.'],
  ['Device Manager Lab', 'Inspect five device reports. Select the affected device, choose the correct repair, identify the expected status and choose a functional test. All changes are simulated.'],
  [
    'Virtual PC Assembly',
    'Fit compatible parts to the open case with power off. Inspect the machine and start it to check POST.',
  ],
  [
    'BIOS Simulator',
    'Inspect the firmware tabs, record the hardware readings, restore defaults and change the first boot device. Save and exit.',
  ],
  [
    'Fault Finder',
    'Inspect the affected PC and isolate the failed subsystem using both symptoms and diagnostic evidence.',
  ],
  [
    'Compatibility Challenge',
    'Build a parts list that meets the client specification and fits the cabinet.',
  ],
  [
    'Repair Challenge',
    'Select the correct virtual service tool, perform diagnostics and complete each repair.',
  ],
  [
    'Bring the PC Back to Life',
    'Inspect the symptoms, shut down, service the faulty parts, configure boot priority and complete POST.',
  ],
]
export const hardware = `CPU|executes program instructions
RAM|stores the running application's working data temporarily
Motherboard|connects system components through sockets and buses
HDD|stores data on spinning magnetic platters
SSD|stores persistent data in flash memory with no moving head
Graphics card|renders graphics using a dedicated expansion board
SMPS|converts mains power into regulated DC rails for a PC
CMOS battery|keeps the real-time clock running without mains power
Heat sink|transfers heat into a large finned surface
Cooling fan|moves air through a case
Thermal paste|fills microscopic gaps between chip and cooler
PCIe|carries serial expansion traffic over lanes
SATA|connects a typical 2.5 inch internal SSD by data cable
NVMe|defines a storage command protocol for PCIe SSDs
M.2|provides a compact edge-card socket for modern drives
DIMM|is the standard desktop memory module form factor
SO-DIMM|fits a compact notebook memory slot
ECC memory|can correct single-bit memory errors automatically
DDR5 DIMM|uses two independent 32-bit data subchannels on a standard non-ECC module
DDR3 DIMM|has 240 contacts and normally operates at 1.5 V in desktops
DDR4 DIMM|has 288 contacts and normally operates at 1.2 V
L1 cache|is usually the fastest numbered CPU cache level
ALU|performs integer arithmetic and logic operations
Register|holds an operand directly inside the CPU core
Clock frequency|expresses cycles per second
Core count|counts physical processing cores in a CPU
TDP|describes a thermal design target in watts
POST|performs startup hardware checks before OS loading
UEFI|provides a modern firmware interface with boot entries
Boot order|sets which bootable device is tried first
TPM|provides hardware-backed storage for cryptographic keys
ATX|specifies a common 305 by 244 mm motherboard format
Mini-ITX|specifies a 170 by 170 mm motherboard
EPS 4+4|feeds CPU power through two joined four-pin halves
PCIe 6+2|supplies auxiliary GPU power via a split eight-pin plug
ATX 24-pin|provides the main motherboard power connection
SATA power|supplies a drive through a flat 15-contact connector
HDMI|uses a 19-pin type A connector for digital video and audio
VGA|carries analog video on a 15-pin D-sub connector
DisplayPort|has a full-size 20-pin plug with one beveled corner
USB-C|has an oval reversible USB plug
PS/2|uses a 6-pin mini-DIN for a legacy keyboard or mouse
Optical drive|reads discs with a laser
UPS|provides short-term backup power during an outage
ESD strap|helps equalize static potential during component handling
PWM|controls a four-wire fan through a duty cycle
Tachometer|reports fan speed in RPM
VRM|steps supply voltage down for a processor
Chipset|coordinates extra motherboard I/O beyond the CPU
LGA|uses socket spring contacts against flat CPU pads
PGA|places an array of pins on the processor package
SMART|reports drive health attributes
RAID 1|mirrors the same data across a pair of drives
RAID 0|stripes data without redundancy`
  .split('\n')
  .map((l) => l.split('|'))
export const networking = `Router|forwards packets between IP networks
Switch|forwards LAN frames using a learned MAC table
Hub|repeats incoming signals out all other ports
Modem|modulates and demodulates signals for an access link
Access point|bridges Wi-Fi clients onto a wired network
Network interface card|adds a physical network interface to a computer
Repeater|regenerates a weakened signal to extend reach
DHCP|leases IP configuration automatically
DNS|resolves a hostname to an IP address
ARP|discovers the MAC address for a local IPv4 neighbor
ICMP|carries echo requests and IP error messages
TCP|provides an ordered reliable byte stream
UDP|provides datagrams without guaranteed delivery
IPv4|uses a 32-bit network address
IPv6|uses a 128-bit network address
MAC address|identifies an Ethernet interface at the link layer
Subnet mask|separates IPv4 network bits from host bits
Default gateway|is the next hop for destinations without a more specific route
127.0.0.1|is the usual IPv4 loopback test address
169.254.0.0/16|is the IPv4 link-local block
10.0.0.0/8|is the largest private IPv4 block
192.168.0.0/16|is the private block starting with 192
172.16.0.0/12|is the private block ending at 172.31.255.255
255.255.255.0|is the dotted mask for a /24
255.255.255.128|is the dotted mask for a /25
255.255.255.192|is the dotted mask for a /26
PAN|links personal devices over a very short range
LAN|connects a limited local site such as a lab
MAN|connects multiple sites across a city
WAN|connects distant branches across countries
WLAN|describes a local network using wireless links
SSID|names a Wi-Fi network
WPA3-Personal|uses SAE for personal Wi-Fi authentication
2.4 GHz|is the lower of the two traditional dual-band Wi-Fi bands
Star|connects all spokes to a central node
Ring|forms a single closed loop of neighboring nodes
Full mesh|connects every pair of nodes directly
Bus|uses one shared backbone with taps
Tree|organizes branches around parent nodes
RJ45-style 8P8C|terminates common copper Ethernet patch leads
T568A|places white-green on pin 1 of the plug
T568B|places white-orange on pin 1 of the plug
Straight-through|uses the same wiring standard at both ends
Crossover|swaps the transmit and receive pairs on legacy 100BASE-TX
Fiber optic|transports data using pulses of light
Coaxial|surrounds a center conductor with a concentric shield
Twisted pair|reduces interference by twisting copper conductors together
ping|tests echo round-trip reachability
tracert|shows intermediate hops toward a destination on Windows
ipconfig /all|lists detailed adapter and DHCP configuration on Windows
getmac|lists physical adapter addresses on Windows
nslookup|queries a DNS server interactively
hostname|prints the local system name in a Windows console
NAT|translates IP addresses across a network boundary`
  .split('\n')
  .map((l) => l.split('|'))
