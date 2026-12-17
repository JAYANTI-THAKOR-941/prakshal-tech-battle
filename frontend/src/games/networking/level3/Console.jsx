import { useRef, useEffect, useState } from 'react'
export function simulate(cmd, p) {
  const [name, arg, extra] = cmd.split(' ')
  const ip = p + '20',
    gw = p + '1',
    mac = '02-03-44-52-01-20'
  if (cmd === 'help')
    return 'ipconfig [/all] • ping <host> • tracert <host> • hostname • getmac • nslookup <name>'
  if (cmd === 'hostname') return 'LAB-PC20'
  if (cmd === 'getmac') return 'Physical Address    Adapter\n' + mac + '   Ethernet'
  if (cmd === 'ipconfig' || cmd === 'ipconfig /all')
    return (
      'Ethernet adapter Lab\n  IPv4 Address . . . ' +
      ip +
      '\n  Subnet Mask  . . . 255.255.255.0\n  Default Gateway . ' +
      gw +
      (arg
        ? '\n  DNS Server . . . . ' + gw + '\n  Physical Address . ' + mac + '\n  DHCP Enabled . . . Yes'
        : '')
    )
  if (!extra && arg && ['nslookup', 'ping', 'tracert'].includes(name)) {
    const host = arg === 'lab.test' ? '10.0.0.5' : arg
    if (name === 'nslookup')
      return (
        'Server:  ' +
        gw +
        '\n' +
        (arg === 'lab.test' ? 'Name: lab.test\nAddress: 10.0.0.5' : 'Non-existent domain')
      )
    if (![ip, gw, '127.0.0.1', '10.0.0.5'].includes(host))
      return host.startsWith(p) ? 'Destination host unreachable.' : 'Request timed out.'
    if (name === 'tracert')
      return (
        'Tracing route to ' +
        arg +
        '\n  1   1 ms  ' +
        (host === '10.0.0.5' ? gw + '\n  2   3 ms  ' + host : host) +
        '\nTrace complete.'
      )
    return 'Reply from ' + host + ': bytes=32 time=2ms TTL=64\nPackets: Sent = 1, Received = 1, Lost = 0'
  }
  return 'Invalid syntax. Enter help for virtual commands.'
}
export default function Console({ v, s, set }) {
  const [line, type] = useState(''),
    [waiting, wait] = useState(false),
    [pos, seek] = useState(-1),
    panel = useRef()
  const history = s.history || []
  useEffect(() => {
    panel.current.scrollTop = panel.current.scrollHeight
  }, [history, waiting])
  function run(e) {
    e.preventDefault()
    if (!line.trim() || waiting) return
    const cmd = line.trim().replace(/\s+/g, ' ').toLowerCase()
    type('')
    seek(-1)
    wait(true)
    setTimeout(() => {
      set({ history: [...history, cmd].slice(-100) })
      wait(false)
    }, 250)
  }
  function keys(e) {
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      const next = Math.min(history.length - 1, Math.max(-1, pos + (e.key === 'ArrowUp' ? 1 : -1)))
      seek(next)
      type(history.at(-1 - next) && next >= 0 ? history.at(-1 - next) : '')
    }
  }
  return (
    <div className="stack">
      <div className="options">
        {v.tasks.map((t) => (
          <span className="tag" key={t}>
            {t}
          </span>
        ))}
      </div>
      <div className="terminal" ref={panel}>
        <pre>LabOS • Simulated command prompt{'\n'}Type help to view commands.</pre>
        {history.map((line, i) => (
          <pre key={i}>{'Lab> ' + line + '\n' + simulate(line, v.prefix)}</pre>
        ))}
        <form className="row" onSubmit={run}>
          Lab&gt;{' '}
          {waiting ? (
            '…'
          ) : (
            <input
              aria-label="Command"
              autoFocus
              value={line}
              onChange={(e) => type(e.target.value)}
              onKeyDown={keys}
              maxLength={110}
            />
          )}
        </form>
      </div>
    </div>
  )
}
