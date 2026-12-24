import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { aboutChapters, chapterIndex } from './aboutChapters'

// About facelift 2026-12-24: the five 關於 enGo pages read as chapters of one story.
const root = resolve(__dirname, '../..')
const views: Record<string, string> = { '/brand': 'brandStory.vue', '/core': 'coreValue.vue', '/mission': 'mission.vue', '/team': 'team.vue', '/ecosystem': 'ecosystem.vue' }

describe('about chapters', () => {
  it('lists the five pages in menu order, every picture on disk', () => {
    expect(aboutChapters.map((c) => c.to)).toEqual(['/brand', '/core', '/mission', '/team', '/ecosystem'])
    for (const c of aboutChapters) {
      expect(existsSync(resolve(root, 'public' + c.image.src)), c.image.src).toBe(true)
      for (const p of c.portraits ?? []) expect(existsSync(resolve(root, 'public' + p)), p).toBe(true)
    }
  })

  it('finds the chapter with or without a locale prefix', () => {
    expect(chapterIndex('/team')).toBe(3)
    expect(chapterIndex('/en/team')).toBe(3)
    expect(chapterIndex('/zh-cn/brand')).toBe(0)
    expect(chapterIndex('/product')).toBe(-1)
  })

  it('every chapter page opens with the photo hero, carries the chapter bar and ends on the next chapter', () => {
    for (const [to, file] of Object.entries(views)) {
      const src = readFileSync(resolve(root, 'src/views', file), 'utf-8')
      for (const tag of ['<AboutHero', '<AboutRail', '<AboutNext']) expect(src, `${to}: ${tag}`).toContain(tag)
      expect(src, to).not.toMatch(/class="ap-title"/) // the hero holds the page's one h1
    }
  })

  it('the header opens 關於 enGo and 解決方案 as picture panels', () => {
    const header = readFileSync(resolve(root, 'src/layout/header.vue'), 'utf-8')
    expect(header.match(/<NavPanel /g)?.length).toBe(2)
  })
})
