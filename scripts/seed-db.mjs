// scripts/seed-db.mjs
// Gedeeld door create-seed.mjs en check-seed.mjs. Vereist Node 22.18+
// (node:sqlite en het direct importeren van TypeScript).

import fs from 'node:fs'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { fileURLToPath } from 'node:url'

import { BTW_TARIEVEN_DEFAULTS } from '../src/shared/constants.ts'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const MIGRATIONS_DIR = path.join(ROOT, 'prisma', 'migrations')

export const SEED_PATH = path.join(ROOT, 'seed.db')

/** De enige instellingen die een nieuwe installatie meekrijgt. */
const INSTELLINGEN = [
  { key: 'betaaltermijn_dagen', value: '14' },
  { key: 'is_starter', value: 'false' }
]

/** Zelfde datumnotatie als Prisma's better-sqlite3 adapter wegschrijft. */
const prismaDatum = (datum) => new Date(datum).toISOString().replace('Z', '+00:00')

const TARIEVEN = BTW_TARIEVEN_DEFAULTS.map((t) => ({
  naam: t.naam,
  percentage: t.percentage,
  geldigVanaf: prismaDatum(t.geldigVanaf),
  geldigTot: null,
  bron: 'seed'
}))

function getMigraties() {
  return fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort()
}

/** Bouwt een nieuwe database op uit de migraties en de standaardwaarden. */
export function bouwSeed(dbPath) {
  const db = new DatabaseSync(dbPath)
  try {
    // Zelfde tracking-tabel als src/main/db/migrate.ts, zodat de app weet
    // welke migraties er al in zitten.
    db.exec(`
      CREATE TABLE _app_migrations (
        name TEXT PRIMARY KEY,
        applied_at TEXT DEFAULT (datetime('now'))
      );
    `)
    const registreer = db.prepare('INSERT INTO _app_migrations (name) VALUES (?)')
    for (const naam of getMigraties()) {
      db.exec(fs.readFileSync(path.join(MIGRATIONS_DIR, naam, 'migration.sql'), 'utf-8'))
      registreer.run(naam)
    }

    const tarief = db.prepare(
      'INSERT INTO BtwTarief (naam, percentage, geldigVanaf, geldigTot, bron, createdAt) VALUES (?, ?, ?, ?, ?, ?)'
    )
    const nu = prismaDatum(Date.now())
    for (const t of TARIEVEN) {
      tarief.run(t.naam, t.percentage, t.geldigVanaf, t.geldigTot, t.bron, nu)
    }

    const instelling = db.prepare('INSERT INTO Instelling (key, value) VALUES (?, ?)')
    for (const i of INSTELLINGEN) instelling.run(i.key, i.value)
  } finally {
    db.close()
  }
}

/**
 * Geeft een lijst met problemen terug; leeg = schoon.
 *
 * Werkt met een allowlist: elke tabel die hier niet genoemd is moet leeg zijn,
 * dus ook tabellen die later worden toegevoegd. Meldingen noemen bewust geen
 * waarden, zodat er niets gevoeligs in CI-logs belandt.
 */
export function controleerSeed(dbPath) {
  if (!fs.existsSync(dbPath)) return [`${dbPath} bestaat niet`]

  const problemen = []
  const db = new DatabaseSync(dbPath, { readOnly: true })
  try {
    const rijen = (sql) => db.prepare(sql).all()
    const gelijk = (a, b) => JSON.stringify(a) === JSON.stringify(b)

    const tabellen = rijen("SELECT name FROM sqlite_master WHERE type = 'table'").map((r) => r.name)
    const verwacht = ['_app_migrations', 'BtwTarief', 'Instelling']
    for (const tabel of verwacht) {
      if (!tabellen.includes(tabel)) problemen.push(`tabel ${tabel} ontbreekt`)
    }
    if (problemen.length > 0) return problemen

    for (const tabel of tabellen) {
      if (verwacht.includes(tabel) || tabel === 'sqlite_sequence') continue
      const { n } = db.prepare(`SELECT COUNT(*) AS n FROM "${tabel}"`).get()
      if (n > 0) problemen.push(`tabel ${tabel} is niet leeg (${n} rijen)`)
    }

    const migraties = rijen('SELECT name FROM _app_migrations ORDER BY name').map((r) => r.name)
    if (!gelijk(migraties, getMigraties())) {
      problemen.push('migraties komen niet overeen met prisma/migrations')
    }

    const tarieven = rijen(
      'SELECT naam, percentage, geldigVanaf, geldigTot, bron FROM BtwTarief ORDER BY id'
    )
    if (!gelijk(tarieven, TARIEVEN)) {
      problemen.push('BTW-tarieven wijken af van BTW_TARIEVEN_DEFAULTS')
    }

    const toegestaan = new Map(INSTELLINGEN.map((i) => [i.key, i.value]))
    const instellingen = rijen('SELECT key, value FROM Instelling')
    for (const { key, value } of instellingen) {
      if (!toegestaan.has(key)) problemen.push(`instelling "${key}" hoort niet in seed.db`)
      else if (toegestaan.get(key) !== value) problemen.push(`instelling "${key}" wijkt af`)
      toegestaan.delete(key)
    }
    for (const key of toegestaan.keys()) problemen.push(`instelling "${key}" ontbreekt`)
  } catch (err) {
    problemen.push(`database niet leesbaar: ${err.message}`)
  } finally {
    db.close()
  }
  return problemen
}
