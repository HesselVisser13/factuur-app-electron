// src/main/db/migratie-status.test.ts

import { describe, expect, it } from 'vitest'

import { bepaalToegepasteMigraties } from './migratie-status'

const folders = ['1_init', '2_klant', '3_type', '4_reistijd', '5_mail']

describe('bepaalToegepasteMigraties', () => {
  it('neemt migraties over die al in seed.db zitten (nieuwe installatie)', () => {
    const result = bepaalToegepasteMigraties({
      folders,
      appToegepast: [],
      prismaToegepast: folders.slice(0, 4),
      schemaVersie: '3_type'
    })
    expect([...result].sort()).toEqual(folders.slice(0, 4))
  })

  it('herstelt een installatie die op een te lage baseline vastzit', () => {
    const result = bepaalToegepasteMigraties({
      folders,
      appToegepast: folders.slice(0, 3),
      prismaToegepast: folders.slice(0, 4),
      schemaVersie: '3_type'
    })
    expect(result.has('4_reistijd')).toBe(true)
    expect(result.has('5_mail')).toBe(false)
  })

  it('valt terug op het herkende schema zonder tracking-tabellen', () => {
    const result = bepaalToegepasteMigraties({
      folders,
      appToegepast: [],
      prismaToegepast: [],
      schemaVersie: '2_klant'
    })
    expect([...result]).toEqual(['1_init', '2_klant'])
  })

  it('laat een normaal bijgewerkte installatie ongemoeid', () => {
    const result = bepaalToegepasteMigraties({
      folders,
      appToegepast: folders,
      prismaToegepast: folders.slice(0, 2),
      schemaVersie: '3_type'
    })
    expect([...result]).toEqual(folders)
  })

  it('geeft niets terug voor een lege database en negeert onbekende namen', () => {
    const result = bepaalToegepasteMigraties({
      folders,
      appToegepast: [],
      prismaToegepast: ['9_onbekend'],
      schemaVersie: null
    })
    expect(result.size).toBe(0)
  })
})
