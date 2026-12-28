// src/main/db/migratie-status.ts

interface MigratieStatusInput {
  /** Alle migratie-folders, oplopend gesorteerd */
  folders: string[]
  /** Namen uit onze eigen _app_migrations tabel */
  appToegepast: string[]
  /** Succesvol afgeronde namen uit Prisma's _prisma_migrations tabel */
  prismaToegepast: string[]
  /** Laatste migratie die aan het schema te herkennen is (null = lege database) */
  schemaVersie: string | null
}

/**
 * Bepaalt welke migraties al in de database zitten.
 *
 * De meegeleverde seed.db is door Prisma gemigreerd en houdt dat bij in
 * _prisma_migrations. Die namen tellen altijd mee, ook als _app_migrations al
 * gevuld is: zo herstellen ook installaties die eerder op een te lage baseline
 * zijn gezet en sindsdien vastlopen op "duplicate column name".
 */
export function bepaalToegepasteMigraties(input: MigratieStatusInput): Set<string> {
  const { folders, appToegepast, prismaToegepast, schemaVersie } = input
  const bekend = new Set(folders)
  const toegepast = new Set(appToegepast)

  for (const naam of prismaToegepast) {
    if (bekend.has(naam)) toegepast.add(naam)
  }

  // Bestaande database zonder eigen tracking: baseline op herkend schema
  if (appToegepast.length === 0 && schemaVersie !== null) {
    for (const folder of folders) {
      toegepast.add(folder)
      if (folder === schemaVersie) break
    }
  }

  return toegepast
}
