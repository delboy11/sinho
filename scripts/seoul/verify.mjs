// node verify.mjs 시간표.json 날짜 : 시간표를 만들 때 쓰지 않은 날의 기록과 1초마다 비교
import { readFileSync, writeFileSync } from 'node:fs'
import { load, perSecond, BIN } from './lib.mjs'
const [f, date, dump] = process.argv.slice(2), T = JSON.parse(readFileSync(f)), D = load(date + '.runs.gz')
let n = 0, same = 0, pg = 0, fg = 0, edge = 0; const per = []
for (const [id, o] of Object.entries(T)) for (const [k, segs] of Object.entries(o)) { const r = D.get(id)?.[k]; if (!r) continue; const x = perSecond(r.runs); let sn = 0, sf = 0, sg = 0, ss = 0
  for (const [a, b, C, ...w] of segs) { const st = new Uint8Array(C); for (let i = 0; i < w.length; i += 3) for (let j = 0; j < w[i + 1] + w[i + 2]; j++) st[(w[i] + j) % C] = 1
    for (let t = a * BIN; t < b * BIN; t++) if (x[t]) { const p = st[t % C], v = x[t] >= 2 ? 1 : 0; sn++; if (p === v) ss++; else { let e = false; for (let d = -2; d <= 2; d++) if (st[(t + d + C) % C] !== p) e = true; if (e) edge++; if (p) sf++ } if (p) sg++ } }
  if (sn) per.push([id + ' ' + k, sn, ss / sn, sg ? sf / sg : 0]); n += sn; same += ss; pg += sg; fg += sf }
per.sort((a, b) => a[2] - b[2])
console.log(`${date}: 비교 ${(n / 1e6).toFixed(1)}백만 초, 색 일치 ${((100 * same) / n).toFixed(2)}%, 초록이라 했는데 빨강 ${((100 * fg) / pg).toFixed(2)}% (어긋난 것 중 바뀌는 순간 ±2초 ${((100 * edge) / (n - same)).toFixed(0)}%), 신호 ${per.length}개 중 일치 98% 미만 ${per.filter((x) => x[2] < 0.98).length}개`)
if (dump) writeFileSync(dump, JSON.stringify(per))
