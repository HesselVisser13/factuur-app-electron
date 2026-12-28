// src/main/services/projecten.service.ts

import type { Prisma } from '../../generated/prisma/client'
import { klantDisplayNaam } from '../../shared/klant-utils'
import type {
  FactuurStatus,
  OfferteStatus,
  ProjectInput,
  ProjectUpdate
} from '../../shared/schemas'
import type { Project, ProjectDetail, ProjectOverzicht } from '../../shared/types'
import { getDatabase } from '../db/client'
import { log } from '../logger'

import { berekenProjectResultaat } from './project-resultaat'

type ProjectRow = Prisma.ProjectGetPayload<{ include: { klant: true } }>

function serializeProject(p: ProjectRow): Project {
  return {
    id: p.id,
    naam: p.naam,
    omschrijving: p.omschrijving,
    status: p.status as Project['status'],
    klantId: p.klantId,
    klantNaam: p.klant ? klantDisplayNaam(p.klant) : null,
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString()
  }
}

function toData(input: ProjectInput) {
  return {
    naam: input.naam,
    omschrijving: input.omschrijving || null,
    status: input.status,
    klantId: input.klantId ?? null
  }
}

export class ProjectenService {
  /** Alle projecten met resultaat; actieve projecten eerst. */
  async getOverzicht(): Promise<ProjectOverzicht[]> {
    const prisma = getDatabase()
    const rows = await prisma.project.findMany({
      include: {
        klant: true,
        facturen: { select: { status: true, totaalExcl: true, totaalIncl: true } },
        transacties: { select: { type: true, bedragExcl: true, bedragIncl: true } }
      },
      orderBy: [{ status: 'asc' }, { naam: 'asc' }]
    })

    return rows.map((p) => ({
      ...serializeProject(p),
      resultaat: berekenProjectResultaat(p.facturen, p.transacties)
    }))
  }

  async getById(id: number): Promise<ProjectDetail> {
    const prisma = getDatabase()
    const p = await prisma.project.findUnique({
      where: { id },
      include: {
        klant: true,
        facturen: { include: { klant: true }, orderBy: { datum: 'desc' } },
        offertes: { include: { klant: true }, orderBy: { datum: 'desc' } },
        transacties: { where: { type: 'uitgave' }, orderBy: { datum: 'desc' } }
      }
    })
    if (!p) throw new Error('Project niet gevonden')

    return {
      ...serializeProject(p),
      resultaat: berekenProjectResultaat(p.facturen, p.transacties),
      facturen: p.facturen.map((f) => ({
        id: f.id,
        nummer: f.factuurNummer,
        klantNaam: klantDisplayNaam(f.klant),
        datum: f.datum.toISOString(),
        status: f.status as FactuurStatus,
        totaalExcl: f.totaalExcl,
        totaalIncl: f.totaalIncl
      })),
      offertes: p.offertes.map((o) => ({
        id: o.id,
        nummer: o.offerteNummer,
        klantNaam: klantDisplayNaam(o.klant),
        datum: o.datum.toISOString(),
        status: o.status as OfferteStatus,
        totaalExcl: o.totaalExcl,
        totaalIncl: o.totaalIncl
      })),
      uitgaven: p.transacties.map((t) => ({
        id: t.id,
        omschrijving: t.omschrijving,
        categorie: t.categorie,
        datum: t.datum.toISOString(),
        bedragExcl: t.bedragExcl,
        bedragIncl: t.bedragIncl
      }))
    }
  }

  async create(input: ProjectInput): Promise<Project> {
    const row = await getDatabase().project.create({
      data: toData(input),
      include: { klant: true }
    })
    log.info(`[projecten] Aangemaakt: id ${row.id}`)
    return serializeProject(row)
  }

  async update(input: ProjectUpdate): Promise<Project> {
    const row = await getDatabase().project.update({
      where: { id: input.id },
      data: toData(input),
      include: { klant: true }
    })
    log.info(`[projecten] Bijgewerkt: id ${row.id}`)
    return serializeProject(row)
  }

  async delete(id: number): Promise<void> {
    const prisma = getDatabase()
    const { _count } = await prisma.project.findUniqueOrThrow({
      where: { id },
      select: { _count: { select: { facturen: true, offertes: true, transacties: true } } }
    })

    if (_count.facturen + _count.offertes + _count.transacties > 0) {
      throw new Error(
        'Aan dit project zijn nog facturen, offertes of uitgaven gekoppeld. ' +
          'Zet het project op "Afgerond" of verwijder eerst de koppelingen.'
      )
    }

    await prisma.project.delete({ where: { id } })
    log.info(`[projecten] Verwijderd: id ${id}`)
  }

  /**
   * Koppelt een factuur aan een project (of ontkoppelt met null).
   *
   * Mag bij elke status: het project is interne administratie en verandert
   * niets aan de inhoud van een al verstuurde factuur.
   */
  async koppelFactuur(factuurId: number, projectId: number | null): Promise<void> {
    await getDatabase().factuur.update({ where: { id: factuurId }, data: { projectId } })
    log.info(`[projecten] Factuur ${factuurId} → project ${projectId ?? 'geen'}`)
  }
}

export const projectenService = new ProjectenService()
