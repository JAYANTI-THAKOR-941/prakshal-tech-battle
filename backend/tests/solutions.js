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
      return { ...key, order: Array.from({ length: v.build?.length ?? 12 }, (_, i) => i) }
    default:
      return { ...key }
  }
}
