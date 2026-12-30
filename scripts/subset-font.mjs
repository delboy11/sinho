// SUIT 전체(624KB) 대신 화면에 실제로 나오는 글자만 담은 폰트를 만듦
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import subsetFont from 'subset-font'

const suit = readFileSync('node_modules/@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.woff2')

async function make(file, chars) {
  const font = await subsetFont(suit, chars.join(''), { targetFormat: 'woff2' })
  writeFileSync(`src/assets/${file}`, font)
  console.log(`${file} ${(font.length / 1024).toFixed(0)}KB, ${chars.length}자`)
}

const files = readdirSync('src', { recursive: true }).filter((file) => /\.tsx?$/.test(file))
const read = (seoul) =>
  files
    .filter((file) => /^seoul/.test(file) === seoul)
    .map((file) => readFileSync(`src/${file}`, 'utf8'))
    .join('')
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
const common = new Set([...(ascii + read(false))].filter((c) => c >= ' '))
await make('suit-subset.woff2', [...common])

// 서울 페이지의 글과 교차로 이름
const names = JSON.parse(readFileSync('src/seoul/timetable.json', 'utf8')).map((item) => item.name)
await make('suit-seoul.woff2', [...new Set([...common, ...read(true), ...names.join('')])].filter((c) => c >= '가' && c <= '힣'))
