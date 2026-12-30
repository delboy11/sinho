import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
export const BIN = 600, BINS = 144
// 구간 파일 → Map(교차로 → {방향 → {clash, runs: Int32Array[시작,끝,상태,시작확실,끝확실 ...]}})  시각은 0.1초
export function load(file) {
  const buf = gunzipSync(readFileSync(file)), m = new Map()
  let i = 0, cur = null
  const flush = () => { if (cur) cur.runs = Int32Array.from(cur.runs) }
  while (i < buf.length) {
    if (buf[i] === 83) { const e = buf.indexOf(10, i), [, id, d, c] = buf.toString('latin1', i, e).split(' '); flush(); cur = { clash: +c, runs: [] }; if (!m.has(id)) m.set(id, {}); m.get(id)[d] = cur; i = e + 1 }
    else { let n = 0, neg = false; for (;;) { const c = buf[i++]; if (c === 45) neg = true; else if (c === 32 || c === 10) { cur.runs.push(neg ? -n : n); n = 0; neg = false; if (c === 10) break } else n = n * 10 + c - 48 } }
  }
  flush(); return m
}
// 초마다 상태(0 모름, 1 빨강, 2 초록, 3 깜빡임). 구간 가운데가 아니라 초의 한가운데(t+0.5) 기준
export function perSecond(runs) {
  const s = new Uint8Array(86400)
  for (let k = 0; k < runs.length; k += 5) { const a = Math.max(0, Math.ceil(runs[k] / 10 - 0.5)), b = Math.min(86400, Math.ceil(runs[k + 1] / 10 - 0.5)); for (let t = a; t < b; t++) s[t] = runs[k + 2] }
  return s
}
