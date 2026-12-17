const hardware = `Blank monitor|GPU output works with another lead|Broken HDMI lead|Replace display cable|Spare HDMI lead
No power|Test supply starts the same board|Failed PSU|Swap the supply|Replacement Power Supply
Continuous beeps|Board manual reports DRAM, one latch open|Unseated RAM|Reseat the module|ESD Strap
CPU overheating|Fan runs, mounting plate rocks|Loose cooler|Secure the cooler evenly|Screwdriver
Memory errors|Errors follow one module between slots|Faulty DIMM|Swap failed memory|Replacement RAM
Hard disk absent|Drive spins, controller detects it with another data lead|Failed SATA data lead|Swap the data lead|Spare SATA cable
Clock resets|RTC cell reads 1.6 V in the simulation|Depleted RTC cell|Fit a new cell|Virtual Multimeter
Automatic restart|CPU temperature spikes, paste missing under secure heat sink|Poor thermal contact|Renew thermal compound|Thermal Paste
Fan failure|Fan plug dangling beside CPU_FAN|Loose fan lead|Seat the CPU fan plug|ESD Strap
No boot device|System SSD visible, empty USB first and SSD disabled|Wrong boot setting|Enable SSD as boot priority|Firmware setup
No display after GPU upgrade|Auxiliary GPU socket empty|Missing GPU power|Attach PCIe power|ESD Strap
Repeated freezes|Drive diagnostics report uncorrectable sectors and a failed self-test|Failing drive|Restore backup to a new drive|Replacement Storage
Case runs hot|Intake mesh visibly blocked|Dust blockage|Clean the intake|Cleaning Brush
No keyboard in setup|Another keyboard works on the same USB socket|Faulty keyboard|Swap keyboard|USB keyboard
PC dead after move|Front switch header disconnected|Loose power button lead|Reconnect PWR_SW|ESD Strap
Storage missing after service|Drive has data lead but no power lead|Missing SATA power|Attach SATA power|ESD Strap
RAM capacity halved|Second known good module fails in one dusty slot|Dirty contacts in slot|Clear slot debris|Cleaning Brush
No POST after build|24-pin attached, CPU power socket empty|Missing EPS feed|Attach 4+4 EPS|ESD Strap
Loud vibration|Case fan frame moves, blades clear|Loose fan screws|Fasten fan frame|Screwdriver
USB front panel dead|Rear ports work, internal USB header empty|Disconnected front USB|Seat front USB plug|ESD Strap`
const networking = `Intermittent connectivity|Two machines report 192.168.1.14|Duplicate IP|Assign unused 192.168.1.34|Address table
Some local hosts unreachable|Client mask /28, lab uses /24|Wrong mask|Set 255.255.255.0|IPv4 properties
Internet unavailable|LAN works, next hop .254 absent, router .1 responds|Wrong gateway|Change gateway to router .1|Route view
No link|RJ45 plug hanging loose|Unplugged cable|Reconnect Ethernet|Cable inspection
Adapter greyed out|System reports administrative state disabled|Disabled NIC|Enable the adapter|Adapter settings
Names fail|Ping by address works, configured resolver retired|Incorrect DNS|Set lab DNS to 192.168.1.2|Resolver test
No local access|10.0.0.15/24 on 192.168.1.0/24 lab|Wrong subnet|Assign free 192.168.1.15/24|IPv4 properties
Wi-Fi authentication error|SSID correct, stored passphrase stale|Old wireless key|Update saved credentials|Wi-Fi profiles
Link flaps|Tester pin 4 open|Broken conductor|Replace patch lead|Cable tester
Self-assigned address|169.254.8.9, lease service stopped|DHCP offline|Restart lease service|DHCP console
Printer unreachable|Printer moved from .50 to .60, queue still uses .50|Stale printer address|Point queue at .60|Queue properties
Wireless network invisible|AP radio switched off|Disabled radio|Enable wireless radio|Router panel
New hosts have no lease|All scope addresses in use, free subnet space exists|DHCP pool exhausted|Extend the lease pool|DHCP console
No internet for entire lab|Router WAN plug removed|Uplink disconnected|Reseat WAN lead|Cable inspection
Legacy PCs cannot connect directly|No auto-MDI-X, patch lead straight|Incorrect cable type|Use crossover cable|Cable tester
Weak signal in corner|Signal improves near AP, metal cabinet blocks path|Poor coverage|Move AP clear of cabinet|Signal meter
Notebook alone offline|Airplane mode icon on|Wireless blocked locally|Disable airplane mode|Radio controls
New device cannot see SSID|2.4 GHz only client, 5 GHz only AP|Band mismatch|Enable 2.4 GHz|Router panel
Server name gives old IP|Resolver has new record, local cache old|Stale DNS cache|Clear virtual DNS cache|Resolver test
All switch LEDs dark|Switch adapter unplugged|Switch without power|Reconnect virtual adapter|Visual inspection`
export const scenarios = Object.entries({ hardware, networking }).flatMap(([category, list]) =>
  list.split('\n').map((line) => {
    const [symptom, evidence, fault, repair, tool] = line.split('|')
    return { category, symptom, evidence, fault, repair, tool }
  }),
)
