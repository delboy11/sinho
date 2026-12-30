export type Signal = {
  /** 횡단보도 번호 */
  no: number
  /** 교차로에서 횡단보도가 있는 쪽 */
  side: string
  position: [lat: number, lng: number]
}

export type Junction = {
  id: string
  name: string
  /** 한 주기(초) */
  cycle: number
  /** 0시 기준으로 1번 신호가 처음 켜지는 시각(초) */
  offset: number
  /** [1번 초록, 대기, 2번 초록, 대기, ...] 순서의 구간 길이(초). 합은 cycle과 같아야 함 */
  segments: number[]
  signals: Signal[]
  /** 화면에 카드를 놓는 순서(횡단보도 번호). 실제 위치와 맞춤 */
  layout: number[]
}

export const junctions: Junction[] = [
  {
    id: 'narusangga',
    name: '나루상가 사거리',
    cycle: 170,
    offset: 35,
    segments: [23, 25, 27, 19, 27, 12, 27, 10],
    signals: [
      { no: 1, side: '남동쪽', position: [37.19463, 127.07503] },
      { no: 2, side: '북서쪽', position: [37.19491, 127.074654] },
      { no: 3, side: '남서쪽', position: [37.19464, 127.074644] },
      { no: 4, side: '북동쪽', position: [37.19491, 127.074964] },
    ],
    layout: [2, 4, 3, 1],
  },
  {
    id: 'jaramoe',
    name: '자라뫼 근처',
    cycle: 170,
    offset: 154,
    segments: [25, 11, 25, 13, 19, 77],
    signals: [
      { no: 1, side: '북쪽', position: [37.192668, 127.080435] },
      { no: 2, side: '남쪽', position: [37.192336, 127.080356] },
      { no: 3, side: '서쪽', position: [37.192431, 127.080236] },
    ],
    layout: [1, 3, 2],
  },
]

/** JS의 %는 음수를 그대로 돌려주므로 항상 0 이상이 되게 보정 */
function mod(n: number, m: number) {
  return ((n % m) + m) % m
}

/** 접속한 기기의 시간대와 상관없이 한국 시간 기준 0시부터 지난 초 */
export function secondsOfDayKST(ms: number) {
  return mod(Math.floor(ms / 1000) + 9 * 3600, 86400)
}

export type SignalState = {
  isGreen: boolean
  /** 다음에 바뀔 때까지 남은 초 */
  remain: number
  /** 지금 상태가 유지되는 전체 길이(초) */
  duration: number
}

export function signalState(junction: Junction, no: number, total: number): SignalState {
  const index = (no - 1) * 2
  const start = junction.segments.slice(0, index).reduce((a, b) => a + b, 0)
  const elapsed = mod(total - junction.offset - start, junction.cycle)
  const green = junction.segments[index]

  return elapsed < green
    ? { isGreen: true, remain: green - elapsed, duration: green }
    : { isGreen: false, remain: junction.cycle - elapsed, duration: junction.cycle - green }
}

export function junctionCenter(junction: Junction): [lat: number, lng: number] {
  const n = junction.signals.length
  return [
    junction.signals.reduce((a, s) => a + s.position[0], 0) / n,
    junction.signals.reduce((a, s) => a + s.position[1], 0) / n,
  ]
}

export function formatClock(total: number) {
  return [total / 3600, (total % 3600) / 60, total % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':')
}
