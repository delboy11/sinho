// node build.mjs <출력 앞이름> 20261223,20261228,... : 폴더에 있는 날짜.runs.gz로 요일 종류별 시간표를 만듦
// 1) 교차로마다 신호 계획(주기 + 횡단보도별 초록 위치) 후보를 모든 날에서 뽑고
// 2) 날마다 10분 칸이 어느 계획인지 맞춘 뒤 3) 같은 종류의 날이 서로 어긋나지 않는 칸만 씀
import { writeFileSync } from 'node:fs'
import { Worker, isMainThread, parentPort, workerData } from 'node:worker_threads'
import { load, perSecond, BIN, BINS } from './lib.mjs'
const CITY = [70, 80, 90, 100, 110, 120, 130, 140, 150, 160, 170, 180, 190, 200, 210, 220, 230, 240]
const near = (x, y, C, d = 1) => { const e = Math.abs(x - y) % C; return Math.min(e, C - e) <= d }
const sameW = (a, b, C) => a.length === b.length && a.every((x, j) => near(x[0], b[j][0], C) && Math.abs(x[1] + x[2] - b[j][1] - b[j][2]) <= 1)

function foldInto(h, x, t0, t1, C) { for (let t = t0; t < t1; t++) if (x[t]) h[(t % C) * 4 + x[t]]++ }
function read(h, C) { const st = new Uint8Array(C); let same = 0, tot = 0, seen = 0; for (let p = 0; p < C; p++) { const r = h[p * 4 + 1], g = h[p * 4 + 2], f = h[p * 4 + 3], n = r + g + f; if (!n) continue; seen++; tot += n; if (r >= g + f) { st[p] = 1; same += r } else { st[p] = g >= f ? 2 : 3; same += g + f } } return { st, q: tot ? same / tot : 0, seen: seen / C, tot } }
function windows(st0, C) { const st = st0.slice(); for (let k = 0; k < 2 * C; k++) if (!st[k % C] && st[(k + C - 1) % C]) st[k % C] = st[(k + C - 1) % C]
  const g = (p) => st[(p + C) % C] >= 2, w = []; for (let p = 0; p < C; p++) if (g(p) && !g(p - 1)) { let a = 0, f = 0; while (a + f < C && g(p + a + f)) { if (st[(p + a + f) % C] === 3) f++; else a++ } w.push([p, a, f]) }
  return w.length && w.length <= 2 && w.every((x) => x[1] + x[2] >= 5) ? w : null }
const alike = (p, q) => p.C === q.C && Object.keys(p.w).some((i) => q.w[i]) && Object.keys(p.w).every((i) => !q.w[i] || (p.w[i].length === q.w[i].length && p.w[i].every((x, j) => near(x[0], q.w[i][j][0], p.C, 2) && Math.abs(x[1] + x[2] - q.w[i][j][1] - q.w[i][j][2]) <= 2)))
const table = (C, w) => { const st = new Uint8Array(C); for (const [p, a, f] of w) for (let i = 0; i < a + f; i++) st[(p + i) % C] = 1; return st }

export const KINDS = ['wd', 'sat', 'sun', 'mon'], DAWN = 36
export const kindOf = (date, b) => { const w = new Date(date.replace(/(....)(..)(..)/, '$1-$2-$3T00:00Z')).getUTCDay(); return w === 6 ? 1 : w === 0 ? 2 : w === 1 && b < DAWN ? 3 : 0 }
export function solve(days, dates) { // days: 날마다 {방향: {clash, runs}}, types: 날마다 0 평일 1 주말
  const dirs = [...new Set(days.flatMap((d) => Object.keys(d)))].sort()
  const sec = days.map((d) => dirs.map((k) => (d[k] && d[k].clash <= 50 ? perSecond(d[k].runs) : null)))
  // 1) 하루의 30분 창마다 계획 후보
  let plans = []
  for (let d = 0; d < days.length; d++) for (let b = 0; b + 3 <= BINS; b++) {
    const t0 = b * BIN, t1 = t0 + 3 * BIN, xs = sec[d]; let first = xs.find(Boolean); if (!first) continue
    let n = 0; for (let t = t0; t < t1; t += 5) if (first[t]) n++; if (n * 5 < 420) continue
    let best = null
    for (const C of CITY) { let q = 1, ok = 0; const w = {}; for (let i = 0; i < dirs.length; i++) if (xs[i]) { const h = new Uint16Array(C * 4); foldInto(h, xs[i], t0, t1, C); const r = read(h, C); if (r.seen < 0.9 || r.tot < 1.8 * C) { q = 0; break } q = Math.min(q, r.q); const v = windows(r.st, C); if (v) { w[i] = v; ok++ } if (q < 0.97) break }
      if (ok && q >= 0.975 && (!best || q > best.q + 0.005)) best = { C, q, w } }
    if (!best) continue
    const hit = plans.find((p) => p.C === best.C && Object.keys(best.w).every((i) => !p.w[i] || sameW(p.w[i], best.w[i], p.C)) && Object.keys(best.w).some((i) => p.w[i]))
    if (hit) { hit.n++; for (const i in best.w) hit.w[i] ??= best.w[i] } else plans.push({ C: best.C, w: best.w, n: 1 })
  }
  plans = plans.filter((p) => p.n >= 2).sort((a, b) => b.n - a.n).slice(0, 30)
  if (!plans.length) return null
  // 2) 칸마다 계획 맞추기. 결과: 계획 번호, -1 기록 부족·애매함, -2 어느 계획도 아님
  const label = () => { const tb = plans.map((p) => Object.fromEntries(Object.entries(p.w).map(([i, w]) => [i, table(p.C, w)])))
    return days.map((_, d) => { const out = new Int8Array(BINS).fill(-1)
      for (let b = 0; b < BINS; b++) { const score = (t0, t1) => plans.map((p, k) => { let n = 0, s = 0, g = 0; for (const i in tb[k]) { const x = sec[d][i]; if (!x) continue; const st = tb[k][i]; for (let t = t0; t < t1; t++) if (x[t]) { n++; const v = x[t] >= 2 ? 1 : 0; g += v; if (st[t % p.C] === v) s++ } } return { n, g, q: n ? s / n : 0 } }), sc = score(b * BIN, b * BIN + BIN)
        let k = -1; sc.forEach((x, i) => { if (x.n && (k < 0 || x.q > sc[k].q)) k = i }); if (k < 0 || sc[k].n < 60 || sc[k].g < 6) continue
        if (sc[k].q < 0.955) { if (sc[k].n >= 90) out[b] = -2; continue }
        const rivals = (z, k) => z.some((x, i) => i !== k && x.n && x.q > z[k].q - 0.03 && !alike(plans[i], plans[k]))
        if (rivals(sc, k)) { // 10분만으로는 헷갈리면 앞뒤 10분까지 같이 봄
          const wide = score(Math.max(0, b - 1) * BIN, Math.min(BINS, b + 2) * BIN); let m = -1; wide.forEach((x, i) => { if (x.n && (m < 0 || x.q > wide[m].q)) m = i })
          if (wide[m].q < 0.97 || sc[m].q < 0.955 || rivals(wide, m)) continue
          k = m
        }
        out[b] = k }
      return out }) }
  let lab = label()
  // 맞춘 칸을 전부 모아 초록 위치를 다시 다듬고, 두 날 이상에서 나온 계획만 남김
  plans = plans.map((p, k) => { const w = {}; let nd = 0, most = 0; for (let d = 0; d < days.length; d++) { let c = 0; for (const v of lab[d]) if (v === k) c++; if (c) nd++; most = Math.max(most, c) } if (nd < 2 && most < 3) return null
    for (const i in p.w) { const h = new Uint32Array(p.C * 4); for (let d = 0; d < days.length; d++) if (sec[d][i]) for (let b = 0; b < BINS; b++) if (lab[d][b] === k) foldInto(h, sec[d][i], b * BIN, b * BIN + BIN, p.C); const r = read(h, p.C), v = windows(r.st, p.C); if (v && r.q >= 0.975 && r.seen >= 0.95) w[i] = v }
    return Object.keys(w).length ? { ...p, w } : null }).filter(Boolean)
  if (!plans.length) return null
  lab = label()
  // 3) 요일 종류별 시간표: 본 날이 모두 같은 계획일 때만 씀. 1시간 이하 빈칸은 앞뒤가 같으면 이음
  const res = KINDS.map(() => ({}))
  for (let kind = 0; kind < 4; kind++) { const fin = new Int8Array(BINS).fill(-1), bad = new Uint8Array(BINS)
    for (let b = 0; b < BINS; b++) { const v = days.flatMap((_, d) => (kindOf(dates[d], b) === kind ? [lab[d][b]] : [])), ks = [...new Set(v.filter((x) => x >= 0))]; if (v.includes(-2) || ks.some((x) => x !== ks[0] && !alike(plans[x], plans[ks[0]]))) bad[b] = 1; else if (ks.length) fin[b] = ks[0] }
    const seen = fin.slice(), side = (b, step) => { for (let q = b + step, i = 0; i < 6 && q >= 0 && q < BINS && !bad[q]; i++, q += step) if (seen[q] >= 0) return seen[q]; return -1 }
    for (let b = 0; b < BINS; b++) if (seen[b] < 0 && !bad[b]) { const l = side(b, -1); if (l >= 0 && l === side(b, 1)) fin[b] = l }
    for (let b = 0; b < BINS; ) { const k = fin[b]; let e = b + 1; while (e < BINS && fin[e] === k) e++
      if (k >= 0 && e - b >= 2) for (const i in plans[k].w) { const C = plans[k].C, st = table(C, plans[k].w[i]); let ok = true, any = false // 횡단보도마다 따로 한 번 더 맞춰 봄
        for (let d = 0; d < days.length && ok; d++) if (sec[d][i] && kindOf(dates[d], b) === kind) { let n = 0, m = 0, g = 0, gm = 0; const x = sec[d][i]; for (let t = b * BIN; t < e * BIN; t++) if (x[t]) { n++; const v = x[t] >= 2 ? 1 : 0; if (v === st[t % C]) m++; if (st[t % C]) { g++; gm += v } } if (n >= 60) { if (m / n < 0.97 || (g >= 10 && gm / g < 0.9)) ok = false; else if (g >= 10) any = true } }
        if (ok && any) (res[kind][dirs[i]] ??= []).push([b, e, C, ...plans[k].w[i].flat()]) }
      b = e } }
  return res
}
if (isMainThread) { const [out, a] = process.argv.slice(2), dates = a.split(','), N = +(process.env.N ?? 10), all = KINDS.map(() => ({}))
  await Promise.all(Array.from({ length: N }, (_, n) => new Promise((ok, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { dates, n, N } }); w.on('message', (m) => m.forEach((x, i) => Object.assign(all[i], x))); w.on('error', no); w.on('exit', ok) })))
  all.forEach((res, i) => { writeFileSync(`${out}-${KINDS[i]}.json`, JSON.stringify(res)); const by = new Uint32Array(24); let sig = 0; for (const o of Object.values(res)) for (const s of Object.values(o)) { sig++; for (const x of s) for (let q = x[0]; q < x[1]; q++) by[(q / 6) | 0]++ }
    if (process.env.SHOW) console.log(KINDS[i], '교차로', Object.keys(res).length, '보행신호', sig, '| 시간대별', [...by].map((x) => Math.round(x / 6)).join(' ')) })
} else { const { dates, n, N } = workerData, days = dates.map((d) => load(d + '.runs.gz')), ids = [...new Set(days.flatMap((d) => [...d.keys()]))].sort().filter((_, i) => i % +(process.env.SAMPLE ?? 1) === 0).filter((_, i) => i % N === n), all = KINDS.map(() => ({}))
  for (const id of ids) { const r = solve(days.map((d) => d.get(id) ?? {}), dates); r?.forEach((x, i) => { if (Object.keys(x).length) all[i][id] = x }) }
  parentPort.postMessage(all) }
