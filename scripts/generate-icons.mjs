// 앱 아이콘(192/512 PNG)을 node 내장 모듈(zlib, fs)만으로 만든다. 외부 이미지·라이브러리는 쓰지 않는다.
// 사용: node scripts/generate-icons.mjs  (결과: public/icons/icon-192.png, icon-512.png)
//
// 모양: 단색 배경 위에 서로 걸린 두 개의 고리(체인 링크). 한글 글자는 글꼴 없이 그리기 어려워 도형으로 했다.
// 마스크(maskable) 용도도 겸하도록 배경은 가장자리까지 꽉 채우고, 그림은 가운데 지름 60% 안에만 둔다.
import { deflateSync, crc32 } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const BACKGROUND = [79, 70, 229] // 남보라
const RING_A = [255, 255, 255] // 흰색
const RING_B = [253, 224, 71] // 노랑

// 비율(0~1) 기준 도형
const CENTER_Y = 0.5
const CENTER_A_X = 0.5 - 0.1
const CENTER_B_X = 0.5 + 0.1
const OUTER = 0.2
const INNER = 0.115

function inRing(x, y, cx) {
  const d = Math.hypot(x - cx, y - CENTER_Y)
  return d <= OUTER && d >= INNER
}

// 한 점의 색. 두 고리가 겹치는 곳은 위쪽은 A가, 아래쪽은 B가 위로 와서 서로 걸린 것처럼 보인다.
function colorAt(x, y) {
  const a = inRing(x, y, CENTER_A_X)
  const b = inRing(x, y, CENTER_B_X)
  if (a && b) return y < CENTER_Y ? RING_A : RING_B
  if (a) return RING_A
  if (b) return RING_B
  return BACKGROUND
}

function renderRgb(size) {
  const SAMPLES = 4 // 가장자리를 부드럽게 하려고 한 픽셀을 4x4로 나눠 평균을 낸다
  const raw = Buffer.alloc((size * 3 + 1) * size)
  let offset = 0
  for (let py = 0; py < size; py++) {
    raw[offset++] = 0 // 줄마다 필터 없음
    for (let px = 0; px < size; px++) {
      let r = 0
      let g = 0
      let b = 0
      for (let sy = 0; sy < SAMPLES; sy++) {
        for (let sx = 0; sx < SAMPLES; sx++) {
          const x = (px + (sx + 0.5) / SAMPLES) / size
          const y = (py + (sy + 0.5) / SAMPLES) / size
          const [cr, cg, cb] = colorAt(x, y)
          r += cr
          g += cg
          b += cb
        }
      }
      const n = SAMPLES * SAMPLES
      raw[offset++] = Math.round(r / n)
      raw[offset++] = Math.round(g / n)
      raw[offset++] = Math.round(b / n)
    }
  }
  return raw
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body) >>> 0)
  return Buffer.concat([length, body, crc])
}

function encodePng(size) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // 채널당 8비트
  header[9] = 2 // RGB
  header[10] = 0
  header[11] = 0
  header[12] = 0
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(renderRgb(size), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const outDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons')
mkdirSync(outDir, { recursive: true })
for (const size of [192, 512]) {
  const file = join(outDir, `icon-${size}.png`)
  writeFileSync(file, encodePng(size))
  console.log(`만듦: ${file}`)
}
