export function solve({ view: v, key }) {
  switch (v.id) {
    case 'n8':
      return Object.fromEntries(v.words.flatMap(({ cells }, i) =>
        cells.map((cell, j) => [cell, key[i][j]]),
      ))
    case 'n12':
      return { history: Object.values(key) }
    case 'n15':
      return {
        ...Array.from({ length: 8 }, (_, i) => ({
          ip: v.prefix + (i === 0 ? 1 : i === 7 ? 50 : 10 + i),
          mask: '255.255.255.0',
          gateway: v.prefix + '1',
          port: i + 1,
        })),
        test: true,
      }
    case 'h10':
      if (v.rig === 'pc-shop') return {
        ...v.build.map((_, i) => key[i]), chassis: v.cases[0].name,
        purchased: true, order: [0,1,2,3,4,5], inspect: true, boot: true,
      }
      return { ...key, order: Array.from({ length: v.build?.length ?? 12 }, (_, i) => i) }
    default:
      return { ...key }
  }
}
