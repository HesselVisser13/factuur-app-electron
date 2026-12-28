// scripts/check-seed.mjs
// Gebruik: node scripts/check-seed.mjs [pad naar seed.db]

import { controleerSeed, SEED_PATH } from './seed-db.mjs'

const dbPath = process.argv[2] ?? SEED_PATH
const problemen = controleerSeed(dbPath)

if (problemen.length > 0) {
  console.error(`❌ ${dbPath} is niet geschikt om mee te leveren:\n - ${problemen.join('\n - ')}`)
  process.exitCode = 1
} else {
  console.log(`✅ ${dbPath} bevat alleen standaardwaarden`)
}
