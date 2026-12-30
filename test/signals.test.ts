// 하루 86,400초 전부를 돌려보는 테스트. 실행: npm test
import assert from 'node:assert/strict'
import { junctions, secondsOfDayKST, signalState } from '../src/lib/signals.ts'

for (const junction of junctions) {
  const { cycle, segments, signals, layout } = junction
  assert.equal(segments.reduce((a, b) => a + b, 0), cycle, `${junction.name}: 구간 합이 주기와 다름`)
  assert.deepEqual([...layout].sort(), signals.map((s) => s.no), `${junction.name}: 카드 배치에 빠진 신호`)

  const greens = signals.map(() => 0)
  const wholeCycles = Math.floor(86400 / cycle)
  for (let total = 0; total < 86400; total++) {
    const states = signals.map((s) => signalState(junction, s.no, total))
    states.forEach(({ isGreen, remain, duration }, i) => {
      assert(remain >= 1 && remain <= duration, `${junction.name} ${total}초: 남은 시간 ${remain}`)
      if (isGreen && total < wholeCycles * cycle) greens[i]++
      if (total === 86399) return // 자정에는 0시 기준으로 다시 맞춤
      const next = signalState(junction, signals[i].no, total + 1)
      assert(
        remain > 1 ? next.isGreen === isGreen && next.remain === remain - 1 : next.isGreen !== isGreen,
        `${junction.name} ${signals[i].no}번 ${total}초: 초가 건너뜀`,
      )
    })
    assert(states.filter((s) => s.isGreen).length <= 1, `${junction.name} ${total}초: 초록불이 겹침`)
  }
  assert.deepEqual(greens.map((g) => g / wholeCycles), signals.map((_, i) => segments[i * 2]))
}

assert.equal(secondsOfDayKST(Date.parse('2026-01-01T00:00:00+09:00')), 0)
assert.equal(secondsOfDayKST(Date.parse('2026-01-01T23:59:59+09:00')), 86399)
console.log('통과: 두 교차로 86,400초 전부 정상')
