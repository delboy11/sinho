// node export.mjs <build.mjs가 만든 파일 앞이름> <v2xCrossroadMapInformation.csv> <timetable.json>
import { readFileSync, writeFileSync } from 'node:fs'

const [prefix, mapFile, out] = process.argv.slice(2)
const TRIM = 1 // 계획이 바뀌는 시각은 날마다 조금 달라서 구간 양 끝 10분을 버림
const MIN = 3
// T-Data의 보행신호 이름은 걷는 방향이라, 횡단보도가 놓인 쪽은 반시계로 90도 돌린 곳임
const LEG = { NT: 'W', NE: 'NW', ET: 'N', SE: 'NE', ST: 'E', SW: 'SE', WT: 'S', NW: 'SW' }
const KINDS = { wd: 'weekday', mon: 'monday', sat: 'saturday', sun: 'sunday' }

const places = new Map(
  readFileSync(mapFile, 'utf8').trim().split(/\r?\n/).slice(1).map((line) => {
    const [id, name, lat, lng] = line.split(',').map((x) => x.replaceAll('"', '').trim())
    return [id, { id, name, lat: +(+lat).toFixed(6), lng: +(+lng).toFixed(6) }]
  }),
)
const items = new Map()
for (const [kind, key] of Object.entries(KINDS)) {
  for (const [id, dirs] of Object.entries(JSON.parse(readFileSync(`${prefix}-${kind}.json`, 'utf8')))) {
    const place = places.get(id)
    if (!place || !(place.lat > 37.3 && place.lat < 37.8 && place.lng > 126.6 && place.lng < 127.4)) continue
    const legs = {}
    for (const [dir, segments] of Object.entries(dirs)) {
      const kept = segments
        .map(([from, to, ...plan]) => [from === 0 ? 0 : from + TRIM, to === 144 ? 144 : to - TRIM, ...plan])
        .filter(([from, to]) => to - from >= MIN)
      if (kept.length) legs[LEG[dir]] = kept
    }
    if (!Object.keys(legs).length) continue
    if (!items.has(id)) items.set(id, { ...place })
    items.get(id)[key] = legs
  }
}
writeFileSync(out, JSON.stringify([...items.values()].sort((a, b) => a.id - b.id)))
console.log(`교차로 ${items.size}곳, 횡단보도 ${[...items.values()].reduce((n, x) => n + new Set(Object.values(KINDS).flatMap((k) => Object.keys(x[k] ?? {}))).size, 0)}개`)
