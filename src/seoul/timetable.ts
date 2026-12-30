import { secondsOfDayKST } from '../lib/signals.ts'

/** 횡단보도가 교차로의 어느 쪽에 있는지 */
export type Leg = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW'

/**
 * [시작 칸, 끝 칸, 주기, 초록 시작, 켜짐 길이, 깜빡임 길이, (초록이 여러 번이면 이어서 세 개씩)]
 * 칸은 10분 단위(0~144), 나머지는 초. 초록 시작은 0시부터 센 초를 주기로 나눈 나머지
 */
export type Segment = number[]
export type Schedule = Partial<Record<Leg, Segment[]>>
/** 서울 신호는 토요일과 일요일이 다르고, 월요일 0~6시는 다른 평일 새벽과 다름 */
export type DayType = 'weekday' | 'monday' | 'saturday' | 'sunday'

export type Intersection = {
  id: string
  name: string
  lat: number
  lng: number
} & Partial<Record<DayType, Schedule>>

export const LEG_NAMES: Record<Leg, string> = {
  N: '북쪽',
  NE: '북동쪽',
  E: '동쪽',
  SE: '남동쪽',
  S: '남쪽',
  SW: '남서쪽',
  W: '서쪽',
  NW: '북서쪽',
}
/** 카드를 놓는 순서 */
export const LEG_ORDER: Leg[] = ['NW', 'N', 'NE', 'W', 'E', 'SW', 'S', 'SE']

const BIN = 600
const LOOKAHEAD = 330
/** 월요일 새벽 시간표를 쓰는 마지막 칸(06:00) */
const DAWN = 36

/** 신호 시간이 평소와 다를 수 있어서 시간표를 쓰지 않는 날. 해마다 추가해야 함 */
const HOLIDAYS = new Set([
  '2027-01-01',
  '2027-02-06',
  '2027-02-07',
  '2027-02-08',
  '2027-02-09',
  '2027-03-01',
  '2027-05-01',
  '2027-05-03',
  '2027-05-05',
  '2027-05-13',
  '2027-06-06',
  '2027-07-17',
  '2027-07-19',
  '2027-08-15',
  '2027-08-16',
  '2027-09-14',
  '2027-09-15',
  '2027-09-16',
  '2027-10-03',
  '2027-10-04',
  '2027-10-09',
  '2027-10-11',
  '2027-12-25',
  '2027-12-27',
])

export function dayInfoKST(ms: number): { holiday: boolean; type: DayType } {
  const kst = new Date(ms + 9 * 3600_000)
  const day = kst.getUTCDay()
  const dawn = Math.floor(secondsOfDayKST(ms) / BIN) < DAWN
  return {
    holiday: HOLIDAYS.has(kst.toISOString().slice(0, 10)),
    type: day === 0 ? 'sunday' : day === 6 ? 'saturday' : day === 1 && dawn ? 'monday' : 'weekday',
  }
}

type Light = 'go' | 'flash' | 'stop'

function lightAt(item: Intersection, leg: Leg, ms: number): Light | null {
  const { holiday, type } = dayInfoKST(ms)
  if (holiday) return null
  const total = secondsOfDayKST(ms)
  const bin = Math.floor(total / BIN)
  const segment = item[type]?.[leg]?.find(([from, to]) => bin >= from && bin < to)
  if (!segment) return null
  const cycle = segment[2]
  for (let i = 3; i < segment.length; i += 3) {
    const since = (((total - segment[i]) % cycle) + cycle) % cycle
    if (since < segment[i + 1]) return 'go'
    if (since < segment[i + 1] + segment[i + 2]) return 'flash'
  }
  return 'stop'
}

export type LegState = {
  light: Light
  /** 초록불이 꺼지거나 켜질 때까지 남은 초. 그 전에 시간표가 끊기면 null */
  remain: number | null
  /** 지금 색이 유지되는 전체 길이(초) */
  duration: number | null
}

const isGreen = (light: Light | null) => light === 'go' || light === 'flash'

export function legState(item: Intersection, leg: Leg, ms: number): LegState | null {
  const light = lightAt(item, leg, ms)
  if (!light) return null
  const until = (step: 1 | -1) => {
    for (let i = 1; i <= LOOKAHEAD; i++) {
      const next = lightAt(item, leg, ms + step * i * 1000)
      if (!next) return null
      if (isGreen(next) !== isGreen(light)) return i
    }
    return null
  }
  const remain = until(1)
  const passed = until(-1)
  return { light, remain, duration: remain && passed ? remain + passed - 1 : null }
}

/** 시간표가 없는 때, 오늘 안에서 다시 나오는 시각(ms). 없으면 null */
export function nextStart(item: Intersection, leg: Leg, ms: number): number | null {
  const total = secondsOfDayKST(ms)
  const midnight = Math.floor(ms / 1000 - total) * 1000
  for (let bin = Math.floor(total / BIN) + 1; bin < 144; bin++) {
    const at = midnight + bin * BIN * 1000
    if (lightAt(item, leg, at)) return at
  }
  return null
}

export function legsOf(item: Intersection): Leg[] {
  return LEG_ORDER.filter((leg) =>
    [item.weekday, item.monday, item.saturday, item.sunday].some((schedule) => schedule?.[leg]),
  )
}

/** 지금 시간표가 있는 횡단보도가 하나라도 있는지 */
export function hasSignalNow(item: Intersection, ms: number) {
  return legsOf(item).some((leg) => lightAt(item, leg, ms) !== null)
}

/** 서울 근처에서 쓰는 두 지점 사이 거리(m) */
export function distance(aLat: number, aLng: number, bLat: number, bLng: number) {
  return Math.hypot((aLng - bLng) * 88_200, (aLat - bLat) * 111_000)
}
