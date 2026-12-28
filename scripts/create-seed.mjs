// scripts/create-seed.mjs
// Bouwt seed.db (de startdatabase voor nieuwe installaties) vanaf nul op.
// Gebruikt bewust geen dev.db, zodat er geen eigen gegevens in kunnen belanden.

import fs from 'node:fs'

import { bouwSeed, controleerSeed, SEED_PATH } from './seed-db.mjs'

const tijdelijk = SEED_PATH.replace(/\.db$/, '.tmp.db')

fs.rmSync(tijdelijk, { force: true })
// Een oude seed.db mag niet blijven staan als het bouwen mislukt
fs.rmSync(SEED_PATH, { force: true })

try {
  bouwSeed(tijdelijk)

  const problemen = controleerSeed(tijdelijk)
  if (problemen.length > 0) {
    throw new Error(`seed.db is niet schoon:\n - ${problemen.join('\n - ')}`)
  }

  fs.renameSync(tijdelijk, SEED_PATH)
  console.log('✅ seed.db opgebouwd uit migraties en standaardwaarden')
} catch (err) {
  fs.rmSync(tijdelijk, { force: true })
  console.error(`❌ ${err.message}`)
  process.exitCode = 1
}
