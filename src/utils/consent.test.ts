import { beforeEach, describe, expect, it } from 'vitest'
import { CONSENT_GRANTED_EVENT, setConsent } from './consent'

// Same order as index.html: gtag() pushes its arguments onto dataLayer.
const setup = () => {
  const layer: any[] = []
  ;(window as any).dataLayer = layer
  ;(window as any).gtag = (...args: unknown[]) => { layer.push(args) }
  return layer
}
const signals = (layer: any[]) => layer.filter((e) => e.event === CONSENT_GRANTED_EVENT)

describe('setConsent', () => {
  beforeEach(() => {
    localStorage.clear()
    window.history.replaceState({}, '', '/')
  })

  it('signals an accept once, after the consent update', () => {
    const layer = setup()
    setConsent('granted')
    expect(localStorage.getItem('cookieConsent')).toBe('granted')
    expect(signals(layer)).toHaveLength(1)
    expect(Array.from(layer[0]).slice(0, 2)).toEqual(['consent', 'update'])
    expect((layer[0] as any)[2].ad_storage).toBe('granted')
    expect(layer[1]).toEqual({ event: CONSENT_GRANTED_EVENT })
  })

  it('never signals a decline', () => {
    const layer = setup()
    setConsent('denied')
    expect(signals(layer)).toHaveLength(0)
    expect((layer[0] as any)[2].ad_storage).toBe('denied')
  })

  it('stays silent for team and automated sessions', () => {
    const layer = setup()
    localStorage.setItem('smtengo_qa', '1')
    setConsent('granted')
    expect(signals(layer)).toHaveLength(0)
  })
})
