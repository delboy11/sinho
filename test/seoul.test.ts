import assert from 'node:assert/strict'
import type { Intersection } from '../src/seoul/timetable.ts'
import { dayInfoKST, distance, hasSignalNow, legsOf, legState, nextStart } from '../src/seoul/timetable.ts'

const at = (text: string) => Date.parse(`${text}+09:00`)

// 요일 종류. 월요일은 0~6시만 따로
assert.deepEqual(dayInfoKST(at('2027-01-05T03:00:00')), { holiday: false, type: 'weekday' })
assert.equal(dayInfoKST(at('2027-01-04T05:59:59')).type, 'monday')
assert.equal(dayInfoKST(at('2027-01-04T06:00:00')).type, 'weekday')
assert.equal(dayInfoKST(at('2027-01-02T23:59:59')).type, 'saturday')
assert.equal(dayInfoKST(at('2027-01-03T00:00:00')).type, 'sunday')
assert.equal(dayInfoKST(at('2027-01-01T12:00:00')).holiday, true)

// 1시부터 2시까지, 100초마다 20초에 켜져서 10초 켜지고 15초 깜빡임
const item: Intersection = {
  id: '1',
  name: '시험',
  lat: 37.5,
  lng: 127,
  weekday: { S: [[6, 12, 100, 20, 10, 15]], N: [[6, 12, 100, 90, 10, 5, 40, 10, 5]] },
}
const day = at('2027-01-05T00:00:00')
const state = (leg: 'N' | 'S', second: number) => legState(item, leg, day + second * 1000)

assert.deepEqual(legsOf(item), ['N', 'S'])
assert.deepEqual(state('S', 3800 + 20), { light: 'go', remain: 25, duration: 25 })
assert.deepEqual(state('S', 3800 + 29), { light: 'go', remain: 16, duration: 25 })
assert.deepEqual(state('S', 3800 + 30), { light: 'flash', remain: 15, duration: 25 })
assert.deepEqual(state('S', 3800 + 44), { light: 'flash', remain: 1, duration: 25 })
assert.deepEqual(state('S', 3800 + 45), { light: 'stop', remain: 75, duration: 75 })
assert.deepEqual(state('S', 3800 + 119), { light: 'stop', remain: 1, duration: 75 })

// 주기가 넘어가는 자리에 걸친 초록불, 한 주기에 두 번 켜지는 초록불
assert.deepEqual(state('N', 3800 + 90), { light: 'go', remain: 15, duration: 15 })
assert.deepEqual(state('N', 3800 + 102), { light: 'flash', remain: 3, duration: 15 })
assert.deepEqual(state('N', 3800 + 105), { light: 'stop', remain: 35, duration: 35 })

// 시간표가 없는 때는 지어내지 않음
assert.equal(state('S', 3599), null)
assert.equal(state('S', 7200), null)
assert.deepEqual(state('S', 7199), { light: 'stop', remain: null, duration: null })
assert.equal(legState(item, 'E', day + 4000_000), null)
assert.equal(legState(item, 'S', at('2027-01-01T01:10:00')), null)
assert.equal(legState(item, 'S', at('2027-01-02T01:10:00')), null)
assert.equal(hasSignalNow(item, day + 4000_000), true)
assert.equal(hasSignalNow(item, day), false)

assert.equal(nextStart(item, 'S', day + 5_000), day + 3600_000)
assert.equal(nextStart(item, 'S', day + 7200_000), null)
assert.equal(nextStart(item, 'E', day), null)

assert.ok(Math.abs(distance(37.5, 127, 37.501, 127) - 111) < 1)
console.log('서울 시간표 테스트 통과')
