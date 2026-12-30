// SUIT 전체(624KB) 대신 화면에 실제로 나오는 글자만 담은 폰트를 만듦
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import subsetFont from 'subset-font'

const source = readdirSync('src', { recursive: true })
  .filter((file) => /\.tsx?$/.test(file))
  .map((file) => readFileSync(`src/${file}`, 'utf8'))
  .join('')
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('')
const text = [...new Set(ascii + source)].filter((c) => c >= ' ').join('')

const font = await subsetFont(
  readFileSync('node_modules/@sun-typeface/suit/fonts/variable/woff2/SUIT-Variable.woff2'),
  text,
  { targetFormat: 'woff2' },
)
writeFileSync('src/assets/suit-subset.woff2', font)
console.log(`폰트 ${(font.length / 1024).toFixed(0)}KB, ${text.length}자`)
