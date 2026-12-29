import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// The home page keeps its copy inline. ja/fr/es silently fell back to English until 2026-12-29,
// so every locale must carry the same keys, list lengths and scene times as zh.
const src = readFileSync('src/views/index.vue', 'utf-8')
const start = src.indexOf('{', src.indexOf('= {', src.indexOf('const COPY')))
const COPY = new Function(`return ${src.slice(start, src.indexOf('\n}\n', start) + 2)}`)() as Record<string, any>

const shape = (v: any): any => Array.isArray(v) ? v.map(shape)
  : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, k === 'time' ? v[k] : shape(v[k])]))
    : typeof v === 'string' && v.trim() ? 'text' : 'EMPTY'

describe('home page copy', () => {
  it('is written in all six locales', () => {
    expect(Object.keys(COPY).sort()).toEqual(['en', 'es', 'fr', 'ja', 'zh', 'zhCN'])
  })
  it.each(['zhCN', 'en', 'ja', 'fr', 'es'])('%s has the same shape as zh', (l) => {
    expect(shape(COPY[l])).toEqual(shape(COPY.zh))
    expect(JSON.stringify(shape(COPY[l]))).not.toContain('EMPTY')
  })
  it.each(['ja', 'fr', 'es'])('%s is not English left in place', (l) => {
    const same = Object.keys(COPY.en).filter((k) => typeof COPY.en[k] === 'string' && COPY.en[k] === COPY[l][k])
    expect(same).toEqual([])
  })
})
