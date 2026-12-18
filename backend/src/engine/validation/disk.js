// Each exercise starts from its own disk. Only the server receives the solution log.
const volume = (letter, name, size, used, fs = 'NTFS') => ({ letter, name, size, used, fs })
const free = size => ({ size })
export function diskChallenge(view, shuffle) {
  const system = volume('C', 'Windows', 150, 98)
  const create = shuffle([100, 120, 150])[0]
  const shrink = shuffle([40, 60, 80])[0]
  const grow = shuffle([50, 75, 100])[0]
  const letter = shuffle(['G', 'H', 'K'])[0]
  const key = {}
  const cases = []
  function add(title, brief, parts, commands) {
    const index = cases.length
    key[index] = commands
    cases.push({ title, brief, parts: [system, ...parts], steps: commands.length })
  }
  add('Create a volume',
    `Create a ${create} GB simple volume in the unallocated space. Assign E: and use NTFS. Keep the remaining space unallocated.`,
    [volume('D', 'Projects', 150, 92), free(200)],
    [{ op: 'create', target: 2, size: create, letter: 'E', fs: 'NTFS' }])
  add('Prepare a transfer drive',
    `Quick-format the 24 GB RAW volume as FAT32, then change its drive letter from F: to ${letter}:.`,
    [volume('D', 'Archive', 250, 146), volume('F', 'Transfer', 24, 0, 'RAW'), free(76)],
    [{ op: 'format', target: 2, fs: 'FAT32', mode: 'Quick' }, { op: 'letter', target: 2, letter }])
  add('Split a data volume',
    `Shrink Data (D:) by ${shrink} GB. Create a new NTFS volume E: using all the space you released.`,
    [volume('D', 'Data', 350, 198)],
    [{ op: 'shrink', target: 1, size: shrink }, { op: 'create', target: 2, size: shrink, fs: 'NTFS', letter: 'E' }])
  add('Expand a workspace',
    `Increase Workspace (D:) to ${150 + grow} GB using adjacent unallocated space. Leave Backup (F:) unchanged.`,
    [volume('D', 'Workspace', 150, 130), free(120), volume('F', 'Backup', 80, 45)],
    [{ op: 'extend', target: 1, size: grow }])
  add('Reclaim unused space',
    'Delete the empty Temp (E:) volume. Extend Projects (D:) into all the released space. Keep Archive (F:) intact.',
    [volume('D', 'Projects', 150, 130), volume('E', 'Temp', 80, 0), volume('F', 'Archive', 120, 83)],
    [{ op: 'delete', target: 2 }, { op: 'extend', target: 1, size: 80 }])
  return { view: { ...view, activity: 'disk-management', count: cases.length, cases }, key }
}
