// src/renderer/src/utils/koppel-filter.test.ts

import { describe, expect, it } from 'vitest'

import type { KoppelbaarItem } from '@shared/types'

import { filterKoppelbaar } from './koppel-filter'

const item = (id: number, over: Partial<KoppelbaarItem>): KoppelbaarItem => ({
  id,
  label: `2026-00${id}`,
  klantNaam: null,
  datum: '2026-01-01T00:00:00.000Z',
  status: null,
  totaalExcl: 0,
  totaalIncl: 0,
  projectId: null,
  projectNaam: null,
  ...over
})

const items = [
  item(1, { klantNaam: 'Dhr. Jansen', totaalExcl: 1234.5, totaalIncl: 1493.75 }),
  item(2, { klantNaam: 'Bakkerij De Vries', totaalExcl: 50, totaalIncl: 60.5 }),
  item(3, { label: 'Tegels badkamer', totaalExcl: 89.99, totaalIncl: 108.89 })
]
const ids = (zoek: string): number[] => filterKoppelbaar(items, zoek).map((i) => i.id)

describe('filterKoppelbaar', () => {
  it('geeft alles terug zonder zoekterm', () => {
    expect(ids('  ')).toEqual([1, 2, 3])
  })

  it('zoekt op nummer, omschrijving en klant, ongeacht hoofdletters', () => {
    expect(ids('2026-002')).toEqual([2])
    expect(ids('TEGELS')).toEqual([3])
    expect(ids('jansen')).toEqual([1])
  })

  it.each(['1234,50', '1.234,50', '€ 1.234,5', '1234.5', '1.234'])(
    'herkent het bedrag geschreven als "%s"',
    (zoek) => {
      expect(ids(zoek)).toEqual([1])
    }
  )

  it('zoekt ook op het bedrag inclusief BTW', () => {
    expect(ids('60,50')).toEqual([2])
  })

  it('geeft niets terug zonder treffer', () => {
    expect(ids('onbekend')).toEqual([])
  })
})
