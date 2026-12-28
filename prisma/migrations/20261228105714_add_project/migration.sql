-- CreateTable
CREATE TABLE "Project" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "naam" TEXT NOT NULL,
    "omschrijving" TEXT,
    "status" TEXT NOT NULL DEFAULT 'actief',
    "klantId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Project_klantId_fkey" FOREIGN KEY ("klantId") REFERENCES "Klant" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- AlterTable
-- Bewust ADD COLUMN in plaats van Prisma's RedefineTables: zo worden Factuur,
-- Offerte en Transactie niet gedropt en opnieuw opgebouwd bij gebruikers.
ALTER TABLE "Factuur" ADD COLUMN "projectId" INTEGER REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Offerte" ADD COLUMN "projectId" INTEGER REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Transactie" ADD COLUMN "projectId" INTEGER REFERENCES "Project" ("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateIndex
CREATE INDEX "Project_klantId_idx" ON "Project"("klantId");

-- CreateIndex
CREATE INDEX "Project_status_idx" ON "Project"("status");

-- CreateIndex
CREATE INDEX "Factuur_projectId_idx" ON "Factuur"("projectId");

-- CreateIndex
CREATE INDEX "Offerte_projectId_idx" ON "Offerte"("projectId");

-- CreateIndex
CREATE INDEX "Transactie_projectId_idx" ON "Transactie"("projectId");
