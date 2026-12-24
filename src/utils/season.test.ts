import { describe, expect, it } from 'vitest'
import { SEASON, inSeason, greeting } from './season'

describe('seasonal touches switch themselves off', () => {
    it('Christmas 2026 runs 1 to 31 December, Taipei time', () => {
        expect(inSeason(Date.parse('2026-11-30T23:59:59+08:00'))).toBe(false)
        expect(inSeason(Date.parse('2026-12-01T00:00:00+08:00'))).toBe(true)
        expect(inSeason(Date.parse('2026-12-25T12:00:00+08:00'))).toBe(true)
        expect(inSeason(Date.parse('2026-12-31T23:59:59+08:00'))).toBe(true)
        expect(inSeason(Date.parse('2027-01-01T00:00:00+08:00'))).toBe(false)
    })
    it('a season never lasts longer than six weeks', () => {
        expect(SEASON.end - SEASON.start).toBeLessThanOrEqual(42 * 24 * 3600 * 1000)
    })
    it('the greeting exists in every site language', () => {
        for (const k of ['zh', 'zhCN', 'en', 'ja', 'fr', 'es'] as const) expect(greeting[k].length).toBeGreaterThan(5)
    })
})
