// src/main/services/project-resultaat.test.ts

import { describe, expect, it } from 'vitest'

import { berekenProjectResultaat } from './project-resultaat'

const factuur = (status: string, totaalExcl: number) => ({
  status,
  totaalExcl,
  totaalIncl: totaalExcl * 1.21
})
const transactie = (type: string, bedragExcl: number) => ({
  type,
  bedragExcl,
  bedragIncl: bedragExcl * 1.21
})

describe('berekenProjectResultaat', () => {
  it('geeft nullen voor een leeg project', () => {
    const nul = { excl: 0, incl: 0 }
    expect(berekenProjectResultaat([], [])).toEqual({
      omzet: nul,
      openstaand: nul,
      uitgaven: nul,
      winst: nul
    })
  })

  it('telt verstuurde en betaalde facturen als omzet, met verstuurd als openstaand', () => {
    const r = berekenProjectResultaat([factuur('verstuurd', 100), factuur('betaald', 200)], [])
    expect(r.omzet).toEqual({ excl: 30000, incl: 36300 })
    expect(r.openstaand).toEqual({ excl: 10000, incl: 12100 })
  })

  it('negeert concepten en geannuleerde facturen', () => {
    const r = berekenProjectResultaat([factuur('concept', 100), factuur('geannuleerd', 200)], [])
    expect(r.omzet.excl).toBe(0)
    expect(r.openstaand.excl).toBe(0)
  })

  it('telt inkomst-transacties niet mee, zodat omzet niet verdubbelt', () => {
    const r = berekenProjectResultaat([factuur('betaald', 100)], [transactie('inkomst', 100)])
    expect(r.omzet.excl).toBe(10000)
    expect(r.winst.excl).toBe(10000)
  })

  it('trekt uitgaven af en kan verlies tonen', () => {
    const r = berekenProjectResultaat([factuur('betaald', 100)], [transactie('uitgave', 150)])
    expect(r.uitgaven).toEqual({ excl: 15000, incl: 18150 })
    expect(r.winst).toEqual({ excl: -5000, incl: -6050 })
  })

  it('telt centen op zonder afrondingsfouten', () => {
    const r = berekenProjectResultaat([], [transactie('uitgave', 0.1), transactie('uitgave', 0.2)])
    expect(r.uitgaven.excl).toBe(30)
  })
})
