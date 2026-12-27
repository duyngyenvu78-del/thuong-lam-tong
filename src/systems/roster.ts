/** Sinh ứng viên, tọa hóa, kế vị: những thay đổi trên danh sách môn nhân */
import { GIVEN_COUNT, SURNAME_COUNT } from '../data/names'
import { ELEMENTS } from '../data/items'
import { LIFESPAN } from '../data/realms'
import { rollTraits, isGood } from '../data/traits'
import type { Ancestor, Candidate, Disciple, GameState, GoodTrait, LogEntry, Named, Root } from '../types/game'

export const pick = <T,>(list: readonly T[], roll = Math.random()): T => list[Math.floor(roll * list.length)]
const int = (n: number) => Math.floor(Math.random() * n)

export const named = ({ name, nameKey, nameParts, gender }: Named): Named => ({ name, nameKey, nameParts, gender })

export function addLog(g: GameState, entry: Omit<LogEntry, 'year'>) {
  g.log = [{ year: Math.floor(g.days / 360) + 1, ...entry }, ...g.log].slice(0, 80)
}

/** Linh căn càng quý càng hiếm */
function rollRoot(): Root {
  const r = Math.random()
  return r < 0.35 ? 'five' : r < 0.65 ? 'four' : r < 0.87 ? 'triple' : r < 0.97 ? 'dual' : 'heaven'
}

export function refreshCandidates(g: GameState) {
  g.candidates = Array.from({ length: 3 }, (): Candidate => {
    const id = g.nextId++
    return {
      id: `c${id}`,
      gender: pick(['m', 'f'] as const),
      nameParts: [int(SURNAME_COUNT), int(GIVEN_COUNT)],
      root: rollRoot(),
      element: pick(ELEMENTS),
      age: 14 + int(12),
      lifespan: LIFESPAN[0] - 6 + int(13),
      portrait: 4 + int(60),
      traits: rollTraits(),
    }
  })
}

export function returnGear(g: GameState, d: Disciple) {
  for (const id of [d.weapon, d.armor, d.technique]) if (id) g.inventory[id] = (g.inventory[id] ?? 0) + 1
  d.weapon = d.armor = d.technique = null
}

/** Gỡ một người khỏi cây; đồ đệ của họ chuyển lên sư công */
export function detach(g: GameState, d: Disciple) {
  for (const x of g.disciples) if (x.parentId === d.id) x.parentId = d.parentId
  if (g.expedition?.team.includes(d.id)) g.expedition = null
  g.disciples = g.disciples.filter((x) => x.id !== d.id)
}

export function generationOf(g: GameState, d: Disciple): number {
  let depth = 1
  for (let p = d.parentId; p && depth < 10; depth++) p = g.disciples.find((x) => x.id === p)?.parentId ?? null
  return depth
}

/** Lập linh vị trong Từ Đường */
function enshrine(g: GameState, d: Disciple, cause: Ancestor['cause']) {
  const traits = [d.traits[0], d.inherited?.trait].filter((x): x is GoodTrait => !!x && isGood(x))
  const ancestor: Ancestor = {
    ...named(d),
    id: `a${g.nextId++}`,
    year: Math.floor(g.days / 360) + 1,
    cause,
    realm: d.realm,
    layer: d.layer,
    rank: d.isMaster ? 'master' : d.topRank,
    generation: generationOf(g, d),
    trials: d.trials,
    age: Math.floor(d.age),
    lifespan: d.lifespan,
    portrait: d.portrait,
    traits,
  }
  g.ancestors = [ancestor, ...g.ancestors]
  // Đầy chỗ thì bỏ linh vị cũ nhất chưa được thờ trên đài
  while (g.ancestors.length > 100) {
    const drop = [...g.ancestors].reverse().find((a) => !g.shrineSlotIds.includes(a.id))!
    g.ancestors = g.ancestors.filter((a) => a !== drop)
  }
}

export function die(g: GameState, d: Disciple, cause: Ancestor['cause']) {
  enshrine(g, d, cause)
  addLog(g, { key: `log.death.${cause}`, who: named(d) })
  returnGear(g, d)
  if (!d.isMaster) return detach(g, d)
  // Chưởng môn: giữ bia vị tới khi có người kế vị
  d.fallen = true
  d.training = false
  g.expedition = null
  if (!g.disciples.some((x) => !x.fallen)) g.ending = 'extinct'
}

export function succeed(g: GameState, heirId: string) {
  const old = g.disciples.find((d) => d.isMaster)
  const heir = g.disciples.find((d) => d.id === heirId && !d.fallen)
  if (!old || !heir || heir === old) return
  heir.isMaster = true
  heir.rank = heir.topRank = 'master'
  heir.workAssignment = null
  heir.parentId = null
  old.isMaster = false
  if (old.fallen) {
    for (const x of g.disciples) if (x.parentId === old.id) x.parentId = heir.id
    g.disciples = g.disciples.filter((x) => x !== old)
  } else {
    old.rank = 'elder'
    old.topRank = 'master'
    old.parentId = heir.id
    for (const x of g.disciples) if (x.parentId === old.id && x !== heir) x.parentId = heir.id
  }
  addLog(g, { key: 'log.succession', who: named(heir) })
}
