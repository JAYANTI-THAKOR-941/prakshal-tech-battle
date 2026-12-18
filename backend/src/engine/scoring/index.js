import { checkSupport } from '../validation/support.js'
const list = (x) => (Array.isArray(x) ? x : [])
const unique = (values, v) => values.filter((x) => x === v).length === 1
const port = (x) => Number.isInteger(x) && x >= 1 && x <= 8
const host = (ip, prefix) =>
  typeof ip === 'string' && ip.startsWith(prefix) && /^[1-9]\d{0,2}$/.test(ip.slice(prefix.length))
    ? Number(ip.slice(prefix.length))
    : 0
export function topology(v, s) {
  const nodes = list(s.nodes),
    edges = list(s.edges),
    count = v.count
  const ids = nodes.map((n) => n?.id)
  if (nodes.length !== count || new Set(ids).size !== count || ids.some((x) => typeof x !== 'string'))
    return [false, false, false]
  const adj = new Map(ids.map((x) => [x, new Set()]))
  for (const e of edges) {
    const a = e?.source,
      b = e?.target
    if (a === b || !adj.has(a) || !adj.has(b) || adj.get(a).has(b)) return [true, false, false]
    adj.get(a).add(b)
    adj.get(b).add(a)
  }
  const visited = new Set()
  function visit(x) {
    if (!visited.has(x)) {
      visited.add(x)
      adj.get(x).forEach(visit)
    }
  }
  visit(ids[0])
  const connected = visited.size === count
  const degrees = nodes.map((n) => adj.get(n.id).size)
  const correct = nodes.every((n, i) => {
    const role = n.data?.label,
      d = degrees[i]
    switch (v.shape) {
      case 'Star':
      case 'Bus':
        return d === 4 ? role === (v.shape === 'Bus' ? 'Bus' : 'Switch') : d === 1 && role === 'PC'
      case 'Mesh':
        return d === count - 1 && role === 'PC'
      case 'Ring':
        return d === 2 && role === 'PC'
      case 'Tree':
        return d === 1
          ? role === 'PC'
          : role === 'Switch' &&
              (d === 2 ? [...adj.get(n.id)].every((x) => adj.get(x).size === 3) : d === 3)
    }
  })
  const shape =
    v.shape === 'Tree'
      ? degrees.sort().join('') === '1111233'
      : ['Bus', 'Star'].includes(v.shape)
        ? degrees.includes(4)
        : true
  return [
    true,
    connected && edges.length <= { Star: 4, Bus: 4, Mesh: 10, Ring: 5, Tree: 6 }[v.shape],
    connected && correct && shape,
  ]
}
export function lab(v, s) {
  const hosts = Array.from({ length: 8 }, (_, i) => s[i] || {})
  const ips = hosts.map((h) => h.ip),
    ports = hosts.map((h) => h.port)
  const links = hosts.map((h) => port(h.port) && unique(ports, h.port))
  const configured = hosts.map((h, i) => {
    const num = host(h.ip, v.prefix)
    return (
      unique(ips, h.ip) &&
      h.mask === '255.255.255.0' &&
      (i === 0
        ? num === 1
        : h.gateway === v.prefix + '1' && (i === 7 ? num === 50 : num >= 10 && num <= 99 && num !== 50))
    )
  })
  return {
    links,
    configured,
    online: links.map((x, i) => x && configured[i] && links[0] && configured[0]),
  }
}
export function check({ view: v, key }, s = {}) {
  if (v.activity === 'it-support') return checkSupport({view:v,key},s)
  if (v.activity === 'network-final') return Object.entries(key).map(([i, answer]) => s[i] === answer)
  const id = v.id
  if (v.activity === 'disk-management') {
    return Object.entries(key).flatMap(([i, expected]) => {
      const log = list(s[i])
      let valid = log.length <= expected.length
      return expected.flatMap((step, j) => {
        const command = log[j]
        valid = valid && !!command && Object.keys(command).length === Object.keys(step).length &&
          Object.entries(step).every(([field, value]) => command[field] === value)
        // Equal weight per exercise, with credit for a correct first operation.
        return Array(4 / expected.length).fill(valid)
      })
    })
  }
  if (v.activity === 'protocol-ports') return Object.entries(key).map(([i, answer]) => s[i] === answer)
  if (v.activity === 'osi') return Object.entries(key).map(([i, answer]) => s[i] === answer)
  if (v.activity === 'crossword')
    return v.words.map(({ cells }, i) => cells.every((cell, j) => s[cell] === key[i][j]))
  // Older attempts keep their assigned topology and wiring challenges.
  if (id === 'n7') return topology(v, s)
  if (id === 'n15') {
    const { links, configured, online } = lab(v, s)
    return [...links, ...configured, ...online.map((ok) => ok && s.test === true)]
  }
  if (id === 'n12') return Object.values(key).map((cmd) => list(s.history).slice(-100).includes(cmd))
  if (id === 'n8') {
    const ports = v.items.map((_, i) => s[i]?.port)
    return v.items.map(
      (_, i) =>
        port(ports[i]) &&
        unique(ports, ports[i]) &&
        (s[i]?.cable === key[i] ||
          (v.modern.includes(i) && ['Straight-through', 'Crossover'].includes(s[i]?.cable))),
    )
  }
  if (id === 'h10') {
    const order = list(s.order)
    if (v.rig === 'pc-shop') {
      const chassis = v.cases.find(item => item.name === s.chassis)
      const items = v.build.map((row, i) => row.products.find(item => item.name === s[i]))
      const total = items.reduce((sum, item) => sum + (item?.price || 0), chassis?.price || 0)
      const paid = order.length <= v.build.length && !!chassis && items.every(Boolean) && total <= v.budget && s.purchased === true
      const choices = items.map((item,i) => paid && (item.name === key[i] || item.name === key.alternatives[i]))
      const fitted = choices.map(() => false)
      const requires = [[], [0], [0], [0], [1], []]
      for (const i of order) {
        if (Number.isInteger(i) && choices[i] && unique(order,i) && requires[i].every(j => fitted[j]))
          fitted[i] = true
      }
      const inspected = fitted.every(Boolean) && s.inspect === true
      return [...choices.flatMap((ok,i) => [ok,ok,fitted[i],fitted[i]]),
        ...Array(3).fill(inspected), ...Array(3).fill(inspected && s.boot === true)]
    }
    if (v.build) {
      const parts = v.build.map((_, i) => order[i] === i && unique(order, i) && s[i] === key[i])
      const inspected = parts.every(Boolean) && s.inspect === true
      return [...parts.flatMap(ok => Array(4).fill(ok)), ...Array(3).fill(inspected),
        ...Array(3).fill(inspected && s.boot === true)]
    }
    const before = (a, b) => order.includes(a) && order.indexOf(a) < order.indexOf(b)
    const deps = [[], [], [1], [2], [], [], [0], [], [0], [0, 7, 8], [0, 6], [0]]
    const ok = deps.map(
      (requires, i) => s[i] === key[i] && unique(order, i) && requires.every((a) => before(a, i)),
    )
    return [...ok, s.inspect === true, ok.every(Boolean) && s.inspect === true && s.boot === true]
  }
  if (id === 'h15') {
    const ok = v.items.map((_, i) => s.off === true && s[i] === key[i])
    return [
      ...ok,
      s.inspect === true,
      s.off === true,
      s.bootDevice === key.bootDevice,
      ok.every(Boolean) && s.off === true && s.bootDevice === key.bootDevice && s.boot === true,
    ]
  }
  return Object.entries(key).map(([k, a]) => {
    if ((id === 'n13' || id === 'h14') && /^\d+$/.test(k)) {
      const width = v.fields.length / v.tickets.length
      if (Number(k) % width === width - 1 && !s['apply' + Math.floor(Number(k) / width)]) return false
    }
    if (id === 'n11' && k === '0') {
      const n = host(s[k], v.prefix)
      return n >= 10 && n <= 254
    }
    if (id === 'n14' && k === 'join') return Object.entries(key).every(([k, a]) => s[k] === a)
    if (id === 'n6' && k === 'test') return s.test === true && s.crimp === true
    return s[k] === a
  })
}
export function grade(challenge, state, marks) {
  const objectives = check(challenge, state)
  return objectives.length
    ? Math.floor((marks * objectives.filter(Boolean).length) / objectives.length)
    : 0
}
export const qualify = (score, pass) => score >= pass
export function ranked(rows) {
  let previous
  return rows.map((r, i) => {
    const rank =
      previous && previous.totalScore === r.totalScore && previous.totalTime === r.totalTime
        ? previous.rank
        : i + 1
    previous = { ...r, rank }
    return previous
  })
}
