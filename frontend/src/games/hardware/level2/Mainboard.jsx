import { useRef, useEffect } from 'react'
// Logical ATX service diagram. All numbered targets live in the same percentage space.
export default function Mainboard() {
  const canvas = useRef()
  useEffect(() => {
    const g = canvas.current.getContext('2d')
    const rect = (x, y, w, h, c) => {
      g.fillStyle = c
      g.fillRect(x, y, w, h)
    }
    const disc = (x, y, r, c) => {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, y, r, 0, Math.PI * 2)
      g.fill()
    }
    const metal = g.createLinearGradient(0, 0, 790, 800)
    ;['#eee', '#717c83', '#fff', '#636d78', '#b0bfc5'].forEach((c, i) => metal.addColorStop(i / 4, c))
    const black = '#161c21',
      gold = '#e3b863',
      silver = '#acb4bc'
    rect(0, 0, 800, 800, '#193d37')
    for (let i = 0; i < 100; i++) {
      g.strokeStyle = i % 4 ? '#22544c' : '#617344'
      g.lineWidth = 1.6
      g.beginPath()
      g.moveTo(i * 8, 0)
      g.lineTo(i * 8, 395 - i)
      g.lineTo(i * 8 + 153, 548 - i)
      g.lineTo(i * 8 + 153, 800)
      g.stroke()
      for (let j = 0; j < 8; j++) disc((i * 73 + j * 37) % 800, (j * 79 + i * 101) % 800, 1.6, gold)
    }
    const pins = (x, y, n, m, step = 13) => {
      rect(x - 6, y - 6, n * step + 12, m * step + 12, black)
      for (let i = 0; i < n; i++)
        for (let j = 0; j < m; j++) {
          rect(x + i * step, y + j * step, step - 2, step - 2, '#616c71')
          rect(x + i * step + 1, y + j * step + 1, step - 5, step - 5, '#111517')
          rect(x + i * step + step / 2 - 2, y + j * step + step / 2 - 2, 3, 3, gold)
        }
    }
    for (const x of [25, 775])
      for (const y of [22, 457, 775]) {
        disc(x, y, 11, metal)
        disc(x, y, 6, black)
      }
    for (let i = 0; i < 6; i++) {
      rect(0, 76 + i * 62, 83, 54, metal)
      rect(6, 85 + i * 62, 60, 35, '#657178')
    }
    rect(274, 165, 184, 182, metal)
    rect(284, 175, 164, 162, black)
    for (let y = 180; y < 335; y += 5) for (let x = 289; x < 445; x += 5) rect(x, y, 3, 3, gold)
    rect(330, 221, 75, 69, black)
    for (let i = 0; i < 12; i++) {
      rect(150 + i * 29, 97, 24, 30, metal)
      disc(217, 166 + i * 16, 7, silver)
      disc(217, 166 + i * 16, 4, '#56758a')
    }
    for (let i = 0; i < 4; i++) {
      const x = 520 + i * 33
      rect(x, 105, 22, 318, i % 2 ? silver : black)
      rect(x + 8, 111, 5, 301, '#0d1117')
      rect(x, 250, 21, 7, '#8d9da6')
      rect(x - 2, 105, 26, 17, metal)
      rect(x - 2, 406, 26, 17, metal)
    }
    for (let i = 0; i < 3; i++) {
      const w = i === 1 ? 170 : 376,
        y = 489 + i * 57
      rect(100, y, w, 29, i === 0 ? metal : black)
      rect(108, y + 10, w - 16, 10, '#090b10')
      rect(159, y + 1, 6, 24, silver)
      for (let k = 0; k < w - 22; k += 5) rect(114 + k, y + 9, 2, 3, gold)
    }
    for (let i = 0; i < 4; i++) {
      rect(680, 544 + i * 35, 112, 28, black)
      rect(687, 552 + i * 35, 92, 7, gold)
    }
    disc(375, 662, 47, black)
    disc(375, 662, 41, metal)
    disc(375, 662, 34, '#b5bdc3')
    rect(496, 503, 146, 145, black)
    for (let i = 0; i < 13; i++) rect(503 + i * 10, 510, 6, 131, metal)
    rect(204, 426, 268, 30, '#2b4c4c')
    rect(462, 412, 18, 57, black)
    for (let i = 0; i < 18; i++) rect(454, 414 + i * 3, 9, 1.7, gold)
    disc(216, 441, 10, metal)
    disc(216, 441, 5, black)
    pins(687, 199, 2, 12, 19)
    pins(132, 33, 4, 2, 22)
    pins(457, 89, 4, 1, 15)
    pins(616, 720, 6, 2, 16)
    for (let i = 0; i < 6; i++) {
      rect(75 + i * 78, 717, 55, 42, black)
      for (let j = 0; j < 8; j++) rect(79 + i * 78 + j * 6, 712, 2, 6, silver)
    }
  }, [])
  return (
    <canvas
      ref={canvas}
      width="800"
      height="800"
      aria-label="Mainboard component layout"
      style={{ width: '100%' }}
    />
  )
}
