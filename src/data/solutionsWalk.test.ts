import { describe, it, expect } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// Solutions depth 2026-12-24: each floor carries a step-by-step "a day with it", written from the
// engo-kb fact check. These guard the facts that check settled.
const root = resolve(__dirname, '../..')
const data = JSON.parse(readFileSync(resolve(root, 'src/data/solutions.json'), 'utf-8'))
const byId = Object.fromEntries(data.solutions.map((s: any) => [s.id, s]))
const LOCALES = ['zh', 'zhCN', 'en', 'ja', 'fr', 'es']

describe('solution walkthroughs', () => {
  it('home, building, care and shop each have one, complete in every locale, screens on disk', () => {
    for (const id of ['home', 'building', 'care', 'shop']) {
      const w = byId[id].walk
      expect(w, id).toBeTruthy()
      expect(w.steps.length, id).toBeGreaterThanOrEqual(4)
      for (const st of w.steps) {
        for (const l of LOCALES) {
          expect(st.title[l], `${id} title ${l}`).toBeTruthy()
          expect(st.body[l], `${id} body ${l}`).toBeTruthy()
        }
        if (st.screen) expect(existsSync(resolve(root, 'public' + st.screen)), st.screen).toBe(true)
        if (st.status) expect(Object.keys(data.statusLabel), st.status).toContain(st.status)
      }
    }
  })

  it('keeps to the published facts: Care in customer trial, BMS management side in pilot', () => {
    expect(byId.care.status).toBe('trial')
    expect(byId.care.points.every((p: any) => p.status === 'trial')).toBe(true)
    const mgmt = byId.building.walk.steps.slice(1)
    expect(mgmt.every((st: any) => st.status === 'pilot')).toBe(true)
    const qa1 = data.qa.items.find((q: any) => q.id === 'qa1')
    expect(qa1.a.zh).toContain('客戶試用中')
    expect(qa1.a.zh).not.toMatch(/照護（enGo Care）與商城（enGo Shop）已在使用/)
  })

  it('says none of the things the site may not claim', () => {
    const text = JSON.stringify(data.solutions.map((s: any) => s.walk || null))
    expect(text).not.toMatch(/Alexa|門鎖|门锁|door lock|照片牆|photo wall|證據|证据|醫療|医疗|hospital|diagnos|診斷|诊断|\bAI\b|Tuya|塗鴉|NUWA|Kebbi/i)
    // the shop screenshot shows a subscription-plans button, so it stays off the shop walkthrough
    expect(JSON.stringify(byId.shop.walk)).not.toContain('13-shop-home')
  })
})
