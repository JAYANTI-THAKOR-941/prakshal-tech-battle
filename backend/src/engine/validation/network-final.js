import { randomInt } from 'node:crypto'
export function networkFinal(view, shuffle) {
 const p = '192.168.' + randomInt(10, 200) + '.'
 const ip = n => p+n
 const rows = {
 n11: [
 ['Router to switch cable','Straight-through','Crossover','Coaxial'],
 ['Switch to PC 01 cable','Straight-through','Crossover','Coaxial'],
 ['Switch to PC 02 cable','Straight-through','Crossover','Coaxial'],
 ['Switch to PC 03 cable','Straight-through','Crossover','Coaxial'],
 ['Which device routes between IP networks?','Router','Hub','Repeater']],
 n12: [
 ['Subnet mask for /26','255.255.255.192','255.255.255.0','255.255.255.224'],
 ['Usable hosts per /26','62','64','30'],
 ['Network address for '+ip(70)+'/26',ip(64),ip(0),ip(70)],
 ['Broadcast address for '+ip(70)+'/26',ip(127),ip(126),ip(255)],
 ['First usable host in '+ip(64)+'/26',ip(65),ip(64),ip(66)]],
 n13: [
 ['Enter privileged EXEC mode','enable','login','start'],
 ['Enter global configuration mode','configure terminal','show running-config','exit'],
 ['Select GigabitEthernet 0/0','interface gigabitethernet 0/0','router gigabitethernet 0/0','show interfaces'],
 ['Assign '+ip(1)+'/24','ip address '+ip(1)+' 255.255.255.0','ip default-gateway '+ip(1),'ip address dhcp'],
 ['Enable the interface','no shutdown','shutdown','disable']],
 n14: [
 ['Enable DHCP service','On','Off'],
 ['Pool start: host 100',ip(100),ip(1),ip(0)],
 ['Pool end: host 150',ip(150),ip(99),ip(255)],
 ['Subnet mask for /24','255.255.255.0','255.255.0.0','255.255.255.192'],
 ['Default gateway: router host 1',ip(1),ip(100),ip(255)]],
 n15: [
 ['Classify 10.10.1.5','Private','Public','Loopback'],
 ['Classify 127.0.0.1','Loopback','Private','Public'],
 ['Select valid IPv4 address',ip(25),'256.1.1.1','192.168.1'],
 ['Select usable host in '+ip(0)+'/24',ip(25),ip(0),ip(255)],
 ['Select broadcast address in '+ip(0)+'/24',ip(255),ip(1),ip(254)]]
 }[view.id]
 const key = {}
 view.activity = 'network-final'
 view.count = rows.length
 view.fields = rows.map(([label, answer, ...wrong], i) => {
 key[i] = answer
 return [label, shuffle([answer,...wrong])]
 })
 view.network = p+'0/24'
 if(view.id==='n11') view.layoutVersion=2
 return {view,key}
}
